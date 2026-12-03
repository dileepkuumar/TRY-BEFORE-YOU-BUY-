import Reservation from '../models/Reservation.js';
import Store from '../models/Store.js';
import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import { asyncHandler } from '../middleware/error.js';

// POST /api/reservations  (customer)
export const createReservation = asyncHandler(async (req, res) => {
  const { storeId, productId, size, color, date, time } = req.body;
  if (!storeId || !productId || !size || !date || !time) {
    res.status(400);
    throw new Error('storeId, productId, size, date and time are required');
  }
  const [store, product] = await Promise.all([Store.findById(storeId), Product.findById(productId)]);
  if (!store || !product) {
    res.status(404);
    throw new Error('Store or product not found');
  }
  // Validate stock exists for that store/product/size
  const stockRow = await Inventory.findOne({ storeId, productId, size, stock: { $gt: 0 } });
  if (!stockRow) {
    res.status(409);
    throw new Error('This size is not currently in stock at the selected store');
  }
  const reservation = await Reservation.create({
    userId: req.user._id, storeId, productId, size, color, date, time,
  });
  Product.updateOne({ _id: productId }, { $inc: { reservedCount: 1 } }).catch(() => {});
  res.status(201).json(reservation);
});

// GET /api/reservations/me  (customer)
export const myReservations = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ userId: req.user._id })
    .populate('storeId', 'storeName area address phone latitude longitude')
    .populate('productId', 'name brand price images')
    .sort({ createdAt: -1 });
  res.json(reservations);
});

// PATCH /api/reservations/:id/cancel  (customer cancels own)
export const cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation || reservation.userId.toString() !== req.user._id.toString()) {
    res.status(404);
    throw new Error('Reservation not found');
  }
  reservation.status = 'cancelled';
  await reservation.save();
  res.json(reservation);
});

// GET /api/reservations/store  (store_owner) - reservations at my store
export const storeReservations = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ ownerId: req.user._id });
  if (!store) return res.json([]);
  const reservations = await Reservation.find({ storeId: store._id })
    .populate('userId', 'name email phone')
    .populate('productId', 'name brand price images')
    .sort({ date: 1, time: 1 });
  res.json(reservations);
});

// PATCH /api/reservations/:id/status  (store_owner / admin)
export const updateReservationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error(`status must be one of ${allowed.join(', ')}`);
  }
  const reservation = await Reservation.findById(req.params.id).populate('storeId', 'ownerId');
  if (!reservation) {
    res.status(404);
    throw new Error('Reservation not found');
  }
  // Owners may only update reservations at their own store. storeId is
  // already populated with ownerId above, so we can check this in-memory
  // instead of issuing a second Store lookup.
  if (req.user.role === 'store_owner') {
    const ownsStore = reservation.storeId?.ownerId?.toString() === req.user._id.toString();
    if (!ownsStore) {
      res.status(403);
      throw new Error('Not your store reservation');
    }
  }
  reservation.status = status;
  await reservation.save();
  res.json(reservation);
});
