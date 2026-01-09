const { Transaction, Order } = require('../models');

// @desc    Get transaction by ID
// @route   GET /api/transactions/:transactionId
// @access  Private
const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.transactionId)
      .populate('orderId')
      .populate('tellerId', 'name employeeId');

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      data: { transaction }
    });
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transaction',
      error: error.message
    });
  }
};

// @desc    Get transactions by order
// @route   GET /api/transactions/order/:orderId
// @access  Private
const getTransactionsByOrder = async (req, res) => {
  try {
    const transactions = await Transaction.find({ orderId: req.params.orderId })
      .populate('tellerId', 'name employeeId')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { transactions }
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transactions',
      error: error.message
    });
  }
};

// @desc    Get today's transactions for current teller
// @route   GET /api/transactions/today
// @access  Private
const getTodayTransactions = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const transactions = await Transaction.find({
      tellerId: req.teller._id,
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    })
      .populate('orderId', 'orderCode items totalAmount orderType')
      .sort({ createdAt: -1 });

    // Calculate totals
    const totals = transactions.reduce(
      (acc, txn) => {
        acc.count++;
        acc.amount += txn.amount;
        return acc;
      },
      { count: 0, amount: 0 }
    );

    res.json({
      success: true,
      data: {
        transactions,
        totals
      }
    });
  } catch (error) {
    console.error('Get today transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transactions',
      error: error.message
    });
  }
};

// @desc    Get transaction summary/stats
// @route   GET /api/transactions/summary
// @access  Private
const getTransactionSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const dateFilter = {};
    if (startDate) {
      dateFilter.$gte = new Date(startDate);
    }
    if (endDate) {
      dateFilter.$lte = new Date(endDate);
    }

    const matchFilter = {
      tellerId: req.teller._id,
      status: 'completed'
    };

    if (Object.keys(dateFilter).length > 0) {
      matchFilter.createdAt = dateFilter;
    }

    const summary = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        summary: summary[0] || {
          totalTransactions: 0,
          totalAmount: 0,
          avgAmount: 0
        }
      }
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching summary',
      error: error.message
    });
  }
};

module.exports = {
  getTransactionById,
  getTransactionsByOrder,
  getTodayTransactions,
  getTransactionSummary
};

