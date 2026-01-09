import mongoose from 'mongoose';
import crypto from 'crypto';

const serviceTokenSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    token: {
      type: String,
      required: true,
      unique: true,
    },
    tokenHash: {
      type: String,
      required: true,
    },
    permissions: {
      type: [String],
      default: ['read:foods', 'read:orders', 'write:orders'],
      enum: ['read:foods', 'read:orders', 'write:orders', 'read:categories', 'auth:teller'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    usageCount: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      default: null, // null means never expires
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// Generate a secure random token
serviceTokenSchema.statics.generateToken = function () {
  // Generate a 32-byte random token and encode as base64url
  const token = crypto.randomBytes(32).toString('base64url');
  // Prefix with 'ppt_' for easy identification (PalmPay Token)
  return `ppt_${token}`;
};

// Hash a token for secure storage comparison
serviceTokenSchema.statics.hashToken = function (token) {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// Check if token is valid (not expired, not revoked, is active)
serviceTokenSchema.methods.isValid = function () {
  if (!this.isActive) return false;
  if (this.revokedAt) return false;
  if (this.expiresAt && new Date() > this.expiresAt) return false;
  return true;
};

// Check if token has a specific permission
serviceTokenSchema.methods.hasPermission = function (permission) {
  return this.permissions.includes(permission);
};

// Update usage statistics
serviceTokenSchema.methods.recordUsage = async function () {
  this.lastUsedAt = new Date();
  this.usageCount += 1;
  await this.save();
};

const ServiceToken = mongoose.model('ServiceToken', serviceTokenSchema);

export default ServiceToken;

