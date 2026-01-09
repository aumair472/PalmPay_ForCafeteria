import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient.js';

// Fetch all service tokens
export const fetchServiceTokens = createAsyncThunk(
  'serviceToken/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/admin/service-tokens');
      return res.data.serviceTokens;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch service tokens');
    }
  }
);

// Create a new service token
export const createServiceToken = createAsyncThunk(
  'serviceToken/create',
  async (tokenData, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post('/admin/service-tokens', tokenData);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create service token');
    }
  }
);

// Update a service token
export const updateServiceToken = createAsyncThunk(
  'serviceToken/update',
  async ({ id, ...updateData }, { rejectWithValue }) => {
    try {
      const res = await axiosClient.put(`/admin/service-tokens/${id}`, updateData);
      return res.data.serviceToken;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update service token');
    }
  }
);

// Revoke a service token
export const revokeServiceToken = createAsyncThunk(
  'serviceToken/revoke',
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.post(`/admin/service-tokens/${id}/revoke`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to revoke service token');
    }
  }
);

// Regenerate a service token
export const regenerateServiceToken = createAsyncThunk(
  'serviceToken/regenerate',
  async (id, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post(`/admin/service-tokens/${id}/regenerate`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to regenerate service token');
    }
  }
);

// Delete a service token
export const deleteServiceToken = createAsyncThunk(
  'serviceToken/delete',
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.delete(`/admin/service-tokens/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete service token');
    }
  }
);

const serviceTokenSlice = createSlice({
  name: 'serviceToken',
  initialState: {
    tokens: [],
    loading: false,
    error: null,
    lastCreatedToken: null, // Store the raw token when created (shown only once)
    lastRegeneratedToken: null, // Store the raw token when regenerated (shown only once)
  },
  reducers: {
    clearLastCreatedToken: (state) => {
      state.lastCreatedToken = null;
    },
    clearLastRegeneratedToken: (state) => {
      state.lastRegeneratedToken = null;
    },
    resetServiceTokens: (state) => {
      state.tokens = [];
      state.loading = false;
      state.error = null;
      state.lastCreatedToken = null;
      state.lastRegeneratedToken = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all
      .addCase(fetchServiceTokens.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchServiceTokens.fulfilled, (state, action) => {
        state.loading = false;
        state.tokens = action.payload;
      })
      .addCase(fetchServiceTokens.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create
      .addCase(createServiceToken.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createServiceToken.fulfilled, (state, action) => {
        state.loading = false;
        state.lastCreatedToken = action.payload.serviceToken;
        // Add to tokens list (without the raw token)
        state.tokens.unshift({
          ...action.payload.serviceToken,
          token: undefined,
          status: 'active',
        });
      })
      .addCase(createServiceToken.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update
      .addCase(updateServiceToken.fulfilled, (state, action) => {
        const index = state.tokens.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.tokens[index] = { ...state.tokens[index], ...action.payload };
        }
      })
      // Revoke
      .addCase(revokeServiceToken.fulfilled, (state, action) => {
        const index = state.tokens.findIndex((t) => t.id === action.payload);
        if (index !== -1) {
          state.tokens[index].status = 'revoked';
          state.tokens[index].isActive = false;
          state.tokens[index].revokedAt = new Date().toISOString();
        }
      })
      // Regenerate
      .addCase(regenerateServiceToken.fulfilled, (state, action) => {
        state.lastRegeneratedToken = action.payload.serviceToken;
        const index = state.tokens.findIndex((t) => t.id === action.payload.serviceToken.id);
        if (index !== -1) {
          state.tokens[index].usageCount = 0;
          state.tokens[index].lastUsedAt = null;
        }
      })
      // Delete
      .addCase(deleteServiceToken.fulfilled, (state, action) => {
        state.tokens = state.tokens.filter((t) => t.id !== action.payload);
      });
  },
});

export const { clearLastCreatedToken, clearLastRegeneratedToken, resetServiceTokens } =
  serviceTokenSlice.actions;

export default serviceTokenSlice.reducer;

