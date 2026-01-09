import express from 'express';
import {
  createRequest,
  getSentRequests,
  getReceivedRequests,
  getPendingCount,
  acceptRequest,
  declineRequest,
  cancelRequest,
} from '../controllers/moneyRequestController.js';
import { verifyUserAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(verifyUserAuth);

router.post('/', createRequest);
router.get('/sent', getSentRequests);
router.get('/received', getReceivedRequests);
router.get('/pending-count', getPendingCount);
router.post('/:id/accept', acceptRequest);
router.post('/:id/decline', declineRequest);
router.post('/:id/cancel', cancelRequest);

export default router;

