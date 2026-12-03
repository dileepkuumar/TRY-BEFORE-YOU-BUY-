import { Router } from 'express';
import {
  searchProducts,
  featuredProducts,
  getProduct,
  productStores,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// optionalAuth: attach user if a valid token is present, otherwise continue
const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return protect(req, res, () => next());
  }
  next();
};

router.get('/', optionalAuth, searchProducts);
router.get('/featured', featuredProducts);
router.get('/:id', getProduct);
router.get('/:id/stores', productStores);

// Owner / admin management
router.post('/', protect, authorize('store_owner', 'admin'), createProduct);
router.put('/:id', protect, authorize('store_owner', 'admin'), updateProduct);
router.delete('/:id', protect, authorize('store_owner', 'admin'), deleteProduct);

export default router;
