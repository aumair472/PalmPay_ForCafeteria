const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

/**
 * PalmPOS Authentication Controller
 * 
 * Uses cookie-based JWT authentication:
 * - JWT stored in httpOnly cookie (secure against XSS)
 * - 8-hour expiry (matches typical work shift)
 * - sameSite: 'lax' for CSRF protection
 */

// Cookie options
const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 8 * 60 * 60 * 1000, // 8 hours
  path: '/'
});

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });
};

/**
 * @desc    Login teller
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, employeeId, password } = req.body;

    // Validate input
    if ((!email && !employeeId) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email (or employeeId) and password'
      });
    }

    // Find user by email or employeeId
    let user;
    if (email) {
      user = await User.findOne({ email: email.toLowerCase() });
    } else if (employeeId) {
      const emailPattern = new RegExp(`^${employeeId}@`, 'i');
      user = await User.findOne({ email: emailPattern });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Check role (teller or admin required for POS)
    if (user.role !== 'teller' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Teller or admin role required for PalmPOS'
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token and set cookie
    const token = generateToken(user._id);
    res.cookie('palmpos_token', token, getCookieOptions());

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        teller: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          employeeId: user.employeeId,
          isActive: user.isActive
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging in',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Get current teller profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        teller: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          employeeId: user.employeeId,
          isActive: user.isActive,
          walletBalance: user.walletBalance
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Logout teller (clear cookie)
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res) => {
  res.clearCookie('palmpos_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  });

  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

/**
 * @desc    Register new teller (for initial setup)
 * @route   POST /api/auth/register
 * @access  Public (deprecated - use PalmPay admin)
 */
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'teller'
    });

    const token = generateToken(user._id);
    res.cookie('palmpos_token', token, getCookieOptions());

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        teller: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          employeeId: user.employeeId,
          isActive: user.isActive
        }
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error registering user',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Refresh token (extend session)
 * @route   POST /api/auth/refresh
 * @access  Private
 */
const refreshToken = async (req, res) => {
  try {
    const token = generateToken(req.user._id);
    res.cookie('palmpos_token', token, getCookieOptions());

    res.json({
      success: true,
      message: 'Token refreshed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error refreshing token',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  login,
  logout,
  getMe,
  register,
  refreshToken
};
