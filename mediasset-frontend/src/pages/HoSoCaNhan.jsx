import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Avatar,
  Typography,
  Tag,
  Descriptions,
  Form,
  Input,
  Button,
  Tabs,
  Space,
  Divider,
  Alert,
  List,
  message,
  Spin,
} from 'antd';
import {
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  ApartmentOutlined,
  SafetyCertificateOutlined,
  LockOutlined,
  SaveOutlined,
  KeyOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { ROLE_DEFINITIONS, PERMISSION_MATRIX, hasPermission } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;

export default function HoSoCaNhan() {
  const { user, updateUserProfile } = useAuth();
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileData, setProfileData] = useState(user);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [formProfile] = Form.useForm();
  const [formPassword] = Form.useForm();

  useEffect(() => {
    let isMounted = true;

    const loadCurrentProfile = async () => {
      setLoadingProfile(true);
      try {
        const res = await apiClient.get('/Auth/me');
        if (isMounted && res.data) {
          setProfileData(res.data);
          formProfile.setFieldsValue({
            hoTen: res.data.hoTen,
            email: res.data.email,
            phoneNumber: res.data.phoneNumber || '',
          });
          updateUserProfile(res.data);
        }
      } catch {
        // Nếu không tải được từ API thì dùng tạm thông tin đã lưu trong phiên
        if (isMounted) {
          const savedUser = localStorage.getItem('user');
          if (savedUser) {
            try {
              const parsed = JSON.parse(savedUser);
              formProfile.setFieldsValue({
                hoTen: parsed.hoTen || '',
                email: parsed.email || '',
                phoneNumber: parsed.phoneNumber || '',
              });
            } catch {
              // Bỏ qua lỗi đọc cache cục bộ
            }
          }
        }
      } finally {
        if (isMounted) {
          setLoadingProfile(false);
        }
      }
    };

    loadCurrentProfile();
    return () => {
      isMounted = false;
    };
  }, [formProfile, updateUserProfile]);

  const currentInfo = profileData || user;
  const roleInfo = ROLE_DEFINITIONS[currentInfo?.role] || {
    name: currentInfo?.roleName || currentInfo?.role || 'Cán bộ',
    tagColor: 'blue',
    description: 'Tài khoản cán bộ đang hoạt động trên website MediAssetVN.',
  };

  const allowedPermissions = Object.entries(PERMISSION_MATRIX)
    .filter(([key]) => hasPermission(currentInfo?.role, key))
    .map(([key, item]) => ({ key, ...item }));

  const handleSaveProfile = async (values) => {
    setSavingProfile(true);
    try {
      const payload = {
        hoTen: values.hoTen.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber?.trim() || '',
      };
      const res = await apiClient.put('/Auth/me', payload);
      if (res.data?.success && res.data?.user) {
        setProfileData(res.data.user);
        updateUserProfile(res.data.user);
        message.success(res.data.message || 'Cập nhật thông tin cá nhân thành công!');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể cập nhật thông tin cá nhân.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values) => {
    setSavingPassword(true);
    try {
      const res = await apiClient.post('/Auth/change-password', {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đổi mật khẩu thành công!');
        formPassword.resetFields();
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra mật khẩu hiện tại.');
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = currentInfo?.hoTen
    ? currentInfo.hoTen.trim().split(' ').pop()?.[0]?.toUpperCase() || 'U'
    : 'U';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <Title level={3} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: 10 }}>
          <UserOutlined /> Thông Tin Tài Khoản Cán Bộ
        </Title>
        <Text type="secondary">
          Xem hồ sơ cá nhân, phạm vi phân quyền công tác và thay đổi mật khẩu bảo mật tài khoản.
        </Text>
      </div>

      <Spin spinning={loadingProfile}>
        <Row gutter={[20, 20]}>
          {/* Cột trái: Thẻ hồ sơ tóm tắt */}
          <Col xs={24} lg={9}>
            <Card
              bordered={false}
              style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(15, 76, 129, 0.08)' }}
            >
              <div style={{ textAlign: 'center', padding: '12px 0 8px' }}>
                <Avatar
                  size={84}
                  style={{
                    backgroundColor: '#0f4c81',
                    fontSize: '32px',
                    fontWeight: 700,
                    boxShadow: '0 6px 18px rgba(15, 76, 129, 0.25)',
                    marginBottom: '12px',
                  }}
                >
                  {initials}
                </Avatar>
                <Title level={4} style={{ margin: '4px 0', color: '#0f172a' }}>
                  {currentInfo?.hoTen || 'Chưa xác định'}
                </Title>
                <Tag color={roleInfo.tagColor} style={{ fontSize: '12.5px', padding: '3px 12px', borderRadius: 16 }}>
                  <SafetyCertificateOutlined style={{ marginRight: 6 }} />
                  {roleInfo.name}
                </Tag>
                <Paragraph type="secondary" style={{ fontSize: '12.5px', marginTop: '12px', marginBottom: 0 }}>
                  {roleInfo.description}
                </Paragraph>
              </div>

              <Divider style={{ margin: '18px 0' }} />

              <Descriptions column={1} size="small" labelStyle={{ fontWeight: 600, color: '#475569' }}>
                <Descriptions.Item
                  label={
                    <Space size={6}>
                      <MailOutlined style={{ color: '#0284c7' }} />
                      <span>Email / Gmail</span>
                    </Space>
                  }
                >
                  <Text copyable>{currentInfo?.email || '-'}</Text>
                </Descriptions.Item>
                <Descriptions.Item
                  label={
                    <Space size={6}>
                      <PhoneOutlined style={{ color: '#0284c7' }} />
                      <span>Số điện thoại</span>
                    </Space>
                  }
                >
                  {currentInfo?.phoneNumber || 'Chưa cập nhật'}
                </Descriptions.Item>
                <Descriptions.Item
                  label={
                    <Space size={6}>
                      <ApartmentOutlined style={{ color: '#0284c7' }} />
                      <span>Khoa / Phòng</span>
                    </Space>
                  }
                >
                  <Tag color="geekblue" style={{ margin: 0 }}>
                    {currentInfo?.tenKhoaPhong || 'Cấp quản lý Toàn viện'}
                  </Tag>
                </Descriptions.Item>
              </Descriptions>

              <Divider style={{ margin: '16px 0 12px' }} />

              <div style={{ fontWeight: 600, color: '#0f4c81', marginBottom: 8, fontSize: '13px' }}>
                Quyền hạn được cấp ({allowedPermissions.length} chức năng):
              </div>
              <div style={{ maxHeight: 230, overflowY: 'auto', paddingRight: 4 }}>
                <List
                  size="small"
                  dataSource={allowedPermissions}
                  renderItem={(perm) => (
                    <List.Item style={{ padding: '5px 0', borderBottom: '1px dashed #f1f5f9' }}>
                      <Space size={8} align="start">
                        <CheckCircleOutlined style={{ color: '#10b981', marginTop: 3 }} />
                        <Text style={{ fontSize: '12.5px', color: '#334155' }}>{perm.name}</Text>
                      </Space>
                    </List.Item>
                  )}
                />
              </div>
            </Card>
          </Col>

          {/* Cột phải: Chỉnh sửa thông tin và Đổi mật khẩu */}
          <Col xs={24} lg={15}>
            <Card
              bordered={false}
              style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(15, 76, 129, 0.08)', height: '100%' }}
            >
              <Tabs
                defaultActiveKey="profile"
                items={[
                  {
                    key: 'profile',
                    label: (
                      <span>
                        <UserOutlined style={{ marginRight: 6 }} />
                        Cập nhật thông tin cá nhân
                      </span>
                    ),
                    children: (
                      <Form
                        form={formProfile}
                        layout="vertical"
                        onFinish={handleSaveProfile}
                        style={{ marginTop: 8, maxWidth: 540 }}
                      >
                        <Alert
                          type="info"
                          showIcon
                          message="Lưu ý phân quyền hệ thống"
                          description="Bạn có thể tự cập nhật Họ tên, Email (Gmail) và Số điện thoại liên hệ. Vai trò và Khoa phòng công tác do Quản trị viên điều phối."
                          style={{ marginBottom: 20, borderRadius: 8 }}
                        />

                        <Form.Item
                          name="hoTen"
                          label="Họ và tên cán bộ"
                          rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                        >
                          <Input prefix={<UserOutlined />} placeholder="Nhập họ và tên..." size="large" />
                        </Form.Item>

                        <Form.Item
                          name="email"
                          label="Địa chỉ Email / Gmail (Tên đăng nhập)"
                          rules={[
                            { required: true, message: 'Vui lòng nhập Email / Gmail' },
                            { type: 'email', message: 'Địa chỉ Email không đúng định dạng' },
                          ]}
                        >
                          <Input prefix={<MailOutlined />} placeholder="Ví dụ: canbo@gmail.com" size="large" />
                        </Form.Item>

                        <Form.Item name="phoneNumber" label="Số điện thoại liên hệ">
                          <Input prefix={<PhoneOutlined />} placeholder="Nhập số điện thoại..." size="large" />
                        </Form.Item>

                        <Row gutter={16}>
                          <Col xs={24} sm={12}>
                            <Form.Item label="Vai trò hiện tại">
                              <Input value={roleInfo.name} disabled />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item label="Khoa / Phòng công tác">
                              <Input value={currentInfo?.tenKhoaPhong || 'Cấp quản lý Toàn viện'} disabled />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Button
                          type="primary"
                          htmlType="submit"
                          icon={<SaveOutlined />}
                          loading={savingProfile}
                          size="large"
                          style={{ background: '#0f4c81', fontWeight: 600 }}
                        >
                          Lưu Thông Tin Cá Nhân
                        </Button>
                      </Form>
                    ),
                  },
                  {
                    key: 'password',
                    label: (
                      <span>
                        <KeyOutlined style={{ marginRight: 6 }} />
                        Đổi mật khẩu bảo mật
                      </span>
                    ),
                    children: (
                      <Form
                        form={formPassword}
                        layout="vertical"
                        onFinish={handleChangePassword}
                        style={{ marginTop: 8, maxWidth: 540 }}
                      >
                        <Alert
                          type="warning"
                          showIcon
                          message="Chính sách mật khẩu mạnh"
                          description="Mật khẩu mới tối thiểu 8 ký tự, bắt buộc bao gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt (ví dụ: @, #, $, !)."
                          style={{ marginBottom: 20, borderRadius: 8 }}
                        />

                        <Form.Item
                          name="oldPassword"
                          label="Mật khẩu hiện tại"
                          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
                        >
                          <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu hiện tại" size="large" />
                        </Form.Item>

                        <Form.Item
                          name="newPassword"
                          label="Mật khẩu mới"
                          rules={[
                            { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                            { min: 8, message: 'Mật khẩu mới phải từ 8 ký tự trở lên' },
                          ]}
                        >
                          <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu mới" size="large" />
                        </Form.Item>

                        <Form.Item
                          name="confirmPassword"
                          label="Xác nhận mật khẩu mới"
                          dependencies={['newPassword']}
                          rules={[
                            { required: true, message: 'Vui lòng xác nhận lại mật khẩu mới' },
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
                          <Input.Password prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu mới" size="large" />
                        </Form.Item>

                        <Button
                          type="primary"
                          htmlType="submit"
                          icon={<KeyOutlined />}
                          loading={savingPassword}
                          size="large"
                          style={{ background: '#0f4c81', fontWeight: 600 }}
                        >
                          Cập Nhật Mật Khẩu Mới
                        </Button>
                      </Form>
                    ),
                  },
                ]}
              />
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
}
