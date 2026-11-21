const express = require('express');
const {
  createOrder,
  getMyOrders,
  trackOrder,
  getOrders,
  updateOrderStatus,
  resendInvoice,
} = require('../controllers/orderController');
const { adminOnly, optionalAuth, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', optionalAuth, createOrder);
router.get('/my', protect, getMyOrders);
router.get('/track/:orderNumber', trackOrder);
router.get('/', protect, adminOnly, getOrders);
router.patch('/:id/status', protect, adminOnly, updateOrderStatus);
router.post('/:id/resend-invoice', protect, adminOnly, resendInvoice);

module.exports = router;
