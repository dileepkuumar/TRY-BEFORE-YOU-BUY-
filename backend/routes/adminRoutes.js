import { Router } from 'express';
import {
  listUsers,
  deleteUser,
  listAllStores,
  deleteStore,
  listAllReservations,
  getAnalytics,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/users', listUsers);
router.delete('/users/:id', deleteUser);
router.get('/stores', listAllStores);
router.delete('/stores/:id', deleteStore);
router.get('/reservations', listAllReservations);
router.get('/analytics', getAnalytics);

export default router;
