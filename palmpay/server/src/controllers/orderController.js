import Order from '../models/Order.js';
import Food from '../models/Food.js';

/**
 * Generate a unique, memorable order code
 * Format: PP-XXXX (e.g., PP-7K3M, PP-9B2N)
 * Uses characters that are easy to distinguish (no 0/O, 1/I/L confusion)
 */
const generateOrderCode = async () => {
  // Characters that are easy to read and distinguish
  const chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const codeLength = 4;
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    let code = 'PP-';
    for (let i = 0; i < codeLength; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    // Check if code already exists
    const existing = await Order.findOne({ orderCode: code });
    if (!existing) {
      return code;
    }
    attempts++;
  }

  // Fallback: use timestamp-based code if random fails
  const timestamp = Date.now().toString(36).toUpperCase();
  return `PP-${timestamp.slice(-4)}`;
};

/**
 * Create a new order (book items)
 */
export const createOrder = async (req, res) => {
  console.log('=== CREATE ORDER START ===');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  console.log('User:', req.user?._id);
  
  try {
    const { items } = req.body;
    const userId = req.user._id;

    console.log('Step 1: Checking items array');
    console.log('Items received:', items);
    console.log('Is array:', Array.isArray(items));
    console.log('Length:', items?.length);

    if (!items || !Array.isArray(items) || items.length === 0) {
      console.log('ERROR: Items validation failed');
      return res.status(400).json({ message: 'Order must contain at least one item' });
    }

    // Validate and calculate total
    let totalAmount = 0;
    const orderItems = [];

    console.log('Step 2: Processing items');
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const { foodId, quantity } = item;
      console.log(`Processing item ${i + 1}:`, { foodId, quantity });

      if (!foodId || !quantity || quantity < 1) {
        console.log('ERROR: Invalid item data', { foodId, quantity });
        return res.status(400).json({ message: 'Invalid item in order' });
      }

      // Fetch food details
      console.log(`Fetching food with ID: ${foodId}`);
      const food = await Food.findById(foodId);
      console.log('Food found:', food ? food.name : 'NOT FOUND');
      
      if (!food) {
        console.log('ERROR: Food not found');
        return res.status(404).json({ message: `Food item not found: ${foodId}` });
      }

      // Check availability (default to true for items without the field)
      console.log(`Food availability: ${food.available}`);
      if (food.available === false) {
        console.log('ERROR: Food unavailable');
        return res.status(400).json({ message: `${food.name} is currently unavailable` });
      }

      orderItems.push({
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity,
      });

      totalAmount += food.price * quantity;
      console.log(`Item added. Running total: ${totalAmount}`);
    }

    // Generate unique order code
    console.log('Step 3: Generating order code');
    const orderCode = await generateOrderCode();
    console.log('Generated code:', orderCode);

    // Create the order
    console.log('Step 4: Creating order in database');
    console.log('Order data:', { orderCode, userId, items: orderItems, totalAmount, status: 'pending' });
    
    const order = await Order.create({
      orderCode,
      userId,
      items: orderItems,
      totalAmount,
      status: 'pending',
    });
    console.log('Order created with ID:', order._id);

    // Populate user info for response
    await order.populate('userId', 'name email');
    console.log('=== CREATE ORDER SUCCESS ===');

    res.status(201).json({
      message: 'Order booked successfully!',
      order: {
        _id: order._id,
        orderCode: order.orderCode,
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
        expiresAt: order.expiresAt,
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    console.error('=== CREATE ORDER ERROR ===');
    console.error('Error name:', err.name);
    console.error('Error message:', err.message);
    console.error('Full error:', err);
    console.error('Stack trace:', err.stack);
    res.status(500).json({ message: 'Failed to create order', error: err.message });
  }
};

/**
 * Get current user's orders
 */
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ orders });
  } catch (err) {
    console.error('Get my orders error:', err.message);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
};

/**
 * Get a specific order by code (for user)
 */
export const getOrderByCode = async (req, res) => {
  try {
    const { code } = req.params;
    
    const order = await Order.findOne({ 
      orderCode: code.toUpperCase(),
      userId: req.user._id,
    }).populate('userId', 'name email');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ order });
  } catch (err) {
    console.error('Get order by code error:', err.message);
    res.status(500).json({ message: 'Failed to fetch order' });
  }
};

/**
 * Cancel an order (user can cancel their pending orders)
 */
export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending orders can be cancelled' });
    }

    order.status = 'cancelled';
    await order.save();

    res.json({ message: 'Order cancelled', order });
  } catch (err) {
    console.error('Cancel order error:', err.message);
    res.status(500).json({ message: 'Failed to cancel order' });
  }
};

/**
 * Update an order (add/remove items from pending orders)
 */
export const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body;

    const order = await Order.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending orders can be modified' });
    }

    // Check if expired
    if (new Date() > order.expiresAt) {
      order.status = 'expired';
      await order.save();
      return res.status(400).json({ message: 'Order has expired' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item' });
    }

    // Validate and calculate new total
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const { foodId, quantity } = item;

      if (!foodId || !quantity || quantity < 1) {
        return res.status(400).json({ message: 'Invalid item in order' });
      }

      const food = await Food.findById(foodId);
      if (!food) {
        return res.status(404).json({ message: `Food item not found: ${foodId}` });
      }

      if (food.available === false) {
        return res.status(400).json({ message: `${food.name} is currently unavailable` });
      }

      orderItems.push({
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity,
      });

      totalAmount += food.price * quantity;
    }

    // Update order
    order.items = orderItems;
    order.totalAmount = totalAmount;
    await order.save();

    res.json({ 
      message: 'Order updated successfully',
      order: {
        _id: order._id,
        orderCode: order.orderCode,
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
        expiresAt: order.expiresAt,
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    console.error('Update order error:', err.message);
    res.status(500).json({ message: 'Failed to update order' });
  }
};

/**
 * Get pending orders count for user
 */
export const getPendingOrdersCount = async (req, res) => {
  try {
    const count = await Order.countDocuments({
      userId: req.user._id,
      status: 'pending',
    });
    res.json({ count });
  } catch (err) {
    console.error('Get pending orders count error:', err.message);
    res.status(500).json({ message: 'Failed to fetch count' });
  }
};

// ============ TELLER/ADMIN ENDPOINTS (for future teller app) ============

/**
 * Lookup order by code (for teller - no user restriction)
 */
export const lookupOrder = async (req, res) => {
  try {
    const { code } = req.params;

    const order = await Order.findOne({
      orderCode: code.toUpperCase(),
    }).populate('userId', 'name email palmImagePath');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order is expired
    if (order.status === 'pending' && new Date() > order.expiresAt) {
      order.status = 'expired';
      await order.save();
    }

    res.json({ order });
  } catch (err) {
    console.error('Lookup order error:', err.message);
    res.status(500).json({ message: 'Failed to lookup order' });
  }
};

/**
 * Complete order (for teller - after palm verification)
 * This will be called by the teller app after successful palm scan
 */
export const completeOrder = async (req, res) => {
  try {
    const { code } = req.params;
    const tellerId = req.user._id;

    const order = await Order.findOne({
      orderCode: code.toUpperCase(),
    }).populate('userId', 'name email walletBalance');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ 
        message: `Order cannot be completed. Current status: ${order.status}` 
      });
    }

    // Check if expired
    if (new Date() > order.expiresAt) {
      order.status = 'expired';
      await order.save();
      return res.status(400).json({ message: 'Order has expired' });
    }

    // Note: Palm verification and wallet deduction will be handled by teller app
    // This endpoint just marks the order as completed

    order.status = 'completed';
    order.completedAt = new Date();
    order.completedBy = tellerId;
    await order.save();

    res.json({ 
      message: 'Order completed successfully',
      order,
    });
  } catch (err) {
    console.error('Complete order error:', err.message);
    res.status(500).json({ message: 'Failed to complete order' });
  }
};

