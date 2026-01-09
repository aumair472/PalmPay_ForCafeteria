import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  items: []
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem: (state, action) => {
      const item = action.payload
      const existingIndex = state.items.findIndex(i => i._id === item._id)
      
      if (existingIndex >= 0) {
        state.items[existingIndex].quantity += 1
      } else {
        state.items.push({ ...item, quantity: 1 })
      }
    },
    
    removeItem: (state, action) => {
      const itemId = action.payload
      state.items = state.items.filter(i => i._id !== itemId)
    },
    
    updateQuantity: (state, action) => {
      const { itemId, quantity } = action.payload
      if (quantity <= 0) {
        state.items = state.items.filter(i => i._id !== itemId)
      } else {
        const item = state.items.find(i => i._id === itemId)
        if (item) {
          item.quantity = quantity
        }
      }
    },
    
    incrementQuantity: (state, action) => {
      const itemId = action.payload
      const item = state.items.find(i => i._id === itemId)
      if (item) {
        item.quantity += 1
      }
    },
    
    decrementQuantity: (state, action) => {
      const itemId = action.payload
      const item = state.items.find(i => i._id === itemId)
      if (item) {
        if (item.quantity <= 1) {
          state.items = state.items.filter(i => i._id !== itemId)
        } else {
          item.quantity -= 1
        }
      }
    },
    
    clearCart: (state) => {
      state.items = []
    }
  }
})

export const {
  addItem,
  removeItem,
  updateQuantity,
  incrementQuantity,
  decrementQuantity,
  clearCart
} = cartSlice.actions

// Selectors
export const selectCartItems = (state) => state.cart.items

export const selectCartTotal = (state) => {
  return state.cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
}

export const selectCartItemCount = (state) => {
  return state.cart.items.reduce((sum, item) => sum + item.quantity, 0)
}

export const selectItemQuantity = (itemId) => (state) => {
  const item = state.cart.items.find(i => i._id === itemId)
  return item?.quantity || 0
}

export default cartSlice.reducer

