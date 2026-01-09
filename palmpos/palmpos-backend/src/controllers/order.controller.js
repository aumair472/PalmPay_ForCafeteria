const { Order, Transaction } = require('../models');

// @desc    Get order by order code
// @route   GET /api/orders/code/:orderCode
// @access  Private
const getOrderByCode = async (req, res) => {
  try {
    const { orderCode } = req.params;

    const order = await Order.findOne({ 
      orderCode: orderCode.toUpperCase() 
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order is expired
    if (order.isExpired()) {
      // Update status to expired if not already
      if (order.status === 'pending') {
        order.status = 'expired';
        await order.save();
      }
      return res.status(400).json({
        success: false,
        message: 'Order has expired',
        data: { order }
      });
    }

    // Check if already completed
    if (order.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Order has already been completed',
        data: { order }
      });
    }

    // Check if cancelled
    if (order.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Order has been cancelled',
        data: { order }
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order',
      error: error.message
    });
  }
};

// @desc    Create new walk-in order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order must contain at least one item'
      });
    }

    // Calculate total amount
    const totalAmount = items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);

    // Format items with subtotals
    const formattedItems = items.map(item => ({
      foodItemId: item.foodItemId || null,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity
    }));

    // Generate unique order code
    let orderCode;
    let isUnique = false;
    while (!isUnique) {
      orderCode = Order.generateOrderCode();
      const existing = await Order.findOne({ orderCode });
      if (!existing) isUnique = true;
    }

    // Create order
    const order = await Order.create({
      orderCode,
      items: formattedItems,
      totalAmount,
      orderType: 'walk-in',
      tellerId: req.teller._id,
      status: 'pending',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes for walk-in
    });

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating order',
      error: error.message
    });
  }
};

// @desc    Complete order (after palm verification)
// @route   POST /api/orders/:orderId/complete
// @access  Private
const completeOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { palmVerificationId, userId } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Validate order can be completed
    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Order cannot be completed - status is ${order.status}`
      });
    }

    if (order.isExpired()) {
      order.status = 'expired';
      await order.save();
      return res.status(400).json({
        success: false,
        message: 'Order has expired'
      });
    }

    // Update order status
    order.status = 'completed';
    order.completedAt = new Date();
    if (userId) {
      order.userId = userId;
    }
    if (!order.tellerId) {
      order.tellerId = req.teller._id;
    }
    await order.save();

    // Create transaction record
    const transaction = await Transaction.create({
      orderId: order._id,
      orderCode: order.orderCode,
      userId: order.userId,
      tellerId: req.teller._id,
      amount: order.totalAmount,
      method: 'palm',
      status: 'completed',
      palmVerificationId: palmVerificationId || 'SIMULATED',
      metadata: {
        orderType: order.orderType,
        itemCount: order.items.length
      }
    });

    res.json({
      success: true,
      message: 'Order completed successfully',
      data: {
        order,
        transaction
      }
    });
  } catch (error) {
    console.error('Complete order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error completing order',
      error: error.message
    });
  }
};

// @desc    Cancel order
// @route   POST /api/orders/:orderId/cancel
// @access  Private
const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled - status is ${order.status}`
      });
    }

    order.status = 'cancelled';
    await order.save();

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling order',
      error: error.message
    });
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:orderId
// @access  Private
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order',
      error: error.message
    });
  }
};

// @desc    Get recent orders for current teller
// @route   GET /api/orders/recent
// @access  Private
const getRecentOrders = async (req, res) => {
  try {
    const orders = await Order.find({ tellerId: req.teller._id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: { orders }
    });
  } catch (error) {
    console.error('Get recent orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recent orders',
      error: error.message
    });
  }
};

module.exports = {
  getOrderByCode,
  getOrderById,
  createOrder,
  completeOrder,
  cancelOrder,
  getRecentOrders
};

