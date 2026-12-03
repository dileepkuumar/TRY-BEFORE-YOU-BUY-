import { Router } from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  getSearchHistory,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', getWishlist);
router.post('/', addToWishlist);
router.get('/history', getSearchHistory);
router.delete('/:productId', removeFromWishlist);

export default router;
