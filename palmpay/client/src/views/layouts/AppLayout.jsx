import { Layout, Drawer, Button, Avatar, Tooltip } from 'antd';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useState } from 'react';
import {
  MenuOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  HomeOutlined,
  DashboardOutlined,
  SettingOutlined,
  LogoutOutlined,
  UserOutlined,
  CrownOutlined,
  HistoryOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import { logoutUser } from '../../store/authSlice.js';
import { resetWallet } from '../../store/walletSlice.js';
import { resetFood } from '../../store/foodSlice.js';
import { clearCart } from '../../store/cartSlice.js';
import { resetTransactions } from '../../store/transactionSlice.js';
import { resetMoneyRequests } from '../../store/moneyRequestSlice.js';
import { resetNotifications } from '../../store/notificationSlice.js';
import { resetOrders } from '../../store/orderSlice.js';

const { Content } = Layout;

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const getSelectedKey = () => {
    if (location.pathname.startsWith('/admin')) return 'admin';
    if (location.pathname.startsWith('/settings')) return 'settings';
    if (location.pathname.startsWith('/transactions')) return 'transactions';
    if (location.pathname.startsWith('/orders')) return 'orders';
    if (location.pathname === '/') return 'home';
    return 'dashboard';
  };

  const selectedKey = getSelectedKey();

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
    } catch (e) {
      // Still clear local state even if API fails
    } finally {
      dispatch(resetWallet());
      dispatch(resetFood());
      dispatch(clearCart());
      dispatch(resetTransactions());
      dispatch(resetMoneyRequests());
      dispatch(resetNotifications());
      dispatch(resetOrders());
      navigate('/');
    }
  };

  const navItems = [
    { key: 'dashboard', to: '/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: 'orders', to: '/orders', icon: <ShoppingOutlined />, label: 'My Orders' },
    { key: 'transactions', to: '/transactions', icon: <HistoryOutlined />, label: 'Transaction History' },
    { key: 'home', to: '/', icon: <HomeOutlined />, label: 'Home' },
    ...(isAdmin ? [{ key: 'admin', to: '/admin', icon: <CrownOutlined />, label: 'Admin Panel' }] : []),
    { key: 'settings', to: '/settings', icon: <SettingOutlined />, label: 'Settings' },
  ];

  const getProfileImage = () => {
    if (user?.profilePicture) {
      const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000';
      return `${baseUrl}/${user.profilePicture}`;
    }
    return null;
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      {!isMobile && (
        <div className="p-4 border-b border-slate-700/50">
          <Link to="/" className="flex items-center gap-3">
            <span
              className="h-10 w-10 rounded-xl flex items-center justify-center shadow-lg shrink-0"
              style={{
                background: 'linear-gradient(135deg, #34d399, #14b8a6)',
                boxShadow: '0 4px 14px rgba(52, 211, 153, 0.3)',
              }}
            >
              <span className="text-white font-bold">P</span>
            </span>
            {!sidebarCollapsed && (
              <span className="text-white font-semibold text-lg">PalmPay</span>
            )}
          </Link>
        </div>
      )}

      {/* Navigation Items */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = selectedKey === item.key;
          const linkContent = (
            <Link
              key={item.key}
              to={item.to}
              onClick={() => isMobile && setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                color: isActive ? '#34d399' : '#94a3b8',
                background: isActive ? 'rgba(52, 211, 153, 0.1)' : 'transparent',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = '#fff';
                  e.currentTarget.style.background = 'rgba(51, 65, 85, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <span className="text-lg">{item.icon}</span>
              {(!sidebarCollapsed || isMobile) && <span>{item.label}</span>}
            </Link>
          );

          return sidebarCollapsed && !isMobile ? (
            <Tooltip key={item.key} title={item.label} placement="right">
              {linkContent}
            </Tooltip>
          ) : (
            linkContent
          );
        })}
      </nav>

      {/* Bottom Section - User Info & Logout */}
      <div className="p-3 border-t border-slate-700/50 space-y-3">
        {/* User Info */}
        <div
          className="flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-all"
          style={{ background: 'rgba(51, 65, 85, 0.3)' }}
          onClick={() => {
            navigate('/settings');
            if (isMobile) setMobileMenuOpen(false);
          }}
        >
          <Avatar
            size={sidebarCollapsed && !isMobile ? 32 : 40}
            src={getProfileImage()}
            icon={!user?.profilePicture && <UserOutlined />}
            style={{ backgroundColor: '#059669', flexShrink: 0 }}
          />
          {(!sidebarCollapsed || isMobile) && (
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">{user?.name}</div>
              <div className="text-xs text-slate-400 truncate">{user?.email}</div>
          </div>
          )}
        </div>

        {/* Logout Button */}
        {sidebarCollapsed && !isMobile ? (
          <Tooltip title="Logout" placement="right">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center p-2.5 rounded-xl transition-all"
              style={{
                color: '#f87171',
                background: 'rgba(239, 68, 68, 0.1)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
              }}
            >
              <LogoutOutlined className="text-lg" />
            </button>
          </Tooltip>
        ) : (
          <button
            onClick={() => {
              handleLogout();
              if (isMobile) setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
            style={{
              color: '#f87171',
              background: 'rgba(239, 68, 68, 0.1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
            }}
          >
            <LogoutOutlined className="text-lg" />
            <span>Logout</span>
            </button>
          )}
        </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex flex-col fixed left-0 top-0 h-screen z-40 transition-all duration-300"
        style={{
          width: sidebarCollapsed ? 72 : 256,
          background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
          borderRight: '1px solid #334155',
        }}
      >
        <SidebarContent />

        {/* Collapse Toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full flex items-center justify-center transition-all"
          style={{
            background: '#1e293b',
            border: '1px solid #334155',
            color: '#94a3b8',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#334155';
            e.currentTarget.style.color = '#fff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#1e293b';
            e.currentTarget.style.color = '#94a3b8';
          }}
        >
          {sidebarCollapsed ? (
            <MenuUnfoldOutlined style={{ fontSize: 12 }} />
          ) : (
            <MenuFoldOutlined style={{ fontSize: 12 }} />
          )}
        </button>
      </aside>

      {/* Mobile Header */}
      <header
        className="md:hidden fixed top-0 left-0 right-0 h-16 flex items-center justify-between px-4 z-50"
        style={{
          background: 'linear-gradient(to right, #0f172a, #1e293b)',
          borderBottom: '1px solid #334155',
        }}
      >
        <Link to="/" className="flex items-center gap-2.5">
          <span
            className="h-9 w-9 rounded-xl flex items-center justify-center shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #34d399, #14b8a6)',
              boxShadow: '0 4px 14px rgba(52, 211, 153, 0.3)',
            }}
          >
            <span className="text-white text-sm font-bold">P</span>
          </span>
          <span className="text-white font-semibold text-lg">PalmPay</span>
        </Link>

        <Button
          type="text"
          icon={<MenuOutlined style={{ fontSize: 20, color: '#fff' }} />}
          onClick={() => setMobileMenuOpen(true)}
        />
      </header>

      {/* Mobile Drawer */}
      <Drawer
        title={
          <div className="flex items-center gap-3">
            <span
              className="h-9 w-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #34d399, #14b8a6)' }}
            >
              <span className="text-white text-sm font-bold">P</span>
            </span>
            <span className="font-semibold text-lg">PalmPay</span>
          </div>
        }
        placement="left"
        onClose={() => setMobileMenuOpen(false)}
        open={mobileMenuOpen}
        styles={{
          header: { background: '#0f172a', borderBottom: '1px solid #334155' },
          body: { background: '#0f172a', padding: 0 },
          wrapper: { width: 280 },
        }}
        closeIcon={<span style={{ color: '#94a3b8' }}>×</span>}
      >
        <SidebarContent isMobile />
      </Drawer>

      {/* Main Content Area */}
      <div
        className="flex-1 transition-all duration-300"
        style={{
          marginLeft:
            typeof window !== 'undefined' && window.innerWidth >= 768
              ? sidebarCollapsed
                ? 72
                : 256
              : 0,
        }}
      >
        {/* Page Content */}
        <main
          className="min-h-[calc(100vh-64px)] md:min-h-screen pt-16 md:pt-0"
          style={{ background: '#f1f5f9' }}
        >
          <Content>
        <Outlet />
      </Content>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
