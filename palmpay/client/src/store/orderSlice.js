import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient.js';

// Create a new order (book items)
export const createOrder = createAsyncThunk(
  'order/createOrder',
  async (items, { rejectWithValue }) => {
    console.log('[FRONTEND] Creating order with items:', items);
    try {
      const res = await axiosClient.post('/orders', { items });
      console.log('[FRONTEND] Order created successfully:', res.data);
      return res.data;
    } catch (err) {
      console.error('[FRONTEND] Order creation failed:', err.response?.data || err.message);
      console.error('[FRONTEND] Full error response:', err.response);
      return rejectWithValue(err.response?.data?.message || 'Failed to create order');
    }
  }
);

// Fetch user's orders
export const fetchMyOrders = createAsyncThunk(
  'order/fetchMyOrders',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/orders/my-orders');
      return res.data.orders;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch orders');
    }
  }
);

// Fetch pending orders count
export const fetchPendingOrdersCount = createAsyncThunk(
  'order/fetchPendingOrdersCount',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/orders/pending-count');
      return res.data.count;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch count');
    }
  }
);

// Cancel an order
export const cancelOrder = createAsyncThunk(
  'order/cancelOrder',
  async (orderId, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post(`/orders/${orderId}/cancel`);
      return res.data.order;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to cancel order');
    }
  }
);

// Update an order (add/remove items)
export const updateOrder = createAsyncThunk(
  'order/updateOrder',
  async ({ orderId, items }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.put(`/orders/${orderId}`, { items });
      return res.data.order;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update order');
    }
  }
);

const orderSlice = createSlice({
  name: 'order',
  initialState: {
    orders: [],
    pendingCount: 0,
    lastOrder: null, // Most recently created order (to show code)
    loading: false,
    error: null,
  },
  reducers: {
    clearLastOrder: (state) => {
      state.lastOrder = null;
    },
    resetOrders: (state) => {
      state.orders = [];
      state.pendingCount = 0;
      state.lastOrder = null;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Create order
      .addCase(createOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.lastOrder = action.payload.order;
        state.orders.unshift(action.payload.order);
        state.pendingCount += 1;
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch my orders
      .addCase(fetchMyOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload;
      })
      .addCase(fetchMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch pending count
      .addCase(fetchPendingOrdersCount.fulfilled, (state, action) => {
        state.pendingCount = action.payload;
      })
      // Cancel order
      .addCase(cancelOrder.fulfilled, (state, action) => {
        const index = state.orders.findIndex((o) => o._id === action.payload._id);
        if (index !== -1) {
          state.orders[index] = action.payload;
        }
        if (action.payload.status === 'cancelled') {
          state.pendingCount = Math.max(0, state.pendingCount - 1);
        }
      })
      // Update order
      .addCase(updateOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateOrder.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.orders.findIndex((o) => o._id === action.payload._id);
        if (index !== -1) {
          state.orders[index] = action.payload;
        }
      })
      .addCase(updateOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearLastOrder, resetOrders } = orderSlice.actions;
export default orderSlice.reducer;

