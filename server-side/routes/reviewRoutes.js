import express from 'express';
import {
  getProductReviews,
  createProductReview,
  updateReview,
  deleteReview
} from '../controllers/reviewController.js';
import { protect, optionalProtect } from '../middleware/auth.js';

const router = express.Router();

router.get('/product/:productIdentifier', optionalProtect, getProductReviews);
router.post('/product/:productIdentifier', protect, createProductReview);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);

export default router;
