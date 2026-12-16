import React, { useState } from 'react';
import { Modal, Form, Input, Button, Alert, Space, Typography, Tag } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined, SwapOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';

const { Text, Paragraph } = Typography;

const LoginModal = () => {
  const { user, isLoginModalOpen, setIsLoginModalOpen, login } = useAuth();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (values) => {
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    const res = await login(values.email.trim(), values.password);
    setSubmitting(false);

    if (res.success) {
      setSuccessMessage(`Đã chuyển sang tài khoản: ${res.user.hoTen} (${res.user.roleName})`);
      setTimeout(() => {
        setIsLoginModalOpen(false);
        setSuccessMessage('');
        form.resetFields();
      }, 600);
    } else {
      setErrorMessage(res.message || 'Email hoặc mật khẩu không chính xác');
    }
  };

  return (
    <Modal
      open={isLoginModalOpen}
      onCancel={() => {
        setIsLoginModalOpen(false);
        setErrorMessage('');
        setSuccessMessage('');
      }}
      footer={null}
      width={500}
      centered
      destroyOnClose
      title={
        <Space align="center" size="small">
          <SwapOutlined style={{ color: '#0284c7', fontSize: '18px' }} />
          <span style={{ fontWeight: 700, color: '#0f4c81' }}>Đổi Tài Khoản và Phân Quyền</span>
        </Space>
      }
    >
      <div style={{ marginTop: '10px' }}>
        {user && (
          <Alert
            type="info"
            showIcon
            icon={<SafetyCertificateOutlined />}
            message={
              <span style={{ fontSize: '12.5px' }}>
                Đang đăng nhập: <strong>{user.hoTen}</strong> ({user.email}) — <Tag color="blue" style={{ margin: 0 }}>{user.roleName}</Tag>
              </span>
            }
            style={{ marginBottom: '14px', borderRadius: '8px' }}
          />
        )}

        <Paragraph type="secondary" style={{ fontSize: '12.5px', marginBottom: '14px' }}>
          Đăng nhập bằng tài khoản khác để chuyển đổi vai trò làm việc trên hệ thống.
        </Paragraph>

        {errorMessage && (
          <Alert message={errorMessage} type="error" showIcon style={{ marginBottom: '14px' }} />
        )}
        {successMessage && (
          <Alert message={successMessage} type="success" showIcon style={{ marginBottom: '14px' }} />
        )}

        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="email"
            label="Email công vụ / Gmail"
            rules={[
              { required: true, message: 'Vui lòng nhập email cán bộ' },
              { type: 'email', message: 'Email không đúng định dạng' },
            ]}
          >
            <Input prefix={<UserOutlined style={{ color: '#94a3b8' }} />} placeholder="vd: kieuducanhvts29@gmail.com" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} placeholder="Nhập mật khẩu" size="large" />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block loading={submitting} style={{ background: '#0f4c81', height: '42px', fontWeight: 600 }}>
            Xác thực và Chuyển tài khoản
          </Button>
        </Form>
      </div>
    </Modal>
  );
};

export default LoginModal;
