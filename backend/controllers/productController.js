import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Store from '../models/Store.js';
import SearchHistory from '../models/SearchHistory.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/products
// Query: q, brand, category, color, size, gender, minPrice, maxPrice, page, limit, sort
export const searchProducts = asyncHandler(async (req, res) => {
  const {
    q,
    brand,
    category,
    color,
    size,
    gender,
    minPrice,
    maxPrice,
    page = 1,
    limit = 12,
    sort = 'relevance',
  } = req.query;

  const filter = {};
  if (q) filter.$text = { $search: q };
  if (brand) filter.brand = new RegExp(`^${brand}$`, 'i');
  if (category) filter.category = new RegExp(`^${category}$`, 'i');
  if (gender) filter.gender = gender;
  if (color) filter.colors = new RegExp(`^${color}$`, 'i');
  if (size) filter.sizes = size;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const sortMap = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 },
    popular: { searchCount: -1 },
    relevance: q ? { score: { $meta: 'textScore' } } : { searchCount: -1 },
  };

  const pageNum = Math.max(1, Number(page));
  const lim = Math.min(60, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * lim;

  let query = Product.find(filter);
  if (q) query = query.select({ score: { $meta: 'textScore' } });
  query = query.sort(sortMap[sort] || sortMap.relevance).skip(skip).limit(lim);

  const [items, total] = await Promise.all([query, Product.countDocuments(filter)]);

  // Log search history for logged-in customers (fire and forget)
  if (q && req.user) {
    SearchHistory.create({ userId: req.user._id, query: q, category }).catch(() => {});
    Product.updateMany(filter, { $inc: { searchCount: 1 } }).catch(() => {});
  }

  res.json({
    items,
    page: pageNum,
    limit: lim,
    total,
    totalPages: Math.ceil(total / lim),
  });
});

// GET /api/products/featured
export const featuredProducts = asyncHandler(async (req, res) => {
  const products = await Product.find().sort({ searchCount: -1 }).limit(8);
  const brands = await Product.distinct('brand');
  const categories = await Product.distinct('category');
  res.json({ products, brands, categories });
});

// GET /api/products/:id
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json(product);
});

// GET /api/products/:id/stores  -> nearby stores carrying this product
// Query: lat, lng (optional; defaults to Bengaluru centre), size, color
export const productStores = asyncHandler(async (req, res) => {
  const { lat, lng, size, color } = req.query;
  const userLat = lat ? Number(lat) : 12.9716; // Bengaluru centre
  const userLng = lng ? Number(lng) : 77.5946;

  const invFilter = { productId: req.params.id, stock: { $gt: 0 } };
  if (size) invFilter.size = size;
  if (color) invFilter.color = new RegExp(`^${color}$`, 'i');

  const inventory = await Inventory.find(invFilter).populate('storeId');

  // Group inventory rows by store
  const byStore = new Map();
  for (const row of inventory) {
    if (!row.storeId) continue;
    const id = row.storeId._id.toString();
    if (!byStore.has(id)) {
      byStore.set(id, { store: row.storeId, sizes: new Set(), colors: new Set(), stock: 0 });
    }
    const entry = byStore.get(id);
    entry.sizes.add(row.size);
    entry.colors.add(row.color);
    entry.stock += row.stock;
  }

  const { distanceKm } = await import('../utils/geo.js');
  const results = [...byStore.values()]
    .map(({ store, sizes, colors, stock }) => ({
      storeId: store._id,
      storeName: store.storeName,
      brand: store.brand,
      area: store.area,
      address: store.address,
      city: store.city,
      phone: store.phone,
      latitude: store.latitude,
      longitude: store.longitude,
      rating: store.rating,
      openingHours: store.openingHours,
      availableSizes: [...sizes],
      availableColors: [...colors],
      stock,
      distance: distanceKm(userLat, userLng, store.latitude, store.longitude),
    }))
    .sort((a, b) => a.distance - b.distance);

  res.json({ count: results.length, stores: results });
});

/* ----- Store owner CRUD (scoped to owner's store) ----- */

// POST /api/products  (store_owner / admin) -> create product + optional inventory
export const createProduct = asyncHandler(async (req, res) => {
  const { name, brand, category, gender, description, price, images, colors, sizes } = req.body;
  if (!name || !brand || !category || price == null) {
    res.status(400);
    throw new Error('name, brand, category and price are required');
  }
  const product = await Product.create({
    name, brand, category, gender, description, price, images, colors, sizes,
    // Admin-created products stay unowned (shared catalogue baseline);
    // store-owner-created products are tracked so only that owner (or an
    // admin) can later edit/delete them.
    createdBy: req.user.role === 'store_owner' ? req.user._id : null,
  });
  res.status(201).json(product);
});

// Shared guard: store owners may only modify products they created;
// admins may modify anything. Prevents one store owner from editing or
// deleting another owner's (or the shared seed catalogue's) listings,
// which would otherwise silently affect every store that stocks it.
const assertCanManageProduct = (req, product) => {
  if (req.user.role === 'admin') return;
  const ownerId = product.createdBy ? product.createdBy.toString() : null;
  if (!ownerId || ownerId !== req.user._id.toString()) {
    const err = new Error('You can only edit or delete products you added yourself');
    err.status = 403;
    throw err;
  }
};

// PUT /api/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  try {
    assertCanManageProduct(req, product);
  } catch (err) {
    res.status(err.status || 403);
    throw err;
  }
  const fields = ['name', 'brand', 'category', 'gender', 'description', 'price', 'images', 'colors', 'sizes'];
  for (const f of fields) if (req.body[f] !== undefined) product[f] = req.body[f];
  await product.save();
  res.json(product);
});

// DELETE /api/products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  try {
    assertCanManageProduct(req, product);
  } catch (err) {
    res.status(err.status || 403);
    throw err;
  }
  await Inventory.deleteMany({ productId: product._id });
  await product.deleteOne();
  res.json({ message: 'Product and related inventory removed' });
});
