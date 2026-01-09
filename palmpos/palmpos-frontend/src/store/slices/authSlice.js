import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { palmposAuthService } from '../../services/api'

/**
 * Authentication Slice for PalmPOS
 * 
 * UNIFIED AUTH: Uses PalmPOS backend's cookie-based JWT
 * - JWT stored in httpOnly cookie (secure, no XSS risk)
 * - 8-hour expiry (matches work shifts)
 * - No separate session tokens needed
 */

// Async thunk for login
export const loginTeller = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      // Single login to PalmPOS backend - sets JWT cookie automatically
      const response = await palmposAuthService.login(email, password)
      
      if (!response.data?.success) {
        return rejectWithValue(response.data?.message || 'Login failed')
      }
      
      const { teller } = response.data.data
      
      // Store auth state in localStorage for persistence check
      localStorage.setItem('palmpos_auth', JSON.stringify({
        authenticated: true,
        teller: {
          id: teller._id,
          name: teller.name,
          email: teller.email,
          role: teller.role
        }
      }))
      // Set flag for order pages to verify authentication
      localStorage.setItem('palmpos_authenticated', 'true')
      
      return {
        teller: {
          id: teller._id,
          name: teller.name,
          email: teller.email,
          role: teller.role,
          employeeId: teller.employeeId,
          isActive: teller.isActive
        }
      }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 
        error.response?.data?.error || 
        'Login failed'
      )
    }
  }
)

// Async thunk for logout
export const logoutTeller = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await palmposAuthService.logout()
    } catch (error) {
      // Ignore logout errors - still clear local state
      console.warn('Logout API error (non-blocking):', error.message)
    }
    
    // Clear localStorage
    localStorage.removeItem('palmpos_auth')
    localStorage.removeItem('palmpos_authenticated')
    return null
  }
)

// Async thunk for checking auth status on app load
export const checkAuthStatus = createAsyncThunk(
  'auth/checkStatus',
  async (_, { rejectWithValue }) => {
    try {
      // Check localStorage first for quick UI response
      const storedAuth = localStorage.getItem('palmpos_auth')
      if (!storedAuth) {
        return rejectWithValue('No auth data found')
      }
      
      // Verify with server - this checks the JWT cookie
      const response = await palmposAuthService.getMe()
      
      if (!response.data?.success) {
        localStorage.removeItem('palmpos_auth')
        localStorage.removeItem('palmpos_authenticated')
        return rejectWithValue('Session invalid')
      }
      
      const { teller } = response.data.data
      
      // Update localStorage with fresh data
      localStorage.setItem('palmpos_auth', JSON.stringify({
        authenticated: true,
        teller: {
          id: teller._id,
          name: teller.name,
          email: teller.email,
          role: teller.role
        }
      }))
      // Set flag for order pages to verify authentication
      localStorage.setItem('palmpos_authenticated', 'true')
      
      return {
        teller: {
          id: teller._id,
          name: teller.name,
          email: teller.email,
          role: teller.role,
          employeeId: teller.employeeId,
          isActive: teller.isActive,
          walletBalance: teller.walletBalance
        }
      }
    } catch (error) {
      localStorage.removeItem('palmpos_auth')
      localStorage.removeItem('palmpos_authenticated')
      return rejectWithValue('Session validation failed')
    }
  }
)

// Async thunk for getting teller profile
export const getTellerProfile = createAsyncThunk(
  'auth/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await palmposAuthService.getMe()
      
      if (!response.data?.success) {
        return rejectWithValue('Failed to get profile')
      }
      
      return response.data.data.teller
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get profile')
    }
  }
)

// Async thunk for refreshing token
export const refreshSession = createAsyncThunk(
  'auth/refresh',
  async (_, { rejectWithValue }) => {
    try {
      const response = await palmposAuthService.refresh()
      
      if (!response.data?.success) {
        return rejectWithValue('Token refresh failed')
      }
      
      return true
    } catch (error) {
      return rejectWithValue('Token refresh failed')
    }
  }
)

const initialState = {
  teller: null,
  isAuthenticated: false,
  isLoading: false,
  isCheckingAuth: true,
  error: null
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    setAuthChecked: (state) => {
      state.isCheckingAuth = false
    }
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginTeller.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(loginTeller.fulfilled, (state, action) => {
        state.isLoading = false
        state.teller = action.payload.teller
        state.isAuthenticated = true
        state.error = null
      })
      .addCase(loginTeller.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload
        state.isAuthenticated = false
        state.teller = null
      })
      // Logout
      .addCase(logoutTeller.pending, (state) => {
        state.isLoading = true
      })
      .addCase(logoutTeller.fulfilled, (state) => {
        state.isLoading = false
        state.teller = null
        state.isAuthenticated = false
        state.error = null
      })
      .addCase(logoutTeller.rejected, (state) => {
        // Still clear state even if API fails
        state.isLoading = false
        state.teller = null
        state.isAuthenticated = false
      })
      // Check auth status
      .addCase(checkAuthStatus.pending, (state) => {
        state.isCheckingAuth = true
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.isCheckingAuth = false
        state.teller = action.payload.teller
        state.isAuthenticated = true
      })
      .addCase(checkAuthStatus.rejected, (state) => {
        state.isCheckingAuth = false
        state.teller = null
        state.isAuthenticated = false
      })
      // Get profile
      .addCase(getTellerProfile.fulfilled, (state, action) => {
        state.teller = action.payload
      })
      // Refresh session
      .addCase(refreshSession.rejected, (state) => {
        // If refresh fails, log out
        state.teller = null
        state.isAuthenticated = false
        localStorage.removeItem('palmpos_auth')
        localStorage.removeItem('palmpos_authenticated')
      })
  }
})

export const { clearError, setAuthChecked } = authSlice.actions

// Selectors
export const selectAuth = (state) => state.auth
export const selectTeller = (state) => state.auth.teller
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated
export const selectIsLoading = (state) => state.auth.isLoading
export const selectAuthError = (state) => state.auth.error
export const selectIsCheckingAuth = (state) => state.auth.isCheckingAuth

export default authSlice.reducer
