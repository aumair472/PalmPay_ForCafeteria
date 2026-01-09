import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { Input, Button, App } from 'antd'
import { MailOutlined, LockOutlined } from '@ant-design/icons'
import { 
  loginTeller, 
  clearError,
  selectIsLoading,
  selectAuthError,
  selectIsAuthenticated
} from '../store/slices/authSlice'

const LoginPage = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { message } = App.useApp()
  
  const isLoading = useSelector(selectIsLoading)
  const error = useSelector(selectAuthError)
  const isAuthenticated = useSelector(selectIsAuthenticated)
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    if (error) {
      message.error(error)
      dispatch(clearError())
    }
  }, [error, dispatch, message])

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!email.trim() || !password.trim()) {
      message.warning('Please enter email and password')
      return
    }

    const result = await dispatch(loginTeller({ 
      email: email.trim(), 
      password 
    }))
    
    if (loginTeller.fulfilled.match(result)) {
      message.success('Welcome to PalmPOS!')
      navigate('/')
    }
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gradient-to-br from-midnight-900 via-midnight-800 to-midnight-900 relative">
      {/* Background effects - covers entire page */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-palm-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-palm-600/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] rounded-full bg-palm-500/5 blur-3xl" />
      </div>

      {/* Grid pattern - covers entire page */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2322c55e' fill-opacity='1'%3E%3Ccircle cx='7' cy='7' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col items-center justify-center p-12">

        {/* Content */}
        <div className="relative z-10 text-center fade-in">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-palm-500 to-palm-600 shadow-glow-lg mb-8">
            <svg className="w-12 h-12 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C9.243 2 7 4.243 7 7v3H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2h-1V7c0-2.757-2.243-5-5-5zm0 2c1.654 0 3 1.346 3 3v3H9V7c0-1.654 1.346-3 3-3zm-1 10.414V17a1 1 0 102 0v-2.586a1.5 1.5 0 10-2 0z"/>
            </svg>
          </div>
          
          <h1 className="font-display text-5xl font-bold text-white mb-4">
            Palm<span className="text-palm-400">POS</span>
          </h1>
          <p className="text-slate-400 text-xl mb-8">Cafeteria Point of Sale</p>
          
          <div className="flex items-center justify-center gap-6 text-slate-500">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-palm-500"></div>
              <span className="text-sm">Fast Checkout</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-palm-500"></div>
              <span className="text-sm">Palm Verification</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-palm-500"></div>
              <span className="text-sm">Secure</span>
            </div>
          </div>
        </div>

        {/* Footer on left side */}
        <div className="absolute bottom-6 left-0 right-0 text-center">
          <p className="text-slate-600 text-sm">Powered by PalmPay</p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md fade-in">
          {/* Mobile Logo - only shows on small screens */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-palm-500 to-palm-600 shadow-glow mb-4">
              <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C9.243 2 7 4.243 7 7v3H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2h-1V7c0-2.757-2.243-5-5-5zm0 2c1.654 0 3 1.346 3 3v3H9V7c0-1.654 1.346-3 3-3zm-1 10.414V17a1 1 0 102 0v-2.586a1.5 1.5 0 10-2 0z"/>
              </svg>
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              Palm<span className="text-palm-400">POS</span>
            </h1>
          </div>

          {/* Login Form Card */}
          <div className="bg-midnight-700/50 backdrop-blur-xl rounded-2xl border border-midnight-600 p-8">
            <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
            <p className="text-slate-400 mb-6">Sign in to your teller account</p>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">
                  Email Address
                </label>
                <Input
                  size="large"
                  type="email"
                  prefix={<MailOutlined className="text-slate-500" />}
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">
                  Password
                </label>
                <Input.Password
                  size="large"
                  prefix={<LockOutlined className="text-slate-500" />}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12"
                />
              </div>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={isLoading}
                className="w-full h-12 text-lg font-semibold mt-2"
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>

            <p className="text-slate-500 text-sm text-center mt-6">
              Contact admin if you need access
            </p>
          </div>

          {/* Mobile footer */}
          <p className="lg:hidden text-center text-slate-600 text-sm mt-6">
            PalmPOS v1.0 • Powered by PalmPay
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
