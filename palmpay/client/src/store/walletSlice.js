import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient.js';

export const fetchBalance = createAsyncThunk(
  'wallet/fetchBalance',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/wallet/balance');
      return res.data.balance;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch balance');
    }
  }
);

export const topUpWallet = createAsyncThunk(
  'wallet/topUp',
  async (amount, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post('/wallet/topup', { amount });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Top-up failed');
    }
  }
);

export const processPayment = createAsyncThunk(
  'wallet/pay',
  async ({ items, palmImage }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append('palmImage', palmImage);
      formData.append('items', JSON.stringify(items));
      
      const res = await axiosClient.post('/wallet/pay', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Payment failed');
    }
  }
);

const initialState = {
  balance: 0,
  loading: false,
  error: null,
  lastTransaction: null,
};

const walletSlice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    setBalance(state, action) {
      state.balance = action.payload;
    },
    clearWalletError(state) {
      state.error = null;
    },
    clearLastTransaction(state) {
      state.lastTransaction = null;
    },
    resetWallet() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch balance
      .addCase(fetchBalance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBalance.fulfilled, (state, action) => {
        state.loading = false;
        state.balance = action.payload;
      })
      .addCase(fetchBalance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Top-up
      .addCase(topUpWallet.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(topUpWallet.fulfilled, (state, action) => {
        state.loading = false;
        state.balance = action.payload.balance;
      })
      .addCase(topUpWallet.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Payment
      .addCase(processPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(processPayment.fulfilled, (state, action) => {
        state.loading = false;
        state.balance = action.payload.newBalance;
        state.lastTransaction = action.payload.transaction;
      })
      .addCase(processPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setBalance, clearWalletError, clearLastTransaction, resetWallet } = walletSlice.actions;
export default walletSlice.reducer;

