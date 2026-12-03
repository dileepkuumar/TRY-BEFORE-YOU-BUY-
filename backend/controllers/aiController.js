import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Store from '../models/Store.js';
import Wishlist from '../models/Wishlist.js';
import SearchHistory from '../models/SearchHistory.js';
import { asyncHandler } from '../middleware/error.js';
import { distanceKm } from '../utils/geo.js';

/*
 * FEATURE 1 — Image Search.
 *
 * A real implementation sends the uploaded image to a vision model / embedding
 * service (Google Vision, CLIP, Replicate, a self-hosted model, etc.) to predict
 * category / brand / colour, then matches against the product catalogue.
 *
 * This handler is structured so you only have to fill in `callVisionService`.
 * If VISION_API_URL is not configured, it degrades gracefully: the client may
 * pass hint fields (category/color/brand) and we match on those, so the feature
 * is demonstrable end-to-end without a trained model.
 */
async function callVisionService(imageBuffer, mimetype) {
  const url = process.env.VISION_API_URL;
  if (!url) return null; // not configured -> caller falls back to hints
  // Example shape — adapt to your provider's contract:
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.VISION_API_KEY || ''}`,
    },
    body: JSON.stringify({ image: imageBuffer.toString('base64'), mimetype }),
  });
  if (!resp.ok) return null;
  // Expected to return e.g. { category, brand, colors: [] }
  return resp.json();
}

// POST /api/ai/image-search   (multipart: image; or JSON hints: category,color,brand)
export const imageSearch = asyncHandler(async (req, res) => {
  let prediction = null;

  if (req.file) {
    prediction = await callVisionService(req.file.buffer, req.file.mimetype);
  }

  // Fall back to client-supplied hints (works with or without a model)
  const category = prediction?.category || req.body.category;
  const brand = prediction?.brand || req.body.brand;
  const colors = prediction?.colors || (req.body.color ? [req.body.color] : []);

  const filter = {};
  if (category) filter.category = new RegExp(category, 'i');
  if (brand) filter.brand = new RegExp(brand, 'i');
  if (colors.length) filter.colors = { $in: colors.map((c) => new RegExp(`^${c}$`, 'i')) };

  // If we have literally nothing to go on, return popular items so UI isn't empty
  const matches = Object.keys(filter).length
    ? await Product.find(filter).limit(12)
    : await Product.find().sort({ searchCount: -1 }).limit(12);

  res.json({
    detected: { category: category || null, brand: brand || null, colors },
    visionModelUsed: Boolean(prediction),
    matches,
  });
});

/*
 * FEATURE 2 — Smart Recommendations.
 * Combines the customer's recent searches, wishlist categories, and reserved
 * categories into a weighted set of categories/brands, then returns products the
 * user hasn't wishlisted yet.
 */
// GET /api/ai/recommendations  (auth)
export const recommendations = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [history, wishlist] = await Promise.all([
    SearchHistory.find({ userId }).sort({ createdAt: -1 }).limit(20),
    Wishlist.find({ userId }).populate('productId', 'category brand'),
  ]);

  const categoryScore = new Map();
  const brandScore = new Map();
  const bump = (map, key, w) => key && map.set(key.toLowerCase(), (map.get(key.toLowerCase()) || 0) + w);

  history.forEach((h) => bump(categoryScore, h.category, 1));
  wishlist.forEach((w) => {
    if (w.productId) {
      bump(categoryScore, w.productId.category, 2);
      bump(brandScore, w.productId.brand, 1);
    }
  });

  const topCategories = [...categoryScore.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map((e) => e[0]);
  const topBrands = [...brandScore.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map((e) => e[0]);

  const wishedIds = wishlist.map((w) => w.productId?._id).filter(Boolean);

  let products;
  if (topCategories.length || topBrands.length) {
    products = await Product.find({
      _id: { $nin: wishedIds },
      $or: [
        ...(topCategories.length ? [{ category: { $in: topCategories.map((c) => new RegExp(`^${c}$`, 'i')) } }] : []),
        ...(topBrands.length ? [{ brand: { $in: topBrands.map((b) => new RegExp(`^${b}$`, 'i')) } }] : []),
      ],
    })
      .sort({ searchCount: -1 })
      .limit(12);
  } else {
    // Cold start -> trending
    products = await Product.find().sort({ searchCount: -1 }).limit(12);
  }

  res.json({ basedOn: { categories: topCategories, brands: topBrands }, products });
});

/*
 * FEATURE 3 — Similar Product Finder.
 * Given a product that's unavailable (or just for "you may also like"), returns
 * similar products (same category, overlapping colours), alternative brands, and
 * nearby stores that stock the alternatives.
 */
// GET /api/ai/similar/:productId   (query: lat, lng)
export const similarProducts = asyncHandler(async (req, res) => {
  const base = await Product.findById(req.params.productId);
  if (!base) {
    res.status(404);
    throw new Error('Product not found');
  }
  const lat = req.query.lat ? Number(req.query.lat) : 12.9716;
  const lng = req.query.lng ? Number(req.query.lng) : 77.5946;

  // Similar: same category, score by shared colours and price proximity
  const candidates = await Product.find({
    _id: { $ne: base._id },
    category: new RegExp(`^${base.category}$`, 'i'),
  }).limit(40);

  const scored = candidates
    .map((p) => {
      const sharedColors = (p.colors || []).filter((c) =>
        (base.colors || []).map((x) => x.toLowerCase()).includes(c.toLowerCase())
      ).length;
      const priceCloseness = 1 / (1 + Math.abs((p.price || 0) - (base.price || 0)) / 1000);
      const brandBonus = p.brand.toLowerCase() === base.brand.toLowerCase() ? 0.5 : 1; // favour alternatives
      return { product: p, score: (sharedColors + priceCloseness) * brandBonus };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.product);

  const alternativeBrands = [...new Set(scored.map((p) => p.brand))].filter(
    (b) => b.toLowerCase() !== base.brand.toLowerCase()
  );

  // Nearby stores stocking any of the similar products
  const ids = scored.map((p) => p._id);
  const inv = await Inventory.find({ productId: { $in: ids }, stock: { $gt: 0 } }).populate('storeId');
  const storeMap = new Map();
  for (const row of inv) {
    if (!row.storeId) continue;
    const id = row.storeId._id.toString();
    if (!storeMap.has(id)) {
      storeMap.set(id, {
        storeId: row.storeId._id,
        storeName: row.storeId.storeName,
        area: row.storeId.area,
        latitude: row.storeId.latitude,
        longitude: row.storeId.longitude,
        distance: distanceKm(lat, lng, row.storeId.latitude, row.storeId.longitude),
      });
    }
  }
  const nearbyStores = [...storeMap.values()].sort((a, b) => a.distance - b.distance).slice(0, 10);

  res.json({ base, similar: scored, alternativeBrands, nearbyStores });
});
