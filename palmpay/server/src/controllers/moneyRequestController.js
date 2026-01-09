import MoneyRequest from '../models/MoneyRequest.js';
import User from '../models/User.js';
import {
  createMoneyRequestNotification,
  createRequestAcceptedNotification,
  createRequestDeclinedNotification,
} from './notificationController.js';

// Create a new money request
export const createRequest = async (req, res) => {
  try {
    const { identifier, amount, message } = req.body;
    
    if (!identifier || !amount) {
      return res.status(400).json({ message: 'Recipient identifier and amount are required' });
    }

    if (amount < 1 || amount > 50000) {
      return res.status(400).json({ message: 'Amount must be between Rs 1 and Rs 50,000' });
    }

    // Find recipient by email or user ID
    let toUser;
    if (identifier.includes('@')) {
      toUser = await User.findOne({ email: identifier.toLowerCase() });
    } else {
      toUser = await User.findById(identifier).catch(() => null);
    }

    if (!toUser) {
      return res.status(404).json({ message: 'User not found with that email or ID' });
    }

    // Can't request money from yourself
    if (toUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot request money from yourself' });
    }

    const moneyRequest = await MoneyRequest.create({
      fromUser: req.user._id,
      toUser: toUser._id,
      amount,
      message: message || '',
    });

    const populated = await MoneyRequest.findById(moneyRequest._id)
      .populate('fromUser', 'name email')
      .populate('toUser', 'name email');

    // Create notification for the recipient
    await createMoneyRequestNotification(toUser._id, req.user.name, amount);

    res.status(201).json({ 
      request: populated,
      message: `Request sent to ${toUser.name}` 
    });
  } catch (err) {
    console.error('createRequest error:', err.message);
    res.status(500).json({ message: 'Failed to create request' });
  }
};

// Get requests I've sent
export const getSentRequests = async (req, res) => {
  try {
    const requests = await MoneyRequest.find({ fromUser: req.user._id })
      .populate('toUser', 'name email profilePicture')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ requests });
  } catch (err) {
    console.error('getSentRequests error:', err.message);
    res.status(500).json({ message: 'Failed to fetch sent requests' });
  }
};

// Get requests I've received
export const getReceivedRequests = async (req, res) => {
  try {
    const requests = await MoneyRequest.find({ toUser: req.user._id })
      .populate('fromUser', 'name email profilePicture')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ requests });
  } catch (err) {
    console.error('getReceivedRequests error:', err.message);
    res.status(500).json({ message: 'Failed to fetch received requests' });
  }
};

// Get pending requests count (for notifications)
export const getPendingCount = async (req, res) => {
  try {
    const count = await MoneyRequest.countDocuments({ 
      toUser: req.user._id, 
      status: 'pending' 
    });
    res.json({ count });
  } catch (err) {
    console.error('getPendingCount error:', err.message);
    res.status(500).json({ message: 'Failed to fetch count' });
  }
};

// Accept a money request (pay the requester)
export const acceptRequest = async (req, res) => {
  try {
    const request = await MoneyRequest.findById(req.params.id)
      .populate('fromUser', 'name email');

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.toUser.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to accept this request' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is no longer pending' });
    }

    // Check if user has sufficient balance
    const payer = await User.findById(req.user._id);
    if (payer.walletBalance < request.amount) {
      return res.status(400).json({ 
        message: 'Insufficient balance',
        required: request.amount,
        available: payer.walletBalance,
      });
    }

    // Transfer money
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { walletBalance: -request.amount }
    });

    await User.findByIdAndUpdate(request.fromUser._id, {
      $inc: { walletBalance: request.amount }
    });

    // Update request status
    request.status = 'accepted';
    await request.save();

    // Get updated balance
    const updatedUser = await User.findById(req.user._id);

    // Notify the requester that their request was accepted
    await createRequestAcceptedNotification(request.fromUser._id, updatedUser.name, request.amount);

    res.json({ 
      message: `Rs ${request.amount} sent to ${request.fromUser.name}`,
      newBalance: updatedUser.walletBalance,
      request,
    });
  } catch (err) {
    console.error('acceptRequest error:', err.message);
    res.status(500).json({ message: 'Failed to accept request' });
  }
};

// Decline a money request
export const declineRequest = async (req, res) => {
  try {
    const request = await MoneyRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.toUser.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to decline this request' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is no longer pending' });
    }

    request.status = 'declined';
    await request.save();

    // Get the current user's name for notification
    const decliner = await User.findById(req.user._id);

    // Notify the requester that their request was declined
    await createRequestDeclinedNotification(request.fromUser, decliner.name, request.amount);

    res.json({ message: 'Request declined', request });
  } catch (err) {
    console.error('declineRequest error:', err.message);
    res.status(500).json({ message: 'Failed to decline request' });
  }
};

// Cancel a request I sent
export const cancelRequest = async (req, res) => {
  try {
    const request = await MoneyRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.fromUser.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this request' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is no longer pending' });
    }

    request.status = 'cancelled';
    await request.save();

    res.json({ message: 'Request cancelled', request });
  } catch (err) {
    console.error('cancelRequest error:', err.message);
    res.status(500).json({ message: 'Failed to cancel request' });
  }
};

