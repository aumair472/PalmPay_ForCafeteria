import mongoose from 'mongoose';
import crypto from 'crypto';

const tellerSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sessionToken: {
      type: String,
      required: true,
      unique: true,
    },
    tokenHash: {
      type: String,
      required: true,
      index: true,
    },
    deviceInfo: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    loggedOutAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Generate a secure session token
tellerSessionSchema.statics.generateSessionToken = function () {
  const token = crypto.randomBytes(32).toString('base64url');
  return `tss_${token}`; // Teller Session Token
};

// Hash a token for secure storage
tellerSessionSchema.statics.hashToken = function (token) {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// Check if session is valid
tellerSessionSchema.methods.isValid = function () {
  if (!this.isActive) return false;
  if (this.loggedOutAt) return false;
  if (new Date() > this.expiresAt) return false;
  return true;
};

// Update last activity
tellerSessionSchema.methods.updateActivity = async function () {
  this.lastActivityAt = new Date();
  await this.save();
};

// Index for cleanup of expired sessions
tellerSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const TellerSession = mongoose.model('TellerSession', tellerSessionSchema);

export default TellerSession;

