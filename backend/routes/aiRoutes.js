import { Router } from 'express';
import multer from 'multer';
import { imageSearch, recommendations, similarProducts } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// in-memory upload, 5MB cap, images only
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// Multer (and our fileFilter) reject bad uploads by calling next(err) with
// no status set, which the global error handler would otherwise treat as a
// 500. Surface these as 400s since they're client input errors, not server
// failures.
const uploadImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    res.status(400).json({
      message:
        err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5MB or smaller' : err.message || 'Invalid image upload',
    });
  });
};

router.post('/image-search', uploadImage, imageSearch);
router.get('/recommendations', protect, recommendations);
router.get('/similar/:productId', similarProducts);

export default router;
