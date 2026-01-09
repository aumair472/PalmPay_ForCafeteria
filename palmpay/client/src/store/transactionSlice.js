import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient.js';

export const fetchMyTransactions = createAsyncThunk(
  'transaction/fetchMy',
  async ({ limit = 50, offset = 0 } = {}, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/transactions/my', { params: { limit, offset } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch transactions');
    }
  }
);

export const fetchAllTransactions = createAsyncThunk(
  'transaction/fetchAll',
  async ({ limit = 100, offset = 0, userId } = {}, { rejectWithValue }) => {
    try {
      const params = { limit, offset };
      if (userId) params.userId = userId;
      const res = await axiosClient.get('/transactions/all', { params });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch transactions');
    }
  }
);

export const fetchTransactionStats = createAsyncThunk(
  'transaction/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/transactions/stats/summary');
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch stats');
    }
  }
);

const initialState = {
  myTransactions: [],
  myTotal: 0,
  allTransactions: [],
  allTotal: 0,
  stats: null,
  loading: false,
  error: null,
};

const transactionSlice = createSlice({
  name: 'transaction',
  initialState,
  reducers: {
    clearTransactionError(state) {
      state.error = null;
    },
    resetTransactions() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      // My transactions
      .addCase(fetchMyTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.myTransactions = action.payload.transactions;
        state.myTotal = action.payload.total;
      })
      .addCase(fetchMyTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // All transactions (admin)
      .addCase(fetchAllTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.allTransactions = action.payload.transactions;
        state.allTotal = action.payload.total;
      })
      .addCase(fetchAllTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Stats (admin)
      .addCase(fetchTransactionStats.fulfilled, (state, action) => {
        state.stats = action.payload;
      });
  },
});

export const { clearTransactionError, resetTransactions } = transactionSlice.actions;
export default transactionSlice.reducer;

