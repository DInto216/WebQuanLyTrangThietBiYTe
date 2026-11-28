import React from 'react';
import { Result, Button, Space, Tag, Typography, Alert, Card, Row, Col, Divider } from 'antd';
import { useNavigate } from 'react-router-dom';
import { LockOutlined, HomeOutlined, SwapOutlined, SafetyCertificateOutlined, InfoCircleOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { ROLE_DEFINITIONS } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;

/**
 * Component bảo vệ tuyến đường (Route Guard) dựa trên vai trò người dùng (RBAC).
 * Cung cấp thông báo cực kỳ rõ ràng khi vai trò hiện tại không có quyền truy cập.
 * @param {Array<string>} allowedRoles - Danh sách mã vai trò được phép truy cập (vd: ['Admin', 'KySuThietBi'])
 * @param {string} pageTitle - Tên tính năng / phân hệ để hiển thị thông báo
 * @param {string} restrictionReason - Giải thích nghiệp vụ lý do giới hạn vai trò
 * @param {React.ReactNode} children - Component con được render nếu thỏa mãn điều kiện
 */
const ProtectedRoute = ({ allowedRoles = [], pageTitle = '', restrictionReason = '', children }) => {
  const { user, setIsLoginModalOpen } = useAuth();
  const navigate = useNavigate();

  // Nếu không yêu cầu vai trò cụ thể, cho phép truy cập
  if (!allowedRoles || allowedRoles.length === 0) {
    return children;
  }

  const userRole = user?.role;
  const isAllowed = userRole && allowedRoles.includes(userRole);

  if (!isAllowed) {
    const currentRoleInfo = ROLE_DEFINITIONS[userRole] || {
      name: userRole || 'Chưa đăng nhập',
      tagColor: 'default',
      description: 'Chưa xác định vai trò trong hệ thống',
    };

    const allowedRolesInfo = allowedRoles.map((r) => ROLE_DEFINITIONS[r] || { name: r, tagColor: 'blue' });

    return (
      <div
        style={{
          minHeight: '75vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 16px',
        }}
      >
        <Card
          bordered={false}
          style={{
            maxWidth: 720,
            width: '100%',
            borderRadius: 12,
            boxShadow: '0 4px 20px rgba(15, 76, 129, 0.08)',
            border: '1px solid #e2e8f0',
          }}
        >
          <Result
            status="403"
            icon={<LockOutlined style={{ color: '#ef4444', fontSize: '56px' }} />}
            title={
              <span style={{ color: '#0f4c81', fontWeight: 700, fontSize: '20px' }}>
                403 - Thông Báo Giới Hạn Phân Quyền Truy Cập
              </span>
            }
            subTitle={
              <div style={{ marginTop: '8px' }}>
                <Text style={{ fontSize: '14.5px', color: '#475569' }}>
                  Tính năng <strong>"{pageTitle || 'Nghiệp vụ chuyên biệt'}"</strong> không áp dụng cho phân quyền tài khoản hiện tại của bạn.
                </Text>
              </div>
            }
            extra={
              <div style={{ marginTop: '12px', textAlign: 'left' }}>
                <Row gutter={[16, 16]}>
                  {/* Cột thông tin tài khoản hiện tại */}
                  <Col xs={24} sm={12}>
                    <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0', height: '100%' }}>
                      <Text type="secondary" style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>
                        TÀI KHOẢN ĐANG ĐĂNG NHẬP
                      </Text>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <CloseCircleOutlined style={{ color: '#ef4444', fontSize: '16px' }} />
                        <Text strong style={{ fontSize: '14px', color: '#1e293b' }}>
                          {user?.hoTen || 'Kiều Đức Anh'}
                        </Text>
                      </div>
                      <Tag color={currentRoleInfo.tagColor} style={{ fontWeight: 600, fontSize: '12px' }}>
                        {currentRoleInfo.name}
                      </Tag>
                      <Paragraph type="secondary" style={{ fontSize: '12px', marginTop: '8px', marginBottom: 0 }}>
                        {currentRoleInfo.description}
                      </Paragraph>
                    </div>
                  </Col>

                  {/* Cột vai trò được phép */}
                  <Col xs={24} sm={12}>
                    <div style={{ background: '#f0fdf4', padding: '16px', borderRadius: '8px', border: '1px solid #bbf7d0', height: '100%' }}>
                      <Text type="secondary" style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>
                        VAI TRÒ CÓ THẨM QUYỀN TRUY CẬP
                      </Text>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px', marginBottom: '8px' }}>
                        {allowedRolesInfo.map((r) => (
                          <Tag key={r.code || r.name} color={r.tagColor} icon={<CheckCircleOutlined />} style={{ fontWeight: 600, fontSize: '12px' }}>
                            {r.name}
                          </Tag>
                        ))}
                      </div>
                      <Paragraph style={{ fontSize: '12px', color: '#166534', marginTop: '8px', marginBottom: 0 }}>
                        {restrictionReason || 'Chỉ các cán bộ có chức năng chuyên môn và thẩm quyền tương ứng mới được phép vận hành phân hệ này.'}
                      </Paragraph>
                    </div>
                  </Col>
                </Row>

                <Alert
                  type="warning"
                  showIcon
                  icon={<InfoCircleOutlined />}
                  message="Hướng dẫn xử lý cho cán bộ y tế:"
                  description="Nếu bạn cần thực hiện nghiệp vụ này, vui lòng chuyển đổi sang tài khoản có quyền chuyên môn phù hợp bằng nút 'Đổi tài khoản đăng nhập' bên dưới hoặc liên hệ Quản trị viên để được cấp bổ sung quyền."
                  style={{ marginTop: '16px', fontSize: '12.5px' }}
                />

                <Divider style={{ margin: '20px 0 16px' }} />

                <div style={{ textAlign: 'center' }}>
                  <Space size="middle" wrap>
                    <Button
                      type="primary"
                      icon={<SwapOutlined />}
                      size="large"
                      onClick={() => setIsLoginModalOpen(true)}
                      style={{ background: '#0f4c81', borderColor: '#0f4c81', fontWeight: 600 }}
                    >
                      Đổi sang tài khoản có quyền
                    </Button>
                    <Button
                      icon={<HomeOutlined />}
                      size="large"
                      onClick={() => navigate('/')}
                    >
                      Về Bảng điều khiển
                    </Button>
                  </Space>
                </div>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
