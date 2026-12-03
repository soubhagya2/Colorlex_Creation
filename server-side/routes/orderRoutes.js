import express from 'express';
import {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updateTrackingInfo,
  getOrderInvoice,
  trackOrder
} from '../controllers/orderController.js';
import { protect, optionalProtect, staffOrAdmin } from '../middleware/auth.js';

const router = express.Router();

router.post('/', optionalProtect, createOrder);
router.get('/track', trackOrder);
router.get('/my-orders', protect, getUserOrders);
router.get('/admin/all', protect, staffOrAdmin, getAllOrders);
router.get('/:id', getOrderById);
router.get('/:id/invoice', getOrderInvoice);
router.put('/:id/status', protect, staffOrAdmin, updateOrderStatus);
router.put('/:id/tracking', protect, staffOrAdmin, updateTrackingInfo);

export default router;
