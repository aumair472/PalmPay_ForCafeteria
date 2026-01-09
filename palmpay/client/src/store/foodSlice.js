import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient.js';

export const fetchFoods = createAsyncThunk(
  'food/fetchFoods',
  async (category, { rejectWithValue }) => {
    try {
      const params = category ? { category } : {};
      const res = await axiosClient.get('/foods', { params });
      return res.data.foods;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch foods');
    }
  }
);

export const fetchCategories = createAsyncThunk(
  'food/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosClient.get('/foods/categories');
      return res.data.categories;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch categories');
    }
  }
);

export const createFood = createAsyncThunk(
  'food/createFood',
  async (foodData, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      Object.entries(foodData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });
      const res = await axiosClient.post('/foods', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.food;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create food');
    }
  }
);

export const updateFood = createAsyncThunk(
  'food/updateFood',
  async ({ id, ...foodData }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      Object.entries(foodData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });
      const res = await axiosClient.put(`/foods/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.food;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update food');
    }
  }
);

export const deleteFood = createAsyncThunk(
  'food/deleteFood',
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.delete(`/foods/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete food');
    }
  }
);

const initialState = {
  items: [],
  categories: [],
  loading: false,
  error: null,
};

const foodSlice = createSlice({
  name: 'food',
  initialState,
  reducers: {
    clearFoodError(state) {
      state.error = null;
    },
    resetFood() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch foods
      .addCase(fetchFoods.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFoods.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchFoods.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch categories
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      // Create food
      .addCase(createFood.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFood.fulfilled, (state, action) => {
        state.loading = false;
        state.items.push(action.payload);
      })
      .addCase(createFood.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update food
      .addCase(updateFood.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateFood.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.items.findIndex(f => f._id === action.payload._id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateFood.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete food
      .addCase(deleteFood.fulfilled, (state, action) => {
        state.items = state.items.filter(f => f._id !== action.payload);
      });
  },
});

export const { clearFoodError, resetFood } = foodSlice.actions;
export default foodSlice.reducer;

