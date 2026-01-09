import { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card,
  Tabs,
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Upload,
  message,
  Popconfirm,
  Statistic,
  Row,
  Col,
  Tag,
  Typography,
  Space,
  Spin,
  Tooltip,
  Checkbox,
  Alert,
} from 'antd';
import {
  UserOutlined,
  ShopOutlined,
  BarChartOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  DollarOutlined,
  UploadOutlined,
  TeamOutlined,
  ShoppingOutlined,
  RiseOutlined,
  ApiOutlined,
  KeyOutlined,
  CopyOutlined,
  ReloadOutlined,
  StopOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { gsap } from 'gsap';
import axiosClient from '../../api/axiosClient.js';
import { fetchFoods, createFood, updateFood, deleteFood } from '../../store/foodSlice.js';
import { fetchAllTransactions, fetchTransactionStats } from '../../store/transactionSlice.js';
import {
  fetchServiceTokens,
  createServiceToken,
  updateServiceToken,
  revokeServiceToken,
  regenerateServiceToken,
  deleteServiceToken,
  clearLastCreatedToken,
  clearLastRegeneratedToken,
} from '../../store/serviceTokenSlice.js';
import NotificationBell from '../../components/NotificationBell.jsx';

const { Title, Text } = Typography;
const { Option } = Select;

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const { items: foods, loading: foodsLoading } = useSelector((state) => state.food);
  const { allTransactions, allTotal, stats, loading: txLoading } = useSelector(
    (state) => state.transaction
  );
  const {
    tokens: serviceTokens,
    loading: tokensLoading,
    lastCreatedToken,
    lastRegeneratedToken,
  } = useSelector((state) => state.serviceToken);

  // Users state (managed locally since admin-specific)
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // Modal states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingFood, setEditingFood] = useState(null);
  const [addFundsModal, setAddFundsModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [fundsAmount, setFundsAmount] = useState(500);

  // Service token modal states
  const [tokenModalOpen, setTokenModalOpen] = useState(false);
  const [tokenSuccessModalOpen, setTokenSuccessModalOpen] = useState(false);
  const [regeneratedTokenModalOpen, setRegeneratedTokenModalOpen] = useState(false);
  const [editingToken, setEditingToken] = useState(null);

  const [userForm] = Form.useForm();
  const [foodForm] = Form.useForm();
  const [tokenForm] = Form.useForm();
  const [foodImage, setFoodImage] = useState(null);

  const statsRef = useRef(null);

  // Fetch data on mount
  useEffect(() => {
    loadUsers();
    dispatch(fetchFoods());
    dispatch(fetchAllTransactions({}));
    dispatch(fetchTransactionStats());
    dispatch(fetchServiceTokens());
  }, [dispatch]);

  useEffect(() => {
    if (statsRef.current) {
      gsap.fromTo(
        statsRef.current.children,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.1 }
      );
    }
  }, [stats]);

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await axiosClient.get('/users');
      setUsers(res.data.users);
    } catch (err) {
      message.error('Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  };

  // User handlers
  const handleUserSubmit = async (values) => {
    try {
      if (editingUser) {
        await axiosClient.put(`/users/${editingUser._id}`, values);
        message.success('User updated');
      }
      setUserModalOpen(false);
      setEditingUser(null);
      userForm.resetFields();
      loadUsers();
    } catch (err) {
      message.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await axiosClient.delete(`/users/${id}`);
      message.success('User deleted');
      loadUsers();
    } catch (err) {
      message.error('Failed to delete user');
    }
  };

  const handleAddFunds = async () => {
    if (!selectedUserId || fundsAmount < 1) return;
    try {
      await axiosClient.post(`/users/${selectedUserId}/add-funds`, { amount: fundsAmount });
      message.success(`Added Rs ${fundsAmount} to user wallet`);
      setAddFundsModal(false);
      setSelectedUserId(null);
      setFundsAmount(500);
      loadUsers();
    } catch (err) {
      message.error('Failed to add funds');
    }
  };

  // Food handlers
  const handleFoodSubmit = async (values) => {
    try {
      const foodData = { ...values };
      if (foodImage) {
        foodData.image = foodImage;
      }

      if (editingFood) {
        await dispatch(updateFood({ id: editingFood._id, ...foodData })).unwrap();
        message.success('Food item updated');
      } else {
        await dispatch(createFood(foodData)).unwrap();
        message.success('Food item created');
      }
      setFoodModalOpen(false);
      setEditingFood(null);
      setFoodImage(null);
      foodForm.resetFields();
    } catch (err) {
      message.error(err || 'Operation failed');
    }
  };

  const handleDeleteFood = async (id) => {
    try {
      await dispatch(deleteFood(id)).unwrap();
      message.success('Food item deleted');
    } catch (err) {
      message.error('Failed to delete food');
    }
  };

  const openEditUser = (user) => {
    setEditingUser(user);
    userForm.setFieldsValue({
      name: user.name,
      email: user.email,
      role: user.role,
      walletBalance: user.walletBalance,
    });
    setUserModalOpen(true);
  };

  const openEditFood = (food) => {
    setEditingFood(food);
    foodForm.setFieldsValue({
      name: food.name,
      description: food.description,
      price: food.price,
      category: food.category,
    });
    setFoodModalOpen(true);
  };

  // Service token handlers
  const handleCreateToken = async (values) => {
    try {
      await dispatch(createServiceToken(values)).unwrap();
      setTokenModalOpen(false);
      tokenForm.resetFields();
      setTokenSuccessModalOpen(true);
    } catch (err) {
      message.error(err || 'Failed to create token');
    }
  };

  const handleUpdateToken = async (values) => {
    try {
      await dispatch(updateServiceToken({ id: editingToken.id, ...values })).unwrap();
      message.success('Token updated');
      setTokenModalOpen(false);
      setEditingToken(null);
      tokenForm.resetFields();
      dispatch(fetchServiceTokens());
    } catch (err) {
      message.error(err || 'Failed to update token');
    }
  };

  const handleRevokeToken = async (id) => {
    try {
      await dispatch(revokeServiceToken(id)).unwrap();
      message.success('Token revoked');
    } catch (err) {
      message.error(err || 'Failed to revoke token');
    }
  };

  const handleRegenerateToken = async (id) => {
    try {
      await dispatch(regenerateServiceToken(id)).unwrap();
      setRegeneratedTokenModalOpen(true);
    } catch (err) {
      message.error(err || 'Failed to regenerate token');
    }
  };

  const handleDeleteToken = async (id) => {
    try {
      await dispatch(deleteServiceToken(id)).unwrap();
      message.success('Token deleted');
    } catch (err) {
      message.error(err || 'Failed to delete token');
    }
  };

  const openEditToken = (token) => {
    setEditingToken(token);
    tokenForm.setFieldsValue({
      name: token.name,
      description: token.description,
      permissions: token.permissions,
      isActive: token.isActive,
    });
    setTokenModalOpen(true);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    message.success('Copied to clipboard!');
  };

  const getTokenStatusTag = (token) => {
    if (token.status === 'revoked' || token.revokedAt) {
      return <Tag color="red" icon={<StopOutlined />}>Revoked</Tag>;
    }
    if (token.status === 'expired' || (token.expiresAt && new Date(token.expiresAt) < new Date())) {
      return <Tag color="orange" icon={<ExclamationCircleOutlined />}>Expired</Tag>;
    }
    if (!token.isActive) {
      return <Tag color="default" icon={<CloseCircleOutlined />}>Inactive</Tag>;
    }
    return <Tag color="green" icon={<CheckCircleOutlined />}>Active</Tag>;
  };

  const formatCurrency = (amount) => `Rs ${(amount || 0).toLocaleString()}`;

  // Table columns
  const userColumns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role) => (
        <Tag color={role === 'admin' ? 'gold' : role === 'teller' ? 'green' : 'blue'}>
          {role.toUpperCase()}
        </Tag>
      ),
      filters: [
        { text: 'Admin', value: 'admin' },
        { text: 'Teller', value: 'teller' },
        { text: 'User', value: 'user' },
      ],
      onFilter: (value, record) => record.role === value,
    },
    {
      title: 'Wallet Balance',
      dataIndex: 'walletBalance',
      key: 'walletBalance',
      render: (val) => <Text strong style={{ color: '#059669' }}>{formatCurrency(val)}</Text>,
      sorter: (a, b) => a.walletBalance - b.walletBalance,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            icon={<DollarOutlined />}
            onClick={() => {
              setSelectedUserId(record._id);
              setAddFundsModal(true);
            }}
          >
            Add Funds
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditUser(record)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this user?"
            onConfirm={() => handleDeleteUser(record._id)}
            okText="Yes"
            cancelText="No"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const foodColumns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (cat) => <Tag>{cat || 'Other'}</Tag>,
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (val) => <Text strong>{formatCurrency(val)}</Text>,
      sorter: (a, b) => a.price - b.price,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditFood(record)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this item?"
            onConfirm={() => handleDeleteFood(record._id)}
            okText="Yes"
            cancelText="No"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const transactionColumns = [
    {
      title: 'User',
      dataIndex: ['userId', 'name'],
      key: 'user',
      render: (_, record) => record.userId?.name || 'Unknown',
    },
    {
      title: 'Items',
      dataIndex: 'items',
      key: 'items',
      render: (items) => items.map((i) => `${i.name} (${i.quantity})`).join(', '),
      ellipsis: true,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (val) => <Text strong style={{ color: '#dc2626' }}>{formatCurrency(val)}</Text>,
      sorter: (a, b) => a.amount - b.amount,
    },
    {
      title: 'Date',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (val) => new Date(val).toLocaleString(),
      sorter: (a, b) => new Date(a.timestamp) - new Date(b.timestamp),
      defaultSortOrder: 'descend',
    },
  ];

  const tokenColumns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (name, record) => (
        <div>
          <Text strong>{name}</Text>
          {record.description && (
            <Text type="secondary" className="block text-xs">{record.description}</Text>
          )}
        </div>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => getTokenStatusTag(record),
      filters: [
        { text: 'Active', value: 'active' },
        { text: 'Inactive', value: 'inactive' },
        { text: 'Revoked', value: 'revoked' },
        { text: 'Expired', value: 'expired' },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: 'Permissions',
      dataIndex: 'permissions',
      key: 'permissions',
      render: (permissions) => (
        <div className="flex flex-wrap gap-1">
          {permissions?.map((p) => (
            <Tag key={p} size="small" color="blue">{p}</Tag>
          ))}
        </div>
      ),
    },
    {
      title: 'Usage',
      key: 'usage',
      render: (_, record) => (
        <div>
          <Text>{record.usageCount || 0} calls</Text>
          {record.lastUsedAt && (
            <Text type="secondary" className="block text-xs">
              Last: {new Date(record.lastUsedAt).toLocaleDateString()}
            </Text>
          )}
        </div>
      ),
      sorter: (a, b) => (a.usageCount || 0) - (b.usageCount || 0),
    },
    {
      title: 'Expires',
      dataIndex: 'expiresAt',
      key: 'expiresAt',
      render: (val) => val ? new Date(val).toLocaleDateString() : 'Never',
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val, record) => (
        <div>
          <Text className="text-xs">{new Date(val).toLocaleDateString()}</Text>
          {record.createdBy && (
            <Text type="secondary" className="block text-xs">by {record.createdBy.name}</Text>
          )}
        </div>
      ),
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      defaultSortOrder: 'descend',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space wrap>
          {!record.revokedAt && (
            <>
              <Tooltip title="Edit">
                <Button size="small" icon={<EditOutlined />} onClick={() => openEditToken(record)} />
              </Tooltip>
              <Tooltip title="Regenerate Token">
                <Popconfirm
                  title="Regenerate this token?"
                  description="The old token will be invalidated immediately."
                  onConfirm={() => handleRegenerateToken(record.id)}
                  okText="Regenerate"
                  cancelText="Cancel"
                >
                  <Button size="small" icon={<ReloadOutlined />} />
                </Popconfirm>
              </Tooltip>
              <Tooltip title="Revoke">
                <Popconfirm
                  title="Revoke this token?"
                  description="This action cannot be undone."
                  onConfirm={() => handleRevokeToken(record.id)}
                  okText="Revoke"
                  okButtonProps={{ danger: true }}
                  cancelText="Cancel"
                >
                  <Button size="small" danger icon={<StopOutlined />} />
                </Popconfirm>
              </Tooltip>
            </>
          )}
          <Tooltip title="Delete">
            <Popconfirm
              title="Delete this token?"
              description="This will permanently remove the token."
              onConfirm={() => handleDeleteToken(record.id)}
              okText="Delete"
              okButtonProps={{ danger: true }}
              cancelText="Cancel"
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'overview',
      label: (
        <span>
          <BarChartOutlined />
          Overview
        </span>
      ),
      children: (
        <div>
          {/* Stats Cards */}
          <div ref={statsRef}>
            <Row gutter={[16, 16]} className="mb-6">
              <Col xs={24} sm={12} lg={6}>
                <Card style={{ borderRadius: 12 }}>
                  <Statistic
                    title="Total Users"
                    value={users.length}
                    prefix={<TeamOutlined style={{ color: '#3b82f6' }} />}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={12} lg={6}>
                <Card style={{ borderRadius: 12 }}>
                  <Statistic
                    title="Menu Items"
                    value={foods.length}
                    prefix={<ShopOutlined style={{ color: '#8b5cf6' }} />}
                  />
                </Card>
              </Col>
              <Col xs={24} sm={12} lg={6}>
                <Card style={{ borderRadius: 12 }}>
                  <Statistic
                    title="Today's Sales"
                    value={stats?.today?.total || 0}
                    prefix={<ShoppingOutlined style={{ color: '#059669' }} />}
                    formatter={(val) => formatCurrency(val)}
                  />
                  <Text type="secondary" className="text-xs">
                    {stats?.today?.count || 0} transactions
                  </Text>
                </Card>
              </Col>
              <Col xs={24} sm={12} lg={6}>
                <Card style={{ borderRadius: 12 }}>
                  <Statistic
                    title="This Month"
                    value={stats?.month?.total || 0}
                    prefix={<RiseOutlined style={{ color: '#f59e0b' }} />}
                    formatter={(val) => formatCurrency(val)}
                  />
                  <Text type="secondary" className="text-xs">
                    {stats?.month?.count || 0} transactions
                  </Text>
                </Card>
              </Col>
            </Row>
          </div>

          {/* Top Selling Items */}
          {stats?.topItems && stats.topItems.length > 0 && (
            <Card title="Top Selling Items (This Month)" style={{ borderRadius: 12 }}>
              <Row gutter={[16, 16]}>
                {stats.topItems.slice(0, 5).map((item, index) => (
                  <Col xs={24} sm={12} md={8} lg={4} key={item._id}>
                    <Card size="small" style={{ textAlign: 'center' }}>
                      <div className="text-2xl mb-2">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🍽️'}
                      </div>
                      <Text strong className="block">{item._id}</Text>
                      <Text type="secondary">{item.totalQuantity} sold</Text>
                    </Card>
                  </Col>
                ))}
              </Row>
            </Card>
          )}
        </div>
      ),
    },
    {
      key: 'users',
      label: (
        <span>
          <UserOutlined />
          Users
        </span>
      ),
      children: (
        <Card style={{ borderRadius: 12 }}>
          <Table
            columns={userColumns}
            dataSource={users}
            loading={usersLoading}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 800 }}
          />
        </Card>
      ),
    },
    {
      key: 'menu',
      label: (
        <span>
          <ShopOutlined />
          Menu Items
        </span>
      ),
      children: (
        <Card
          style={{ borderRadius: 12 }}
          extra={
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingFood(null);
                foodForm.resetFields();
                setFoodImage(null);
                setFoodModalOpen(true);
              }}
              style={{ background: '#059669', borderColor: '#059669' }}
            >
              Add Item
            </Button>
          }
        >
          <Table
            columns={foodColumns}
            dataSource={foods}
            loading={foodsLoading}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 600 }}
          />
        </Card>
      ),
    },
    {
      key: 'transactions',
      label: (
        <span>
          <BarChartOutlined />
          Transactions
        </span>
      ),
      children: (
        <Card style={{ borderRadius: 12 }}>
          <Table
            columns={transactionColumns}
            dataSource={allTransactions}
            loading={txLoading}
            rowKey="_id"
            pagination={{ pageSize: 15, total: allTotal }}
            scroll={{ x: 600 }}
          />
        </Card>
      ),
    },
    {
      key: 'apiTokens',
      label: (
        <span>
          <ApiOutlined />
          API Tokens
        </span>
      ),
      children: (
        <div>
          {/* Info Card */}
          <Card className="mb-4" style={{ borderRadius: 12, background: '#f0f9ff', border: '1px solid #bae6fd' }}>
            <div className="flex items-start gap-3">
              <KeyOutlined style={{ fontSize: 24, color: '#0284c7' }} />
              <div>
                <Text strong>Service Token Authentication</Text>
                <Text type="secondary" className="block text-sm mt-1">
                  Create API tokens for external systems (Teller apps, POS systems) to securely access the PalmPay API. 
                  Each token can have specific permissions and can be revoked at any time.
                </Text>
              </div>
            </div>
          </Card>

          {/* Stats Row */}
          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} sm={8}>
              <Card style={{ borderRadius: 12 }}>
                <Statistic
                  title="Total Tokens"
                  value={serviceTokens.length}
                  prefix={<KeyOutlined style={{ color: '#3b82f6' }} />}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card style={{ borderRadius: 12 }}>
                <Statistic
                  title="Active Tokens"
                  value={serviceTokens.filter((t) => t.status === 'active' && !t.revokedAt).length}
                  prefix={<CheckCircleOutlined style={{ color: '#059669' }} />}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card style={{ borderRadius: 12 }}>
                <Statistic
                  title="Total API Calls"
                  value={serviceTokens.reduce((sum, t) => sum + (t.usageCount || 0), 0)}
                  prefix={<ApiOutlined style={{ color: '#8b5cf6' }} />}
                />
              </Card>
            </Col>
          </Row>

          {/* Tokens Table */}
          <Card
            style={{ borderRadius: 12 }}
            extra={
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditingToken(null);
                  tokenForm.resetFields();
                  tokenForm.setFieldsValue({
                    permissions: ['read:foods', 'read:orders', 'write:orders', 'read:categories'],
                  });
                  setTokenModalOpen(true);
                }}
                style={{ background: '#059669', borderColor: '#059669' }}
              >
                Create Token
              </Button>
            }
          >
            <Table
              columns={tokenColumns}
              dataSource={serviceTokens}
              loading={tokensLoading}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              scroll={{ x: 900 }}
            />
          </Card>
        </div>
      ),
    },
  ];

  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>
            Admin Dashboard
          </Title>
          <Text type="secondary">Manage users, menu items, and view transaction reports.</Text>
        </div>
        <NotificationBell />
      </div>

      <Tabs defaultActiveKey="overview" items={tabItems} size="large" />

      {/* User Edit Modal */}
      <Modal
        title={editingUser ? 'Edit User' : 'Add User'}
        open={userModalOpen}
        onCancel={() => {
          setUserModalOpen(false);
          setEditingUser(null);
          userForm.resetFields();
        }}
        footer={null}
      >
        <Form form={userForm} layout="vertical" onFinish={handleUserSubmit}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Role" rules={[{ required: true }]}>
            <Select>
              <Option value="user">User</Option>
              <Option value="teller">Teller</Option>
              <Option value="admin">Admin</Option>
            </Select>
          </Form.Item>
          <Form.Item name="walletBalance" label="Wallet Balance">
            <InputNumber min={0} style={{ width: '100%' }} prefix="Rs" />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              style={{ background: '#059669', borderColor: '#059669' }}
            >
              {editingUser ? 'Update User' : 'Create User'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Food Edit Modal */}
      <Modal
        title={editingFood ? 'Edit Food Item' : 'Add Food Item'}
        open={foodModalOpen}
        onCancel={() => {
          setFoodModalOpen(false);
          setEditingFood(null);
          setFoodImage(null);
          foodForm.resetFields();
        }}
        footer={null}
      >
        <Form form={foodForm} layout="vertical" onFinish={handleFoodSubmit}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="price" label="Price" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} prefix="Rs" />
          </Form.Item>
          <Form.Item name="category" label="Category">
            <Select allowClear placeholder="Select category">
              <Option value="Breakfast">Breakfast</Option>
              <Option value="Lunch">Lunch</Option>
              <Option value="Dinner">Dinner</Option>
              <Option value="Snacks">Snacks</Option>
              <Option value="Beverages">Beverages</Option>
              <Option value="Desserts">Desserts</Option>
              <Option value="Other">Other</Option>
            </Select>
          </Form.Item>
          <Form.Item label="Image">
            <Upload
              beforeUpload={(file) => {
                setFoodImage(file);
                return false;
              }}
              onRemove={() => setFoodImage(null)}
              maxCount={1}
              accept="image/*"
            >
              <Button icon={<UploadOutlined />}>Upload Image</Button>
            </Upload>
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              style={{ background: '#059669', borderColor: '#059669' }}
            >
              {editingFood ? 'Update Item' : 'Create Item'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Add Funds Modal */}
      <Modal
        title="Add Funds to User Wallet"
        open={addFundsModal}
        onCancel={() => {
          setAddFundsModal(false);
          setSelectedUserId(null);
          setFundsAmount(500);
        }}
        onOk={handleAddFunds}
        okText="Add Funds"
        okButtonProps={{ style: { background: '#059669', borderColor: '#059669' } }}
      >
        <div className="py-4">
          <Text className="block mb-2">Enter amount to add:</Text>
          <InputNumber
            size="large"
            min={1}
            max={100000}
            value={fundsAmount}
            onChange={(val) => setFundsAmount(val)}
            prefix="Rs"
            style={{ width: '100%' }}
          />
          <div className="flex gap-2 mt-4 flex-wrap">
            {[500, 1000, 2000, 5000, 10000].map((amt) => (
              <Button key={amt} onClick={() => setFundsAmount(amt)} size="small">
                {formatCurrency(amt)}
              </Button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Service Token Create/Edit Modal */}
      <Modal
        title={editingToken ? 'Edit Service Token' : 'Create Service Token'}
        open={tokenModalOpen}
        onCancel={() => {
          setTokenModalOpen(false);
          setEditingToken(null);
          tokenForm.resetFields();
        }}
        footer={null}
        width={500}
      >
        <Form
          form={tokenForm}
          layout="vertical"
          onFinish={editingToken ? handleUpdateToken : handleCreateToken}
          initialValues={{
            permissions: ['read:foods', 'read:orders', 'write:orders', 'read:categories'],
          }}
        >
          <Form.Item
            name="name"
            label="Token Name"
            rules={[{ required: true, message: 'Please enter a name' }]}
          >
            <Input placeholder="e.g., Teller App Production" />
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} placeholder="What is this token used for?" />
          </Form.Item>

          <Form.Item
            name="permissions"
            label="Permissions"
            rules={[{ required: true, message: 'Select at least one permission' }]}
          >
            <Checkbox.Group>
              <Row gutter={[8, 8]}>
                <Col span={12}>
                  <Checkbox value="read:foods">Read Foods</Checkbox>
                </Col>
                <Col span={12}>
                  <Checkbox value="read:categories">Read Categories</Checkbox>
                </Col>
                <Col span={12}>
                  <Checkbox value="read:orders">Read Orders</Checkbox>
                </Col>
                <Col span={12}>
                  <Checkbox value="write:orders">Complete Orders</Checkbox>
                </Col>
                <Col span={24}>
                  <Checkbox value="auth:teller">Teller Authentication</Checkbox>
                </Col>
              </Row>
            </Checkbox.Group>
          </Form.Item>

          {!editingToken && (
            <Form.Item
              name="expiresInDays"
              label="Expiration (days)"
              extra="Leave empty for no expiration"
            >
              <InputNumber min={1} max={3650} placeholder="365" style={{ width: '100%' }} />
            </Form.Item>
          )}

          {editingToken && (
            <Form.Item name="isActive" label="Status" valuePropName="checked">
              <Checkbox>Active</Checkbox>
            </Form.Item>
          )}

          <Form.Item className="mb-0">
            <Button
              type="primary"
              htmlType="submit"
              block
              style={{ background: '#059669', borderColor: '#059669' }}
            >
              {editingToken ? 'Update Token' : 'Create Token'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Token Created Success Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircleOutlined />
            Token Created Successfully
          </div>
        }
        open={tokenSuccessModalOpen}
        onCancel={() => {
          setTokenSuccessModalOpen(false);
          dispatch(clearLastCreatedToken());
        }}
        footer={[
          <Button
            key="close"
            onClick={() => {
              setTokenSuccessModalOpen(false);
              dispatch(clearLastCreatedToken());
            }}
          >
            Close
          </Button>,
        ]}
        width={600}
      >
        <Alert
          message="Save this token now!"
          description="This is the only time you will see this token. Store it securely."
          type="warning"
          showIcon
          className="mb-4"
        />

        {lastCreatedToken && (
          <div>
            <Text type="secondary" className="block mb-1">Token Name</Text>
            <Text strong className="block mb-3">{lastCreatedToken.name}</Text>

            <Text type="secondary" className="block mb-1">API Token</Text>
            <div className="flex gap-2 items-center">
              <Input.TextArea
                value={lastCreatedToken.token}
                readOnly
                rows={2}
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
              <Tooltip title="Copy to clipboard">
                <Button
                  icon={<CopyOutlined />}
                  onClick={() => copyToClipboard(lastCreatedToken.token)}
                />
              </Tooltip>
            </div>

            <div className="mt-4 p-3 bg-slate-50 rounded-lg">
              <Text type="secondary" className="block mb-2">Usage Example:</Text>
              <code className="text-xs block whitespace-pre-wrap bg-slate-100 p-2 rounded">
{`curl http://localhost:5000/api/public/foods \\
  -H "Authorization: Bearer ${lastCreatedToken.token}"`}
              </code>
            </div>
          </div>
        )}
      </Modal>

      {/* Token Regenerated Success Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-blue-600">
            <ReloadOutlined />
            Token Regenerated
          </div>
        }
        open={regeneratedTokenModalOpen}
        onCancel={() => {
          setRegeneratedTokenModalOpen(false);
          dispatch(clearLastRegeneratedToken());
        }}
        footer={[
          <Button
            key="close"
            onClick={() => {
              setRegeneratedTokenModalOpen(false);
              dispatch(clearLastRegeneratedToken());
            }}
          >
            Close
          </Button>,
        ]}
        width={600}
      >
        <Alert
          message="New token generated!"
          description="The old token has been invalidated. Update your applications with this new token."
          type="info"
          showIcon
          className="mb-4"
        />

        {lastRegeneratedToken && (
          <div>
            <Text type="secondary" className="block mb-1">Token Name</Text>
            <Text strong className="block mb-3">{lastRegeneratedToken.name}</Text>

            <Text type="secondary" className="block mb-1">New API Token</Text>
            <div className="flex gap-2 items-center">
              <Input.TextArea
                value={lastRegeneratedToken.token}
                readOnly
                rows={2}
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
              <Tooltip title="Copy to clipboard">
                <Button
                  icon={<CopyOutlined />}
                  onClick={() => copyToClipboard(lastRegeneratedToken.token)}
                />
              </Tooltip>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminDashboard;
