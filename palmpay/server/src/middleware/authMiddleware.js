import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const verifyUserAuth = async (req, res, next) => {
  console.log('[AUTH] Verifying user auth for:', req.method, req.originalUrl);
  try {
    const token = req.cookies?.palmpay_token;
    console.log('[AUTH] Token present:', !!token);
    if (!token) {
      console.log('[AUTH] ERROR: No token');
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    console.log('[AUTH] Token decoded, user ID:', decoded.id);
    
    const user = await User.findById(decoded.id);
    if (!user) {
      console.log('[AUTH] ERROR: User not found');
      return res.status(401).json({ message: 'User not found' });
    }

    console.log('[AUTH] User authenticated:', user.email);
    req.user = user;
    next();
  } catch (err) {
    console.log('[AUTH] ERROR:', err.message);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

export const verifyAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};


