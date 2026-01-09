import express from 'express';
import { verifyUserAuth, verifyAdmin } from '../middleware/authMiddleware.js';
import {
  createOrder,
  getMyOrders,
  getOrderByCode,
  cancelOrder,
  updateOrder,
  getPendingOrdersCount,
  lookupOrder,
  completeOrder,
} from '../controllers/orderController.js';

const router = express.Router();

// Debug middleware for order routes
router.use((req, res, next) => {
  console.log(`[ORDER ROUTE] ${req.method} ${req.path}`);
  console.log('[ORDER ROUTE] Headers:', req.headers['content-type']);
  console.log('[ORDER ROUTE] Body:', req.body);
  next();
});

// User routes (require authentication)
router.post('/', verifyUserAuth, createOrder);
router.get('/my-orders', verifyUserAuth, getMyOrders);
router.get('/pending-count', verifyUserAuth, getPendingOrdersCount);
router.get('/code/:code', verifyUserAuth, getOrderByCode);
router.post('/:id/cancel', verifyUserAuth, cancelOrder);
router.put('/:id', verifyUserAuth, updateOrder);

// Teller/Admin routes (for future teller app)
router.get('/lookup/:code', verifyUserAuth, lookupOrder); // Teller looks up order
router.post('/complete/:code', verifyUserAuth, completeOrder); // Teller completes order after palm verification

export default router;

