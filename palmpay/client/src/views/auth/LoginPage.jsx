import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Alert } from 'antd';
import { MailOutlined, LockOutlined } from '@ant-design/icons';
import { loginUser, clearAuthError } from '../../store/authSlice.js';

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, error } = useSelector((state) => state.auth);
  const [form] = Form.useForm();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [user, navigate]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleSubmit = async (values) => {
    try {
      const result = await dispatch(loginUser(values)).unwrap();
      if (result) {
        navigate(result.role === 'admin' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      // Error is handled in Redux
    }
  };

  return (
    <div>
      <h4 className="text-xl font-semibold text-white text-center mb-4">
        Sign in to your account
      </h4>
      {error && (
        <Alert
          className="mb-4"
          message={error}
          type="error"
          showIcon
          closable
          onClose={() => dispatch(clearAuthError())}
        />
      )}
      <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Form.Item
          name="email"
          label={<span className="text-slate-300">Email</span>}
          rules={[
            { required: true, message: 'Please enter your email' },
            { type: 'email', message: 'Please enter a valid email' },
          ]}
        >
          <Input
            prefix={<MailOutlined className="text-gray-400" />}
            placeholder="you@example.com"
            size="large"
          />
        </Form.Item>
        <Form.Item
          name="password"
          label={<span className="text-slate-300">Password</span>}
          rules={[{ required: true, message: 'Please enter your password' }]}
        >
          <Input.Password
            prefix={<LockOutlined className="text-gray-400" />}
            placeholder="••••••••"
            size="large"
          />
        </Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          block
          size="large"
          className="mt-2"
          style={{ background: '#059669', borderColor: '#059669' }}
        >
          Sign In
        </Button>
      </Form>
      <p className="block mt-6 text-center text-slate-300">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="text-emerald-400 hover:text-emerald-300">
          Create one
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;
