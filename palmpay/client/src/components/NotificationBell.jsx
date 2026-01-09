import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Badge, Dropdown, Empty, Spin, Button } from 'antd';
import {
  BellOutlined,
  CheckOutlined,
  DeleteOutlined,
  GiftOutlined,
  DollarOutlined,
  ShoppingOutlined,
  InfoCircleOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import {
  fetchNotifications,
  fetchUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '../store/notificationSlice.js';

const NotificationBell = ({ className = '' }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { notifications, unreadCount, loading } = useSelector((state) => state.notification);
  const user = useSelector((state) => state.auth.user);
  const [open, setOpen] = useState(false);

  // Fetch notifications on mount and periodically
  useEffect(() => {
    if (user) {
      dispatch(fetchNotifications());
      dispatch(fetchUnreadCount());

      // Poll for new notifications every 30 seconds
      const interval = setInterval(() => {
        dispatch(fetchUnreadCount());
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [dispatch, user]);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'welcome':
        return <GiftOutlined style={{ color: '#34d399' }} />;
      case 'money_request':
        return <DollarOutlined style={{ color: '#f59e0b' }} />;
      case 'payment':
        return <ShoppingOutlined style={{ color: '#3b82f6' }} />;
      case 'topup':
        return <WalletOutlined style={{ color: '#10b981' }} />;
      default:
        return <InfoCircleOutlined style={{ color: '#94a3b8' }} />;
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      await dispatch(markAsRead(notification._id));
    }
    setOpen(false);
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const handleMarkAllRead = async () => {
    await dispatch(markAllAsRead());
    dispatch(fetchNotifications());
  };

  const handleDeleteNotification = async (e, notificationId) => {
    e.stopPropagation();
    await dispatch(deleteNotification(notificationId));
  };

  const notificationContent = (
    <div
      style={{
        width: 360,
        maxHeight: 480,
        background: '#1e293b',
        borderRadius: 12,
        border: '1px solid #334155',
        overflow: 'hidden',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: '1px solid #334155' }}
      >
        <span className="font-semibold text-white">Notifications</span>
        {unreadCount > 0 && (
          <Button
            type="link"
            size="small"
            onClick={handleMarkAllRead}
            icon={<CheckOutlined />}
            style={{ color: '#34d399', padding: 0 }}
          >
            Mark all read
          </Button>
        )}
      </div>

      {/* Notifications List */}
      <div style={{ maxHeight: 400, overflowY: 'auto' }}>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Spin />
          </div>
        ) : notifications.length === 0 ? (
          <Empty
            description={<span style={{ color: '#94a3b8' }}>No notifications</span>}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            style={{ padding: '32px 0' }}
          />
        ) : (
          notifications.slice(0, 10).map((notification) => (
            <div
              key={notification._id}
              onClick={() => handleNotificationClick(notification)}
              className="flex items-start gap-3 px-4 py-3 cursor-pointer transition-all group"
              style={{
                background: notification.read ? 'transparent' : 'rgba(52, 211, 153, 0.05)',
                borderBottom: '1px solid #334155',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(51, 65, 85, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = notification.read
                  ? 'transparent'
                  : 'rgba(52, 211, 153, 0.05)';
              }}
            >
              <div
                className="h-9 w-9 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'rgba(51, 65, 85, 0.8)' }}
              >
                {getNotificationIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="text-sm font-medium truncate"
                    style={{ color: notification.read ? '#94a3b8' : '#fff' }}
                  >
                    {notification.title}
                  </span>
                  <button
                    onClick={(e) => handleDeleteNotification(e, notification._id)}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    style={{ color: '#94a3b8' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#f87171')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                  >
                    <DeleteOutlined style={{ fontSize: 12 }} />
                  </button>
                </div>
                <p className="text-xs mt-0.5 line-clamp-2" style={{ color: '#94a3b8' }}>
                  {notification.message}
                </p>
                <span className="text-xs mt-1 block" style={{ color: '#64748b' }}>
                  {new Date(notification.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              {!notification.read && (
                <div
                  className="h-2 w-2 rounded-full shrink-0 mt-2"
                  style={{ background: '#34d399' }}
                />
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 10 && (
        <div className="px-4 py-2 text-center" style={{ borderTop: '1px solid #334155' }}>
          <span className="text-xs text-slate-400">
            Showing 10 of {notifications.length} notifications
          </span>
        </div>
      )}
    </div>
  );

  if (!user) return null;

  return (
    <Dropdown
      popupRender={() => notificationContent}
      trigger={['click']}
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
    >
      <Badge count={unreadCount} size="small" offset={[-2, 2]}>
        <button
          className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all ${className}`}
          style={{
            background: 'transparent',
            color: '#475569',
          }}
          onClick={() => {
            setOpen(!open);
            if (!open) dispatch(fetchNotifications());
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#059669';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#475569';
          }}
        >
          <BellOutlined style={{ fontSize: 20 }} />
        </button>
      </Badge>
    </Dropdown>
  );
};

export default NotificationBell;

