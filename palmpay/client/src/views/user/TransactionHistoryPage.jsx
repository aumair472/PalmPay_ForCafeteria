import { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card,
  Row,
  Col,
  Typography,
  Table,
  Tabs,
  Tag,
  Segmented,
  Spin,
  Empty,
  Avatar,
  Statistic,
} from 'antd';
import {
  HistoryOutlined,
  SendOutlined,
  ShoppingOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  UserOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

import { fetchMyTransactions } from '../../store/transactionSlice.js';
import {
  fetchSentRequests,
  fetchReceivedRequests,
} from '../../store/moneyRequestSlice.js';
import { fetchBalance } from '../../store/walletSlice.js';
import NotificationBell from '../../components/NotificationBell.jsx';

const { Title, Text } = Typography;

const TransactionHistoryPage = () => {
  const dispatch = useDispatch();
  const { myTransactions, loading: txLoading } = useSelector((state) => state.transaction);
  const { sentRequests, receivedRequests } = useSelector((state) => state.moneyRequest);
  const { balance } = useSelector((state) => state.wallet);

  const [timeRange, setTimeRange] = useState('7days');
  const [activeTab, setActiveTab] = useState('purchases');

  useEffect(() => {
    dispatch(fetchMyTransactions({}));
    dispatch(fetchSentRequests());
    dispatch(fetchReceivedRequests());
    dispatch(fetchBalance());
  }, [dispatch]);

  const formatCurrency = (amount) => `Rs ${amount?.toLocaleString() || 0}`;

  const getTimeRangeDays = () => {
    switch (timeRange) {
      case '3days':
        return 3;
      case '7days':
        return 7;
      case '1month':
        return 30;
      default:
        return 7;
    }
  };

  // Filter data based on time range
  const filteredTransactions = useMemo(() => {
    const days = getTimeRangeDays();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return myTransactions.filter((tx) => new Date(tx.timestamp) >= cutoffDate);
  }, [myTransactions, timeRange]);

  const filteredSentRequests = useMemo(() => {
    const days = getTimeRangeDays();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return sentRequests.filter((req) => new Date(req.createdAt) >= cutoffDate);
  }, [sentRequests, timeRange]);

  const filteredReceivedRequests = useMemo(() => {
    const days = getTimeRangeDays();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return receivedRequests.filter((req) => new Date(req.createdAt) >= cutoffDate);
  }, [receivedRequests, timeRange]);

  // Process chart data
  const chartData = useMemo(() => {
    const days = getTimeRangeDays();
    const data = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const shortDate = date.toLocaleDateString('en-US', { weekday: 'short' });

      data.push({
        date: dateStr,
        shortDate: days <= 7 ? shortDate : dateStr,
        fullDate: date.toDateString(),
        purchases: 0,
        sent: 0,
        received: 0,
      });
    }

    // Add purchase transactions
    filteredTransactions.forEach((tx) => {
      const txDate = new Date(tx.timestamp).toDateString();
      const dayData = data.find((d) => d.fullDate === txDate);
      if (dayData) {
        dayData.purchases += tx.amount;
      }
    });

    // Add sent money (accepted requests where user was the receiver/payer)
    filteredReceivedRequests
      .filter((req) => req.status === 'accepted')
      .forEach((req) => {
        const reqDate = new Date(req.updatedAt || req.createdAt).toDateString();
        const dayData = data.find((d) => d.fullDate === reqDate);
        if (dayData) {
          dayData.sent += req.amount;
        }
      });

    // Add received money (accepted requests where user was the requester)
    filteredSentRequests
      .filter((req) => req.status === 'accepted')
      .forEach((req) => {
        const reqDate = new Date(req.updatedAt || req.createdAt).toDateString();
        const dayData = data.find((d) => d.fullDate === reqDate);
        if (dayData) {
          dayData.received += req.amount;
        }
      });

    return data;
  }, [filteredTransactions, filteredSentRequests, filteredReceivedRequests, timeRange]);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalPurchases = filteredTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    const totalSent = filteredReceivedRequests
      .filter((req) => req.status === 'accepted')
      .reduce((sum, req) => sum + req.amount, 0);
    const totalReceived = filteredSentRequests
      .filter((req) => req.status === 'accepted')
      .reduce((sum, req) => sum + req.amount, 0);

    return {
      totalPurchases,
      totalSent,
      totalReceived,
      netFlow: totalReceived - totalSent,
      purchaseCount: filteredTransactions.length,
      transferCount:
        filteredSentRequests.filter((r) => r.status === 'accepted').length +
        filteredReceivedRequests.filter((r) => r.status === 'accepted').length,
    };
  }, [filteredTransactions, filteredSentRequests, filteredReceivedRequests]);

  // Table columns for purchases
  const purchaseColumns = [
    {
      title: 'Date',
      dataIndex: 'timestamp',
      key: 'date',
      render: (date) => new Date(date).toLocaleDateString('en-US', { 
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
      }),
      sorter: (a, b) => new Date(b.timestamp) - new Date(a.timestamp),
    },
    {
      title: 'Items',
      dataIndex: 'items',
      key: 'items',
      render: (items) => (
        <div>
          {items.slice(0, 2).map((item, idx) => (
            <Tag key={idx} color="blue">
              {item.name} × {item.quantity}
            </Tag>
          ))}
          {items.length > 2 && <Tag>+{items.length - 2} more</Tag>}
        </div>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => <Text strong style={{ color: '#dc2626' }}>-{formatCurrency(amount)}</Text>,
      sorter: (a, b) => a.amount - b.amount,
    },
  ];

  // Table columns for money transfers
  const transferColumns = [
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'date',
      render: (date) => new Date(date).toLocaleDateString('en-US', { 
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
      }),
      sorter: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    },
    {
      title: 'Type',
      key: 'type',
      render: (_, record) => (
        <Tag color={record.type === 'sent' ? 'red' : 'green'} icon={record.type === 'sent' ? <ArrowUpOutlined /> : <ArrowDownOutlined />}>
          {record.type === 'sent' ? 'Sent' : 'Received'}
        </Tag>
      ),
    },
    {
      title: 'User',
      key: 'user',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: '#059669' }} />
          <span>{record.type === 'sent' ? record.fromUser?.name : record.toUser?.name}</span>
        </div>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount, record) => {
        const getAmountColor = () => {
          switch (record.status) {
            case 'pending':
              return '#3b82f6'; // blue
            case 'accepted':
              return record.type === 'sent' ? '#dc2626' : '#059669'; // red for sent, green for received
            case 'declined':
              return '#dc2626'; // red
            case 'cancelled':
              return '#595959'; // gray - matches default tag color
            default:
              return '#64748b'; // slate
          }
        };
        return (
          <Text strong style={{ color: getAmountColor() }}>
            {record.type === 'sent' ? '-' : '+'}{formatCurrency(amount)}
          </Text>
        );
      },
      sorter: (a, b) => a.amount - b.amount,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const colors = { pending: 'blue', accepted: 'green', declined: 'red', cancelled: 'default' };
        const icons = { 
          pending: <ClockCircleOutlined />, 
          accepted: <CheckCircleOutlined />, 
          declined: <CloseCircleOutlined />, 
          cancelled: <CloseCircleOutlined /> 
        };
        return <Tag color={colors[status]} icon={icons[status]}>{status}</Tag>;
      },
      filters: [
        { text: 'Pending', value: 'pending' },
        { text: 'Accepted', value: 'accepted' },
        { text: 'Declined', value: 'declined' },
        { text: 'Cancelled', value: 'cancelled' },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: 'Message',
      dataIndex: 'message',
      key: 'message',
      render: (msg) => msg || <Text type="secondary">—</Text>,
      ellipsis: true,
    },
  ];

  // Combine and format transfer data
  const transferData = useMemo(() => {
    const sent = filteredReceivedRequests.map((req) => ({ ...req, type: 'sent' }));
    const received = filteredSentRequests.map((req) => ({ ...req, type: 'received' }));
    return [...sent, ...received].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [filteredSentRequests, filteredReceivedRequests]);

  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex-1">
          <Title level={3} style={{ marginBottom: 4 }} className="flex items-center gap-2">
            <HistoryOutlined />
            Transaction History
          </Title>
          <Text type="secondary">View your spending patterns and money transfers</Text>
        </div>
        <div className="flex items-center gap-3">
          <Segmented
            options={[
              { label: '3 Days', value: '3days' },
              { label: '1 Week', value: '7days' },
              { label: '1 Month', value: '1month' },
            ]}
            value={timeRange}
            onChange={setTimeRange}
          />
          <NotificationBell />
        </div>
      </div>

      {/* Statistics Cards */}
      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={12} md={6}>
          <Card style={{ borderRadius: 12 }}>
            <Statistic
              title="Current Balance"
              value={balance}
              prefix={<WalletOutlined />}
              formatter={(val) => formatCurrency(val)}
              styles={{ content: { color: '#059669' } }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card style={{ borderRadius: 12 }}>
            <Statistic
              title="Total Purchases"
              value={stats.totalPurchases}
              prefix={<ShoppingOutlined />}
              formatter={(val) => formatCurrency(val)}
              styles={{ content: { color: '#dc2626' } }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card style={{ borderRadius: 12 }}>
            <Statistic
              title="Money Sent"
              value={stats.totalSent}
              prefix={<ArrowUpOutlined />}
              formatter={(val) => formatCurrency(val)}
              styles={{ content: { color: '#f59e0b' } }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card style={{ borderRadius: 12 }}>
            <Statistic
              title="Money Received"
              value={stats.totalReceived}
              prefix={<ArrowDownOutlined />}
              formatter={(val) => formatCurrency(val)}
              styles={{ content: { color: '#10b981' } }}
            />
          </Card>
        </Col>
      </Row>

      {/* Dynamic Chart based on active tab */}
      <Card 
        title={activeTab === 'purchases' ? 'Purchase History' : 'Money Transfer History'} 
        style={{ borderRadius: 12 }}
        className="mb-6"
      >
        {txLoading ? (
          <div className="text-center py-12">
            <Spin size="large" />
          </div>
        ) : activeTab === 'purchases' ? (
          // Purchases Chart
          chartData.some((d) => d.purchases > 0) ? (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="shortDate" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `Rs ${v}`} />
                  <RechartsTooltip
                    formatter={(value) => [formatCurrency(value), 'Purchases']}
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
                    dataKey="purchases"
                    name="Purchases"
                    stroke="#dc2626"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorPurchases)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty description="No purchases in this time period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          )
        ) : (
          // Money Transfers Chart
          chartData.some((d) => d.sent > 0 || d.received > 0) ? (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="shortDate" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(v) => `Rs ${v}`} />
                  <RechartsTooltip
                    formatter={(value, name) => [formatCurrency(value), name]}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.date || label}
                    contentStyle={{
                      background: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: 8,
                      color: '#e2e8f0',
                    }}
                    labelStyle={{ color: '#94a3b8' }}
                    itemStyle={{ color: '#e2e8f0' }}
                    cursor={{ fill: 'transparent' }}
                  />
                  <Legend />
                  <Bar dataKey="sent" name="Money Sent" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="received" name="Money Received" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty description="No transfers in this time period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          )
        )}
      </Card>

      {/* Detailed Tables */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'purchases',
            label: (
              <span className="flex items-center gap-2">
                <ShoppingOutlined />
                Purchases ({filteredTransactions.length})
              </span>
            ),
            children: (
              <Card style={{ borderRadius: 12 }}>
                <Table
                  dataSource={filteredTransactions}
                  columns={purchaseColumns}
                  rowKey="_id"
                  pagination={{ pageSize: 10, showSizeChanger: true }}
                  locale={{ emptyText: <Empty description="No purchases in this period" /> }}
                />
              </Card>
            ),
          },
          {
            key: 'transfers',
            label: (
              <span className="flex items-center gap-2">
                <SendOutlined />
                Money Transfers ({transferData.length})
              </span>
            ),
            children: (
              <Card style={{ borderRadius: 12 }}>
                <Table
                  dataSource={transferData}
                  columns={transferColumns}
                  rowKey="_id"
                  pagination={{ pageSize: 10, showSizeChanger: true }}
                  locale={{ emptyText: <Empty description="No transfers in this period" /> }}
                />
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
};

export default TransactionHistoryPage;

