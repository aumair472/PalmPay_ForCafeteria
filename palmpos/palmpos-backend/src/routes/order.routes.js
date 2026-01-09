const express = require('express');
const router = express.Router();
const {
  getOrderByCode,
  getOrderById,
  createOrder,
  completeOrder,
  cancelOrder,
  getRecentOrders
} = require('../controllers/order.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes are protected
router.use(protect);

// Get recent orders for current teller
router.get('/recent', getRecentOrders);

// Get order by order code
router.get('/code/:orderCode', getOrderByCode);

// Get order by ID
router.get('/:orderId', getOrderById);

// Create new order
router.post('/', createOrder);

// Complete order
router.post('/:orderId/complete', completeOrder);

// Cancel order
router.post('/:orderId/cancel', cancelOrder);

module.exports = router;

