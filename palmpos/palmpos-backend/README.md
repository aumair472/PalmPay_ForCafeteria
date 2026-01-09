# PalmPOS Backend

Palm-Based Cafeteria Point of Sale System - Backend API

## Overview

This is the backend service for the PalmPOS system, a cafeteria POS that supports both pre-order checkout (via order codes) and walk-in ordering with palm-based payment verification.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB + Mongoose
- **Authentication**: JWT
- **File Upload**: Multer (for palm images)

## Project Structure

```
palmpos-backend/
├── src/
│   ├── config/
│   │   └── database.js        # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js      # Teller authentication
│   │   ├── food.controller.js      # Menu management
│   │   ├── order.controller.js     # Order CRUD operations
│   │   ├── palm.controller.js      # Palm verification (placeholder)
│   │   └── transaction.controller.js
│   ├── middleware/
│   │   └── auth.middleware.js      # JWT verification
│   ├── models/
│   │   ├── FoodCategory.model.js
│   │   ├── FoodItem.model.js
│   │   ├── Order.model.js
│   │   ├── Teller.model.js
│   │   └── Transaction.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── food.routes.js
│   │   ├── order.routes.js
│   │   ├── palm.routes.js
│   │   └── transaction.routes.js
│   ├── seeders/
│   │   └── seed.js            # Sample data seeder
│   └── server.js              # Entry point
├── .env.example
└── package.json
```

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI and JWT secret
   ```

3. **Seed database (optional)**
   ```bash
   npm run seed
   ```

4. **Start server**
   ```bash
   # Development with hot reload
   npm run dev

   # Production
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Teller login
- `POST /api/auth/register` - Register new teller
- `GET /api/auth/me` - Get current teller profile
- `POST /api/auth/logout` - Logout

### Orders
- `GET /api/orders/code/:orderCode` - Lookup order by code
- `GET /api/orders/:orderId` - Get order by ID
- `POST /api/orders` - Create new walk-in order
- `POST /api/orders/:orderId/complete` - Complete order (after palm verification)
- `POST /api/orders/:orderId/cancel` - Cancel order
- `GET /api/orders/recent` - Get teller's recent orders

### Food Menu
- `GET /api/food/menu` - Get full menu with categories
- `GET /api/food/categories` - Get categories
- `GET /api/food/items` - Get items (filter by category)
- `POST /api/food/categories` - Create category (manager)
- `POST /api/food/items` - Create item (manager)

### Palm Verification
- `POST /api/palm/verify` - Verify palm image (PLACEHOLDER)
- `GET /api/palm/health` - Check palm service status

### Transactions
- `GET /api/transactions/today` - Today's transactions
- `GET /api/transactions/summary` - Transaction summary
- `GET /api/transactions/:id` - Get transaction by ID

## Palm Verification Placeholder

The palm verification endpoint is implemented as a placeholder that simulates successful verification:

```javascript
// In palm.controller.js
console.log("Palm recognition API should be called here");
```

When integrating with the real Python palm recognition service:
1. Replace the placeholder logic in `palm.controller.js`
2. Call the Python API with the palm image
3. Return verification result

## Test Credentials

After running the seeder:
- **Employee ID**: `T001`
- **Password**: `password123`
- **Test Order Code**: `PP-TEST`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server port | 5000 |
| MONGODB_URI | MongoDB connection string | mongodb://localhost:27017/palmpos |
| JWT_SECRET | JWT signing secret | (required) |
| JWT_EXPIRES_IN | Token expiry | 8h |
| NODE_ENV | Environment | development |

