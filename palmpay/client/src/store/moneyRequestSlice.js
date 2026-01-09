import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient.js';

// Async thunks
export const createMoneyRequest = createAsyncThunk(
  'moneyRequest/create',
  async ({ identifier, amount, message }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post('/money-requests', { identifier, amount, message });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to send request');
    }
  }
);

export const fetchSentRequests = createAsyncThunk(
  'moneyRequest/fetchSent',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/money-requests/sent');
      return res.data.requests;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch requests');
    }
  }
);

export const fetchReceivedRequests = createAsyncThunk(
  'moneyRequest/fetchReceived',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/money-requests/received');
      return res.data.requests;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch requests');
    }
  }
);

export const fetchPendingCount = createAsyncThunk(
  'moneyRequest/fetchPendingCount',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/money-requests/pending-count');
      return res.data.count;
    } catch (err) {
      return rejectWithValue(0);
    }
  }
);

export const acceptRequest = createAsyncThunk(
  'moneyRequest/accept',
  async (requestId, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post(`/money-requests/${requestId}/accept`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to accept request');
    }
  }
);

export const declineRequest = createAsyncThunk(
  'moneyRequest/decline',
  async (requestId, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post(`/money-requests/${requestId}/decline`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to decline request');
    }
  }
);

export const cancelRequest = createAsyncThunk(
  'moneyRequest/cancel',
  async (requestId, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post(`/money-requests/${requestId}/cancel`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to cancel request');
    }
  }
);

const moneyRequestSlice = createSlice({
  name: 'moneyRequest',
  initialState: {
    sentRequests: [],
    receivedRequests: [],
    pendingCount: 0,
    loading: false,
    error: null,
  },
  reducers: {
    resetMoneyRequests: (state) => {
      state.sentRequests = [];
      state.receivedRequests = [];
      state.pendingCount = 0;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Create request
      .addCase(createMoneyRequest.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createMoneyRequest.fulfilled, (state, action) => {
        state.loading = false;
        state.sentRequests.unshift(action.payload.request);
      })
      .addCase(createMoneyRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch sent
      .addCase(fetchSentRequests.fulfilled, (state, action) => {
        state.sentRequests = action.payload;
      })
      // Fetch received
      .addCase(fetchReceivedRequests.fulfilled, (state, action) => {
        state.receivedRequests = action.payload;
      })
      // Fetch pending count
      .addCase(fetchPendingCount.fulfilled, (state, action) => {
        state.pendingCount = action.payload;
      })
      // Accept request
      .addCase(acceptRequest.fulfilled, (state, action) => {
        const request = action.payload.request;
        state.receivedRequests = state.receivedRequests.map((r) =>
          r._id === request._id ? { ...r, status: 'accepted' } : r
        );
        state.pendingCount = Math.max(0, state.pendingCount - 1);
      })
      // Decline request
      .addCase(declineRequest.fulfilled, (state, action) => {
        const request = action.payload.request;
        state.receivedRequests = state.receivedRequests.map((r) =>
          r._id === request._id ? { ...r, status: 'declined' } : r
        );
        state.pendingCount = Math.max(0, state.pendingCount - 1);
      })
      // Cancel request
      .addCase(cancelRequest.fulfilled, (state, action) => {
        const request = action.payload.request;
        state.sentRequests = state.sentRequests.map((r) =>
          r._id === request._id ? { ...r, status: 'cancelled' } : r
        );
      });
  },
});

export const { resetMoneyRequests } = moneyRequestSlice.actions;
export default moneyRequestSlice.reducer;

