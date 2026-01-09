import express from 'express';
import {
  getBalance,
  topUp,
  pay,
  palmUploadMiddleware,
} from '../controllers/walletController.js';
import { verifyUserAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/balance', verifyUserAuth, getBalance);
router.post('/topup', verifyUserAuth, topUp);
router.post('/pay', verifyUserAuth, palmUploadMiddleware, pay);

export default router;

