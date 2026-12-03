import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  Alert,
  Typography,
  Tag,
  Divider,
  Row,
  Col,
  Checkbox,
  Space,
  Card,
  Modal,
  Steps,
  message,
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  LoginOutlined,
  CheckCircleOutlined,
  MedicineBoxOutlined,
  QrcodeOutlined,
  AuditOutlined,
  MailOutlined,
  KeyOutlined,
  ArrowLeftOutlined,
} from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';

const { Title, Text, Paragraph } = Typography;

export const DEMO_ACCOUNTS = [
  {
    role: 'Admin',
    roleName: 'Quản trị viên',
    name: 'Kiều Đức Anh',
    email: 'admin@mediasset.vn',
    password: 'Admin@123',
    tagColor: 'purple',
    scope: 'Toàn quyền hệ thống',
  },
  {
    role: 'KySuThietBi',
    roleName: 'Kỹ sư TTBYT',
    name: 'Kiều Đức Anh',
    email: 'ky.nguyen@mediasset.vn',
    password: 'Kysu@123',
    tagColor: 'blue',
    scope: 'Phòng Vật tư và Kỹ thuật',
  },
  {
    role: 'NhanVienYTe',
    roleName: 'Khoa Cấp cứu',
    name: 'Kiều Đức Anh',
    email: 'phuc.tran@mediasset.vn',
    password: 'Bacsi@123',
    tagColor: 'green',
    scope: 'Nhân viên lâm sàng',
  },
  {
    role: 'KeToanTaiSan',
    roleName: 'Kế toán Tài sản',
    name: 'Kiều Đức Anh',
    email: 'mai.le@mediasset.vn',
    password: 'Ketoan@123',
    tagColor: 'orange',
    scope: 'Tài chính và Khấu hao',
  },
];

const LoginPage = () => {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // State cho chức năng Quên mật khẩu
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(0);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotInfo, setForgotInfo] = useState('');
  const [devOtpCode, setDevOtpCode] = useState('');
  const [formForgotEmail] = Form.useForm();
  const [formResetOtp] = Form.useForm();

  const from = location.state?.from && location.state.from !== '/login' ? location.state.from : '/';

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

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

    const res = await login(values.email.trim(), values.password);
    setSubmitting(false);

    if (res.success) {
      if (values.remember) {
        localStorage.setItem('rememberedEmail', values.email.trim());
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      navigate(from, { replace: true });
    } else {
      setErrorMessage(res.message || 'Email hoặc mật khẩu không chính xác');
    }
  };

  const savedEmail = localStorage.getItem('rememberedEmail') || '';

  const handleOpenForgotModal = () => {
    const currentEmail = form.getFieldValue('email') || savedEmail || '';
    setForgotStep(0);
    setForgotError('');
    setForgotInfo('');
    setDevOtpCode('');
    setForgotEmail(currentEmail);
    formForgotEmail.setFieldsValue({ email: currentEmail });
    formResetOtp.resetFields();
    setForgotOpen(true);
  };

  const handleSendResetOtp = async (values) => {
    const targetEmail = (values?.email || forgotEmail || '').trim();
    if (!targetEmail) return;
    setForgotLoading(true);
    setForgotError('');
    setForgotInfo('');
    setDevOtpCode('');
    try {
      const res = await apiClient.post('/Auth/forgot-password', { email: targetEmail });
      if (res.data?.success) {
        setForgotEmail(targetEmail);
        setForgotInfo(res.data.message || 'Đã gửi mã xác thực 6 chữ số.');
        if (res.data.devOtpCode) {
          setDevOtpCode(res.data.devOtpCode);
        }
        setForgotStep(1);
      }
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Không thể gửi mã xác thực.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleConfirmResetPassword = async (values) => {
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await apiClient.post('/Auth/reset-password-otp', {
        email: forgotEmail,
        otpCode: values.otpCode.trim(),
        newPassword: values.newPassword,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đặt lại mật khẩu thành công!');
        form.setFieldsValue({ email: forgotEmail, password: '' });
        setForgotOpen(false);
      }
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Không thể đặt lại mật khẩu. Vui lòng kiểm tra mã OTP.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #071527 0%, #0f3561 52%, #0f4c81 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Vòng sáng trang trí nền y tế */}
      <div
        style={{
          position: 'absolute',
          top: '-140px',
          right: '-120px',
          width: '420px',
          height: '420px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-160px',
          left: '-120px',
          width: '460px',
          height: '460px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(20, 184, 166, 0.16) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <Card
        bordered={false}
        style={{
          width: '100%',
          maxWidth: '980px',
          borderRadius: '18px',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(2, 6, 23, 0.5)',
          zIndex: 1,
        }}
        styles={{ body: { padding: 0 } }}
      >
        <Row>
          {/* Cột trái: Nhận diện thương hiệu và tính năng nổi bật */}
          <Col
            xs={0}
            md={10}
            style={{
              background: 'linear-gradient(160deg, #0b2442 0%, #0f4c81 60%, #0d9488 100%)',
              padding: '40px 32px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              color: '#ffffff',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '28px' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.12)',
                    border: '1.5px solid rgba(56, 189, 248, 0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="3" width="18" height="13" rx="2" stroke="#38bdf8" strokeWidth="1.8" />
                    <polyline
                      points="6,10 8,10 9.5,6 11,13 12.5,8 14,10 15,10 16.5,7 18,10"
                      stroke="#38bdf8"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line x1="12" y1="16" x2="12" y2="19" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="8" y1="19" x2="16" y2="19" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                    MediAsset<span style={{ color: '#38bdf8' }}>VN</span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#bae6fd', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    Quản trị Trang thiết bị Y tế
                  </div>
                </div>
              </div>

              <Title level={3} style={{ color: '#ffffff', fontWeight: 700, marginBottom: '12px', lineHeight: 1.35 }}>
                Nền tảng Quản lý Vòng đời Trang thiết bị Y tế
              </Title>
              <Paragraph style={{ color: '#cbd5e1', fontSize: '13.5px', lineHeight: 1.6, marginBottom: '28px' }}>
                Kết nối đồng bộ giữa Phòng Vật tư Trang thiết bị, Khoa Lâm sàng và Phòng Tài chính Kế toán trên một ứng dụng web duy nhất.
              </Paragraph>

              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <MedicineBoxOutlined style={{ color: '#5eead4', fontSize: '16px', marginTop: '3px' }} />
                  <Text style={{ color: '#e2e8f0', fontSize: '13px' }}>
                    Phân loại rủi ro thiết bị theo Nghị định 98/2021 và cảnh báo kiểm định an toàn.
                  </Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <QrcodeOutlined style={{ color: '#38bdf8', fontSize: '16px', marginTop: '3px' }} />
                  <Text style={{ color: '#e2e8f0', fontSize: '13px' }}>
                    Tra cứu hồ sơ kỹ thuật tức thì bằng mã QR ngay tại phòng bệnh.
                  </Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <AuditOutlined style={{ color: '#fde68a', fontSize: '16px', marginTop: '3px' }} />
                  <Text style={{ color: '#e2e8f0', fontSize: '13px' }}>
                    Bảo mật JWT, phân quyền 4 vai trò và kiểm soát phạm vi từng khoa phòng.
                  </Text>
                </div>
              </Space>
            </div>

            <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.16)', paddingTop: '16px', marginTop: '24px' }}>
              <Text style={{ color: '#94a3b8', fontSize: '12px', display: 'block' }}>
                Bệnh viện Đa khoa MediAsset • Hotline Kỹ thuật: <strong style={{ color: '#bae6fd' }}>024.3825.1100</strong>
              </Text>
            </div>
          </Col>

          {/* Cột phải: Biểu mẫu Đăng nhập */}
          <Col xs={24} md={14} style={{ padding: '36px 36px 28px', background: '#ffffff' }}>
            <div style={{ marginBottom: '22px' }}>
              <Space align="center" size={8} style={{ marginBottom: '6px' }}>
                <SafetyCertificateOutlined style={{ color: '#0284c7', fontSize: '22px' }} />
                <Title level={3} style={{ margin: 0, color: '#0f4c81', fontWeight: 700 }}>
                  Đăng Nhập Hệ Thống
                </Title>
              </Space>
              <Text type="secondary" style={{ fontSize: '13px', display: 'block' }}>
                Vui lòng xác thực tài khoản cán bộ để tiếp tục truy cập phân hệ nghiệp vụ.
              </Text>
            </div>

            {errorMessage && (
              <Alert
                message={errorMessage}
                type="error"
                showIcon
                closable
                onClose={() => setErrorMessage('')}
                style={{ marginBottom: '16px', borderRadius: '8px' }}
              />
            )}

            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              initialValues={{ email: savedEmail, remember: !!savedEmail }}
            >
              <Form.Item
                name="email"
                label={<Text strong>Email công vụ / Gmail</Text>}
                rules={[
                  { required: true, message: 'Vui lòng nhập email đăng nhập' },
                  { type: 'email', message: 'Địa chỉ email không đúng định dạng' },
                ]}
              >
                <Input
                  prefix={<UserOutlined style={{ color: '#94a3b8' }} />}
                  placeholder="vd: admin@mediasset.vn"
                  size="large"
                  autoComplete="email"
                />
              </Form.Item>

              <Form.Item
                name="password"
                label={<Text strong>Mật khẩu</Text>}
                rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
                style={{ marginBottom: '12px' }}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                  placeholder="Nhập mật khẩu"
                  size="large"
                  autoComplete="current-password"
                />
              </Form.Item>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox>Ghi nhớ email đăng nhập</Checkbox>
                </Form.Item>
                <Button
                  type="link"
                  size="small"
                  onClick={handleOpenForgotModal}
                  style={{ padding: 0, fontWeight: 600, color: '#0284c7' }}
                >
                  Quên mật khẩu?
                </Button>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={submitting}
                icon={<LoginOutlined />}
                style={{
                  background: 'linear-gradient(90deg, #0f4c81 0%, #0284c7 100%)',
                  border: 'none',
                  height: '44px',
                  fontWeight: 600,
                  borderRadius: '8px',
                  boxShadow: '0 6px 16px rgba(15, 76, 129, 0.25)',
                }}
              >
                Đăng Nhập Hệ Thống
              </Button>
            </Form>

            <Divider style={{ margin: '22px 0 14px' }}>
              <Text type="secondary" style={{ fontSize: '12px' }}>
                Chọn nhanh tài khoản dùng thử theo vai trò
              </Text>
            </Divider>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <Row gutter={[10, 10]}>
                {DEMO_ACCOUNTS.map((acc) => (
                  <Col xs={24} sm={12} key={acc.email}>
                    <div
                      onClick={() => handleQuickFill(acc)}
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#0284c7';
                        e.currentTarget.style.boxShadow = '0 3px 10px rgba(2, 132, 199, 0.14)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <Text strong style={{ fontSize: '12.5px', color: '#0f172a' }}>{acc.name}</Text>
                        <Tag color={acc.tagColor} style={{ fontSize: '10.5px', margin: 0, lineHeight: '18px' }}>
                          {acc.roleName}
                        </Tag>
                      </div>
                      <Text type="secondary" style={{ fontSize: '11.5px', display: 'block', marginTop: '3px' }}>
                        {acc.email}
                      </Text>
                      <div style={{ fontSize: '11px', color: '#0284c7', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircleOutlined /> {acc.scope}
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Hộp thoại Quên mật khẩu và Khôi phục tài khoản */}
      <Modal
        open={forgotOpen}
        onCancel={() => setForgotOpen(false)}
        footer={null}
        width={500}
        centered
        destroyOnClose
        title={
          <Space align="center" size={8}>
            <KeyOutlined style={{ color: '#0284c7', fontSize: '18px' }} />
            <span style={{ fontWeight: 700, color: '#0f4c81' }}>Quên Mật Khẩu và Khôi Phục Tài Khoản</span>
          </Space>
        }
      >
        <Steps
          size="small"
          current={forgotStep}
          style={{ marginTop: 12, marginBottom: 20 }}
          items={[
            { title: 'Nhập Email / Gmail' },
            { title: 'Xác thực OTP và Đặt mật khẩu mới' },
          ]}
        />

        {forgotError && (
          <Alert
            type="error"
            showIcon
            message={forgotError}
            closable
            onClose={() => setForgotError('')}
            style={{ marginBottom: 14, borderRadius: 8 }}
          />
        )}

        {forgotStep === 0 && (
          <Form form={formForgotEmail} layout="vertical" onFinish={handleSendResetOtp}>
            <Paragraph type="secondary" style={{ fontSize: 13, marginBottom: 14 }}>
              Nhập địa chỉ Email / Gmail đã đăng ký để nhận mã xác thực 6 chữ số đặt lại mật khẩu (hiệu lực 10 phút).
            </Paragraph>
            <Form.Item
              name="email"
              label={<Text strong>Email / Gmail tài khoản</Text>}
              rules={[
                { required: true, message: 'Vui lòng nhập Email / Gmail' },
                { type: 'email', message: 'Địa chỉ Email không đúng định dạng' },
              ]}
            >
              <Input prefix={<MailOutlined style={{ color: '#94a3b8' }} />} placeholder="vd: admin@mediasset.vn" size="large" />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => setForgotOpen(false)}>Đóng</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={forgotLoading}
                style={{ background: '#0f4c81', fontWeight: 600 }}
              >
                Gửi mã xác thực
              </Button>
            </div>
          </Form>
        )}

        {forgotStep === 1 && (
          <Form form={formResetOtp} layout="vertical" onFinish={handleConfirmResetPassword}>
            {forgotInfo && (
              <Alert
                type="info"
                showIcon
                message={forgotInfo}
                description={
                  devOtpCode ? (
                    <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span>
                        Mã OTP kiểm thử: <Tag color="blue" style={{ fontSize: 14, fontWeight: 700, padding: '2px 8px' }}>{devOtpCode}</Tag>
                      </span>
                      <Button
                        size="small"
                        type="dashed"
                        onClick={() => formResetOtp.setFieldsValue({ otpCode: devOtpCode })}
                      >
                        Điền mã này
                      </Button>
                    </div>
                  ) : null
                }
                style={{ marginBottom: 16, borderRadius: 8 }}
              />
            )}

            <div style={{ marginBottom: 12, fontSize: 12.5, color: '#475569' }}>
              Tài khoản khôi phục: <strong style={{ color: '#0f4c81' }}>{forgotEmail}</strong>
            </div>

            <Form.Item
              name="otpCode"
              label={<Text strong>Mã xác thực (6 chữ số)</Text>}
              rules={[
                { required: true, message: 'Vui lòng nhập mã OTP 6 chữ số' },
                { pattern: /^\d{6}$/, message: 'Mã xác thực phải gồm đúng 6 chữ số' },
              ]}
            >
              <Input
                prefix={<SafetyCertificateOutlined style={{ color: '#94a3b8' }} />}
                placeholder="Nhập 6 chữ số OTP"
                maxLength={6}
                size="large"
              />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label={<Text strong>Mật khẩu mới</Text>}
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                { min: 8, message: 'Mật khẩu mới phải có ít nhất 8 ký tự (gồm chữ hoa, chữ thường, số và ký tự đặc biệt)' },
              ]}
            >
              <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} placeholder="Tối thiểu 8 ký tự, có chữ hoa, số và ký tự đặc biệt" size="large" />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label={<Text strong>Xác nhận mật khẩu mới</Text>}
              dependencies={['newPassword']}
              rules={[
                { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Mật khẩu xác nhận không trùng khớp'));
                  },
                }),
              ]}
            >
              <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} placeholder="Nhập lại mật khẩu mới" size="large" />
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <Space>
                <Button icon={<ArrowLeftOutlined />} onClick={() => { setForgotStep(0); setForgotError(''); }}>
                  Đổi Email
                </Button>
                <Button type="link" loading={forgotLoading} onClick={() => handleSendResetOtp({ email: forgotEmail })} style={{ padding: '0 4px' }}>
                  Gửi lại mã
                </Button>
              </Space>
              <Button
                type="primary"
                htmlType="submit"
                loading={forgotLoading}
                style={{ background: '#0f4c81', fontWeight: 600 }}
              >
                Đặt lại mật khẩu
              </Button>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
};

export default LoginPage;
