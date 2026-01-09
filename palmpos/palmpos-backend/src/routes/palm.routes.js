const express = require('express');
const router = express.Router();
const {
  palmVerifyAndPay,
  checkPalmServiceHealth,
  uploadMiddleware
} = require('../controllers/palm.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes are protected
router.use(protect);

// Palm service health check
router.get('/health', checkPalmServiceHealth);

// Unified palm verification and payment endpoint
// Used by both pre-order and new-order flows
router.post('/palm-verify', uploadMiddleware, palmVerifyAndPay);

module.exports = router;

