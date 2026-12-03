import React, { useState } from 'react';
import { Modal, Form, Input, Button, Alert, Space, Typography, Tag, Divider, Row, Col } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';

const { Title, Text, Paragraph } = Typography;

const DEMO_ACCOUNTS = [
  {
    role: 'KySuThietBi',
    roleName: 'Kỹ sư TTBYT',
    name: 'Kiều Đức Anh',
    email: 'ky.nguyen@mediasset.vn',
    password: 'Kysu@123',
    tagColor: 'blue',
  },
  {
    role: 'NhanVienYTe',
    roleName: 'Khoa Cấp cứu',
    name: 'Kiều Đức Anh',
    email: 'phuc.tran@mediasset.vn',
    password: 'Bacsi@123',
    tagColor: 'green',
  },
  {
    role: 'Admin',
    roleName: 'Quản trị viên',
    name: 'Kiều Đức Anh',
    email: 'admin@mediasset.vn',
    password: 'Admin@123',
    tagColor: 'purple',
  },
  {
    role: 'KeToanTaiSan',
    roleName: 'Kế toán Tài sản',
    name: 'Kiều Đức Anh',
    email: 'mai.le@mediasset.vn',
    password: 'Ketoan@123',
    tagColor: 'orange',
  },
];

const LoginModal = () => {
  const { isLoginModalOpen, setIsLoginModalOpen, login } = useAuth();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleQuickFill = (acc) => {
    form.setFieldsValue({
      email: acc.email,
      password: acc.password,
    });
    setErrorMessage('');
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    const res = await login(values.email, values.password);
    setSubmitting(false);

    if (res.success) {
      setSuccessMessage(`Đăng nhập thành công: ${res.user.hoTen} (${res.user.roleName})`);
      setTimeout(() => {
        setIsLoginModalOpen(false);
        setSuccessMessage('');
        form.resetFields();
      }, 1000);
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
      width={480}
      centered
      title={
        <Space align="center" size="small">
          <SafetyCertificateOutlined style={{ color: '#0ea5e9', fontSize: '20px' }} />
          <span style={{ fontWeight: 700, color: '#0f4c81' }}>Đăng Nhập Cán Bộ và Phân Quyền</span>
        </Space>
      }
    >
      <div style={{ marginTop: '12px' }}>
        <Paragraph type="secondary" style={{ fontSize: '12.5px', marginBottom: '16px' }}>
          Hệ thống xác thực chuẩn <strong>ASP.NET Core Identity và JWT</strong> dành cho các phân hệ bệnh viện.
        </Paragraph>

        {errorMessage && (
          <Alert message={errorMessage} type="error" showIcon style={{ marginBottom: '16px' }} />
        )}
        {successMessage && (
          <Alert message={successMessage} type="success" showIcon style={{ marginBottom: '16px' }} />
        )}

        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="email"
            label="Email công vụ"
            rules={[
              { required: true, message: 'Vui lòng nhập email cán bộ' },
              { type: 'email', message: 'Email không đúng định dạng' },
            ]}
          >
            <Input prefix={<UserOutlined style={{ color: '#94a3b8' }} />} placeholder="vd: ky.nguyen@mediasset.vn" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} placeholder="Nhập mật khẩu" size="large" />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block loading={submitting} style={{ background: '#0f4c81', height: '42px', fontWeight: 600 }}>
            Xác thực và Đăng nhập
          </Button>
        </Form>

        <Divider style={{ margin: '20px 0 14px' }}>
          <Text type="secondary" style={{ fontSize: '12px' }}>Chọn nhanh tài khoản thử nghiệm</Text>
        </Divider>

        <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <Row gutter={[8, 8]}>
            {DEMO_ACCOUNTS.map((acc) => (
              <Col span={12} key={acc.email}>
                <div
                  onClick={() => handleQuickFill(acc)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#0284c7';
                    e.currentTarget.style.boxShadow = '0 2px 6px rgba(2, 132, 199, 0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong style={{ fontSize: '12px', color: '#1e293b' }}>{acc.name}</Text>
                    <Tag color={acc.tagColor} style={{ fontSize: '10px', margin: 0, padding: '0 4px', lineHeight: '16px' }}>{acc.roleName}</Tag>
                  </div>
                  <Text type="secondary" style={{ fontSize: '11px', display: 'block', marginTop: '2px' }}>{acc.email}</Text>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>
    </Modal>
  );
};

export default LoginModal;
