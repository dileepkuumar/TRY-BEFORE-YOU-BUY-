import { Router } from 'express';
import {
  createReservation,
  myReservations,
  cancelReservation,
  storeReservations,
  updateReservationStatus,
} from '../controllers/reservationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.post('/', protect, authorize('customer', 'admin'), createReservation);
router.get('/me', protect, myReservations);
router.patch('/:id/cancel', protect, cancelReservation);

router.get('/store', protect, authorize('store_owner', 'admin'), storeReservations);
router.patch('/:id/status', protect, authorize('store_owner', 'admin'), updateReservationStatus);

export default router;
