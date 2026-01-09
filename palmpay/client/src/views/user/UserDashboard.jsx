import { useEffect, useState, useRef, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Spin,
  Empty,
  Badge,
  Modal,
  InputNumber,
  Input,
  message,
  Divider,
  Tag,
  List,
  Tabs,
  Avatar,
  Tooltip,
} from 'antd';
import {
  ShoppingCartOutlined,
  WalletOutlined,
  PlusOutlined,
  MinusOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  HistoryOutlined,
  SendOutlined,
  UserOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  RightOutlined,
  ShoppingOutlined,
  CopyOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
} from '@ant-design/icons';
import { gsap } from 'gsap';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';

import { fetchBalance, topUpWallet } from '../../store/walletSlice.js';
import { fetchFoods, fetchCategories } from '../../store/foodSlice.js';
import { fetchMyTransactions } from '../../store/transactionSlice.js';
import { createOrder, clearLastOrder } from '../../store/orderSlice.js';
import {
  addToCart,
  removeFromCart,
  incrementQuantity,
  decrementQuantity,
  clearCart,
  selectCartItems,
  selectCartTotal,
  selectCartCount,
} from '../../store/cartSlice.js';
import {
  createMoneyRequest,
  fetchSentRequests,
  fetchReceivedRequests,
  fetchPendingCount,
  acceptRequest,
  declineRequest,
  cancelRequest,
} from '../../store/moneyRequestSlice.js';
import NotificationBell from '../../components/NotificationBell.jsx';

const { Title, Text } = Typography;

const UserDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const { balance, loading: walletLoading } = useSelector((state) => state.wallet);
  const { items: foods, categories, loading: foodsLoading } = useSelector((state) => state.food);
  const { myTransactions, loading: txLoading } = useSelector((state) => state.transaction);
  const { sentRequests, receivedRequests, pendingCount, loading: requestLoading } = useSelector(
    (state) => state.moneyRequest
  );
  const { lastOrder, loading: orderLoading } = useSelector((state) => state.order);
  const cartItems = useSelector(selectCartItems);
  const cartTotal = useSelector(selectCartTotal);
  const cartCount = useSelector(selectCartCount);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState(500);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [orderSuccessModalOpen, setOrderSuccessModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  
  // Money request states
  const [requestMoneyModalOpen, setRequestMoneyModalOpen] = useState(false);
  const [requestIdentifier, setRequestIdentifier] = useState('');
  const [requestAmount, setRequestAmount] = useState(100);
  const [requestMessage, setRequestMessage] = useState('');
  const [requestsModalOpen, setRequestsModalOpen] = useState(false);
  
  // Balance visibility state (persisted in localStorage)
  const [balanceHidden, setBalanceHidden] = useState(() => {
    const saved = localStorage.getItem('palmpay_hide_balance');
    return saved === 'true';
  });

  const walletCardRef = useRef(null);
  const menuRef = useRef(null);
  const graphRef = useRef(null);

  useEffect(() => {
    dispatch(fetchBalance());
    dispatch(fetchFoods());
    dispatch(fetchCategories());
    dispatch(fetchMyTransactions({}));
    dispatch(fetchPendingCount());
    dispatch(fetchSentRequests());
    dispatch(fetchReceivedRequests());
  }, [dispatch]);

  // Animate on mount
  useEffect(() => {
    if (walletCardRef.current) {
      gsap.fromTo(walletCardRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 });
    }
    if (graphRef.current) {
      gsap.fromTo(graphRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.1 });
    }
    if (menuRef.current) {
      gsap.fromTo(menuRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.2 });
    }
  }, []);

  // Show success modal when order is created
  useEffect(() => {
    if (lastOrder) {
      setBookingModalOpen(false);
      setOrderSuccessModalOpen(true);
      dispatch(clearCart());
    }
  }, [lastOrder, dispatch]);

  // Process transaction data for charts
  const chartData = useMemo(() => {
    if (!myTransactions || myTransactions.length === 0) return [];

    // Group transactions by date (last 7 days)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      last7Days.push({
        date: dateStr,
        shortDate: date.toLocaleDateString('en-US', { weekday: 'short' }),
        amount: 0,
        count: 0,
      });
    }

    myTransactions.forEach((tx) => {
      const txDate = new Date(tx.timestamp);
      const txDateStr = txDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const dayData = last7Days.find((d) => d.date === txDateStr);
      if (dayData) {
        dayData.amount += tx.amount;
        dayData.count += 1;
      }
    });

    return last7Days;
  }, [myTransactions]);


  const handleTopUp = async () => {
    if (topUpAmount < 1) return;
    try {
      await dispatch(topUpWallet(topUpAmount)).unwrap();
      message.success(`Added Rs ${topUpAmount} to wallet!`);
      setTopUpModalOpen(false);
      setTopUpAmount(500);
    } catch (err) {
      message.error(err || 'Top-up failed');
    }
  };

  const handleBookOrder = async () => {
    if (cartItems.length === 0) {
      message.error('Your cart is empty');
      return;
    }

    try {
      const items = cartItems.map((item) => ({
        foodId: item.foodId,
        quantity: item.quantity,
      }));
      await dispatch(createOrder(items)).unwrap();
    } catch (err) {
      message.error('Booking Failed! Please try again.');
      console.log(err.message?.message);
      dispatch(clearCart());
    }
  };

  const copyOrderCode = () => {
    if (lastOrder?.orderCode) {
      navigator.clipboard.writeText(lastOrder.orderCode);
      message.success('Order code copied!');
    }
  };

  const handleRequestMoney = async () => {
    if (!requestIdentifier.trim()) {
      message.error('Please enter user email or ID');
      return;
    }
    if (requestAmount < 1) {
      message.error('Amount must be at least Rs 1');
      return;
    }

    try {
      const result = await dispatch(
        createMoneyRequest({
          identifier: requestIdentifier.trim(),
          amount: requestAmount,
          message: requestMessage.trim(),
        })
      ).unwrap();
      message.success(result.message || 'Request sent!');
      setRequestMoneyModalOpen(false);
      setRequestIdentifier('');
      setRequestAmount(100);
      setRequestMessage('');
    } catch (err) {
      message.error(err || 'Failed to send request');
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      const result = await dispatch(acceptRequest(requestId)).unwrap();
      message.success(result.message);
      dispatch(fetchBalance()); // Refresh balance
    } catch (err) {
      message.error(err || 'Failed to accept request');
    }
  };

  const handleDeclineRequest = async (requestId) => {
    try {
      await dispatch(declineRequest(requestId)).unwrap();
      message.success('Request declined');
    } catch (err) {
      message.error(err || 'Failed to decline request');
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await dispatch(cancelRequest(requestId)).unwrap();
      message.success('Request cancelled');
    } catch (err) {
      message.error(err || 'Failed to cancel request');
    }
  };

  const filteredFoods = selectedCategory ? foods.filter((f) => f.category === selectedCategory) : foods;

  const formatCurrency = (amount) => `Rs ${amount.toLocaleString()}`;

  const toggleBalanceVisibility = () => {
    const newValue = !balanceHidden;
    setBalanceHidden(newValue);
    localStorage.setItem('palmpay_hide_balance', newValue.toString());
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'blue';
      case 'accepted':
        return 'green';
      case 'declined':
        return 'red';
      case 'cancelled':
        return 'default';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <ClockCircleOutlined />;
      case 'accepted':
        return <CheckCircleOutlined />;
      case 'declined':
        return <CloseCircleOutlined />;
      case 'cancelled':
        return <CloseCircleOutlined />;
      default:
        return null;
    }
  };

  const totalSpent = useMemo(() => {
    return myTransactions?.reduce((sum, tx) => sum + tx.amount, 0) || 0;
  }, [myTransactions]);

  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>
            Welcome back, {user?.name?.split(' ')[0] || 'User'}!
          </Title>
          <Text type="secondary">Ready to order? Browse the menu and pay with your palm.</Text>
        </div>
        <NotificationBell />
      </div>

      <Row gutter={[16, 16]}>
        {/* Wallet Card */}
        <Col xs={24} lg={8}>
          <div ref={walletCardRef}>
            <Card
              className="h-full"
              style={{
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                border: 'none',
                borderRadius: 16,
              }}
            >
              <div className="text-white">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <WalletOutlined style={{ fontSize: 20 }} />
                    <span className="font-medium">My Wallet</span>
                  </div>
                  <div className="flex gap-2">
                    <Badge count={pendingCount} size="small">
                      <Button
                        size="small"
                        icon={<SendOutlined />}
                        onClick={() => setRequestsModalOpen(true)}
                        style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white' }}
                      >
                        Requests
                      </Button>
                    </Badge>
                    <Button
                      size="small"
                      icon={<HistoryOutlined />}
                      onClick={() => setHistoryModalOpen(true)}
                      style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white' }}
                    >
                      History
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>Current Balance</Text>
                  <Tooltip title={balanceHidden ? 'Show balance' : 'Hide balance'}>
                    <Button
                      type="text"
                      size="small"
                      icon={balanceHidden ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                      onClick={toggleBalanceVisibility}
                      style={{ color: 'rgba(255,255,255,0.7)' }}
                    />
                  </Tooltip>
                </div>
                <Title level={2} style={{ color: 'white', margin: '4px 0 16px' }}>
                  {walletLoading ? <Spin size="small" /> : balanceHidden ? 'Rs ****' : formatCurrency(balance)}
                </Title>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    type="default"
                    icon={<PlusOutlined />}
                    onClick={() => setTopUpModalOpen(true)}
                    style={{
                      background: 'rgba(255,255,255,0.95)',
                      border: 'none',
                      fontWeight: 500,
                    }}
                  >
                    Top Up
                  </Button>
                  <Button
                    type="default"
                    icon={<SendOutlined />}
                    onClick={() => setRequestMoneyModalOpen(true)}
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      border: '1px solid rgba(255,255,255,0.3)',
                      color: 'white',
                      fontWeight: 500,
                    }}
                  >
                    Request Money
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </Col>

        {/* Spending Graph */}
        <Col xs={24} lg={16}>
          <div ref={graphRef}>
            <Card
              title={
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="flex items-center gap-2">
                    <DollarOutlined />
                    Spending Overview (Last 7 Days)
                  </span>
                  <Text type="secondary" className="text-sm font-normal">
                    Total: {formatCurrency(totalSpent)}
                  </Text>
                </div>
              }
              style={{ borderRadius: 16 }}
            >
              {txLoading ? (
                <div className="text-center py-8">
                  <Spin />
                </div>
              ) : chartData.length > 0 && chartData.some((d) => d.amount > 0) ? (
                <div style={{ height: 200 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="shortDate" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                      <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `Rs ${v}`} />
                      <RechartsTooltip
                        formatter={(value) => [formatCurrency(value), 'Spent']}
                        labelFormatter={(label, payload) => payload?.[0]?.payload?.date || label}
                        contentStyle={{
                          background: '#fff',
                          border: '1px solid #e5e7eb',
                          borderRadius: 8,
                        }}
                        cursor={{ fill: 'transparent' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="amount"
                        stroke="#059669"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorAmount)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty description="No spending data yet. Make your first purchase!" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}

            </Card>
          </div>
        </Col>
      </Row>

      {/* Cart Summary */}
      <Row gutter={[16, 16]} className="mt-4">
        <Col xs={24}>
          <Card
            title={
              <div className="flex items-center gap-2">
                <Badge count={cartCount} offset={[4, 0]}>
                  <ShoppingCartOutlined style={{ fontSize: 20 }} />
                </Badge>
                <span>Your Cart</span>
              </div>
            }
            extra={
              cartItems.length > 0 && (
                <Button type="text" danger size="small" onClick={() => dispatch(clearCart())}>
                  Clear All
                </Button>
              )
            }
            style={{ borderRadius: 16 }}
          >
            {cartItems.length === 0 ? (
              <Empty description="Your cart is empty" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <>
                <div className="max-h-48 overflow-y-auto mb-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.foodId}
                      className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <Text strong>{item.name}</Text>
                        <Text type="secondary" className="ml-2">
                          {formatCurrency(item.price)} each
                        </Text>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="small"
                          icon={<MinusOutlined />}
                          onClick={() => dispatch(decrementQuantity(item.foodId))}
                        />
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          size="small"
                          icon={<PlusOutlined />}
                          onClick={() => dispatch(incrementQuantity(item.foodId))}
                        />
                        <Button
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => dispatch(removeFromCart(item.foodId))}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <Divider style={{ margin: '12px 0' }} />
                <div className="flex items-center justify-between">
                  <div>
                    <Text type="secondary">Total:</Text>
                    <Title level={4} style={{ margin: 0, display: 'inline', marginLeft: 8 }}>
                      {formatCurrency(cartTotal)}
                    </Title>
                  </div>
                  <Button
                    type="primary"
                    size="large"
                    icon={<ShoppingOutlined />}
                    onClick={() => setBookingModalOpen(true)}
                    style={{
                      background: '#059669',
                      borderColor: '#059669',
                    }}
                  >
                    Book Order
                  </Button>
                </div>
              </>
            )}
          </Card>
        </Col>
      </Row>

      {/* Menu Section */}
      <div ref={menuRef} className="mt-6">
        <Card
          title={
            <div className="flex items-center justify-between flex-wrap gap-2">
              <Title level={4} style={{ margin: 0 }}>
                Cafeteria Menu
              </Title>
              <div className="flex gap-2 flex-wrap">
                <Tag
                  color={selectedCategory === null ? 'green' : 'default'}
                  onClick={() => setSelectedCategory(null)}
                  style={{ cursor: 'pointer' }}
                >
                  All
                </Tag>
                {categories.map((cat) => (
                  <Tag
                    key={cat}
                    color={selectedCategory === cat ? 'green' : 'default'}
                    onClick={() => setSelectedCategory(cat)}
                    style={{ cursor: 'pointer' }}
                  >
                    {cat}
                  </Tag>
                ))}
              </div>
            </div>
          }
          style={{ borderRadius: 16 }}
        >
          {foodsLoading ? (
            <div className="text-center py-12">
              <Spin size="large" />
            </div>
          ) : filteredFoods.length === 0 ? (
            <Empty description="No items available" />
          ) : (
            <Row gutter={[16, 16]}>
              {filteredFoods.map((food) => {
                const inCart = cartItems.find((item) => item.foodId === food._id);
                return (
                  <Col xs={24} sm={12} md={8} lg={6} key={food._id}>
                    <Card
                      hoverable
                      style={{ borderRadius: 12 }}
                      cover={
                        food.image ? (
                          <img
                            alt={food.name}
                            src={`${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/${food.image}`}
                            style={{ height: 140, objectFit: 'cover' }}
                          />
                        ) : (
                          <div
                            style={{
                              height: 140,
                              background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 40,
                            }}
                          >
                            🍽️
                          </div>
                        )
                      }
                      actions={[
                        inCart ? (
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="small"
                              icon={<MinusOutlined />}
                              onClick={(e) => {
                                e.stopPropagation();
                                dispatch(decrementQuantity(food._id));
                              }}
                            />
                            <span>{inCart.quantity}</span>
                            <Button
                              size="small"
                              icon={<PlusOutlined />}
                              onClick={(e) => {
                                e.stopPropagation();
                                dispatch(incrementQuantity(food._id));
                              }}
                            />
                          </div>
                        ) : (
                          <Button
                            type="primary"
                            size="small"
                            icon={<PlusOutlined />}
                            onClick={() =>
                              dispatch(
                                addToCart({
                                  foodId: food._id,
                                  name: food.name,
                                  price: food.price,
                                })
                              )
                            }
                            style={{ background: '#059669', borderColor: '#059669' }}
                          >
                            Add
                          </Button>
                        ),
                      ]}
                    >
                      <Card.Meta
                        title={food.name}
                        description={
                          <>
                            <Text type="secondary" className="block text-xs mb-1">
                              {food.description || food.category}
                            </Text>
                            <Text strong style={{ color: '#059669', fontSize: 16 }}>
                              {formatCurrency(food.price)}
                            </Text>
                          </>
                        }
                      />
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}
        </Card>
      </div>

      {/* Top-up Modal */}
      <Modal
        title="Top Up Wallet"
        open={topUpModalOpen}
        onCancel={() => setTopUpModalOpen(false)}
        onOk={handleTopUp}
        okText="Add Funds"
        okButtonProps={{ style: { background: '#059669', borderColor: '#059669' } }}
      >
        <div className="py-4">
          <Text className="block mb-2">Enter amount to add:</Text>
          <InputNumber
            size="large"
            min={1}
            max={50000}
            value={topUpAmount}
            onChange={(val) => setTopUpAmount(val)}
            prefix="Rs"
            style={{ width: '100%' }}
          />
          <div className="flex gap-2 mt-4">
            {[500, 1000, 2000, 5000].map((amt) => (
              <Button key={amt} onClick={() => setTopUpAmount(amt)} size="small">
                {formatCurrency(amt)}
              </Button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Request Money Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <SendOutlined />
            <span>Request Money</span>
          </div>
        }
        open={requestMoneyModalOpen}
        onCancel={() => {
          setRequestMoneyModalOpen(false);
          setRequestIdentifier('');
          setRequestAmount(100);
          setRequestMessage('');
        }}
        onOk={handleRequestMoney}
        okText="Send Request"
        okButtonProps={{ 
          style: { background: '#059669', borderColor: '#059669' },
          loading: requestLoading,
        }}
      >
        <div className="py-4 space-y-4">
          <div>
            <Text className="block mb-2">Recipient (Email or User ID):</Text>
            <Input
              size="large"
              placeholder="Enter user email or ID"
              value={requestIdentifier}
              onChange={(e) => setRequestIdentifier(e.target.value)}
              prefix={<UserOutlined />}
            />
          </div>
          <div>
            <Text className="block mb-2">Amount:</Text>
            <InputNumber
              size="large"
              min={1}
              max={50000}
              value={requestAmount}
              onChange={(val) => setRequestAmount(val)}
              prefix="Rs"
              style={{ width: '100%' }}
            />
            <div className="flex gap-2 mt-2">
              {[100, 500, 1000, 2000].map((amt) => (
                <Button key={amt} onClick={() => setRequestAmount(amt)} size="small">
                  {formatCurrency(amt)}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <Text className="block mb-2">Message (optional):</Text>
            <Input.TextArea
              placeholder="Add a note..."
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              maxLength={200}
              rows={2}
            />
          </div>
        </div>
      </Modal>

      {/* Money Requests Modal */}
      <Modal
        title="Money Requests"
        open={requestsModalOpen}
        onCancel={() => setRequestsModalOpen(false)}
        footer={null}
        width={600}
      >
        <Tabs
          items={[
            {
              key: 'received',
              label: (
                <Badge count={pendingCount} size="small" offset={[8, 0]}>
                  <span>Received</span>
                </Badge>
              ),
              children: (
                <>
                  <List
                    dataSource={receivedRequests.slice(0, 4)}
                    locale={{ emptyText: 'No requests received' }}
                    renderItem={(req) => (
                      <List.Item
                        actions={
                          req.status === 'pending'
                            ? [
                                <Button
                                  key="accept"
                                  type="primary"
                                  size="small"
                                  onClick={() => handleAcceptRequest(req._id)}
                                  style={{ background: '#059669', borderColor: '#059669' }}
                                >
                                  Pay
                                </Button>,
                                <Button
                                  key="decline"
                                  size="small"
                                  danger
                                  onClick={() => handleDeclineRequest(req._id)}
                                >
                                  Decline
                                </Button>,
                              ]
                            : []
                        }
                      >
                        <List.Item.Meta
                          avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: '#059669' }} />}
                          title={
                            <div className="flex items-center gap-2">
                              <span>{req.fromUser?.name}</span>
                              <Tag color={getStatusColor(req.status)} icon={getStatusIcon(req.status)}>
                                {req.status}
                              </Tag>
                            </div>
                          }
                          description={
                            <>
                              <Text strong style={{ color: req.status === 'cancelled' ? '#595959' : req.status === 'declined' ? '#dc2626' : req.status === 'pending' ? '#3b82f6' : '#059669' }}>
                                {formatCurrency(req.amount)}
                              </Text>
                              {req.message && <Text type="secondary" className="block">{req.message}</Text>}
                              <Text type="secondary" className="block text-xs">
                                {new Date(req.createdAt).toLocaleString()}
                              </Text>
                            </>
                          }
                        />
                      </List.Item>
                    )}
                  />
                  {receivedRequests.length > 4 && (
                    <div className="text-center mt-4 pt-4 border-t border-gray-100">
                      <Button 
                        type="link" 
                        icon={<RightOutlined />}
                        onClick={() => {
                          setRequestsModalOpen(false);
                          navigate('/transactions');
                        }}
                      >
                        View All Requests
                      </Button>
                    </div>
                  )}
                </>
              ),
            },
            {
              key: 'sent',
              label: 'Sent',
              children: (
                <>
                  <List
                    dataSource={sentRequests.slice(0, 4)}
                    locale={{ emptyText: 'No requests sent' }}
                    renderItem={(req) => (
                      <List.Item
                        actions={
                          req.status === 'pending'
                            ? [
                                <Button
                                  key="cancel"
                                  size="small"
                                  onClick={() => handleCancelRequest(req._id)}
                                >
                                  Cancel
                                </Button>,
                              ]
                            : []
                        }
                      >
                        <List.Item.Meta
                          avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: '#3b82f6' }} />}
                          title={
                            <div className="flex items-center gap-2">
                              <span>To: {req.toUser?.name}</span>
                              <Tag color={getStatusColor(req.status)} icon={getStatusIcon(req.status)}>
                                {req.status}
                              </Tag>
                            </div>
                          }
                          description={
                            <>
                              <Text strong style={{ color: req.status === 'cancelled' ? '#595959' : req.status === 'declined' ? '#dc2626' : req.status === 'pending' ? '#3b82f6' : '#059669' }}>
                                {formatCurrency(req.amount)}
                              </Text>
                              {req.message && <Text type="secondary" className="block">{req.message}</Text>}
                              <Text type="secondary" className="block text-xs">
                                {new Date(req.createdAt).toLocaleString()}
                              </Text>
                            </>
                          }
                        />
                      </List.Item>
                    )}
                  />
                  {sentRequests.length > 4 && (
                    <div className="text-center mt-4 pt-4 border-t border-gray-100">
                      <Button 
                        type="link" 
                        icon={<RightOutlined />}
                        onClick={() => {
                          setRequestsModalOpen(false);
                          navigate('/transactions');
                        }}
                      >
                        View All Requests
                      </Button>
                    </div>
                  )}
                </>
              ),
            },
          ]}
        />
      </Modal>

      {/* Booking Confirmation Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <ShoppingOutlined />
            <span>Confirm Your Order</span>
          </div>
        }
        open={bookingModalOpen}
        onCancel={() => setBookingModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setBookingModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="book"
            type="primary"
            loading={orderLoading}
            onClick={handleBookOrder}
            style={{ background: '#059669', borderColor: '#059669' }}
          >
            Confirm Booking
          </Button>,
        ]}
      >
        <div className="py-4">
          <div className="mb-4 p-4 bg-gray-50 rounded-lg">
            <Text strong className="block mb-2">
              Order Summary
            </Text>
            {cartItems.map((item) => (
              <div key={item.foodId} className="flex justify-between text-sm">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
            <Divider style={{ margin: '8px 0' }} />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span style={{ color: '#059669' }}>{formatCurrency(cartTotal)}</span>
            </div>
          </div>

          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <Text className="text-blue-800 text-sm">
              <strong>How it works:</strong> After booking, you'll receive a unique order code. 
              Show this code to the teller and scan your palm to complete payment.
            </Text>
          </div>
        </div>
      </Modal>

      {/* Order Success Modal */}
      <Modal
        open={orderSuccessModalOpen}
        onCancel={() => {
          setOrderSuccessModalOpen(false);
          dispatch(clearLastOrder());
        }}
        footer={[
          <Button
            key="ok"
            type="primary"
            onClick={() => {
              setOrderSuccessModalOpen(false);
              dispatch(clearLastOrder());
            }}
            style={{ background: '#059669', borderColor: '#059669' }}
          >
            Done
          </Button>,
        ]}
        centered
        width={400}
      >
        <div className="text-center py-6">
          <CheckCircleOutlined style={{ fontSize: 64, color: '#059669' }} />
          <Title level={3} style={{ marginTop: 16, marginBottom: 8 }}>
            Order Booked!
          </Title>
          <Text type="secondary" className="block mb-4">
            Show this code to the teller to complete your order
          </Text>
          
          {/* Order Code Display */}
          <div 
            className="my-6 p-4 rounded-xl cursor-pointer transition-all hover:scale-105"
            style={{ 
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              boxShadow: '0 4px 14px rgba(5, 150, 105, 0.4)',
            }}
            onClick={copyOrderCode}
          >
            <Text className="block text-white/70 text-xs mb-1">YOUR ORDER CODE</Text>
            <div className="flex items-center justify-center gap-2">
              <Title level={2} style={{ margin: 0, color: 'white', letterSpacing: 4 }}>
                {lastOrder?.orderCode || 'PP-XXXX'}
              </Title>
              <CopyOutlined style={{ color: 'white', fontSize: 18 }} />
            </div>
            <Text className="block text-white/70 text-xs mt-1">Tap to copy</Text>
          </div>

          <div className="text-left p-4 bg-gray-50 rounded-lg">
            <div className="flex justify-between mb-2">
              <Text type="secondary">Total Amount:</Text>
              <Text strong style={{ color: '#059669' }}>{formatCurrency(lastOrder?.totalAmount || 0)}</Text>
            </div>
            <div className="flex justify-between">
              <Text type="secondary">Valid Until:</Text>
              <Text>{lastOrder?.expiresAt ? new Date(lastOrder.expiresAt).toLocaleString() : '-'}</Text>
            </div>
          </div>
        </div>
      </Modal>

      {/* Transaction History Modal */}
      <Modal
        title="Transaction History"
        open={historyModalOpen}
        onCancel={() => setHistoryModalOpen(false)}
        footer={null}
        width={600}
      >
        <List
          loading={txLoading}
          dataSource={myTransactions}
          locale={{ emptyText: 'No transactions yet' }}
          renderItem={(tx) => (
            <List.Item>
              <div className="w-full">
                <div className="flex justify-between items-start">
                  <div>
                    <Text strong>{tx.items.map((i) => i.name).join(', ')}</Text>
                    <Text type="secondary" className="block text-xs">
                      {new Date(tx.timestamp).toLocaleString()}
                    </Text>
                  </div>
                  <Text strong style={{ color: '#dc2626' }}>
                    -{formatCurrency(tx.amount)}
                  </Text>
                </div>
              </div>
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
};

export default UserDashboard;
