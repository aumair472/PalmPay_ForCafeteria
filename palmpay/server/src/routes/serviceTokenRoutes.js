import express from 'express';
import {
  createServiceToken,
  listServiceTokens,
  getServiceToken,
  updateServiceToken,
  revokeServiceToken,
  regenerateServiceToken,
  deleteServiceToken,
} from '../controllers/serviceTokenController.js';
import { verifyUserAuth, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * SERVICE TOKEN MANAGEMENT ROUTES
 * All routes require admin authentication
 */

// List all service tokens
router.get('/', verifyUserAuth, verifyAdmin, listServiceTokens);

// Create a new service token
router.post('/', verifyUserAuth, verifyAdmin, createServiceToken);

// Get a specific service token
router.get('/:id', verifyUserAuth, verifyAdmin, getServiceToken);

// Update a service token
router.put('/:id', verifyUserAuth, verifyAdmin, updateServiceToken);

// Revoke a service token
router.post('/:id/revoke', verifyUserAuth, verifyAdmin, revokeServiceToken);

// Regenerate a service token (new token value)
router.post('/:id/regenerate', verifyUserAuth, verifyAdmin, regenerateServiceToken);

// Delete a service token permanently
router.delete('/:id', verifyUserAuth, verifyAdmin, deleteServiceToken);

export default router;

