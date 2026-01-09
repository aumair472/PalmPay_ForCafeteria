import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import moneyRequestRoutes from './routes/moneyRequestRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import publicApiRoutes from './routes/publicApiRoutes.js';
import serviceTokenRoutes from './routes/serviceTokenRoutes.js';

dotenv.config();

const app = express();

// CORS configuration
// Allow the main client app (with credentials)
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  }),
);

// For public API routes, allow any origin (no credentials needed)
app.use('/api/public', cors({ origin: '*' }));

app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static('uploads'));

app.get('/', (req, res) => {
  res.json({ message: 'PalmPay API running' });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    service: 'palmpay',
    ok: true,
    db: process.env.MONGO_DB || 'palm_system',
    time: new Date().toISOString()
  });
});

// API Routes (authenticated)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/money-requests', moneyRequestRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/orders', orderRoutes);

// Admin routes for service token management
app.use('/api/admin/service-tokens', serviceTokenRoutes);

// Public API Routes (requires service token authentication)
app.use('/api/public', publicApiRoutes);

export default app;
