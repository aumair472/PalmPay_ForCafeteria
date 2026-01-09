import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    palmImagePath: { type: String },
    palm: {
      enrolled: { type: Boolean, default: false },
      enrollId: { type: String },
      lastScore: { type: Number },
      enrolledAt: { type: Date },
    },
    profilePicture: { type: String }, // Path to profile picture
    role: { type: String, enum: ['user', 'admin', 'teller'], default: 'user' },
    walletBalance: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }, // Can be deactivated by admin
  },
  { timestamps: true },
);

const User = mongoose.model('User', userSchema);

export default User;
