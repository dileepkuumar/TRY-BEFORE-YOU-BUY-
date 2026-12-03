import Store from '../models/Store.js';
import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/error.js';
import { distanceKm } from '../utils/geo.js';

// GET /api/stores  (public) - featured / list, optional ?area=
export const listStores = asyncHandler(async (req, res) => {
  const { area, city = 'Bengaluru' } = req.query;
  const filter = { city };
  if (area) filter.area = new RegExp(`^${area}$`, 'i');
  const stores = await Store.find(filter).sort({ rating: -1 }).limit(50);
  res.json(stores);
});

// GET /api/stores/:id
export const getStore = asyncHandler(async (req, res) => {
  const store = await Store.findById(req.params.id);
  if (!store) {
    res.status(404);
    throw new Error('Store not found');
  }
  // increment visit counter for analytics (fire and forget)
  Store.updateOne({ _id: store._id }, { $inc: { visitsCount: 1 } }).catch(() => {});
  res.json(store);
});

/* ----- Owner: my store ----- */

// GET /api/stores/owner/me
export const getMyStore = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ ownerId: req.user._id });
  res.json(store); // may be null if not created yet
});

// POST /api/stores/owner  -> create my store (one per owner)
export const createMyStore = asyncHandler(async (req, res) => {
  const existing = await Store.findOne({ ownerId: req.user._id });
  if (existing) {
    res.status(409);
    throw new Error('You already have a store');
  }
  const { storeName, brand, address, area, latitude, longitude, phone, openingHours } = req.body;
  if (!storeName || !address || !area || latitude == null || longitude == null) {
    res.status(400);
    throw new Error('storeName, address, area, latitude and longitude are required');
  }
  const store = await Store.create({
    storeName, brand, address, area, latitude, longitude, phone, openingHours,
    ownerId: req.user._id, city: 'Bengaluru',
  });
  res.status(201).json(store);
});

// PUT /api/stores/owner -> update my store
export const updateMyStore = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ ownerId: req.user._id });
  if (!store) {
    res.status(404);
    throw new Error('No store found for this owner');
  }
  const fields = ['storeName', 'brand', 'address', 'area', 'latitude', 'longitude', 'phone', 'openingHours'];
  for (const f of fields) if (req.body[f] !== undefined) store[f] = req.body[f];
  await store.save();
  res.json(store);
});

/* ----- Owner: inventory for my store ----- */

// GET /api/stores/owner/inventory
export const getMyInventory = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ ownerId: req.user._id });
  if (!store) return res.json([]);
  const inventory = await Inventory.find({ storeId: store._id }).populate('productId', 'name brand price images');
  res.json(inventory);
});

// POST /api/stores/owner/inventory  { productId, size, color, stock }
export const upsertInventory = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ ownerId: req.user._id });
  if (!store) {
    res.status(400);
    throw new Error('Create your store first');
  }
  const { productId, size, color, stock } = req.body;
  if (!productId || !size || !color || stock == null) {
    res.status(400);
    throw new Error('productId, size, color and stock are required');
  }
  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  const row = await Inventory.findOneAndUpdate(
    { storeId: store._id, productId, size, color },
    { $set: { stock: Number(stock) } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // keep aggregate colours/sizes on product fresh
  await Product.updateOne(
    { _id: productId },
    { $addToSet: { sizes: size, colors: color } }
  );

  res.status(201).json(row);
});

// DELETE /api/stores/owner/inventory/:id
export const deleteInventory = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ ownerId: req.user._id });
  const row = await Inventory.findById(req.params.id);
  if (!row || !store || row.storeId.toString() !== store._id.toString()) {
    res.status(404);
    throw new Error('Inventory row not found for your store');
  }
  await row.deleteOne();
  res.json({ message: 'Inventory row removed' });
});
