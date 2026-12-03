import Wishlist from '../models/Wishlist.js';
import SearchHistory from '../models/SearchHistory.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const items = await Wishlist.find({ userId: req.user._id }).populate('productId');
  res.json(items.filter((i) => i.productId)); // skip deleted products
});

// POST /api/wishlist  { productId }
export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) {
    res.status(400);
    throw new Error('productId is required');
  }
  try {
    const item = await Wishlist.create({ userId: req.user._id, productId });
    res.status(201).json(item);
  } catch (err) {
    if (err.code === 11000) return res.json({ message: 'Already in wishlist' });
    throw err;
  }
});

// DELETE /api/wishlist/:productId
export const removeFromWishlist = asyncHandler(async (req, res) => {
  await Wishlist.deleteOne({ userId: req.user._id, productId: req.params.productId });
  res.json({ message: 'Removed from wishlist' });
});

// GET /api/wishlist/history
export const getSearchHistory = asyncHandler(async (req, res) => {
  const history = await SearchHistory.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30);
  res.json(history);
});
