import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ConfigProvider, Spin } from 'antd';
import AppRouter from './router.jsx';
import { checkAuth } from './store/authSlice.js';

// Ant Design theme customization
const antTheme = {
  token: {
    colorPrimary: '#059669',
    borderRadius: 8,
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
};

const App = () => {
  const dispatch = useDispatch();
  const { checkingAuth } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  // Show loading screen while checking authentication
  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <Spin size="large" />
          <p className="mt-4 text-slate-400 text-sm">Loading PalmPay...</p>
        </div>
      </div>
    );
  }

  return (
    <ConfigProvider theme={antTheme}>
      <AppRouter />
    </ConfigProvider>
  );
};

export default App;
