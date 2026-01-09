import express from 'express';
import {
  getPublicFoods,
  getPublicFoodById,
  getPublicCategories,
  lookupOrderByCode,
  completeOrder,
  createDirectTransaction,
  getApiInfo,
  tellerLogin,
  tellerValidateSession,
  tellerLogout,
  tellerGetProfile,
} from '../controllers/publicApiController.js';
import {
  verifyServiceToken,
  requirePermission,
} from '../middleware/serviceAuthMiddleware.js';

const router = express.Router();

/**
 * PUBLIC API ROUTES
 * Requires service token authentication - for external system integrations
 * 
 * To use these endpoints:
 * 1. Admin creates a service token via POST /api/admin/service-tokens
 * 2. External system stores the token securely
 * 3. External system includes token in requests: Authorization: Bearer ppt_xxxxx
 */

// API documentation (no auth required)
router.get('/', getApiInfo);

// All other routes require service token authentication
router.use(verifyServiceToken);

// Food endpoints
router.get('/foods', requirePermission('read:foods'), getPublicFoods);
router.get('/foods/:id', requirePermission('read:foods'), getPublicFoodById);
router.get('/categories', requirePermission('read:categories'), getPublicCategories);

// Order endpoints (for teller/POS systems)
router.get('/orders/lookup/:code', requirePermission('read:orders'), lookupOrderByCode);
router.post('/orders/:code/complete', requirePermission('write:orders'), completeOrder);

// Direct transaction endpoint (real-time sales at counter)
router.post('/transactions/direct', requirePermission('write:orders'), createDirectTransaction);

// Teller authentication endpoints
router.post('/auth/teller/login', requirePermission('auth:teller'), tellerLogin);
router.post('/auth/teller/validate', requirePermission('auth:teller'), tellerValidateSession);
router.post('/auth/teller/logout', requirePermission('auth:teller'), tellerLogout);
router.post('/auth/teller/profile', requirePermission('auth:teller'), tellerGetProfile);

export default router;

