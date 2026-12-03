import React from 'react';
import { Modal, Table, Tag, Typography, Space, Button, Alert, Tooltip, Divider } from 'antd';
import {
  SafetyCertificateOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  SwapOutlined,
  InfoCircleOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { ROLE_DEFINITIONS, PERMISSION_MATRIX } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;

export default function PermissionMatrixModal({ open, onCancel }) {
  const { user, setIsLoginModalOpen } = useAuth();
  const currentRole = user?.role || 'KySuThietBi';

  const columns = [
    {
      title: 'Chức năng / Phân hệ nghiệp vụ',
      dataIndex: 'name',
      key: 'name',
      width: 280,
      render: (text, record) => (
        <div>
          <Text strong style={{ color: '#0f4c81', fontSize: '13px' }}>
            {text}
          </Text>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
            {record.reason}
          </div>
        </div>
      ),
    },
    {
      title: (
        <div style={{ textAlign: 'center' }}>
          <Tag color="purple" style={{ fontWeight: 600 }}>Quản trị viên</Tag>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Admin</div>
        </div>
      ),
      key: 'Admin',
      width: 120,
      align: 'center',
      render: (_, r) => (
        <Tooltip title="Toàn quyền thực hiện">
          <CheckCircleFilled style={{ color: '#16a34a', fontSize: '18px' }} />
        </Tooltip>
      ),
    },
    {
      title: (
        <div style={{ textAlign: 'center' }}>
          <Tag color="blue" style={{ fontWeight: 600 }}>Kỹ sư TTBYT</Tag>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Kỹ thuật</div>
        </div>
      ),
      key: 'KySuThietBi',
      width: 130,
      align: 'center',
      render: (_, r) => {
        const allowed = r.roles.includes('KySuThietBi');
        return allowed ? (
          <Tooltip title="Được phép thực hiện chuyên môn kỹ thuật">
            <CheckCircleFilled style={{ color: '#16a34a', fontSize: '18px' }} />
          </Tooltip>
        ) : (
          <Tooltip title="Không thuộc thẩm quyền kỹ thuật">
            <CloseCircleFilled style={{ color: '#ef4444', fontSize: '18px' }} />
          </Tooltip>
        );
      },
    },
    {
      title: (
        <div style={{ textAlign: 'center' }}>
          <Tag color="orange" style={{ fontWeight: 600 }}>Kế toán Tài sản</Tag>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Tài chính</div>
        </div>
      ),
      key: 'KeToanTaiSan',
      width: 130,
      align: 'center',
      render: (_, r) => {
        const allowed = r.roles.includes('KeToanTaiSan');
        return allowed ? (
          <Tooltip title="Được phép thực hiện chuyên môn tài chính và tài sản">
            <CheckCircleFilled style={{ color: '#16a34a', fontSize: '18px' }} />
          </Tooltip>
        ) : (
          <Tooltip title="Không thuộc thẩm quyền kế toán">
            <CloseCircleFilled style={{ color: '#ef4444', fontSize: '18px' }} />
          </Tooltip>
        );
      },
    },
    {
      title: (
        <div style={{ textAlign: 'center' }}>
          <Tag color="green" style={{ fontWeight: 600 }}>Khoa Cấp cứu</Tag>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Bác sĩ lâm sàng</div>
        </div>
      ),
      key: 'NhanVienYTe',
      width: 135,
      align: 'center',
      render: (_, r) => {
        const allowed = r.roles.includes('NhanVienYTe');
        return allowed ? (
          <Tooltip title="Được phép thực hiện tại khoa">
            <CheckCircleFilled style={{ color: '#16a34a', fontSize: '18px' }} />
          </Tooltip>
        ) : (
          <Tooltip title="Không được phép (Chỉ theo dõi và Báo hỏng)">
            <CloseCircleFilled style={{ color: '#ef4444', fontSize: '18px' }} />
          </Tooltip>
        );
      },
    },
  ];

  const dataSource = Object.entries(PERMISSION_MATRIX).map(([key, item]) => ({
    key,
    ...item,
  }));

  const roleInfo = ROLE_DEFINITIONS[currentRole] || { name: currentRole, tagColor: 'default' };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      width={900}
      centered
      title={
        <Space align="center">
          <SafetyCertificateOutlined style={{ color: '#0ea5e9', fontSize: '22px' }} />
          <span style={{ color: '#0f4c81', fontWeight: 700, fontSize: '17px' }}>
            Bảng Ma Trận Phân Quyền Cán Bộ Y Tế (MediAsset RBAC)
          </span>
        </Space>
      }
      footer={[
        <Button key="close" onClick={onCancel}>
          Đóng
        </Button>,
        <Button
          key="switch"
          type="primary"
          icon={<SwapOutlined />}
          style={{ background: '#0f4c81' }}
          onClick={() => {
            onCancel();
            setIsLoginModalOpen(true);
          }}
        >
          Đổi vai trò tài khoản
        </Button>,
      ]}
    >
      <div style={{ marginTop: '8px' }}>
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            <span>
              Tài khoản hiện tại của bạn: <strong>{user?.hoTen || 'Kiều Đức Anh'}</strong> - Vai trò:{' '}
              <Tag color={roleInfo.tagColor} style={{ fontWeight: 600 }}>
                {roleInfo.name}
              </Tag>
            </span>
          }
          description="Hệ thống tự động kiểm soát quyền truy cập trên cả cấp độ Đường dẫn (Route) và Nút bấm thao tác (Action). Những chức năng không được phép sẽ bị khóa hoặc hiển thị thông báo giải thích lý do nghiệp vụ."
          style={{ marginBottom: '16px', fontSize: '12.5px' }}
        />

        <Table
          dataSource={dataSource}
          columns={columns}
          pagination={false}
          size="small"
          bordered
          scroll={{ x: 780, y: 380 }}
        />
      </div>
    </Modal>
  );
}
