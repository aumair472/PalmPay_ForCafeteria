import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Alert, Upload, message } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined, CameraOutlined } from '@ant-design/icons';
import { registerWithPalm, clearAuthError } from '../../store/authSlice.js';

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, error } = useSelector((state) => state.auth);
  const [form] = Form.useForm();
  const [palmFile, setPalmFile] = useState(null);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleSubmit = async (values) => {
    if (!palmFile) {
      message.error('Please upload your palm image');
      return;
    }

    const formData = new FormData();
    formData.append('name', values.name);
    formData.append('email', values.email);
    formData.append('password', values.password);
    formData.append('image', palmFile); // Changed from 'palmImage' to 'image'

    try {
      const result = await dispatch(registerWithPalm(formData)).unwrap();

      // Check palm enrollment status
      if (result.palmEnrolled) {
        message.success('Account created and palm enrolled successfully!');
      } else if (result.palmError) {
        message.warning(`Account created, but palm enrollment failed: ${result.palmError}`);
      } else {
        message.success('Account created successfully!');
      }

      navigate('/dashboard');
    } catch (err) {
      // Error is handled in Redux
    }
  };

  return (
    <div>
      <h4 className="text-xl font-semibold text-white text-center mb-4">
        Create your PalmPay account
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
          name="name"
          label={<span className="text-slate-300">Full Name</span>}
          rules={[{ required: true, message: 'Please enter your name' }]}
        >
          <Input
            prefix={<UserOutlined className="text-gray-400" />}
            placeholder="John Doe"
            size="large"
          />
        </Form.Item>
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
          rules={[
            { required: true, message: 'Please create a password' },
            { min: 6, message: 'Password must be at least 6 characters' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined className="text-gray-400" />}
            placeholder="Create a strong password"
            size="large"
          />
        </Form.Item>
        <Form.Item
          label={
            <span className="text-slate-300">
              Palm Image <span className="text-slate-500">(for biometric verification)</span>
            </span>
          }
          required
        >
          <Upload
            beforeUpload={(file) => {
              const isImage = file.type.startsWith('image/');
              if (!isImage) {
                message.error('Please upload an image file');
                return Upload.LIST_IGNORE;
              }
              setPalmFile(file);
              return false;
            }}
            onRemove={() => setPalmFile(null)}
            maxCount={1}
            accept="image/*"
            listType="picture"
          >
            <Button icon={<CameraOutlined />} size="large" block>
              {palmFile ? 'Change Palm Image' : 'Upload Palm Image'}
            </Button>
          </Upload>
          <p className="text-slate-500 text-xs mt-1">
            Upload a clear image of your palm for secure biometric authentication
          </p>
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
          Create Account
        </Button>
      </Form>
      <p className="block mt-6 text-center text-slate-300">
        Already have an account?{' '}
        <Link to="/login" className="text-emerald-400 hover:text-emerald-300">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
