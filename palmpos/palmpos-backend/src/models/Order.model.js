const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  foodItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem'
  },
  name: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  subtotal: {
    type: Number,
    required: true
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // Nullable for walk-in customers until verified
  },
  tellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teller',
    default: null
  },
  items: [orderItemSchema],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'expired', 'cancelled'],
    default: 'pending'
  },
  orderType: {
    type: String,
    enum: ['pre-order', 'walk-in'],
    default: 'walk-in'
  },
  expiresAt: {
    type: Date,
    default: function () {
      // Default expiry: 24 hours from creation
      return new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
  },
  completedAt: {
    type: Date,
    default: null
  },
  palmVerification: {
    verified: {
      type: Boolean,
      default: false
    },
    identifiedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    bestScore: {
      type: Number,
      default: null
    },
    matchedEnrollId: {
      type: String,
      default: null
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    flowType: {
      type: String,
      enum: ['preorder', 'new_order'],
      default: null
    }
  }
}, {
  timestamps: true
});

// Generate unique order code
orderSchema.statics.generateOrderCode = function () {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = 'PP-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Check if order is expired
orderSchema.methods.isExpired = function () {
  return new Date() > this.expiresAt;
};

// Virtual for checking if order can be processed
orderSchema.virtual('canProcess').get(function () {
  return this.status === 'pending' && !this.isExpired();
});

// Index for faster lookups (orderCode already indexed via unique: true)
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);

