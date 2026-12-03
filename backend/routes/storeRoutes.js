import { Router } from 'express';
import {
  listStores,
  getStore,
  getMyStore,
  createMyStore,
  updateMyStore,
  getMyInventory,
  upsertInventory,
  deleteInventory,
} from '../controllers/storeController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// Owner-scoped routes (declare before '/:id' so they aren't captured as ids)
router.get('/owner/me', protect, authorize('store_owner', 'admin'), getMyStore);
router.post('/owner', protect, authorize('store_owner', 'admin'), createMyStore);
router.put('/owner', protect, authorize('store_owner', 'admin'), updateMyStore);
router.get('/owner/inventory', protect, authorize('store_owner', 'admin'), getMyInventory);
router.post('/owner/inventory', protect, authorize('store_owner', 'admin'), upsertInventory);
router.delete('/owner/inventory/:id', protect, authorize('store_owner', 'admin'), deleteInventory);

// Public
router.get('/', listStores);
router.get('/:id', getStore);

export default router;
