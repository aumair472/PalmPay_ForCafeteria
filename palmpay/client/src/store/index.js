import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice.js';
import walletReducer from './walletSlice.js';
import foodReducer from './foodSlice.js';
import cartReducer from './cartSlice.js';
import transactionReducer from './transactionSlice.js';
import uiReducer from './uiSlice.js';
import moneyRequestReducer from './moneyRequestSlice.js';
import notificationReducer from './notificationSlice.js';
import orderReducer from './orderSlice.js';
import serviceTokenReducer from './serviceTokenSlice.js';

const store = configureStore({
  reducer: {
    auth: authReducer,
    wallet: walletReducer,
    food: foodReducer,
    cart: cartReducer,
    transaction: transactionReducer,
    ui: uiReducer,
    moneyRequest: moneyRequestReducer,
    notification: notificationReducer,
    order: orderReducer,
    serviceToken: serviceTokenReducer,
  },
});

export default store;
