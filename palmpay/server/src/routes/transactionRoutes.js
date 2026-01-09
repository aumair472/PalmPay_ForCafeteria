import express from 'express';
import {
  getMyTransactions,
  getAllTransactions,
  getTransactionById,
  getTransactionStats,
} from '../controllers/transactionController.js';
import { verifyUserAuth, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Admin-only routes (specific paths before parameterized)
router.get('/stats/summary', verifyUserAuth, verifyAdmin, getTransactionStats);
router.get('/all', verifyUserAuth, verifyAdmin, getAllTransactions);

// User routes
router.get('/my', verifyUserAuth, getMyTransactions);
router.get('/:id', verifyUserAuth, getTransactionById);

export default router;

