import { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { Button, App } from 'antd'
import { 
  QrcodeOutlined, 
  ShoppingCartOutlined, 
  LogoutOutlined
} from '@ant-design/icons'
import { logoutTeller, selectTeller } from '../store/slices/authSlice'
import { clearCart } from '../store/slices/cartSlice'

const ModeSelectorPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const teller = useSelector(selectTeller)
  const { message } = App.useApp()

  // Clear success state from navigation to prevent duplicate messages on refresh
  useEffect(() => {
    if (location.state?.transactionSuccess || location.state?.orderCompleted) {
      // Clear the state without showing message (already shown in order pages)
      navigate('/', { replace: true, state: {} })
    }
  }, [location.state, navigate])

  const handleLogout = async () => {
    dispatch(clearCart())
    await dispatch(logoutTeller())
    message.success('Logged out successfully')
    navigate('/login')
  }

  const handlePreOrder = () => {
    dispatch(clearCart())
    navigate('/pre-order')
  }

  const handleNewOrder = () => {
    dispatch(clearCart())
    navigate('/new-order')
  }

  return (
    <div className="h-screen flex flex-col relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-palm-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-palm-600/10 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 bg-midnight-800/60 backdrop-blur-lg border-b border-midnight-600 shrink-0">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-palm-500 to-palm-600 flex items-center justify-center">
              <span className="text-white font-bold text-lg">P</span>
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">PalmPOS</h1>
              <p className="text-slate-400 text-sm">Connected to PalmPay</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right mr-4">
              <p className="text-white font-medium">{teller?.name}</p>
              <p className="text-slate-400 text-sm">{teller?.email}</p>
            </div>
            <Button 
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              className="border-midnight-500 text-slate-300 hover:border-red-500 hover:text-red-400"
            >
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex items-center justify-center p-6 relative z-10 overflow-hidden">
        <div className="w-full max-w-4xl">
          {/* Welcome message */}
          <div className="text-center mb-8 fade-in">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-2">
              Welcome, <span className="text-palm-400">{teller?.name?.split(' ')[0]}</span>
            </h2>
            <p className="text-slate-400 text-lg">Select checkout mode to begin</p>
          </div>

          {/* Mode selection cards */}
          <div className="grid md:grid-cols-2 gap-5 stagger-fade-in">
            {/* Pre-order checkout */}
            <button 
              onClick={handlePreOrder}
              className="group bg-midnight-800/60 backdrop-blur-lg rounded-2xl border border-midnight-600 p-6 text-left transition-all duration-300 hover:border-palm-500/50 hover:shadow-glow card-hover"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <QrcodeOutlined className="text-2xl text-white" />
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-2">
                Pre-Order Checkout
              </h3>
              <p className="text-slate-400 text-sm mb-4">
                Customer has an existing order code from the PalmPay app. Enter the code to retrieve and process their order.
              </p>
              <div className="flex items-center gap-2 text-palm-400 font-medium text-sm">
                <span>Enter order code</span>
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </button>

            {/* New order */}
            <button 
              onClick={handleNewOrder}
              className="group bg-midnight-800/60 backdrop-blur-lg rounded-2xl border border-midnight-600 p-6 text-left transition-all duration-300 hover:border-palm-500/50 hover:shadow-glow card-hover"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-palm-500 to-palm-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <ShoppingCartOutlined className="text-2xl text-white" />
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-2">
                Walk-in Order
              </h3>
              <p className="text-slate-400 text-sm mb-4">
                Direct sale at counter. Browse menu, add items to cart, and complete payment with customer's PalmPay account.
              </p>
              <div className="flex items-center gap-2 text-palm-400 font-medium text-sm">
                <span>Browse menu</span>
                <svg className="w-4 h-4 transform group-hover:translate-x-2 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-3 text-center text-slate-600 text-sm border-t border-midnight-700/50 shrink-0">
        PalmPOS v1.0 • Powered by PalmPay
      </footer>
    </div>
  )
}

export default ModeSelectorPage
