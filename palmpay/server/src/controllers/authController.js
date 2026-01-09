import jwt from 'jsonwebtoken';
import axios from 'axios';
import multer from 'multer';
import FormData from 'form-data';
import bcrypt from 'bcrypt';
import fs from 'fs/promises';
import path from 'path';
import User from '../models/User.js';
import { createWelcomeNotifications } from './notificationController.js';

const upload = multer({ dest: 'uploads/palms/' });

// Memory storage for palm enrollment
const uploadMemory = multer({ storage: multer.memoryStorage() });

const createToken = (user) => {
  const payload = { id: user._id, role: user.role };
  const secret = process.env.JWT_SECRET || 'devsecret';
  const expiresIn = '7d';
  return jwt.sign(payload, secret, { expiresIn });
};

// Helper to format user response
const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  profilePicture: user.profilePicture || null,
  walletBalance: user.walletBalance || 0,
  palmEnrolled: user.palm?.enrolled || false,
  createdAt: user.createdAt,
});

export const palmUploadMiddleware = upload.single('palmImage');
export const palmUploadMemoryMiddleware = uploadMemory.single('image');

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || !req.file) {
      return res.status(400).json({
        message: 'Name, email, password, and palm image are required',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Call Python palm recognition service for enrollment (store template)
    try {
      const pythonUrl = process.env.PALM_SERVICE_URL || 'http://localhost:8000/verifyPalm';
      await axios.post(pythonUrl, {
        mode: 'enroll',
        email,
        imagePath: req.file.path,
      });
    } catch (palmErr) {
      // During early development, don't block signup if the Python service is down.
      console.error('Palm enroll error (non-blocking):', palmErr.message);
    }

    const user = await User.create({
      name,
      email,
      passwordHash,
      palmImagePath: req.file.path,
    });

    // Create welcome notifications for new user
    await createWelcomeNotifications(user._id, user.name);

    const token = createToken(user);
    res
      .cookie('palmpay_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .status(201)
      .json({
        user: formatUserResponse(user),
      });
  } catch (err) {
    console.error('Register error', err.message);
    res.status(500).json({ message: 'Registration failed' });
  }
};

// New register with palm enrollment via Flask service
export const registerWithPalm = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || !req.file) {
      return res.status(400).json({
        message: 'Name, email, password, and palm image are required',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Create user first
    const user = await User.create({
      name,
      email,
      passwordHash,
    });

    console.log(`[Palm Enrollment] Created user ${user._id} in database: ${process.env.MONGO_DB || 'palm_system'}, enrolling palm...`);

    // Save palm image to local uploads/palms folder
    const uploadsDir = 'uploads/palms';
    // Always save as .jpg for consistency
    const filename = `palm_${user._id}_${Date.now()}.jpg`;
    const localFilePath = path.join(uploadsDir, filename);

    try {
      // Ensure directory exists
      await fs.mkdir(uploadsDir, { recursive: true });
      // Write file buffer to disk
      await fs.writeFile(localFilePath, req.file.buffer);
      console.log(`[Palm Image] Saved to ${localFilePath}`);
    } catch (fileErr) {
      console.error('[Palm Image] Error saving file:', fileErr.message);
    }

    // Enroll palm via Flask service
    let palmEnrolled = false;
    let palmError = null;

    try {
      const palmServiceUrl = process.env.PALM_SERVICE_URL || 'http://127.0.0.1:5003';
      const formData = new FormData();
      formData.append('user_id', user._id.toString());
      formData.append('image', req.file.buffer, {
        filename: `palm_${user._id}.jpg`,
        contentType: req.file.mimetype,
      });

      const response = await axios.post(`${palmServiceUrl}/enroll`, formData, {
        headers: {
          ...formData.getHeaders(),
        },
        timeout: 10000, // 10 second timeout
      });

      console.log('[Palm Enrollment] Flask response:', response.data);

      // Update user with enrollment data
      if (response.data.enroll_id) {
        user.palm = {
          enrolled: true,
          enrollId: response.data.enroll_id,
          enrolledAt: new Date(),
        };
        // Store local path instead of Flask service path
        user.palmImagePath = localFilePath;
        await user.save();
        palmEnrolled = true;
        console.log(`[Palm Enrollment] Success for user ${user._id} - embedding stored in ${process.env.MONGO_DB || 'palm_system'}.enrollments`);
      }
    } catch (palmErr) {
      // Don't fail registration if palm enrollment fails
      console.error('[Palm Enrollment] Error (non-blocking):', palmErr.message);
      palmError = palmErr.response?.data?.error || palmErr.message || 'Palm enrollment failed';
    }

    // Create welcome notifications for new user
    await createWelcomeNotifications(user._id, user.name);

    const token = createToken(user);
    res
      .cookie('palmpay_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .status(201)
      .json({
        user: formatUserResponse(user),
        palmEnrolled,
        ...(palmError && { palmError }),
      });
  } catch (err) {
    console.error('Register with palm error', err.message);
    res.status(500).json({ message: 'Registration failed' });
  }
};

// Email + password login only. Palm verification will be used at checkout.
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = createToken(user);
    res
      .cookie('palmpay_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .json({
        user: formatUserResponse(user),
      });
  } catch (err) {
    console.error('Login error', err.message);
    res.status(500).json({ message: 'Login failed' });
  }
};

export const logout = (req, res) => {
  res
    .clearCookie('palmpay_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    })
    .json({ message: 'Logged out' });
};
