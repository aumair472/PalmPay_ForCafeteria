import { useState, useRef, useEffect } from 'react'
import UTIF from 'utif'
import { useNavigate } from 'react-router-dom'
import { Button, Spin, Modal, App } from 'antd'
import {
  ArrowLeftOutlined,
  SearchOutlined,
  CameraOutlined,
  CheckCircleFilled,
  LoadingOutlined,
  CloseCircleFilled,
  ShoppingOutlined,
  UserOutlined,
  DollarOutlined
} from '@ant-design/icons'
import { useSelector } from 'react-redux'
import { orderService, palmService } from '../services/api'
import { selectTeller } from '../store/slices/authSlice'

// Helper function to decode TIFF and convert to displayable PNG
const decodeTiffToDataUrl = async (arrayBuffer) => {
  try {
    const ifds = UTIF.decode(arrayBuffer)
    if (ifds.length === 0) throw new Error('No images found in TIFF')
    
    UTIF.decodeImage(arrayBuffer, ifds[0])
    const firstImage = ifds[0]
    
    const rgba = UTIF.toRGBA8(firstImage)
    
    const canvas = document.createElement('canvas')
    canvas.width = firstImage.width
    canvas.height = firstImage.height
    const ctx = canvas.getContext('2d')
    
    const imageData = new ImageData(new Uint8ClampedArray(rgba), firstImage.width, firstImage.height)
    ctx.putImageData(imageData, 0, 0)
    
    return canvas.toDataURL('image/png')
  } catch (error) {
    console.error('TIFF decode error:', error)
    throw error
  }
}

const PreOrderPage = () => {
  const navigate = useNavigate()
  const teller = useSelector(selectTeller)
  const { message } = App.useApp()
  const inputRef = useRef(null)

  const [orderCode, setOrderCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState(null)
  const [error, setError] = useState(null)

  // Palm verification state
  const [showPalmModal, setShowPalmModal] = useState(false)
  const [palmImage, setPalmImage] = useState(null)
  const [palmImagePreview, setPalmImagePreview] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState(null)

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Handle input change with formatting
  const handleInputChange = (e) => {
    let value = e.target.value.toUpperCase()
    // Remove any characters that aren't allowed
    value = value.replace(/[^A-Z0-9-]/g, '')
    setOrderCode(value)
    setError(null)
  }

  // Handle key press for search
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && orderCode.trim()) {
      handleSearch()
    }
  }

  // Search for order
  const handleSearch = async () => {
    if (!orderCode.trim()) {
      message.warning('Please enter an order code')
      return
    }

    setLoading(true)
    setError(null)
    setOrder(null)

    try {
      const response = await orderService.getByCode(orderCode.trim())
      setOrder(response.data.order)
    } catch (err) {
      const errorMsg = err.response?.data?.error ||
        err.response?.data?.message ||
        'Order not found'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  // Clear and reset
  const handleClear = () => {
    setOrderCode('')
    setOrder(null)
    setError(null)
    inputRef.current?.focus()
  }

  // Open palm verification
  const handleProceed = () => {
    if (order && order.canCheckout) {
      setPalmImage(null)
      setPalmImagePreview(null)
      setVerificationStatus(null)
      setShowPalmModal(true)
    }
  }

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const fileName = file.name.toLowerCase()
      const isImageByExtension = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.tiff', '.tif', '.bmp'].some(ext => fileName.endsWith(ext))
      const isImageByType = file.type.startsWith('image/')
      
      if (!isImageByType && !isImageByExtension) {
        message.error('Please select an image file')
        e.target.value = ''
        return
      }

      const isTiff = file.type.toLowerCase().includes('tiff') || 
        fileName.endsWith('.tiff') || 
        fileName.endsWith('.tif')

      setPalmImage(file)

      const arrayBuffer = await file.arrayBuffer()
      const uint8 = new Uint8Array(arrayBuffer)
      
      const isTiffContent = (uint8[0] === 0x49 && uint8[1] === 0x49 && uint8[2] === 0x2A) ||
                           (uint8[0] === 0x4D && uint8[1] === 0x4D && uint8[3] === 0x2A)
      
      if (isTiff || isTiffContent) {
        message.loading('Decoding TIFF image...')
        
        try {
          const pngDataUrl = await decodeTiffToDataUrl(arrayBuffer)
          setPalmImagePreview(pngDataUrl)
          message.success('Palm image selected')
        } catch (decodeError) {
          setPalmImagePreview('tiff')
          message.warning('TIFF preview failed, but you can still proceed')
        }
      } else {
        const reader = new FileReader()
        reader.onload = (event) => {
          setPalmImagePreview(event.target.result)
          message.success('Palm image selected')
        }
        reader.onerror = () => {
          message.error('Could not read image file')
          setPalmImagePreview(null)
        }
        reader.readAsDataURL(file)
      }
    } catch (error) {
      message.error('Failed to process image. Please try again.')
    }
  }

  const handleVerifyAndComplete = async () => {
    if (!palmImage) {
      message.warning('Please upload a palm image')
      return
    }

    const isPalmposAuthenticated = localStorage.getItem('palmpos_authenticated') === 'true'
    if (!isPalmposAuthenticated) {
      message.error('PalmPOS authentication required. Please login again.')
      return
    }

    setVerifying(true)
    setVerificationStatus(null)

    try {
      const response = await palmService.verifyAndPay(
        order.orderCode,
        order.totalAmount,
        'preorder',
        palmImage
      )

      if (response.data.status === 'success') {
        setVerificationStatus('success')
        setVerifying(false)
        setProcessing(true)

        await new Promise(resolve => setTimeout(resolve, 1000))

        message.success(`Order completed! Paid by ${response.data.user_name}`)
        setShowPalmModal(false)

        navigate('/', {
          state: {
            orderCompleted: true,
            orderCode: order.orderCode,
            amount: order.totalAmount,
            userName: response.data.user_name,
            bestScore: response.data.best_score
          }
        })
      } else {
        setVerificationStatus('error')
        message.error(response.data.reason || 'Palm verification failed')
      }
    } catch (error) {
      setVerificationStatus('error')

      const status = error.response?.status
      const data = error.response?.data
      const errorMessage = error.message

      if (status === 401 && (errorMessage?.includes('Not authenticated') || data?.message?.includes('Not authorized'))) {
        message.error('Session expired. Please login again.')
        localStorage.removeItem('palmpos_authenticated')
      } else if (status === 401) {
        message.error(data?.reason || 'Palm not recognized. Please try again.')
      } else if (status === 402) {
        const shortfall = data?.shortfall || 0
        message.error(`Insufficient balance. Need Rs${shortfall.toFixed(2)} more.`)
      } else if (status === 503) {
        message.error('Palm Recognition Service is unavailable.')
      } else {
        const errorMsg = data?.reason || data?.message || errorMessage || 'Failed to complete order'
        message.error(errorMsg)
      }
    } finally {
      setVerifying(false)
      setProcessing(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-midnight-900 via-midnight-800 to-midnight-900">
      {/* Header */}
      <header className="bg-midnight-800/80 backdrop-blur-xl border-b border-midnight-600/50">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/')}
            className="mr-5 !border-midnight-600 !text-slate-300 hover:!border-palm-500 hover:!text-palm-400"
            size="large"
          >
            Back
          </Button>
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">Order Lookup</h1>
            <p className="text-slate-400 text-sm mt-0.5">Enter order code to view details</p>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 p-6 lg:p-10">
        <div className="max-w-5xl mx-auto">
          
          {/* Order Code Input Section */}
          <div className="fade-in mb-8">
            <div className="bg-midnight-800/70 backdrop-blur-xl rounded-3xl border border-midnight-600/50 p-8 shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-palm-500/20 flex items-center justify-center">
                  <ShoppingOutlined className="text-palm-400 text-xl" />
                </div>
                <h2 className="text-xl font-semibold text-white">Enter Order Code</h2>
              </div>
              
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={orderCode}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="PP-XXXX"
                    className="w-full h-16 px-6 text-2xl font-mono font-bold tracking-widest rounded-2xl
                      bg-midnight-900/80 border-2 border-midnight-600 text-palm-400
                      placeholder:text-midnight-500 placeholder:font-normal
                      focus:border-palm-500 focus:outline-none focus:ring-4 focus:ring-palm-500/20
                      transition-all duration-200"
                  />
                  {orderCode && (
                    <button
                      onClick={handleClear}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      <CloseCircleFilled className="text-xl" />
                    </button>
                  )}
                </div>
                <Button
                  type="primary"
                  size="large"
                  icon={<SearchOutlined />}
                  onClick={handleSearch}
                  loading={loading}
                  disabled={!orderCode.trim()}
                  className="h-16 px-8 text-lg font-semibold !rounded-2xl"
                >
                  Search
                </Button>
              </div>
              
              <p className="text-slate-500 text-sm mt-4 text-center">
                Format: <span className="text-slate-400 font-mono">PP-XXXX</span> (e.g., PP-1234)
              </p>
            </div>
          </div>

          {/* Order Details Section */}
          <div className="fade-in" style={{ animationDelay: '0.1s' }}>
            <div className="bg-midnight-800/70 backdrop-blur-xl rounded-3xl border border-midnight-600/50 p-8 shadow-2xl min-h-[400px]">
              
              {/* Loading State */}
              {loading && (
                <div className="flex flex-col items-center justify-center h-80">
                  <Spin size="large" />
                  <p className="text-slate-400 mt-4">Searching for order...</p>
                </div>
              )}

              {/* Empty State */}
              {!loading && !order && !error && (
                <div className="flex flex-col items-center justify-center h-80 text-center">
                  <div className="w-24 h-24 rounded-full bg-midnight-700/50 flex items-center justify-center mb-6">
                    <ShoppingOutlined className="text-5xl text-midnight-500" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-400 mb-2">No Order Selected</h3>
                  <p className="text-slate-500 max-w-sm">
                    Enter an order code above to view order details and process payment
                  </p>
                </div>
              )}

              {/* Error State */}
              {error && !order && (
                <div className="flex flex-col items-center justify-center h-80 text-center">
                  <div className="w-24 h-24 rounded-full bg-red-500/10 flex items-center justify-center mb-6">
                    <CloseCircleFilled className="text-5xl text-red-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-red-400 mb-2">{error}</h3>
                  <p className="text-slate-500 max-w-sm">
                    Please check the order code and try again
                  </p>
                  <Button 
                    onClick={handleClear} 
                    className="mt-6 !border-midnight-600 !text-slate-300"
                  >
                    Try Another Code
                  </Button>
                </div>
              )}

              {/* Order Found */}
              {order && (
                <div className="space-y-6">
                  {/* Order Header */}
                  <div className="flex items-start justify-between pb-6 border-b border-midnight-600/50">
                    <div>
                      <p className="text-slate-500 text-sm mb-1">Order Code</p>
                      <p className="font-mono text-3xl font-bold text-palm-400 tracking-wider">{order.orderCode}</p>
                    </div>
                    <span className={`
                      px-4 py-2 rounded-full text-sm font-semibold uppercase tracking-wide
                      ${order.status === 'pending' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : ''}
                      ${order.status === 'completed' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : ''}
                      ${order.status === 'expired' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : ''}
                      ${order.status === 'cancelled' ? 'bg-slate-500/20 text-slate-400 border border-slate-500/30' : ''}
                    `}>
                      {order.status}
                    </span>
                  </div>

                  {/* Customer Info */}
                  {order.customer && (
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-midnight-700/40 border border-midnight-600/30">
                      <div className="w-12 h-12 rounded-full bg-palm-500/20 flex items-center justify-center">
                        <UserOutlined className="text-palm-400 text-xl" />
                      </div>
                      <div>
                        <p className="text-white font-semibold">{order.customer.name}</p>
                        <p className="text-slate-400 text-sm">{order.customer.email}</p>
                      </div>
                    </div>
                  )}

                  {/* Items List */}
                  <div>
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">Order Items</h3>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-2">
                      {order.items?.map((item, idx) => (
                        <div 
                          key={idx} 
                          className="flex justify-between items-center p-4 rounded-xl bg-midnight-700/30 border border-midnight-600/20"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-lg bg-palm-500/10 flex items-center justify-center text-palm-400 text-sm font-bold">
                              {item.quantity}
                            </span>
                            <span className="text-slate-200 font-medium">{item.name}</span>
                          </div>
                          <span className="text-palm-400 font-semibold">Rs {item.subtotal}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Total */}
                  <div className="flex items-center justify-between p-5 rounded-2xl bg-gradient-to-r from-palm-500/10 to-palm-600/5 border border-palm-500/20">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-palm-500/20 flex items-center justify-center">
                        <DollarOutlined className="text-palm-400 text-lg" />
                      </div>
                      <span className="text-lg font-semibold text-white">Total Amount</span>
                    </div>
                    <span className="text-3xl font-bold text-palm-400">Rs {order.totalAmount}</span>
                  </div>

                  {/* Action Button */}
                  {order.canCheckout ? (
                    <Button
                      type="primary"
                      size="large"
                      icon={<CameraOutlined />}
                      onClick={handleProceed}
                      className="w-full h-16 text-xl font-bold !rounded-2xl shadow-glow"
                    >
                      Verify Palm & Complete Order
                    </Button>
                  ) : (
                    <div className="text-center py-5 px-6 bg-red-500/10 rounded-2xl border border-red-500/20">
                      <p className="text-red-400 font-medium">
                        This order cannot be processed — Status: {order.status}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Palm Verification Modal */}
      <Modal
        open={showPalmModal}
        onCancel={() => !verifying && !processing && setShowPalmModal(false)}
        footer={null}
        width={500}
        centered
        closable={!verifying && !processing}
        maskClosable={!verifying && !processing}
        className="palm-modal"
      >
        <div className="text-center py-4">
          <h2 className="text-xl font-bold text-white mb-2">Palm Verification</h2>
          <p className="text-slate-400 mb-6">Upload customer's palm image to complete order</p>

          <div
            className={`
              relative w-64 h-64 mx-auto rounded-2xl overflow-hidden mb-6 bg-midnight-700
              ${palmImagePreview ? 'border-2 border-palm-500' : 'border-2 border-dashed border-midnight-500'}
              ${verificationStatus === 'success' ? 'border-2 border-green-500' : ''}
              ${verificationStatus === 'error' ? 'border-2 border-red-500' : ''}
            `}
          >
            {palmImagePreview && palmImagePreview !== 'tiff' ? (
              <img 
                src={palmImagePreview} 
                alt="Palm" 
                className="w-full h-full object-cover"
              />
            ) : palmImagePreview === 'tiff' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-palm-400 bg-midnight-600">
                <CheckCircleFilled className="text-4xl mb-2" />
                <p className="text-sm font-medium">TIFF Image Selected</p>
                <p className="text-xs text-slate-500 mt-1">Preview not available</p>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                <CameraOutlined className="text-4xl mb-2" />
                <p className="text-sm">Click to upload palm image</p>
              </div>
            )}

            {(verifying || processing) && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="absolute inset-0">
                  <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-palm-400 to-transparent palm-scan-line" />
                </div>
                <LoadingOutlined className="text-4xl text-palm-400" />
              </div>
            )}

            {verificationStatus === 'success' && (
              <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                <CheckCircleFilled className="text-6xl text-green-500" />
              </div>
            )}

            {verificationStatus === 'error' && (
              <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                <CloseCircleFilled className="text-6xl text-red-500" />
              </div>
            )}

            <input
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={verifying || processing}
            />
          </div>

          {verificationStatus === 'success' && (
            <p className="text-green-400 font-medium mb-4">✓ Completing order...</p>
          )}
          {verificationStatus === 'error' && (
            <p className="text-red-400 font-medium mb-4">✕ Verification failed. Please try again.</p>
          )}

          {/* Order summary */}
          <div className="bg-midnight-700/50 rounded-xl p-4 mb-4 text-left">
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-400">Order Code</span>
              <span className="text-palm-400 font-mono font-bold">{order?.orderCode}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Total</span>
              <span className="text-white font-bold text-lg">Rs {order?.totalAmount}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              size="large"
              onClick={() => setShowPalmModal(false)}
              disabled={verifying || processing}
              className="flex-1 h-12"
            >
              Cancel
            </Button>
            <Button
              type="primary"
              size="large"
              onClick={handleVerifyAndComplete}
              loading={verifying || processing}
              disabled={!palmImage || verifying || processing}
              className="flex-1 h-12 font-semibold"
            >
              {processing ? 'Completing...' : verifying ? 'Verifying...' : 'Complete Order'}
            </Button>
          </div>

          <p className="text-slate-500 text-xs mt-4">
            🔒 Palm image is processed securely and never stored
          </p>
        </div>
      </Modal>
    </div>
  )
}

export default PreOrderPage
