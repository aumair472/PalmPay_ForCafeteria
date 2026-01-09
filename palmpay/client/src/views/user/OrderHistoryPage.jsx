import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card,
  Table,
  Tag,
  Button,
  Modal,
  message,
  Empty,
  Spin,
  Typography,
  Tooltip,
  Badge,
  Divider,
  InputNumber,
  Select,
} from 'antd';
import {
  ShoppingOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  CopyOutlined,
  PlusOutlined,
  MinusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { fetchMyOrders, cancelOrder, updateOrder } from '../../store/orderSlice.js';
import { fetchFoods } from '../../store/foodSlice.js';
import NotificationBell from '../../components/NotificationBell.jsx';

const { Title, Text } = Typography;

const OrderHistoryPage = () => {
  const dispatch = useDispatch();
  const { orders, loading } = useSelector((state) => state.order);
  const { items: foods, loading: foodsLoading } = useSelector((state) => state.food);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingItems, setEditingItems] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);

  useEffect(() => {
    dispatch(fetchMyOrders());
    dispatch(fetchFoods());
  }, [dispatch]);

  const formatCurrency = (amount) => `Rs ${amount?.toLocaleString() || 0}`;

  const getStatusConfig = (status) => {
    switch (status) {
      case 'pending':
        return { color: 'blue', icon: <ClockCircleOutlined />, label: 'Pending' };
      case 'completed':
        return { color: 'green', icon: <CheckCircleOutlined />, label: 'Completed' };
      case 'cancelled':
        return { color: 'default', icon: <CloseCircleOutlined />, label: 'Cancelled' };
      case 'expired':
        return { color: 'orange', icon: <ExclamationCircleOutlined />, label: 'Expired' };
      default:
        return { color: 'default', icon: null, label: status };
    }
  };

  const copyOrderCode = (code) => {
    navigator.clipboard.writeText(code);
    message.success('Order code copied!');
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder) return;
    try {
      await dispatch(cancelOrder(selectedOrder._id)).unwrap();
      message.success('Order cancelled successfully');
      setCancelModalOpen(false);
      setSelectedOrder(null);
    } catch (err) {
      message.error(err || 'Failed to cancel order');
    }
  };

  const openEditModal = (order) => {
    setSelectedOrder(order);
    setEditingItems(order.items.map(item => ({
      foodId: item.foodId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })));
    setEditModalOpen(true);
  };

  const handleQuantityChange = (foodId, newQuantity) => {
    if (newQuantity < 1) {
      // Remove item
      setEditingItems(prev => prev.filter(item => item.foodId !== foodId));
    } else {
      setEditingItems(prev =>
        prev.map(item =>
          item.foodId === foodId ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  };

  const handleRemoveItem = (foodId) => {
    setEditingItems(prev => prev.filter(item => item.foodId !== foodId));
  };

  const handleAddItem = () => {
    if (!selectedFood) {
      message.warning('Please select a food item');
      return;
    }
    
    const food = foods.find(f => f._id === selectedFood);
    if (!food) return;

    // Check if already in order
    const existingItem = editingItems.find(item => item.foodId === selectedFood);
    if (existingItem) {
      handleQuantityChange(selectedFood, existingItem.quantity + 1);
    } else {
      setEditingItems(prev => [...prev, {
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity: 1,
      }]);
    }
    setSelectedFood(null);
  };

  const handleUpdateOrder = async () => {
    if (!selectedOrder || editingItems.length === 0) {
      message.error('Order must have at least one item');
      return;
    }

    try {
      const items = editingItems.map(item => ({
        foodId: item.foodId,
        quantity: item.quantity,
      }));
      await dispatch(updateOrder({ orderId: selectedOrder._id, items })).unwrap();
      message.success('Order updated successfully');
      setEditModalOpen(false);
      setSelectedOrder(null);
      setEditingItems([]);
    } catch (err) {
      message.error(err || 'Failed to update order');
    }
  };

  const getEditingTotal = () => {
    return editingItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const isExpired = (order) => {
    return order.status === 'pending' && new Date() > new Date(order.expiresAt);
  };

  const getTimeRemaining = (expiresAt) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires - now;
    
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  const columns = [
    {
      title: 'Order Code',
      dataIndex: 'orderCode',
      key: 'orderCode',
      render: (code) => (
        <div className="flex items-center gap-2">
          <span 
            className="font-mono font-semibold text-emerald-600 cursor-pointer hover:text-emerald-700"
            onClick={() => copyOrderCode(code)}
          >
            {code}
          </span>
          <Tooltip title="Copy code">
            <CopyOutlined 
              className="text-gray-400 hover:text-gray-600 cursor-pointer"
              onClick={() => copyOrderCode(code)}
            />
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Items',
      dataIndex: 'items',
      key: 'items',
      render: (items) => (
        <div>
          {items.map((item, idx) => (
            <div key={idx} className="text-sm">
              <span>{item.name}</span>
              <span className="text-gray-500"> × {item.quantity}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount) => (
        <Text strong style={{ color: '#059669' }}>
          {formatCurrency(amount)}
        </Text>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status, record) => {
        const config = getStatusConfig(isExpired(record) ? 'expired' : status);
        return (
          <Tag color={config.color} icon={config.icon}>
            {config.label}
          </Tag>
        );
      },
    },
    {
      title: 'Time Remaining',
      key: 'timeRemaining',
      render: (_, record) => {
        if (record.status !== 'pending') return '-';
        const remaining = getTimeRemaining(record.expiresAt);
        const isExpiring = remaining.includes('m remaining') && !remaining.includes('h');
        return (
          <Text type={isExpiring ? 'warning' : 'secondary'} className="text-sm">
            {remaining}
          </Text>
        );
      },
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => (
        <Text type="secondary" className="text-sm">
          {new Date(date).toLocaleString()}
        </Text>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => {
        if (record.status !== 'pending' || isExpired(record)) {
          return <Text type="secondary">-</Text>;
        }
        return (
          <div className="flex gap-2">
            <Tooltip title="Edit Order">
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEditModal(record)}
              />
            </Tooltip>
            <Tooltip title="Cancel Order">
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => {
                  setSelectedOrder(record);
                  setCancelModalOpen(true);
                }}
              />
            </Tooltip>
          </div>
        );
      },
    },
  ];

  const pendingOrders = orders.filter(o => o.status === 'pending' && !isExpired(o));
  const completedOrders = orders.filter(o => o.status === 'completed');
  const otherOrders = orders.filter(o => o.status === 'cancelled' || o.status === 'expired' || (o.status === 'pending' && isExpired(o)));

  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>
            Order History
          </Title>
          <Text type="secondary">View and manage your booked orders</Text>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            icon={<ReloadOutlined />} 
            onClick={() => dispatch(fetchMyOrders())}
            loading={loading}
          >
            Refresh
          </Button>
          <NotificationBell />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <Text type="secondary" className="block text-sm">Pending Orders</Text>
              <Title level={3} style={{ margin: 0 }}>{pendingOrders.length}</Title>
            </div>
            <Badge count={pendingOrders.length} showZero color="#3b82f6">
              <ClockCircleOutlined style={{ fontSize: 32, color: '#3b82f6' }} />
            </Badge>
          </div>
        </Card>
        <Card className="border-l-4 border-l-green-500">
          <div className="flex items-center justify-between">
            <div>
              <Text type="secondary" className="block text-sm">Completed Orders</Text>
              <Title level={3} style={{ margin: 0 }}>{completedOrders.length}</Title>
            </div>
            <CheckCircleOutlined style={{ fontSize: 32, color: '#059669' }} />
          </div>
        </Card>
        <Card className="border-l-4 border-l-gray-400">
          <div className="flex items-center justify-between">
            <div>
              <Text type="secondary" className="block text-sm">Cancelled/Expired</Text>
              <Title level={3} style={{ margin: 0 }}>{otherOrders.length}</Title>
            </div>
            <CloseCircleOutlined style={{ fontSize: 32, color: '#9ca3af' }} />
          </div>
        </Card>
      </div>

      {/* Orders Table */}
      <Card 
        title={
          <div className="flex items-center gap-2">
            <ShoppingOutlined />
            <span>All Orders</span>
          </div>
        }
        style={{ borderRadius: 16 }}
      >
        {loading ? (
          <div className="text-center py-12">
            <Spin size="large" />
          </div>
        ) : orders.length === 0 ? (
          <Empty 
            description="No orders yet. Book your first order from the dashboard!"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          <Table
            dataSource={orders}
            columns={columns}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 800 }}
          />
        )}
      </Card>

      {/* Cancel Confirmation Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-red-600">
            <ExclamationCircleOutlined />
            <span>Cancel Order</span>
          </div>
        }
        open={cancelModalOpen}
        onCancel={() => {
          setCancelModalOpen(false);
          setSelectedOrder(null);
        }}
        onOk={handleCancelOrder}
        okText="Yes, Cancel Order"
        okButtonProps={{ danger: true }}
        cancelText="No, Keep Order"
      >
        <div className="py-4">
          <Text>Are you sure you want to cancel this order?</Text>
          {selectedOrder && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex justify-between mb-2">
                <Text strong>Order Code:</Text>
                <Text className="font-mono">{selectedOrder.orderCode}</Text>
              </div>
              <div className="flex justify-between mb-2">
                <Text strong>Total:</Text>
                <Text style={{ color: '#059669' }}>{formatCurrency(selectedOrder.totalAmount)}</Text>
              </div>
              <Text type="secondary" className="text-sm">
                Items: {selectedOrder.items.map(i => i.name).join(', ')}
              </Text>
            </div>
          )}
        </div>
      </Modal>

      {/* Edit Order Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <EditOutlined />
            <span>Edit Order</span>
            {selectedOrder && (
              <Tag color="blue" className="ml-2">{selectedOrder.orderCode}</Tag>
            )}
          </div>
        }
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setSelectedOrder(null);
          setEditingItems([]);
          setSelectedFood(null);
        }}
        footer={[
          <Button key="cancel" onClick={() => {
            setEditModalOpen(false);
            setSelectedOrder(null);
            setEditingItems([]);
          }}>
            Cancel
          </Button>,
          <Button
            key="save"
            type="primary"
            onClick={handleUpdateOrder}
            loading={loading}
            disabled={editingItems.length === 0}
            style={{ background: '#059669', borderColor: '#059669' }}
          >
            Save Changes
          </Button>,
        ]}
        width={600}
      >
        <div className="py-4">
          {/* Current Items */}
          <div className="mb-4">
            <Text strong className="block mb-2">Order Items</Text>
            {editingItems.length === 0 ? (
              <Empty description="No items in order" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div className="space-y-2">
                {editingItems.map((item) => (
                  <div 
                    key={item.foodId} 
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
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
                        onClick={() => handleQuantityChange(item.foodId, item.quantity - 1)}
                      />
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => handleQuantityChange(item.foodId, item.quantity + 1)}
                      />
                      <Button
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleRemoveItem(item.foodId)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Divider />

          {/* Add New Item */}
          <div className="mb-4">
            <Text strong className="block mb-2">Add Item</Text>
            <div className="flex gap-2">
              <Select
                placeholder="Select food item"
                value={selectedFood}
                onChange={setSelectedFood}
                style={{ flex: 1 }}
                loading={foodsLoading}
                showSearch
                optionFilterProp="label"
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
                options={foods.map(food => ({
                  value: food._id,
                  label: `${food.name} - ${formatCurrency(food.price)}`,
                }))}
              />
              <Button 
                type="primary" 
                icon={<PlusOutlined />}
                onClick={handleAddItem}
                style={{ background: '#059669', borderColor: '#059669' }}
              >
                Add
              </Button>
            </div>
          </div>

          <Divider />

          {/* Order Summary */}
          <div className="p-4 bg-emerald-50 rounded-lg">
            <div className="flex justify-between items-center">
              <Text strong>New Total:</Text>
              <Title level={4} style={{ margin: 0, color: '#059669' }}>
                {formatCurrency(getEditingTotal())}
              </Title>
            </div>
            {selectedOrder && (
              <div className="flex justify-between items-center mt-2">
                <Text type="secondary">Original Total:</Text>
                <Text type="secondary" delete={getEditingTotal() !== selectedOrder.totalAmount}>
                  {formatCurrency(selectedOrder.totalAmount)}
                </Text>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default OrderHistoryPage;

