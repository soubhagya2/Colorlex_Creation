import express from 'express';
import {
  createOrder,
  createRazorpayOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
  updateTrackingInfo,
  getOrderInvoice,
  trackOrder,
  deleteOrder
} from '../controllers/orderController.js';
import { protect, optionalProtect, staffOrAdmin } from '../middleware/auth.js';

const router = express.Router();

router.post('/', optionalProtect, createOrder);
router.post('/razorpay/create-order', optionalProtect, createRazorpayOrder);
router.get('/track', trackOrder);
router.get('/my-orders', protect, getUserOrders);
router.get('/admin/all', protect, staffOrAdmin, getAllOrders);
router.get('/:id', getOrderById);
router.get('/:id/invoice', getOrderInvoice);
router.put('/:id/status', protect, staffOrAdmin, updateOrderStatus);
router.put('/:id/payment-status', protect, staffOrAdmin, updatePaymentStatus);
router.put('/:id/tracking', protect, staffOrAdmin, updateTrackingInfo);
router.delete('/:id', protect, staffOrAdmin, deleteOrder);

export default router;
