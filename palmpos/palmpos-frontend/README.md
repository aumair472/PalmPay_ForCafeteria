# PalmPOS Frontend

Palm-Based Cafeteria Point of Sale System - React Frontend

## Overview

Modern POS interface for cafeteria operations supporting:
- Pre-order checkout via order codes
- Walk-in ordering with menu browsing
- Palm-based payment verification
- Transaction receipts

## Tech Stack

- **Framework**: React 18
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State Management**: Zustand
- **UI Components**: Ant Design
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **Animations**: GSAP (optional), CSS animations

## Project Structure

```
palmpos-frontend/
├── public/
│   └── palm-icon.svg
├── src/
│   ├── pages/
│   │   ├── LoginPage.jsx         # Teller authentication
│   │   ├── ModeSelectorPage.jsx  # Choose checkout mode
│   │   ├── PreOrderPage.jsx      # Order code lookup
│   │   ├── NewOrderPage.jsx      # Walk-in ordering
│   │   ├── CheckoutPage.jsx      # Palm verification
│   │   └── ReceiptPage.jsx       # Payment confirmation
│   ├── services/
│   │   └── api.js                # API client & services
│   ├── stores/
│   │   ├── authStore.js          # Authentication state
│   │   └── cartStore.js          # Shopping cart state
│   ├── App.jsx                   # Route definitions
│   ├── main.jsx                  # Entry point
│   └── index.css                 # Global styles
├── index.html
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── package.json
```

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start development server**
   ```bash
   npm run dev
   ```
   Opens at http://localhost:3000

3. **Build for production**
   ```bash
   npm run build
   ```

## Checkout Flows

### Pre-Order Checkout Flow
1. Login → Mode Selection → "Pre-order Checkout"
2. Enter order code (e.g., PP-YNUK)
3. View order details
4. Palm verification modal
5. Payment confirmation & receipt

### Walk-in Order Flow
1. Login → Mode Selection → "New Order"
2. Browse menu categories
3. Add items to cart
4. Proceed to checkout
5. Palm verification modal
6. Payment confirmation & receipt

## Key Features

### Dark Theme UI
- Midnight color palette with palm green accents
- Glass morphism effects
- Smooth animations and transitions

### Palm Verification Modal
- Image upload for palm scan
- Scanning animation
- Success/failure states
- Placeholder for real palm API

### Responsive Design
- Optimized for tablets and desktops
- Touch-friendly interfaces
- Fast, minimal UI

## API Integration

The frontend proxies API requests to the backend:

```javascript
// vite.config.js
proxy: {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true
  }
}
```

## Palm Verification Placeholder

The checkout page includes the palm verification placeholder:

```javascript
// In CheckoutPage.jsx
console.log("Palm recognition API should be called here");
```

The current implementation:
1. Uploads palm image to `/api/palm/verify`
2. Receives simulated success response
3. Completes the order
4. Shows receipt

## State Management

### Auth Store (Zustand)
- Persisted to localStorage
- Handles login/logout
- Manages JWT token

### Cart Store (Zustand)
- In-memory cart state
- Add/remove/update items
- Calculate totals

## Environment Configuration

The frontend uses Vite's proxy for API requests. For production, configure the API URL:

```javascript
// src/services/api.js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api'
})
```

## Test Credentials

- **Employee ID**: `T001`
- **Password**: `password123`
- **Test Order Code**: `PP-TEST`

