import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ScrollToTop from './components/ScrollToTop.jsx';
import PublicLayout from './views/layouts/PublicLayout.jsx';
import AppLayout from './views/layouts/AppLayout.jsx';
import AuthLayout from './views/layouts/AuthLayout.jsx';
import LoginPage from './views/auth/LoginPage.jsx';
import RegisterPage from './views/auth/RegisterPage.jsx';
import UserDashboard from './views/user/UserDashboard.jsx';
import SettingsPage from './views/user/SettingsPage.jsx';
import TransactionHistoryPage from './views/user/TransactionHistoryPage.jsx';
import OrderHistoryPage from './views/user/OrderHistoryPage.jsx';
import AdminDashboard from './views/admin/AdminDashboard.jsx';
import HomePage from './views/home/HomePage.jsx';
import AboutPage from './views/static/AboutPage.jsx';
import ContactPage from './views/static/ContactPage.jsx';
import FeaturesPage from './views/static/FeaturesPage.jsx';
import HowItWorksPage from './views/static/HowItWorksPage.jsx';

// Redirect authenticated users away from auth pages
const RedirectIfAuth = ({ children }) => {
  const user = useSelector((state) => state.auth.user);
  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return children;
};

// Protect routes that require authentication
const RequireAuth = ({ children }) => {
  const user = useSelector((state) => state.auth.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Protect admin-only routes
const RequireAdmin = ({ children }) => {
  const user = useSelector((state) => state.auth.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const AppRouter = () => (
  <BrowserRouter>
    <ScrollToTop />
    <Routes>
      {/* Public marketing site */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      {/* Auth pages - redirect if already logged in */}
      <Route
        element={
          <RedirectIfAuth>
            <AuthLayout />
          </RedirectIfAuth>
        }
      >
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Authenticated user area */}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/orders" element={<OrderHistoryPage />} />
        <Route path="/transactions" element={<TransactionHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Admin dashboard */}
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AppLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboard />} />
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default AppRouter;
