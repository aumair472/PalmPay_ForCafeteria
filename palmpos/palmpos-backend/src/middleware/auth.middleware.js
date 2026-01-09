const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

/**
 * Authentication Middleware for PalmPOS
 * 
 * Verifies JWT token from httpOnly cookie
 * Sets req.user and req.teller for downstream handlers
 */

const protect = async (req, res, next) => {
  try {
    // Get token from httpOnly cookie
    const token = req.cookies.palmpos_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized - no token provided'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized - user not found'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Check role for POS access
    if (user.role !== 'teller' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied - teller or admin role required'
      });
    }

    // Set user on request for downstream handlers
    req.user = user;
    req.teller = user; // Alias for backward compatibility
    next();
  } catch (error) {
    // Clear invalid cookie
    res.clearCookie('palmpos_token');
    return res.status(401).json({
      success: false,
      message: 'Not authorized - invalid token'
    });
  }
};

/**
 * Manager/Admin only middleware
 * Must be used after protect middleware
 */
const managerOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'manager')) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied - admin role required'
    });
  }
};

module.exports = { protect, managerOnly };
