import axios from 'axios';
import multer from 'multer';
import User from '../models/User.js';
import Food from '../models/Food.js';
import Transaction from '../models/Transaction.js';

const upload = multer({ dest: 'uploads/palms/' });
export const palmUploadMiddleware = upload.single('palmImage');

// Get wallet balance
export const getBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('walletBalance');
    res.json({ balance: user.walletBalance });
  } catch (err) {
    console.error('getBalance error:', err.message);
    res.status(500).json({ message: 'Failed to fetch balance' });
  }
};

// Self top-up (simulated - in production would integrate payment gateway)
export const topUp = async (req, res) => {
  try {
    const { amount } = req.body;
    if (typeof amount !== 'number' || amount <= 0 || amount > 50000) {
      return res.status(400).json({ message: 'Invalid amount (1-50000)' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { walletBalance: amount } },
      { new: true }
    ).select('walletBalance');

    res.json({ 
      balance: user.walletBalance, 
      message: `Added Rs ${amount} to wallet` 
    });
  } catch (err) {
    console.error('topUp error:', err.message);
    res.status(500).json({ message: 'Top-up failed' });
  }
};

// Process payment with palm verification
export const pay = async (req, res) => {
  try {
    // Parse items from form data (sent as JSON string)
    let items;
    try {
      items = typeof req.body.items === 'string' ? JSON.parse(req.body.items) : req.body.items;
    } catch (parseErr) {
      return res.status(400).json({ message: 'Invalid items format' });
    }
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No items provided' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Palm image required for payment' });
    }

    // Verify palm with Python service
    let palmVerified = false;
    try {
      const pythonUrl = process.env.PALM_SERVICE_URL || 'http://localhost:8000/verifyPalm';
      const response = await axios.post(pythonUrl, {
        mode: 'verify',
        email: req.user.email,
        imagePath: req.file.path,
      });
      palmVerified = response.data?.verified === true;
    } catch (palmErr) {
      // During development, allow bypass if Python service is down
      console.error('Palm verify error (bypassing in dev):', palmErr.message);
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ message: 'Palm verification service unavailable' });
      }
      palmVerified = true; // Dev bypass
    }

    if (!palmVerified) {
      return res.status(401).json({ message: 'Palm verification failed' });
    }

    // Calculate total and validate items
    const foodIds = items.map(item => item.foodId);
    const foods = await Food.find({ _id: { $in: foodIds } });
    
    if (foods.length !== foodIds.length) {
      return res.status(400).json({ message: 'Some food items not found' });
    }

    const foodMap = new Map(foods.map(f => [f._id.toString(), f]));
    let totalAmount = 0;
    const transactionItems = [];

    for (const item of items) {
      const food = foodMap.get(item.foodId);
      const quantity = item.quantity || 1;
      const itemTotal = food.price * quantity;
      totalAmount += itemTotal;
      
      transactionItems.push({
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity,
      });
    }

    // Check sufficient balance
    const user = await User.findById(req.user._id);
    if (user.walletBalance < totalAmount) {
      return res.status(400).json({ 
        message: 'Insufficient balance',
        required: totalAmount,
        available: user.walletBalance,
      });
    }

    // Deduct from wallet
    user.walletBalance -= totalAmount;
    await user.save();

    // Create transaction record
    const transaction = await Transaction.create({
      userId: user._id,
      items: transactionItems,
      amount: totalAmount,
    });

    res.json({
      message: 'Payment successful',
      transaction: {
        id: transaction._id,
        items: transactionItems,
        amount: totalAmount,
        timestamp: transaction.timestamp,
      },
      newBalance: user.walletBalance,
    });
  } catch (err) {
    console.error('pay error:', err.message);
    res.status(500).json({ message: 'Payment processing failed' });
  }
};

