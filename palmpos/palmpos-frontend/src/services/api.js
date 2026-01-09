import axios from 'axios'
import { store } from '../store'
import { logoutTeller } from '../store/slices/authSlice'

/**
 * PalmPOS API Integration
 * 
 * UNIFIED AUTH: Single cookie-based JWT authentication via PalmPOS backend
 * 
 * Architecture:
 * - PalmPOS Backend (localhost:5002): Handles auth + palm verification + orders
 * - PalmPay Public API (via proxy): Food items, categories, pre-orders
 * 
 * Auth Flow:
 * 1. Login → PalmPOS backend sets JWT in httpOnly cookie
 * 2. All subsequent requests include cookie automatically
 * 3. No session tokens to manage
 */

// =============================================================================
// API CLIENTS
// =============================================================================

// PalmPOS Backend - Main API for auth, orders, palm verification
const palmposApi = axios.create({
  baseURL: 'http://localhost:5002/api',
  timeout: 15000,
  withCredentials: true, // IMPORTANT: Include JWT cookie in all requests
  headers: {
    'Content-Type': 'application/json'
  }
})

// PalmPay Public API - For food menu (via Vite proxy to avoid CORS)
const palmpayApi = axios.create({
  baseURL: '/api/public',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${import.meta.env.VITE_PALMPAY_SERVICE_TOKEN || 'ppt_LI9qYbDGlgnuqmrrFDq-AW6wVDEHdsGGcnDF-kjSGW0'}`
  }
})

// Response interceptor for auth errors
palmposApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const data = error.response?.data
      const message = data?.message || ''
      
      // Only logout/redirect for actual authentication failures
      // NOT for palm verification failures (which have 'reason' field)
      const isAuthError = message.includes('Not authorized') || 
                          message.includes('no token') ||
                          message.includes('invalid token') ||
                          message.includes('deactivated')
      
      // Palm verification failures have 'reason' field, not 'message'
      const isPalmError = data?.reason && (
        data.reason.includes('Palm not recognized') ||
        data.reason.includes('not recognized')
      )
      
      if (isAuthError && !isPalmError) {
        // Session expired or invalid - logout and redirect
        store.dispatch(logoutTeller())
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
      // For palm errors, just reject - let the component handle it
    }
    return Promise.reject(error)
  }
)

// Export default for backward compatibility
export default palmpayApi

// =============================================================================
// AUTHENTICATION SERVICE
// Uses cookie-based JWT - no tokens to manage!
// =============================================================================
export const palmposAuthService = {
  /**
   * Login with email and password
   * Sets JWT cookie automatically (httpOnly, secure)
   */
  login: (email, password) =>
    palmposApi.post('/auth/login', { email, password }),

  /**
   * Get current authenticated teller
   * Uses JWT from cookie
   */
  getMe: () =>
    palmposApi.get('/auth/me'),

  /**
   * Logout - clears JWT cookie
   */
  logout: () =>
    palmposApi.post('/auth/logout'),

  /**
   * Refresh token (extends session)
   */
  refresh: () =>
    palmposApi.post('/auth/refresh')
}

// Legacy alias for backward compatibility
export const authService = {
  login: palmposAuthService.login,
  logout: palmposAuthService.logout
}

// =============================================================================
// FOOD SERVICE
// Get food items from PalmPay public API
// =============================================================================
export const foodService = {
  /**
   * Get all available food items
   */
  getFoods: (category, includeUnavailable = false) =>
    palmpayApi.get('/foods', {
      params: { category, includeUnavailable }
    }),

  /**
   * Get a specific food item by ID
   */
  getFoodById: (id) =>
    palmpayApi.get(`/foods/${id}`),

  /**
   * Get all food categories
   */
  getCategories: () =>
    palmpayApi.get('/categories'),

  /**
   * Get menu (foods grouped by category)
   */
  getMenu: async () => {
    try {
      const [categoriesRes, foodsRes] = await Promise.all([
        palmpayApi.get('/categories'),
        palmpayApi.get('/foods')
      ])

      const categories = categoriesRes.data.categories || []
      const foods = foodsRes.data.foods || []

      const menu = categories.map(categoryName => ({
        category: {
          _id: categoryName,
          name: categoryName,
          icon: getCategoryIcon(categoryName)
        },
        items: foods.filter(food => food.category === categoryName).map(food => ({
          _id: food.id,
          name: food.name,
          description: food.description,
          price: food.price,
          image: food.image,
          isAvailable: food.available
        }))
      }))

      return { data: { data: { menu } } }
    } catch (error) {
      throw error
    }
  }
}

// Helper to get category emoji icons
function getCategoryIcon(category) {
  const icons = {
    'Beverages': '🥤',
    'Snacks': '🍟',
    'Main Dishes': '🍛',
    'Desserts': '🍰',
    'Breakfast': '🍳',
    'Rice Meals': '🍚',
    'Sandwiches': '🥪',
    'Salads': '🥗',
    'Pasta': '🍝',
    'default': '🍽️'
  }
  return icons[category] || icons.default
}

// =============================================================================
// ORDER SERVICE
// Create and manage orders via PalmPOS backend
// =============================================================================
export const orderService = {
  /**
   * Create a new walk-in order
   * @param {Array} items - Array of { foodItemId, name, price, quantity }
   */
  create: (items) =>
    palmposApi.post('/orders', { items }),

  /**
   * Lookup a pre-booked order by code
   * @param {string} orderCode - e.g., "PALM-RIVER-BLUE-7429"
   */
  getByCode: (orderCode) =>
    palmpayApi.get(`/orders/lookup/${orderCode}`),

  /**
   * Complete a pre-booked order (after palm verification)
   */
  complete: (orderCode, data = {}) =>
    palmpayApi.post(`/orders/${orderCode}/complete`, {
      tellerId: data.tellerId,
      palmVerified: data.palmVerified || true
    }),

  /**
   * Get order by ID (alias for getByCode)
   */
  getById: (orderId) =>
    palmpayApi.get(`/orders/lookup/${orderId}`)
}

// =============================================================================
// TRANSACTION SERVICE
// Direct sales and transaction history
// =============================================================================
export const transactionService = {
  /**
   * Create direct transaction (walk-in sale at counter)
   */
  createDirect: (customerEmail, items, tellerId) =>
    palmpayApi.post('/transactions/direct', {
      customerEmail,
      items: items.map(item => ({
        foodId: item.foodId || item._id,
        quantity: item.quantity
      })),
      tellerId
    }),

  /**
   * Get transaction by order
   */
  getByOrder: async (orderId) => {
    return { data: { data: { transactions: [] } } }
  }
}

// =============================================================================
// PALM SERVICE
// Palm verification via PalmPOS backend
// =============================================================================
export const palmService = {
  /**
   * Unified palm verification and payment
   * @param {string} orderId - Order code
   * @param {number} amount - Total amount
   * @param {string} flowType - "preorder" or "new_order"
   * @param {File} palmImage - Palm image file
   */
  verifyAndPay: async (orderId, amount, flowType, palmImage) => {
    const formData = new FormData()
    formData.append('order_id', orderId)
    formData.append('amount', amount.toString())
    formData.append('flow_type', flowType)
    formData.append('image', palmImage)

    const response = await palmposApi.post('/palmpos/palm-verify', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 30000 // Increased timeout for ML processing
    })

    return response
  },

  /**
   * Check palm service health
   */
  checkHealth: () =>
    palmposApi.get('/palmpos/health')
}

// =============================================================================
// API CONFIGURATION
// =============================================================================
export const apiConfig = {
  palmposBaseUrl: 'http://localhost:5002/api',
  palmpayBaseUrl: '/api/public',

  /**
   * Update service token for PalmPay API
   */
  setServiceToken: (token) => {
    palmpayApi.defaults.headers.common['Authorization'] = `Bearer ${token}`
  },

  /**
   * Check API connections
   */
  checkConnections: async () => {
    const results = { palmpos: false, palmpay: false }
    
    try {
      await palmposApi.get('/health')
      results.palmpos = true
    } catch (e) {
      console.warn('PalmPOS backend not reachable')
    }
    
    try {
      await palmpayApi.get('/health')
      results.palmpay = true
    } catch (e) {
      console.warn('PalmPay API not reachable')
    }
    
    return results
  }
}
