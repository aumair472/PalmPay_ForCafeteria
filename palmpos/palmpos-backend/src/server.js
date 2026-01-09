const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const connectDB = require('./config/database');

// Load environment variables
dotenv.config();

// Set defaults for missing env vars
process.env.JWT_SECRET = process.env.JWT_SECRET || 'palmpos-dev-secret-key';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

// Connect to MongoDB
connectDB();

const app = express();

// Middleware - CORS configured for cross-origin cookie support
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173', // Vite default port
    'http://127.0.0.1:5173',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true // Required for cookies
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/orders', require('./routes/order.routes'));
app.use('/api/food', require('./routes/food.routes'));
app.use('/api/transactions', require('./routes/transaction.routes'));
app.use('/api/palmpos', require('./routes/palm.routes')); // Changed from /api/palm to /api/palmpos

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'PalmPOS API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5002;

app.listen(PORT, () => {
  console.log(`🚀 PalmPOS Backend running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
});
