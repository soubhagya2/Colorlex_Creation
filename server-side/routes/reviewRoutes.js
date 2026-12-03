import express from 'express';
import {
  getProductReviews,
  createProductReview,
  updateReview,
  deleteReview,
  getAdminReviews,
  adminCreateReview,
  adminDeleteReview
} from '../controllers/reviewController.js';
import { protect, optionalProtect, staffOrAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/admin', protect, staffOrAdmin, getAdminReviews);
router.post('/admin', protect, staffOrAdmin, adminCreateReview);
router.delete('/admin/:reviewId', protect, staffOrAdmin, adminDeleteReview);

router.get('/product/:productIdentifier', optionalProtect, getProductReviews);
router.post('/product/:productIdentifier', protect, createProductReview);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);

export default router;
