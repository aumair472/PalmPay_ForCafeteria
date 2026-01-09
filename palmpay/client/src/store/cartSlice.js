import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [], // { foodId, name, price, quantity }
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action) {
      const { foodId, name, price } = action.payload;
      const existing = state.items.find(item => item.foodId === foodId);
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items.push({ foodId, name, price, quantity: 1 });
      }
    },
    removeFromCart(state, action) {
      const foodId = action.payload;
      state.items = state.items.filter(item => item.foodId !== foodId);
    },
    updateQuantity(state, action) {
      const { foodId, quantity } = action.payload;
      const item = state.items.find(i => i.foodId === foodId);
      if (item) {
        if (quantity <= 0) {
          state.items = state.items.filter(i => i.foodId !== foodId);
        } else {
          item.quantity = quantity;
        }
      }
    },
    incrementQuantity(state, action) {
      const foodId = action.payload;
      const item = state.items.find(i => i.foodId === foodId);
      if (item) {
        item.quantity += 1;
      }
    },
    decrementQuantity(state, action) {
      const foodId = action.payload;
      const item = state.items.find(i => i.foodId === foodId);
      if (item) {
        if (item.quantity <= 1) {
          state.items = state.items.filter(i => i.foodId !== foodId);
        } else {
          item.quantity -= 1;
        }
      }
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  incrementQuantity,
  decrementQuantity,
  clearCart,
} = cartSlice.actions;

// Selectors
export const selectCartItems = (state) => state.cart.items;
export const selectCartTotal = (state) =>
  state.cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
export const selectCartCount = (state) =>
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);

export default cartSlice.reducer;

