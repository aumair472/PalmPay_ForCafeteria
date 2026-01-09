const express = require('express');
const router = express.Router();
const {
  getTransactionById,
  getTransactionsByOrder,
  getTodayTransactions,
  getTransactionSummary
} = require('../controllers/transaction.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes are protected
router.use(protect);

// Get today's transactions
router.get('/today', getTodayTransactions);

// Get transaction summary
router.get('/summary', getTransactionSummary);

// Get transactions by order
router.get('/order/:orderId', getTransactionsByOrder);

// Get transaction by ID
router.get('/:transactionId', getTransactionById);

module.exports = router;

