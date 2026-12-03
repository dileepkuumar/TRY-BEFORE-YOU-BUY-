import User from '../models/User.js';
import Store from '../models/Store.js';
import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Reservation from '../models/Reservation.js';
import Wishlist from '../models/Wishlist.js';
import SearchHistory from '../models/SearchHistory.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/admin/users
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
});

// DELETE /api/admin/users/:id
// Cascades: deleting a store_owner also removes their store and its
// inventory (otherwise the store stays live and bookable forever with no
// owner able to manage it). Deleting a customer clears their personal data
// (wishlist, search history). Reservations are kept as a historical record
// for the store owner / admin views, same as when a product is removed.
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot delete your own admin account');
  }
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user.role === 'store_owner') {
    const store = await Store.findOne({ ownerId: user._id });
    if (store) {
      await Inventory.deleteMany({ storeId: store._id });
      await store.deleteOne();
    }
  } else if (user.role === 'customer') {
    await Promise.all([
      Wishlist.deleteMany({ userId: user._id }),
      SearchHistory.deleteMany({ userId: user._id }),
    ]);
  }

  await user.deleteOne();
  res.json({ message: 'User removed' });
});

// GET /api/admin/stores
export const listAllStores = asyncHandler(async (req, res) => {
  const stores = await Store.find().populate('ownerId', 'name email').sort({ createdAt: -1 });
  res.json(stores);
});

// DELETE /api/admin/stores/:id
// Cascades: removes the store's inventory rows too, otherwise they become
// orphaned rows pointing at a store that no longer exists.
export const deleteStore = asyncHandler(async (req, res) => {
  const store = await Store.findById(req.params.id);
  if (!store) {
    res.status(404);
    throw new Error('Store not found');
  }
  await Inventory.deleteMany({ storeId: store._id });
  await store.deleteOne();
  res.json({ message: 'Store and its inventory removed' });
});

// GET /api/admin/reservations
export const listAllReservations = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find()
    .populate('userId', 'name email')
    .populate('storeId', 'storeName area')
    .populate('productId', 'name brand')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(reservations);
});

// GET /api/admin/analytics
export const getAnalytics = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalStores,
    totalProducts,
    totalReservations,
    mostSearched,
    mostReserved,
    mostVisitedStores,
    topQueries,
  ] = await Promise.all([
    User.countDocuments(),
    Store.countDocuments(),
    Product.countDocuments(),
    Reservation.countDocuments(),
    Product.find().sort({ searchCount: -1 }).limit(10).select('name brand searchCount'),
    Product.find().sort({ reservedCount: -1 }).limit(10).select('name brand reservedCount'),
    Store.find().sort({ visitsCount: -1 }).limit(10).select('storeName area visitsCount'),
    SearchHistory.aggregate([
      { $group: { _id: { $toLower: '$query' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  res.json({
    totals: { totalUsers, totalStores, totalProducts, totalReservations },
    mostSearched,
    mostReserved,
    mostVisitedStores,
    topQueries,
  });
});
