import ServiceToken from '../models/ServiceToken.js';

/**
 * SERVICE TOKEN AUTHENTICATION MIDDLEWARE
 * Validates service tokens for public API access
 */

/**
 * Verify service token from Authorization header
 * Token should be sent as: Authorization: Bearer ppt_xxxxx
 */
export const verifyServiceToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Missing or invalid Authorization header. Use: Bearer <token>',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token || !token.startsWith('ppt_')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid token format',
      });
    }

    // Find token by hash for security
    const tokenHash = ServiceToken.hashToken(token);
    const serviceToken = await ServiceToken.findOne({ tokenHash });

    if (!serviceToken) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid or expired token',
      });
    }

    // Check if token is valid
    if (!serviceToken.isValid()) {
      let reason = 'Token is invalid';
      if (serviceToken.revokedAt) reason = 'Token has been revoked';
      else if (!serviceToken.isActive) reason = 'Token is inactive';
      else if (serviceToken.expiresAt && new Date() > serviceToken.expiresAt) reason = 'Token has expired';

      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: reason,
      });
    }

    // Attach service token info to request
    req.serviceToken = {
      id: serviceToken._id,
      name: serviceToken.name,
      permissions: serviceToken.permissions,
    };

    // Record usage (non-blocking)
    serviceToken.recordUsage().catch((err) => {
      console.error('Failed to record token usage:', err.message);
    });

    next();
  } catch (err) {
    console.error('verifyServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Authentication error',
      message: err.message,
    });
  }
};

/**
 * Check if the service token has a specific permission
 * Usage: requirePermission('read:foods')
 */
export const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.serviceToken) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Service token required',
      });
    }

    if (!req.serviceToken.permissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: `Missing required permission: ${permission}`,
      });
    }

    next();
  };
};

/**
 * Optional service token verification (doesn't fail if no token)
 * Useful for endpoints that work both with and without auth
 */
export const optionalServiceToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];

    if (!token || !token.startsWith('ppt_')) {
      return next();
    }

    const tokenHash = ServiceToken.hashToken(token);
    const serviceToken = await ServiceToken.findOne({ tokenHash });

    if (serviceToken && serviceToken.isValid()) {
      req.serviceToken = {
        id: serviceToken._id,
        name: serviceToken.name,
        permissions: serviceToken.permissions,
      };

      serviceToken.recordUsage().catch((err) => {
        console.error('Failed to record token usage:', err.message);
      });
    }

    next();
  } catch (err) {
    console.error('optionalServiceToken error:', err.message);
    next();
  }
};

