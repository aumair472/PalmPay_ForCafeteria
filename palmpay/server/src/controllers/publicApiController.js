import Food from '../models/Food.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import TellerSession from '../models/TellerSession.js';
import bcrypt from 'bcrypt';

/**
 * PUBLIC API CONTROLLER
 * These endpoints are accessible without authentication for external integrations.
 * Intended for use by: Teller/POS systems, kiosk apps, third-party integrations
 */

/**
 * Get all available food items
 * @route GET /api/public/foods
 * @query {string} category - Optional filter by category
 * @query {boolean} includeUnavailable - Optional, if true returns all items including unavailable
 * @returns {Object} { success: true, count: number, foods: Array }
 */
export const getPublicFoods = async (req, res) => {
  try {
    const { category, includeUnavailable } = req.query;
    
    // Build filter
    const filter = {};
    
    // By default, only return available items
    // Also include items where 'available' is not set (treat as available)
    if (includeUnavailable !== 'true') {
      filter.$or = [
        { available: true },
        { available: { $exists: false } }
      ];
    }
    
    // Filter by category if provided
    if (category) {
      filter.category = category;
    }
    
    const foods = await Food.find(filter)
      .select('_id name description price category image available createdAt updatedAt')
      .sort({ category: 1, name: 1 });
    
    res.json({
      success: true,
      count: foods.length,
      foods: foods.map(food => ({
        id: food._id,
        name: food.name,
        description: food.description || '',
        price: food.price,
        category: food.category || 'Other',
        image: food.image ? `${req.protocol}://${req.get('host')}/${food.image}` : null,
        available: food.available,
        createdAt: food.createdAt,
        updatedAt: food.updatedAt,
      })),
    });
  } catch (err) {
    console.error('getPublicFoods error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch food items',
      message: err.message,
    });
  }
};

/**
 * Get a single food item by ID
 * @route GET /api/public/foods/:id
 * @param {string} id - Food item ID
 * @returns {Object} { success: true, food: Object }
 */
export const getPublicFoodById = async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);
    
    if (!food) {
      return res.status(404).json({
        success: false,
        error: 'Food item not found',
      });
    }
    
    res.json({
      success: true,
      food: {
        id: food._id,
        name: food.name,
        description: food.description || '',
        price: food.price,
        category: food.category || 'Other',
        image: food.image ? `${req.protocol}://${req.get('host')}/${food.image}` : null,
        available: food.available,
        createdAt: food.createdAt,
        updatedAt: food.updatedAt,
      },
    });
  } catch (err) {
    console.error('getPublicFoodById error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch food item',
      message: err.message,
    });
  }
};

/**
 * Get all food categories
 * @route GET /api/public/categories
 * @returns {Object} { success: true, categories: Array<string> }
 */
export const getPublicCategories = async (req, res) => {
  try {
    // Get categories from foods that are available (or don't have available field set)
    const categories = await Food.distinct('category', {
      $or: [
        { available: true },
        { available: { $exists: false } }
      ]
    });
    
    res.json({
      success: true,
      count: categories.filter(Boolean).length,
      categories: categories.filter(Boolean).sort(),
    });
  } catch (err) {
    console.error('getPublicCategories error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories',
      message: err.message,
    });
  }
};

/**
 * Lookup an order by its code (for teller/POS verification)
 * @route GET /api/public/orders/lookup/:code
 * @param {string} code - Order code (e.g., "PALM-RIVER-BLUE-7429")
 * @returns {Object} { success: true, order: Object }
 */
export const lookupOrderByCode = async (req, res) => {
  try {
    const { code } = req.params;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Order code is required',
      });
    }
    
    const order = await Order.findOne({ orderCode: code.toUpperCase() })
      .populate('userId', 'name email');
    
    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }
    
    // Check if order is expired
    const isExpired = order.status === 'pending' && new Date() > order.expiresAt;
    
    res.json({
      success: true,
      order: {
        id: order._id,
        orderCode: order.orderCode,
        customer: {
          id: order.userId._id,
          name: order.userId.name,
          email: order.userId.email,
        },
        items: order.items.map(item => ({
          foodId: item.foodId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
        })),
        totalAmount: order.totalAmount,
        status: isExpired ? 'expired' : order.status,
        createdAt: order.createdAt,
        expiresAt: order.expiresAt,
        completedAt: order.completedAt,
        canCheckout: order.status === 'pending' && !isExpired,
      },
    });
  } catch (err) {
    console.error('lookupOrderByCode error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to lookup order',
      message: err.message,
    });
  }
};

/**
 * Complete an order (mark as paid) - for teller/POS after palm verification
 * This function:
 * 1. Validates the order exists and is pending
 * 2. Checks if user has sufficient balance
 * 3. Deducts amount from user's wallet
 * 4. Creates a transaction record
 * 5. Marks the order as completed
 * 
 * @route POST /api/public/orders/:code/complete
 * @param {string} code - Order code
 * @body {string} tellerId - ID of the teller completing the order (optional)
 * @body {boolean} palmVerified - Whether palm scan was verified (optional, for logging)
 * @returns {Object} { success: true, message: string, order: Object, transaction: Object }
 */
export const completeOrder = async (req, res) => {
  try {
    const { code } = req.params;
    const { tellerId, palmVerified } = req.body;
    
    // Find the order
    const order = await Order.findOne({ orderCode: code.toUpperCase() });
    
    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }
    
    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: `Order cannot be completed. Current status: ${order.status}`,
      });
    }
    
    // Check if expired
    if (new Date() > order.expiresAt) {
      order.status = 'expired';
      await order.save();
      return res.status(400).json({
        success: false,
        error: 'Order has expired',
      });
    }
    
    // Get the user and check balance
    const user = await User.findById(order.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }
    
    // Check if user has sufficient balance
    if (user.walletBalance < order.totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance',
        details: {
          required: order.totalAmount,
          available: user.walletBalance,
          shortfall: order.totalAmount - user.walletBalance,
        },
      });
    }
    
    // Deduct amount from user's wallet
    user.walletBalance -= order.totalAmount;
    await user.save();
    
    // Create transaction record
    const transaction = await Transaction.create({
      userId: order.userId,
      orderId: order._id,
      orderCode: order.orderCode,
      items: order.items.map(item => ({
        foodId: item.foodId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      })),
      amount: order.totalAmount,
      type: 'purchase',
      processedBy: tellerId || null,
      timestamp: new Date(),
    });
    
    // Mark order as completed
    order.status = 'completed';
    order.completedAt = new Date();
    if (tellerId) {
      order.completedBy = tellerId;
    }
    await order.save();
    
    res.json({
      success: true,
      message: 'Order completed successfully',
      order: {
        id: order._id,
        orderCode: order.orderCode,
        customer: {
          id: user._id,
          name: user.name,
          email: user.email,
          newBalance: user.walletBalance,
        },
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
        completedAt: order.completedAt,
        processedBy: tellerId || null,
      },
      transaction: {
        id: transaction._id,
        amount: transaction.amount,
        type: transaction.type,
        timestamp: transaction.timestamp,
      },
    });
  } catch (err) {
    console.error('completeOrder error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to complete order',
      message: err.message,
    });
  }
};

/**
 * ============================================
 * DIRECT TRANSACTION ENDPOINT
 * ============================================
 */

/**
 * Create Direct Transaction - For real-time sales at the counter
 * Customer orders at the counter, teller enters items, verifies palm, and completes in one step.
 * 
 * @route POST /api/public/transactions/direct
 * @body {string} customerEmail - Customer's email to identify them
 * @body {array} items - Array of { foodId, quantity }
 * @body {string} tellerId - Optional teller identifier
 * @returns {Object} { success: true, transaction: Object }
 */
export const createDirectTransaction = async (req, res) => {
  try {
    const { customerEmail, items, tellerId } = req.body;

    // Validate input
    if (!customerEmail) {
      return res.status(400).json({
        success: false,
        error: 'Customer email is required',
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Items array is required and must not be empty',
      });
    }

    // Find customer by email
    const customer = await User.findOne({ email: customerEmail.toLowerCase().trim() });
    if (!customer) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    // Build order items and calculate total
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const { foodId, quantity } = item;

      if (!foodId || !quantity || quantity < 1) {
        return res.status(400).json({
          success: false,
          error: 'Each item must have foodId and quantity >= 1',
        });
      }

      const food = await Food.findById(foodId);
      if (!food) {
        return res.status(404).json({
          success: false,
          error: `Food item not found: ${foodId}`,
        });
      }

      if (food.available === false) {
        return res.status(400).json({
          success: false,
          error: `${food.name} is currently unavailable`,
        });
      }

      orderItems.push({
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity,
      });

      totalAmount += food.price * quantity;
    }

    // Check if customer has sufficient balance
    if (customer.walletBalance < totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance',
        details: {
          required: totalAmount,
          available: customer.walletBalance,
          shortfall: totalAmount - customer.walletBalance,
        },
      });
    }

    // Deduct amount from customer's wallet
    customer.walletBalance -= totalAmount;
    await customer.save();

    // Create transaction record
    const transaction = await Transaction.create({
      userId: customer._id,
      items: orderItems,
      amount: totalAmount,
      type: 'purchase',
      processedBy: tellerId || null,
      timestamp: new Date(),
    });

    res.json({
      success: true,
      message: 'Transaction completed successfully',
      transaction: {
        id: transaction._id,
        customer: {
          id: customer._id,
          name: customer.name,
          email: customer.email,
          newBalance: customer.walletBalance,
        },
        items: orderItems.map(item => ({
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
        })),
        totalAmount,
        type: 'purchase',
        processedBy: tellerId || null,
        timestamp: transaction.timestamp,
      },
    });
  } catch (err) {
    console.error('createDirectTransaction error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Transaction failed',
      message: err.message,
    });
  }
};

/**
 * ============================================
 * TELLER AUTHENTICATION ENDPOINTS
 * ============================================
 */

/**
 * Teller Login - Authenticate a teller/cashier
 * Only users with role 'teller' or 'admin' can login
 * 
 * @route POST /api/public/auth/teller/login
 * @body {string} email - Teller's email
 * @body {string} password - Teller's password
 * @body {string} deviceInfo - Optional device information
 * @returns {Object} { success: true, session: Object, teller: Object }
 */
export const tellerLogin = async (req, res) => {
  try {
    const { email, password, deviceInfo } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required',
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
      });
    }

    // Check if user has teller or admin role
    if (!['teller', 'admin'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Only tellers and admins can access this system.',
      });
    }

    // Check if account is active
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        error: 'Account is deactivated. Contact administrator.',
      });
    }

    // Generate session token
    const sessionToken = TellerSession.generateSessionToken();
    const tokenHash = TellerSession.hashToken(sessionToken);

    // Session expires in 8 hours (typical work shift)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 8);

    // Create session
    const session = await TellerSession.create({
      userId: user._id,
      sessionToken,
      tokenHash,
      deviceInfo: deviceInfo || '',
      ipAddress: req.ip || req.connection?.remoteAddress || '',
      expiresAt,
    });

    res.json({
      success: true,
      message: 'Login successful',
      session: {
        token: sessionToken, // Only returned once!
        expiresAt: session.expiresAt,
      },
      teller: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('tellerLogin error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Login failed',
      message: err.message,
    });
  }
};

/**
 * Validate Teller Session - Check if a session token is valid
 * 
 * @route POST /api/public/auth/teller/validate
 * @body {string} sessionToken - The teller's session token
 * @returns {Object} { success: true, valid: boolean, teller: Object }
 */
export const tellerValidateSession = async (req, res) => {
  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      return res.status(400).json({
        success: false,
        error: 'Session token is required',
      });
    }

    // Find session by token hash
    const tokenHash = TellerSession.hashToken(sessionToken);
    const session = await TellerSession.findOne({ tokenHash }).populate(
      'userId',
      'name email role isActive'
    );

    if (!session) {
      return res.status(401).json({
        success: false,
        valid: false,
        error: 'Invalid session',
      });
    }

    // Check if session is valid
    if (!session.isValid()) {
      return res.status(401).json({
        success: false,
        valid: false,
        error: session.loggedOutAt ? 'Session logged out' : 'Session expired',
      });
    }

    // Check if user account is still active
    if (session.userId.isActive === false) {
      return res.status(403).json({
        success: false,
        valid: false,
        error: 'Account is deactivated',
      });
    }

    // Update last activity
    session.updateActivity().catch((err) => {
      console.error('Failed to update session activity:', err.message);
    });

    res.json({
      success: true,
      valid: true,
      teller: {
        id: session.userId._id,
        name: session.userId.name,
        email: session.userId.email,
        role: session.userId.role,
      },
      session: {
        expiresAt: session.expiresAt,
        lastActivityAt: session.lastActivityAt,
      },
    });
  } catch (err) {
    console.error('tellerValidateSession error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Validation failed',
      message: err.message,
    });
  }
};

/**
 * Teller Logout - End a teller session
 * 
 * @route POST /api/public/auth/teller/logout
 * @body {string} sessionToken - The teller's session token
 * @returns {Object} { success: true, message: string }
 */
export const tellerLogout = async (req, res) => {
  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      return res.status(400).json({
        success: false,
        error: 'Session token is required',
      });
    }

    // Find and invalidate session
    const tokenHash = TellerSession.hashToken(sessionToken);
    const session = await TellerSession.findOne({ tokenHash });

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found',
      });
    }

    if (session.loggedOutAt) {
      return res.json({
        success: true,
        message: 'Session already logged out',
      });
    }

    session.isActive = false;
    session.loggedOutAt = new Date();
    await session.save();

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    console.error('tellerLogout error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Logout failed',
      message: err.message,
    });
  }
};

/**
 * Get Teller Profile - Get the current teller's profile
 * 
 * @route POST /api/public/auth/teller/profile
 * @body {string} sessionToken - The teller's session token
 * @returns {Object} { success: true, teller: Object }
 */
export const tellerGetProfile = async (req, res) => {
  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      return res.status(400).json({
        success: false,
        error: 'Session token is required',
      });
    }

    // Find session
    const tokenHash = TellerSession.hashToken(sessionToken);
    const session = await TellerSession.findOne({ tokenHash }).populate(
      'userId',
      'name email role profilePicture isActive createdAt'
    );

    if (!session || !session.isValid()) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired session',
      });
    }

    const user = session.userId;

    res.json({
      success: true,
      teller: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture || null,
        memberSince: user.createdAt,
      },
      session: {
        expiresAt: session.expiresAt,
        lastActivityAt: session.lastActivityAt,
        createdAt: session.createdAt,
      },
    });
  } catch (err) {
    console.error('tellerGetProfile error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to get profile',
      message: err.message,
    });
  }
};

/**
 * Get API information and available endpoints
 * @route GET /api/public
 * @returns {Object} API documentation
 */
export const getApiInfo = async (req, res) => {
  res.json({
    success: true,
    api: 'PalmPay Public API',
    version: '1.0.0',
    description: 'Public API for external integrations (Teller/POS systems, kiosks)',
    baseUrl: `${req.protocol}://${req.get('host')}/api/public`,
    
    authentication: {
      type: 'Bearer Token',
      header: 'Authorization: Bearer <service_token>',
      howToGetToken: 'Admin creates token via PalmPay Admin Panel > API Tokens',
      tokenFormat: 'ppt_xxxxxxxxx (PalmPay Token)',
      note: 'All endpoints except this documentation require authentication',
    },

    permissions: {
      'read:foods': 'Access to GET /foods and GET /foods/:id',
      'read:categories': 'Access to GET /categories',
      'read:orders': 'Access to GET /orders/lookup/:code',
      'write:orders': 'Access to POST /orders/:code/complete and POST /transactions/direct',
      'auth:teller': 'Access to all /auth/teller/* endpoints',
    },

    endpoints: {
      documentation: {
        'GET /api/public': {
          description: 'This documentation (no auth required)',
          permission: 'none',
        },
      },

      foods: {
        'GET /api/public/foods': {
          description: 'Get all available food items',
          permission: 'read:foods',
          queryParams: {
            category: 'Filter by category name (optional)',
            includeUnavailable: 'Include unavailable items, default: false (optional)',
          },
          response: {
            success: true,
            count: 5,
            foods: [
              {
                id: 'string',
                name: 'string',
                description: 'string',
                price: 'number',
                category: 'string',
                image: 'string (URL) or null',
                available: 'boolean',
                createdAt: 'ISO date string',
                updatedAt: 'ISO date string',
              },
            ],
          },
        },
        'GET /api/public/foods/:id': {
          description: 'Get a specific food item by ID',
          permission: 'read:foods',
          params: { id: 'Food item ID' },
          response: {
            success: true,
            food: { '...': 'same as foods array item' },
          },
        },
        'GET /api/public/categories': {
          description: 'Get all food categories',
          permission: 'read:categories',
          response: {
            success: true,
            count: 5,
            categories: ['Beverages', 'Snacks', '...'],
          },
        },
      },

      orders: {
        'GET /api/public/orders/lookup/:code': {
          description: 'Look up a pre-booked order by its unique code',
          permission: 'read:orders',
          params: { code: 'Order code (e.g., PALM-RIVER-BLUE-7429)' },
          response: {
            success: true,
            order: {
              id: 'string',
              orderCode: 'string',
              customer: { id: 'string', name: 'string', email: 'string' },
              items: [{ foodId: 'string', name: 'string', price: 'number', quantity: 'number', subtotal: 'number' }],
              totalAmount: 'number',
              status: 'pending | completed | cancelled | expired',
              createdAt: 'ISO date string',
              expiresAt: 'ISO date string',
              completedAt: 'ISO date string or null',
              canCheckout: 'boolean',
            },
          },
        },
        'POST /api/public/orders/:code/complete': {
          description: 'Complete a pre-booked order (deducts wallet, creates transaction)',
          permission: 'write:orders',
          params: { code: 'Order code' },
          requestBody: {
            tellerId: 'Teller identifier (optional)',
            palmVerified: 'boolean (optional, for logging)',
          },
          response: {
            success: true,
            message: 'Order completed successfully',
            order: {
              id: 'string',
              orderCode: 'string',
              customer: { id: 'string', name: 'string', email: 'string', newBalance: 'number' },
              items: '...',
              totalAmount: 'number',
              status: 'completed',
              completedAt: 'ISO date string',
              processedBy: 'string or null',
            },
            transaction: { id: 'string', amount: 'number', type: 'purchase', timestamp: 'ISO date string' },
          },
          errors: {
            'Order not found': 404,
            'Insufficient balance': '400 with details: { required, available, shortfall }',
            'Order has expired': 400,
            'Order already completed': 400,
          },
        },
      },

      transactions: {
        'POST /api/public/transactions/direct': {
          description: 'Create direct transaction (real-time sale at counter without pre-order)',
          permission: 'write:orders',
          requestBody: {
            customerEmail: 'Customer email address (required)',
            items: [{ foodId: 'string (required)', quantity: 'number >= 1 (required)' }],
            tellerId: 'Teller identifier (optional)',
          },
          response: {
            success: true,
            message: 'Transaction completed successfully',
            transaction: {
              id: 'string',
              customer: { id: 'string', name: 'string', email: 'string', newBalance: 'number' },
              items: [{ name: 'string', price: 'number', quantity: 'number', subtotal: 'number' }],
              totalAmount: 'number',
              type: 'purchase',
              processedBy: 'string or null',
              timestamp: 'ISO date string',
            },
          },
          errors: {
            'Customer not found': 404,
            'Insufficient balance': '400 with details: { required, available, shortfall }',
            'Food item not found': 404,
            'Food unavailable': 400,
          },
        },
      },

      tellerAuth: {
        'POST /api/public/auth/teller/login': {
          description: 'Authenticate a teller/cashier (only teller or admin role allowed)',
          permission: 'auth:teller',
          requestBody: {
            email: 'Teller email (required)',
            password: 'Teller password (required)',
            deviceInfo: 'Device information (optional)',
          },
          response: {
            success: true,
            message: 'Login successful',
            session: { token: 'tss_xxxxx (save this!)', expiresAt: 'ISO date string' },
            teller: { id: 'string', name: 'string', email: 'string', role: 'teller | admin' },
          },
          errors: {
            'Invalid credentials': 401,
            'Access denied (not teller/admin)': 403,
            'Account deactivated': 403,
          },
        },
        'POST /api/public/auth/teller/validate': {
          description: 'Validate a teller session token',
          permission: 'auth:teller',
          requestBody: { sessionToken: 'tss_xxxxx (required)' },
          response: {
            success: true,
            valid: true,
            teller: { id: 'string', name: 'string', email: 'string', role: 'string' },
            session: { expiresAt: 'ISO date string', lastActivityAt: 'ISO date string' },
          },
          errors: {
            'Invalid session': 401,
            'Session expired': 401,
            'Account deactivated': 403,
          },
        },
        'POST /api/public/auth/teller/logout': {
          description: 'End a teller session (logout)',
          permission: 'auth:teller',
          requestBody: { sessionToken: 'tss_xxxxx (required)' },
          response: { success: true, message: 'Logged out successfully' },
        },
        'POST /api/public/auth/teller/profile': {
          description: 'Get the current teller profile',
          permission: 'auth:teller',
          requestBody: { sessionToken: 'tss_xxxxx (required)' },
          response: {
            success: true,
            teller: {
              id: 'string',
              name: 'string',
              email: 'string',
              role: 'string',
              profilePicture: 'string or null',
              memberSince: 'ISO date string',
            },
            session: { expiresAt: 'ISO date string', lastActivityAt: 'ISO date string', createdAt: 'ISO date string' },
          },
        },
      },
    },

    tokenTypes: {
      'ppt_xxxxx': 'Service Token - API authentication (your app → PalmPay)',
      'tss_xxxxx': 'Teller Session Token - Teller login session (expires in 8 hours)',
    },

    errorFormat: {
      success: false,
      error: 'Error description',
      message: 'Detailed message (development)',
      details: 'Additional info for specific errors (e.g., balance shortfall)',
    },

    httpStatusCodes: {
      200: 'Success',
      400: 'Bad Request - Invalid input',
      401: 'Unauthorized - Invalid/missing token',
      403: 'Forbidden - Missing permission or access denied',
      404: 'Not Found - Resource does not exist',
      500: 'Server Error - Something went wrong',
    },

    typicalFlows: {
      preBookedOrder: [
        '1. Customer books order in PalmPay app → Gets code',
        '2. Customer tells teller the code',
        '3. Teller calls GET /orders/lookup/:code → Shows order',
        '4. Customer scans palm',
        '5. Teller calls POST /orders/:code/complete → Done',
      ],
      directSale: [
        '1. Customer orders at counter',
        '2. Teller enters items, looks up customer by email',
        '3. Customer scans palm',
        '4. Teller calls POST /transactions/direct → Done in one step',
      ],
    },
  });
};

