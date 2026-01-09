import { useState, useEffect } from 'react'
import UTIF from 'utif'
import { useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { Button, Spin, Badge, Modal, App } from 'antd'
import {
  ArrowLeftOutlined,
  ShoppingCartOutlined,
  PlusOutlined,
  MinusOutlined,
  DeleteOutlined,
  CameraOutlined,
  CheckCircleFilled,
  LoadingOutlined,
  CloseCircleFilled
} from '@ant-design/icons'
import { foodService, orderService, palmposAuthService, palmService } from '../services/api'
import { selectTeller } from '../store/slices/authSlice'
import {
  addItem,
  removeItem,
  incrementQuantity,
  decrementQuantity,
  clearCart,
  selectCartItems,
  selectCartTotal,
  selectCartItemCount
} from '../store/slices/cartSlice'

// Helper function to decode TIFF and convert to displayable PNG
const decodeTiffToDataUrl = async (arrayBuffer) => {
  try {
    // Decode the TIFF
    const ifds = UTIF.decode(arrayBuffer)
    if (ifds.length === 0) throw new Error('No images found in TIFF')
    
    // Decode the first image
    UTIF.decodeImage(arrayBuffer, ifds[0])
    const firstImage = ifds[0]
    
    // Convert to RGBA
    const rgba = UTIF.toRGBA8(firstImage)
    
    // Create canvas and draw the image
    const canvas = document.createElement('canvas')
    canvas.width = firstImage.width
    canvas.height = firstImage.height
    const ctx = canvas.getContext('2d')
    
    // Create ImageData from RGBA
    const imageData = new ImageData(new Uint8ClampedArray(rgba), firstImage.width, firstImage.height)
    ctx.putImageData(imageData, 0, 0)
    
    // Convert to PNG data URL
    return canvas.toDataURL('image/png')
  } catch (error) {
    console.error('TIFF decode error:', error)
    throw error
  }
}

const NewOrderPage = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { message } = App.useApp()

  const teller = useSelector(selectTeller)
  const cartItems = useSelector(selectCartItems)
  const cartTotal = useSelector(selectCartTotal)
  const cartItemCount = useSelector(selectCartItemCount)

  const [menu, setMenu] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState(null)

  // Palm verification state
  const [showPalmModal, setShowPalmModal] = useState(false)
  const [palmImage, setPalmImage] = useState(null)
  const [palmImagePreview, setPalmImagePreview] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState(null)

  useEffect(() => {
    fetchMenu()
  }, [])

  const fetchMenu = async () => {
    try {
      const response = await foodService.getMenu()
      const menuData = response.data.data.menu
      setMenu(menuData)
      if (menuData.length > 0) {
        setSelectedCategory(menuData[0].category._id)
      }
    } catch (error) {
      message.error('Failed to load menu')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = (item) => {
    dispatch(addItem(item))
    message.success(`Added ${item.name} to cart`)
  }

  const handleProceedToCheckout = () => {
    if (cartItems.length === 0) {
      message.warning('Cart is empty')
      return
    }
    // Go directly to palm verification
    setShowPalmModal(true)
    setPalmImage(null)
    setPalmImagePreview(null)
    setVerificationStatus(null)
  }

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      console.log('File selected:', file.name, 'Type:', file.type, 'Size:', file.size)
      
      // Check if it's an image by extension if type is missing
      const fileName = file.name.toLowerCase()
      const isImageByExtension = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.tiff', '.tif', '.bmp'].some(ext => fileName.endsWith(ext))
      const isImageByType = file.type.startsWith('image/')
      
      if (!isImageByType && !isImageByExtension) {
        message.error('Please select an image file')
        e.target.value = ''
        return
      }

      // Check if it's a TIFF file (browsers can't preview these)
      const isTiff = file.type.toLowerCase().includes('tiff') || 
        fileName.endsWith('.tiff') || 
        fileName.endsWith('.tif')

      setPalmImage(file)

      // Read file as ArrayBuffer first to detect format and decode TIFF if needed
      const arrayBuffer = await file.arrayBuffer()
      const uint8 = new Uint8Array(arrayBuffer)
      
      // Check if it's a TIFF by magic bytes: II* (0x49 0x49 0x2A 0x00) or MM* (0x4D 0x4D 0x00 0x2A)
      const isTiffContent = (uint8[0] === 0x49 && uint8[1] === 0x49 && uint8[2] === 0x2A) ||
                           (uint8[0] === 0x4D && uint8[1] === 0x4D && uint8[3] === 0x2A)
      
      if (isTiff || isTiffContent) {
        // TIFF file - decode it using UTIF.js
        console.log('TIFF format detected, decoding...')
        message.loading('Decoding TIFF image...')
        
        try {
          const pngDataUrl = await decodeTiffToDataUrl(arrayBuffer)
          setPalmImagePreview(pngDataUrl)
          message.success('Palm image selected')
          console.log('TIFF decoded successfully')
        } catch (decodeError) {
          console.error('Failed to decode TIFF:', decodeError)
          setPalmImagePreview('tiff') // Fallback to placeholder
          message.warning('TIFF preview failed, but you can still proceed')
        }
      } else {
        // Regular image - convert to data URL
        const reader = new FileReader()
        reader.onload = (event) => {
          console.log('Image loaded successfully')
          setPalmImagePreview(event.target.result)
          message.success('Palm image selected')
        }
        reader.onerror = () => {
          console.error('FileReader failed')
          message.error('Could not read image file')
          setPalmImagePreview(null)
        }
        reader.readAsDataURL(file)
      }
    } catch (error) {
      console.error('Image selection error:', error)
      message.error('Failed to process image. Please try again.')
    }
  }

  const handleVerifyAndPay = async () => {
    if (!palmImage) {
      message.warning('Please upload a palm image')
      return
    }

    setVerifying(true)
    setVerificationStatus(null)

    try {
      // Step 1: Create the order first
      const orderItems = cartItems.map(item => ({
        foodItemId: item._id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      }))

      // Check if PalmPSO auth was successful during login (stored in localStorage)
      // Note: We can't check httpOnly cookies directly, so we use a flag
      const isPalmposAuthenticated = localStorage.getItem('palmpos_authenticated') === 'true'
      if (!isPalmposAuthenticated) {
        console.warn('PalmPSO authentication flag not set - request may fail')
      }
      
      // Use orderService which includes credentials (cookies sent automatically)
      let orderResponse
      try {
        orderResponse = await orderService.create(orderItems)
      } catch (orderError) {
        if (orderError.response?.status === 401) {
          // Authentication error - need to re-login
          message.error('Session expired. Please logout and login again with a teller account.')
          localStorage.removeItem('palmpos_authenticated')
          throw new Error('Authentication required - please login again')
        }
        throw orderError
      }

      const createdOrder = orderResponse.data.data.order

      console.log('✅ Order created:', createdOrder.orderCode)

      // Step 2: Verify palm and complete payment
      const response = await palmService.verifyAndPay(
        createdOrder.orderCode,
        cartTotal,
        'new_order',
        palmImage
      )

      if (response.data.status === 'success') {
        setVerificationStatus('success')
        message.success(`Payment successful! Paid by ${response.data.user_name}`)

        // Wait to show success animation
        await new Promise(resolve => setTimeout(resolve, 1500))

        dispatch(clearCart())

        // Navigate back to mode selector
        setShowPalmModal(false)
        navigate('/', {
          state: {
            transactionSuccess: true,
            orderCode: createdOrder.orderCode,
            amount: cartTotal,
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

      if (status === 401) {
        // Palm not recognized
        message.error(data?.reason || 'Palm not recognized. Please try again.')
      } else if (status === 402) {
        // Insufficient balance
        const shortfall = data?.shortfall || 0
        message.error(`Insufficient wallet balance. Need Rs${shortfall.toFixed(2)} more.`)
      } else if (status === 503) {
        // Palm service unavailable
        message.error('Palm Recognition Service is unavailable. Please try again later.')
      } else {
        const errorMsg = data?.reason || data?.message || error.message || 'Verification failed. Please try again.'
        message.error(errorMsg)
      }

      console.error('Palm verification error:', error)
    } finally {
      setVerifying(false)
    }
  }

  const currentCategoryItems = menu.find(m => m.category._id === selectedCategory)?.items || []

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-midnight-900 via-midnight-800 to-midnight-900">
      {/* Header */}
      <header className="bg-midnight-800/60 backdrop-blur-lg border-b border-midnight-600 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/')}
              className="mr-4"
            >
              Back
            </Button>
            <div>
              <h1 className="font-display text-xl font-bold text-white">New Order</h1>
              <p className="text-slate-400 text-sm">Walk-in customer • Direct sale</p>
            </div>
          </div>

          <Badge count={cartItemCount} size="small" offset={[-5, 5]}>
            <div className="bg-midnight-700 rounded-xl px-4 py-2 flex items-center gap-3">
              <ShoppingCartOutlined className="text-xl text-palm-400" />
              <div className="text-right">
                <p className="text-white font-semibold">Rs{cartTotal}</p>
                <p className="text-slate-400 text-xs">{cartItemCount} items</p>
              </div>
            </div>
          </Badge>
        </div>
      </header>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Spin size="large" />
        </div>
      ) : (
        <main className="flex-1 flex overflow-hidden">
          {/* Category sidebar */}
          <aside className="w-48 bg-midnight-800/40 border-r border-midnight-600 overflow-y-auto">
            <div className="p-4">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Categories
              </h3>
              <div className="space-y-1">
                {menu.map(({ category }) => (
                  <button
                    key={category._id}
                    onClick={() => setSelectedCategory(category._id)}
                    className={`
                      w-full text-left px-3 py-3 rounded-xl transition-all duration-200
                      ${selectedCategory === category._id
                        ? 'bg-palm-500/20 text-palm-400 border border-palm-500/30'
                        : 'text-slate-400 hover:bg-midnight-700 hover:text-slate-200'
                      }
                    `}
                  >
                    <span className="text-xl mr-2">{category.icon}</span>
                    <span className="text-sm font-medium">{category.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Menu items */}
          <section className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger-fade-in">
              {currentCategoryItems.map((item) => (
                  <div
                    key={item._id}
                    className="bg-midnight-700/60 rounded-2xl border border-midnight-600 overflow-hidden hover:border-palm-500/30 transition-all duration-200 card-hover"
                  >
                    <div className="h-32 bg-gradient-to-br from-midnight-600 to-midnight-700 flex items-center justify-center">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-5xl opacity-60">🍽️</span>
                      )}
                    </div>

                    <div className="p-4">
                      <h4 className="font-semibold text-white mb-1 truncate">{item.name}</h4>
                      <p className="text-slate-500 text-xs mb-3 line-clamp-2">{item.description}</p>

                      <div className="flex items-center justify-between">
                        <span className="text-palm-400 font-bold text-lg">Rs{item.price}</span>

                        <button
                          onClick={() => handleAddToCart(item)}
                          disabled={!item.isAvailable}
                          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200
                            ${item.isAvailable
                              ? 'bg-palm-500/20 text-palm-400 hover:bg-palm-500/30'
                              : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                            }`}
                        >
                          {item.isAvailable ? 'Add' : 'N/A'}
                        </button>
                      </div>
                    </div>
                  </div>
              ))}
            </div>
          </section>

          {/* Cart sidebar */}
          <aside className="w-80 bg-midnight-800/60 border-l border-midnight-600 flex flex-col">
            <div className="p-4 border-b border-midnight-600">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <ShoppingCartOutlined className="text-palm-400" />
                  Cart
                </h3>
                {cartItems.length > 0 && (
                  <button
                    onClick={() => dispatch(clearCart())}
                    className="text-slate-500 hover:text-red-400 text-sm"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {cartItems.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <ShoppingCartOutlined className="text-4xl mb-3 opacity-50" />
                  <p>Cart is empty</p>
                  <p className="text-sm mt-1">Add items from the menu</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div key={item._id} className="bg-midnight-700/50 rounded-xl p-3 border border-midnight-600">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1 pr-2">
                          <h4 className="text-white font-medium text-sm">{item.name}</h4>
                          <p className="text-palm-400 text-sm">Rs{item.price}</p>
                        </div>
                        <button
                          onClick={() => dispatch(removeItem(item._id))}
                          className="text-slate-500 hover:text-red-400 p-1"
                        >
                          <DeleteOutlined />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => dispatch(decrementQuantity(item._id))}
                            className="w-7 h-7 rounded-lg bg-midnight-600 text-slate-300 hover:bg-red-500/30 hover:text-red-400 transition-colors flex items-center justify-center"
                          >
                            <MinusOutlined className="text-xs" />
                          </button>
                          <span className="w-6 text-center font-medium text-white">{item.quantity}</span>
                          <button
                            onClick={() => dispatch(incrementQuantity(item._id))}
                            className="w-7 h-7 rounded-lg bg-palm-500/20 text-palm-400 hover:bg-palm-500/40 transition-colors flex items-center justify-center"
                          >
                            <PlusOutlined className="text-xs" />
                          </button>
                        </div>
                        <span className="text-white font-semibold">
                          Rs{item.price * item.quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-midnight-600 bg-midnight-800/80">
              <div className="flex justify-between items-center mb-4">
                <span className="text-slate-400">Subtotal</span>
                <span className="text-white font-semibold">Rs{cartTotal}</span>
              </div>

              <Button
                type="primary"
                size="large"
                onClick={handleProceedToCheckout}
                disabled={cartItems.length === 0}
                className="w-full h-14 text-lg font-semibold"
              >
                Proceed to Checkout
              </Button>
            </div>
          </aside>
        </main>
      )}

      {/* Palm Verification Modal */}
      <Modal
        open={showPalmModal}
        onCancel={() => !verifying && setShowPalmModal(false)}
        footer={null}
        width={500}
        centered
        closable={!verifying}
        maskClosable={!verifying}
        className="palm-modal"
      >
        <div className="text-center py-4">
          <h2 className="text-xl font-bold text-white mb-2">Palm Verification</h2>
          <p className="text-slate-400 mb-6">Scan customer's palm to complete payment</p>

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
                onLoad={() => console.log('Image loaded successfully')}
                onError={(e) => {
                  console.error('Image failed to load')
                }}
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

            {verifying && (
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
              disabled={verifying}
            />
          </div>

          {verificationStatus === 'success' && (
            <p className="text-green-400 font-medium mb-4">✓ Palm verified! Processing payment...</p>
          )}
          {verificationStatus === 'error' && (
            <p className="text-red-400 font-medium mb-4">✕ Verification failed. Please try again.</p>
          )}

          {/* Order Summary */}
          <div className="bg-midnight-700/50 rounded-xl p-4 mb-4 text-left">
            <p className="text-slate-400 text-sm mb-2">Order Summary</p>
            <div className="flex justify-between text-white">
              <span>{cartItemCount} item{cartItemCount > 1 ? 's' : ''}</span>
              <span className="font-bold text-palm-400 text-lg">Rs{cartTotal}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              size="large"
              onClick={() => setShowPalmModal(false)}
              disabled={verifying}
              className="flex-1 h-12"
            >
              Cancel
            </Button>
            <Button
              type="primary"
              size="large"
              onClick={handleVerifyAndPay}
              loading={verifying}
              disabled={!palmImage || verifying}
              className="flex-1 h-12 font-semibold"
            >
              {verifying ? 'Verifying...' : `Pay Rs${cartTotal}`}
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

export default NewOrderPage
