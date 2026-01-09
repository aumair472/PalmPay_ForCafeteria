import Transaction from '../models/Transaction.js';

// Get current user's transactions
export const getMyTransactions = async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const transactions = await Transaction.find({ userId: req.user._id })
      .sort({ timestamp: -1 })
      .skip(Number(offset))
      .limit(Number(limit));
    
    const total = await Transaction.countDocuments({ userId: req.user._id });

    res.json({ transactions, total });
  } catch (err) {
    console.error('getMyTransactions error:', err.message);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
};

// Get all transactions (admin only)
export const getAllTransactions = async (req, res) => {
  try {
    const { limit = 100, offset = 0, userId } = req.query;
    const filter = userId ? { userId } : {};
    
    const transactions = await Transaction.find(filter)
      .populate('userId', 'name email')
      .sort({ timestamp: -1 })
      .skip(Number(offset))
      .limit(Number(limit));
    
    const total = await Transaction.countDocuments(filter);

    res.json({ transactions, total });
  } catch (err) {
    console.error('getAllTransactions error:', err.message);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
};

// Get transaction by ID
export const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('userId', 'name email');
    
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Only allow user to see their own transactions (unless admin)
    if (
      req.user.role !== 'admin' &&
      transaction.userId._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ transaction });
  } catch (err) {
    console.error('getTransactionById error:', err.message);
    res.status(500).json({ message: 'Failed to fetch transaction' });
  }
};

// Get transaction summary/stats (admin only)
export const getTransactionStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    // Today's stats
    const todayStats = await Transaction.aggregate([
      { $match: { timestamp: { $gte: today } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    // This week's stats
    const weekStats = await Transaction.aggregate([
      { $match: { timestamp: { $gte: weekAgo } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    // This month's stats
    const monthStats = await Transaction.aggregate([
      { $match: { timestamp: { $gte: monthAgo } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    // All-time stats
    const allTimeStats = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    // Top selling items this month
    const topItems = await Transaction.aggregate([
      { $match: { timestamp: { $gte: monthAgo } } },
      { $unwind: '$items' },
      { $group: { 
          _id: '$items.name', 
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      today: todayStats[0] || { total: 0, count: 0 },
      week: weekStats[0] || { total: 0, count: 0 },
      month: monthStats[0] || { total: 0, count: 0 },
      allTime: allTimeStats[0] || { total: 0, count: 0 },
      topItems,
    });
  } catch (err) {
    console.error('getTransactionStats error:', err.message);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
};

