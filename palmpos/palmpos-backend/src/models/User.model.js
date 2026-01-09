const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Model for PalmPSO Backend
 * Uses the same 'users' collection from palm_system database
 * This replaces the separate Teller model - all authentication now uses users collection
 */
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  palmImagePath: String,
  palm: {
    enrolled: { type: Boolean, default: false },
    enrollId: String,
    lastScore: Number,
    enrolledAt: Date
  },
  profilePicture: String,
  role: {
    type: String,
    enum: ['user', 'admin', 'teller'],
    default: 'user'
  },
  walletBalance: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'users', // Use same collection as PalmPay
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compare password method (for authentication)
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Remove sensitive fields from JSON output
userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.palmImagePath;
  return obj;
};

// Virtual for employeeId (for backward compatibility)
// Use email prefix or a generated ID
userSchema.virtual('employeeId').get(function() {
  // Use email prefix before @ as employeeId, or generate from _id
  if (this.email) {
    return this.email.split('@')[0].toUpperCase();
  }
  return this._id.toString().substring(0, 6).toUpperCase();
});

module.exports = mongoose.model('User', userSchema);

