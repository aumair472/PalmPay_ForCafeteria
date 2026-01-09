import { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card,
  Form,
  Input,
  Button,
  Avatar,
  Upload,
  message,
  Tabs,
  Row,
  Col,
} from 'antd';
import {
  UserOutlined,
  MailOutlined,
  LockOutlined,
  CameraOutlined,
  SaveOutlined,
  DeleteOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { gsap } from 'gsap';
import axiosClient from '../../api/axiosClient.js';
import { setUser } from '../../store/authSlice.js';
import NotificationBell from '../../components/NotificationBell.jsx';

const SettingsPage = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  
  const [loading, setLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  
  const containerRef = useRef(null);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        name: user.name,
        email: user.email,
      });
    }
  }, [user, profileForm]);

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.animate-card'),
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }
      );
    }
  }, []);

  const getProfileImage = () => {
    if (user?.profilePicture) {
      const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000';
      return `${baseUrl}/${user.profilePicture}`;
    }
    return null;
  };

  const handleProfileUpdate = async (values) => {
    setLoading(true);
    try {
      const res = await axiosClient.put('/users/me', values);
      dispatch(setUser(res.data.user));
      message.success('Profile updated successfully!');
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (values) => {
    setPasswordLoading(true);
    try {
      await axiosClient.put('/users/me/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success('Password updated successfully!');
      passwordForm.resetFields();
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleProfilePictureUpload = async (file) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('Please upload an image file');
      return false;
    }

    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('Image must be smaller than 5MB');
      return false;
    }

    setUploadLoading(true);
    const formData = new FormData();
    formData.append('profilePicture', file);

    try {
      const res = await axiosClient.post('/users/me/profile-picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      // Update user in Redux store
      dispatch(setUser({
        ...user,
        profilePicture: res.data.profilePicture,
      }));
      
      message.success('Profile picture updated!');
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to upload profile picture');
    } finally {
      setUploadLoading(false);
    }

    return false; // Prevent default upload behavior
  };

  const handleRemoveProfilePicture = async () => {
    setUploadLoading(true);
    try {
      await axiosClient.delete('/users/me/profile-picture');
      dispatch(setUser({
        ...user,
        profilePicture: null,
      }));
      message.success('Profile picture removed!');
    } catch {
      message.error('Failed to remove profile picture');
    } finally {
      setUploadLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const tabItems = [
    {
      key: 'profile',
      label: (
        <span className="flex items-center gap-2">
          <UserOutlined />
          Profile
        </span>
      ),
      children: (
        <div className="space-y-6">
          {/* Profile Picture Section */}
          <Card className="animate-card" style={{ borderRadius: 16 }}>
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <Upload
                showUploadList={false}
                beforeUpload={handleProfilePictureUpload}
                accept="image/*"
              >
                <div 
                  className="relative cursor-pointer group"
                  style={{ width: 120, height: 120 }}
                >
                  <Avatar
                    size={120}
                    src={getProfileImage()}
                    icon={!user?.profilePicture && <UserOutlined />}
                    className="bg-emerald-500 shadow-lg"
                  />
                  {/* Hover overlay with camera icon */}
                  <div 
                    className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    style={{ 
                      background: 'rgba(0, 0, 0, 0.5)',
                    }}
                  >
                    {uploadLoading ? (
                      <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <CameraOutlined style={{ fontSize: 28, color: 'white' }} />
                    )}
                  </div>
                </div>
              </Upload>
              <div className="text-center sm:text-left flex-1">
                <h3 className="text-xl font-semibold text-slate-800">{user?.name}</h3>
                <p className="text-slate-500">{user?.email}</p>
                <p className="text-xs text-slate-400 mt-1 capitalize">
                  {user?.role} Account
                </p>
                {user?.profilePicture && (
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={handleRemoveProfilePicture}
                    loading={uploadLoading}
                    className="mt-2"
                  >
                    Remove Photo
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Profile Info Form */}
          <Card 
            title="Personal Information" 
            className="animate-card"
            style={{ borderRadius: 16 }}
          >
            <Form
              form={profileForm}
              layout="vertical"
              onFinish={handleProfileUpdate}
              requiredMark={false}
            >
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="name"
                    label="Full Name"
                    rules={[{ required: true, message: 'Please enter your name' }]}
                  >
                    <Input
                      prefix={<UserOutlined className="text-slate-400" />}
                      placeholder="Your full name"
                      size="large"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="email"
                    label="Email Address"
                    rules={[
                      { required: true, message: 'Please enter your email' },
                      { type: 'email', message: 'Please enter a valid email' },
                    ]}
                  >
                    <Input
                      prefix={<MailOutlined className="text-slate-400" />}
                      placeholder="your@email.com"
                      size="large"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item className="mb-0">
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  icon={<SaveOutlined />}
                  size="large"
                  style={{ background: '#059669', borderColor: '#059669' }}
                >
                  Save Changes
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </div>
      ),
    },
    {
      key: 'security',
      label: (
        <span className="flex items-center gap-2">
          <LockOutlined />
          Security
        </span>
      ),
      children: (
        <Card 
          title="Change Password" 
          className="animate-card"
          style={{ borderRadius: 16 }}
        >
          <Form
            form={passwordForm}
            layout="vertical"
            onFinish={handlePasswordUpdate}
            requiredMark={false}
          >
            <Form.Item
              name="currentPassword"
              label="Current Password"
              rules={[{ required: true, message: 'Please enter your current password' }]}
            >
              <Input.Password
                prefix={<LockOutlined className="text-slate-400" />}
                placeholder="Enter current password"
                size="large"
              />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="newPassword"
                  label="New Password"
                  rules={[
                    { required: true, message: 'Please enter a new password' },
                    { min: 6, message: 'Password must be at least 6 characters' },
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined className="text-slate-400" />}
                    placeholder="Enter new password"
                    size="large"
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="confirmPassword"
                  label="Confirm New Password"
                  dependencies={['newPassword']}
                  rules={[
                    { required: true, message: 'Please confirm your password' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('newPassword') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error('Passwords do not match'));
                      },
                    }),
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined className="text-slate-400" />}
                    placeholder="Confirm new password"
                    size="large"
                  />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item className="mb-0">
              <Button
                type="primary"
                htmlType="submit"
                loading={passwordLoading}
                icon={<SaveOutlined />}
                size="large"
                style={{ background: '#059669', borderColor: '#059669' }}
              >
                Update Password
              </Button>
            </Form.Item>
          </Form>
        </Card>
      ),
    },
    {
      key: 'account',
      label: (
        <span className="flex items-center gap-2">
          <UserOutlined />
          Account
        </span>
      ),
      children: (
        <div className="space-y-6">
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Card className="animate-card text-center" style={{ borderRadius: 16 }}>
                <div className="flex flex-col items-center">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
                    style={{ background: 'rgba(99, 102, 241, 0.1)' }}
                  >
                    <UserOutlined className="text-2xl" style={{ color: '#6366f1' }} />
                  </div>
                  <p className="text-slate-500 text-sm">Account Type</p>
                  <p className="font-semibold text-lg text-slate-700 capitalize">
                    {user?.role || 'User'}
                  </p>
                </div>
              </Card>
            </Col>
            <Col xs={24} md={12}>
              <Card className="animate-card text-center" style={{ borderRadius: 16 }}>
                <div className="flex flex-col items-center">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
                    style={{ background: 'rgba(245, 158, 11, 0.1)' }}
                  >
                    <CalendarOutlined className="text-2xl" style={{ color: '#f59e0b' }} />
                  </div>
                  <p className="text-slate-500 text-sm">Member Since</p>
                  <p className="font-semibold text-lg text-slate-700">
                    {user?.createdAt ? formatDate(user.createdAt) : 'N/A'}
                  </p>
                </div>
              </Card>
            </Col>
          </Row>

          <Card 
            title="Account Status" 
            className="animate-card"
            style={{ borderRadius: 16 }}
          >
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-slate-100">
                <span className="text-slate-600">Email Verified</span>
                <span className="text-emerald-600 font-medium">Yes</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-slate-100">
                <span className="text-slate-600">Palm Biometric</span>
                <span className="text-emerald-600 font-medium">Registered</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-slate-600">Two-Factor Auth</span>
                <span className="text-slate-400">Not enabled</span>
              </div>
            </div>
          </Card>
        </div>
      ),
    },
  ];

  return (
    <div ref={containerRef} className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
          <p className="text-slate-500">Manage your account settings and preferences</p>
        </div>
        <NotificationBell />
      </div>

      <Tabs
        defaultActiveKey="profile"
        items={tabItems}
        size="large"
        className="settings-tabs"
      />
    </div>
  );
};

export default SettingsPage;

