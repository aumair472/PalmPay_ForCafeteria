import Notification from '../models/Notification.js';

// Get all notifications for current user
export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ notifications });
  } catch (err) {
    console.error('Get notifications error:', err.message);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
};

// Get unread count
export const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ userId: req.user._id, read: false });
    res.json({ count });
  } catch (err) {
    console.error('Get unread count error:', err.message);
    res.status(500).json({ message: 'Failed to fetch unread count' });
  }
};

// Mark notification as read
export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ notification });
  } catch (err) {
    console.error('Mark as read error:', err.message);
    res.status(500).json({ message: 'Failed to mark notification as read' });
  }
};

// Mark all notifications as read
export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user._id, read: false },
      { read: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('Mark all as read error:', err.message);
    res.status(500).json({ message: 'Failed to mark all as read' });
  }
};

// Delete a notification
export const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted' });
  } catch (err) {
    console.error('Delete notification error:', err.message);
    res.status(500).json({ message: 'Failed to delete notification' });
  }
};

// Clear all notifications
export const clearAll = async (req, res) => {
  try {
    await Notification.deleteMany({ userId: req.user._id });
    res.json({ message: 'All notifications cleared' });
  } catch (err) {
    console.error('Clear all notifications error:', err.message);
    res.status(500).json({ message: 'Failed to clear notifications' });
  }
};

// Create welcome notifications for new user (called internally)
export const createWelcomeNotifications = async (userId, userName) => {
  try {
    const welcomeNotifications = [
      {
        userId,
        type: 'welcome',
        title: 'Welcome to PalmPay! 🎉',
        message: `Hi ${userName}! We're excited to have you on board. Start exploring our contactless payment features.`,
      },
      {
        userId,
        type: 'system',
        title: 'Complete Your Profile',
        message: 'Add a profile picture and review your account settings to personalize your experience.',
        link: '/settings',
      },
      {
        userId,
        type: 'system',
        title: 'Top Up Your Wallet 💰',
        message: 'Add funds to your wallet to start making quick and easy payments at the cafeteria.',
        link: '/dashboard',
      },
    ];

    await Notification.insertMany(welcomeNotifications);
  } catch (err) {
    console.error('Create welcome notifications error:', err.message);
  }
};

// Create money request notification (called internally)
export const createMoneyRequestNotification = async (toUserId, fromUserName, amount) => {
  try {
    await Notification.create({
      userId: toUserId,
      type: 'money_request',
      title: 'New Money Request 💸',
      message: `${fromUserName} has requested Rs ${amount.toLocaleString()} from you. Check your requests to respond.`,
      link: '/dashboard',
    });
  } catch (err) {
    console.error('Create money request notification error:', err.message);
  }
};

// Create payment notification (called internally)
export const createPaymentNotification = async (userId, amount, itemCount) => {
  try {
    await Notification.create({
      userId,
      type: 'payment',
      title: 'Payment Successful ✅',
      message: `Your payment of Rs ${amount.toLocaleString()} for ${itemCount} item(s) was processed successfully.`,
      link: '/transactions',
    });
  } catch (err) {
    console.error('Create payment notification error:', err.message);
  }
};

// Create top-up notification (called internally)
export const createTopUpNotification = async (userId, amount, newBalance) => {
  try {
    await Notification.create({
      userId,
      type: 'topup',
      title: 'Wallet Top-Up Successful 💳',
      message: `Rs ${amount.toLocaleString()} has been added to your wallet. Your new balance is Rs ${newBalance.toLocaleString()}.`,
      link: '/dashboard',
    });
  } catch (err) {
    console.error('Create top-up notification error:', err.message);
  }
};

// Create request accepted notification
export const createRequestAcceptedNotification = async (userId, payerName, amount) => {
  try {
    await Notification.create({
      userId,
      type: 'money_request',
      title: 'Request Accepted! 🎉',
      message: `${payerName} has accepted your money request. Rs ${amount.toLocaleString()} has been added to your wallet.`,
      link: '/transactions',
    });
  } catch (err) {
    console.error('Create request accepted notification error:', err.message);
  }
};

// Create request declined notification
export const createRequestDeclinedNotification = async (userId, declinedByName, amount) => {
  try {
    await Notification.create({
      userId,
      type: 'money_request',
      title: 'Request Declined',
      message: `${declinedByName} has declined your money request for Rs ${amount.toLocaleString()}.`,
      link: '/transactions',
    });
  } catch (err) {
    console.error('Create request declined notification error:', err.message);
  }
};

