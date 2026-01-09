import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { Spin } from 'antd'
import { 
  selectIsAuthenticated, 
  selectIsCheckingAuth,
  checkAuthStatus 
} from './store/slices/authSlice'

// Pages
import LoginPage from './pages/LoginPage'
import ModeSelectorPage from './pages/ModeSelectorPage'
import PreOrderPage from './pages/PreOrderPage'
import NewOrderPage from './pages/NewOrderPage'

// Protected route wrapper
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const isCheckingAuth = useSelector(selectIsCheckingAuth)
  
  // Show loading while checking auth status
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-midnight-900">
        <div className="text-center">
          <Spin size="large" />
          <p className="text-slate-400 mt-4">Checking session...</p>
        </div>
      </div>
    )
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  
  return children
}

// Public route - redirect to home if authenticated
const PublicRoute = ({ children }) => {
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const isCheckingAuth = useSelector(selectIsCheckingAuth)
  
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-midnight-900">
        <Spin size="large" />
      </div>
    )
  }
  
  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }
  
  return children
}

function App() {
  const dispatch = useDispatch()

  // Check auth status on app load
  useEffect(() => {
    dispatch(checkAuthStatus())
  }, [dispatch])

  return (
    <div className="min-h-screen">
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        } />
        
        {/* Protected routes */}
        <Route path="/" element={
          <ProtectedRoute>
            <ModeSelectorPage />
          </ProtectedRoute>
        } />
        
        <Route path="/pre-order" element={
          <ProtectedRoute>
            <PreOrderPage />
          </ProtectedRoute>
        } />
        
        <Route path="/new-order" element={
          <ProtectedRoute>
            <NewOrderPage />
          </ProtectedRoute>
        } />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
