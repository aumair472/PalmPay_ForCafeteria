import bcrypt from 'bcrypt';
import multer from 'multer';
import path from 'path';
import sharp from 'sharp';
import fs from 'fs';
import User from '../models/User.js';

// Configure multer for profile pictures
const storage = multer.memoryStorage();
export const profilePictureUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.'));
    }
  },
}).single('profilePicture');

// Get current authenticated user
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash -palmImagePath');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ 
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture || null,
        walletBalance: user.walletBalance || 0,
        createdAt: user.createdAt,
      }
    });
  } catch (err) {
    console.error('getMe error:', err.message);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
};

// Update current user's profile
export const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const updateData = {};
    
    if (name) updateData.name = name;
    if (email && email !== req.user.email) {
      // Check if email is already in use
      const existingUser = await User.findOne({ email, _id: { $ne: req.user._id } });
      if (existingUser) {
        return res.status(409).json({ message: 'Email already in use' });
      }
      updateData.email = email;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash -palmImagePath');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
        walletBalance: user.walletBalance,
      }, 
      message: 'Profile updated successfully' 
    });
  } catch (err) {
    console.error('updateProfile error:', err.message);
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

// Update password
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = newPasswordHash;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('updatePassword error:', err.message);
    res.status(500).json({ message: 'Failed to update password' });
  }
};

// Upload and process profile picture
export const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    // Create uploads directory if it doesn't exist
    const uploadDir = 'uploads/profiles';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Generate unique filename
    const filename = `${req.user._id}-${Date.now()}.webp`;
    const filepath = path.join(uploadDir, filename);

    // Process image with sharp - resize and convert to webp
    await sharp(req.file.buffer)
      .resize(256, 256, {
        fit: 'cover',
        position: 'center',
      })
      .webp({ quality: 85 })
      .toFile(filepath);

    // Delete old profile picture if exists
    const user = await User.findById(req.user._id);
    if (user.profilePicture) {
      const oldPath = user.profilePicture;
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    // Update user with new profile picture path
    user.profilePicture = filepath;
    await user.save();

    res.json({ 
      profilePicture: filepath,
      message: 'Profile picture updated successfully' 
    });
  } catch (err) {
    console.error('uploadProfilePicture error:', err.message);
    res.status(500).json({ message: 'Failed to upload profile picture' });
  }
};

// Remove profile picture
export const removeProfilePicture = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (user.profilePicture) {
      // Delete the file
      if (fs.existsSync(user.profilePicture)) {
        fs.unlinkSync(user.profilePicture);
      }
      user.profilePicture = null;
      await user.save();
    }

    res.json({ message: 'Profile picture removed successfully' });
  } catch (err) {
    console.error('removeProfilePicture error:', err.message);
    res.status(500).json({ message: 'Failed to remove profile picture' });
  }
};

// Get all users (admin only)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-passwordHash -palmImagePath')
      .sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    console.error('getAllUsers error:', err.message);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

// Get single user by ID (admin only)
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash -palmImagePath');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    console.error('getUserById error:', err.message);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
};

// Update user (admin only)
export const updateUser = async (req, res) => {
  try {
    const { name, email, role, walletBalance } = req.body;
    const updateData = {};
    
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (role && ['user', 'admin', 'teller'].includes(role)) updateData.role = role;
    if (typeof walletBalance === 'number' && walletBalance >= 0) {
      updateData.walletBalance = walletBalance;
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash -palmImagePath');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user, message: 'User updated successfully' });
  } catch (err) {
    console.error('updateUser error:', err.message);
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: 'Failed to update user' });
  }
};

// Delete user (admin only)
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('deleteUser error:', err.message);
    res.status(500).json({ message: 'Failed to delete user' });
  }
};

// Add funds to user wallet (admin only)
export const addFunds = async (req, res) => {
  try {
    const { amount } = req.body;
    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $inc: { walletBalance: amount } },
      { new: true }
    ).select('-passwordHash -palmImagePath');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user, message: `Added Rs ${amount} to wallet` });
  } catch (err) {
    console.error('addFunds error:', err.message);
    res.status(500).json({ message: 'Failed to add funds' });
  }
};
