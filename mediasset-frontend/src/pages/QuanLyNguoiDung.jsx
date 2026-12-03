import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../services/apiClient';
import {
  Card,
  Table,
  Button,
  Tag,
  Space,
  Typography,
  Modal,
  Form,
  Input,
  Select,
  Row,
  Col,
  Statistic,
  message,
  Avatar,
  Badge,
  Popconfirm,
  Tooltip,
  Divider,
} from 'antd';
import {
  TeamOutlined,
  UserAddOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
  KeyOutlined,
  FileExcelOutlined,
  ApartmentOutlined,
  ToolOutlined,
  DollarOutlined,
  MedicineBoxOutlined,
} from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';

const { Title, Text } = Typography;
const { Option } = Select;

// 4 Nhóm vai trò chuẩn theo kiến trúc bảo mật RBAC
const ROLE_OPTIONS = [
  {
    value: 'Admin',
    label: '🛡️ Quản trị viên Hệ thống (Toàn quyền quản trị danh mục, phân quyền cán bộ)',
    shortLabel: 'Quản trị viên',
    color: 'red',
  },
  {
    value: 'KySuThietBi',
    label: '🛠️ Kỹ sư Thiết bị Y tế (Nhập kho, quản lý kỹ thuật, bảo trì, kiểm định)',
    shortLabel: 'Kỹ sư Thiết bị',
    color: 'blue',
  },
  {
    value: 'KeToanTaiSan',
    label: '💰 Kế toán Quản trị Tài sản (Trích khấu hao, hợp đồng mua sắm, thanh lý)',
    shortLabel: 'Kế toán Tài sản',
    color: 'purple',
  },
  {
    value: 'NhanVienYTe',
    label: '👨‍⚕️ Bác sĩ / Nhân viên Y tế (Vận hành thiết bị tại buồng bệnh, báo hỏng sự cố)',
    shortLabel: 'Bác sĩ / Điều dưỡng',
    color: 'green',
  },
];

const QuanLyNguoiDung = () => {
  const { user: currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [userList, setUserList] = useState([]);
  const [khoaPhongs, setKhoaPhongs] = useState([]);

  // Bộ lọc tra cứu
  const [searchText, setSearchText] = useState('');
  const [selectedRole, setSelectedRole] = useState(undefined);
  const [selectedKhoa, setSelectedKhoa] = useState(undefined);

  // Modal Thêm Cán bộ
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formCreate] = Form.useForm();
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Modal Chỉnh sửa Cán bộ
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formEdit] = Form.useForm();
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Modal Đặt lại Mật khẩu
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resettingUser, setResettingUser] = useState(null);
  const [formReset] = Form.useForm();
  const [submittingReset, setSubmittingReset] = useState(false);

  // 1. Tải danh sách Khoa / Phòng
  const fetchKhoaPhongs = useCallback(async () => {
    try {
      const res = await apiClient.get('/KhoaPhong');
      if (res.data?.success) {
        setKhoaPhongs(res.data.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh mục khoa phòng:', err);
    }
  }, []);

  // 2. Tải danh sách Người dùng từ API Identity
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/Auth/users');
      if (res.data && Array.isArray(res.data)) {
        setUserList(res.data);
      }
    } catch (err) {
      message.error('Không thể tải danh sách tài khoản cán bộ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKhoaPhongs();
    fetchUsers();
  }, [fetchKhoaPhongs, fetchUsers]);

  // Xử lý Thêm mới cán bộ
  const handleCreateUser = async (values) => {
    try {
      setSubmittingCreate(true);
      const payload = {
        hoTen: values.hoTen.trim(),
        email: values.email.trim(),
        password: values.password || 'MediAsset@123',
        phoneNumber: values.phoneNumber?.trim() || '',
        khoaPhongId: values.khoaPhongId || null,
        role: values.role,
      };

      const res = await apiClient.post('/Auth/register', payload);
      if (res.data?.success) {
        message.success(`Thêm mới cán bộ "${values.hoTen}" thành công!`);
        setIsCreateModalOpen(false);
        formCreate.resetFields();
        fetchUsers();
      } else {
        message.error(res.data?.message || 'Đăng ký cán bộ thất bại');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Lỗi khi tạo tài khoản cán bộ.');
    } finally {
      setSubmittingCreate(false);
    }
  };

  // Mở modal Chỉnh sửa cán bộ
  const handleOpenEdit = (record) => {
    setEditingUser(record);
    formEdit.setFieldsValue({
      hoTen: record.hoTen,
      email: record.email,
      phoneNumber: record.phoneNumber,
      khoaPhongId: record.khoaPhongId,
      role: record.role,
    });
    setIsEditModalOpen(true);
  };

  // Lưu chỉnh sửa cán bộ
  const handleSaveEdit = async () => {
    try {
      const values = await formEdit.validateFields();
      setSubmittingEdit(true);

      const payload = {
        hoTen: values.hoTen.trim(),
        email: values.email?.trim() || '',
        phoneNumber: values.phoneNumber?.trim() || '',
        khoaPhongId: values.khoaPhongId || null,
        role: values.role,
      };

      const res = await apiClient.put(`/Auth/users/${editingUser.id}`, payload);
      if (res.data?.success) {
        message.success(res.data.message || 'Cập nhật thông tin cán bộ thành công!');
        setIsEditModalOpen(false);
        fetchUsers();
      } else {
        message.error(res.data?.message || 'Cập nhật thất bại');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Lỗi cập nhật cán bộ.');
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Mở modal Đặt lại mật khẩu
  const handleOpenReset = (record) => {
    setResettingUser(record);
    formReset.resetFields();
    setIsResetModalOpen(true);
  };

  // Lưu Đặt lại mật khẩu
  const handleSaveReset = async () => {
    try {
      const values = await formReset.validateFields();
      setSubmittingReset(true);

      const payload = {
        userId: resettingUser.id,
        newPassword: values.newPassword,
      };

      const res = await apiClient.post('/Auth/reset-password', payload);
      if (res.data?.success) {
        message.success(res.data.message || 'Đã đặt lại mật khẩu thành công!');
        setIsResetModalOpen(false);
      } else {
        message.error(res.data?.message || 'Đặt lại mật khẩu thất bại');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Lỗi khi đặt lại mật khẩu.');
    } finally {
      setSubmittingReset(false);
    }
  };

  // Xóa tài khoản cán bộ
  const handleDeleteUser = async (id, hoTen) => {
    try {
      const res = await apiClient.delete(`/Auth/users/${id}`);
      if (res.data?.success) {
        message.success(`Đã xóa tài khoản cán bộ "${hoTen}" thành công!`);
        fetchUsers();
      } else {
        message.error(res.data?.message || 'Xóa tài khoản thất bại');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa tài khoản cán bộ.');
    }
  };

  // Xuất danh sách cán bộ ra Excel
  const handleExportExcel = () => {
    if (!userList.length) {
      message.warning('Không có danh sách cán bộ để xuất.');
      return;
    }

    const headers = ['STT', 'Họ Và Tên', 'Địa Chỉ Email', 'Số Điện Thoại', 'Khoa / Phòng Công Tác', 'Vai Trò Phân Quyền'];
    const data = filteredList.map((u, idx) => [
      idx + 1,
      u.hoTen,
      u.email,
      u.phoneNumber || '-',
      u.tenKhoaPhong || 'Phòng Quản trị CNTT',
      u.roleName || u.role,
    ]);

    const columnWidths = [6, 26, 30, 18, 30, 26];

    exportStyledExcel({
      fileName: 'DanhSach_CanBo_PhanQuyen_MediAsset',
      sheetName: 'Cán Bộ Y Tế',
      title: 'DANH SÁCH CÁN BỘ VÀ PHÂN QUYỀN TRUY CẬP HỆ THỐNG',
      subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG CÔNG NGHỆ THÔNG TIN và TỔ CHỨC CÁN BỘ',
      author: currentUser?.hoTen || 'Quản trị viên',
      headers,
      data,
      columnWidths,
      signatures: true,
    });

    message.success(`Đã xuất danh sách ${filteredList.length} cán bộ ra file Excel thành công!`);
  };

  // Lọc danh sách cán bộ theo từ khóa và vai trò
  const filteredList = userList.filter((u) => {
    const matchSearch =
      !searchText ||
      u.hoTen?.toLowerCase().includes(searchText.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchText.toLowerCase()) ||
      u.phoneNumber?.toLowerCase().includes(searchText.toLowerCase());

    const matchRole = !selectedRole || u.role === selectedRole;
    const matchKhoa = !selectedKhoa || u.khoaPhongId === selectedKhoa;

    return matchSearch && matchRole && matchKhoa;
  });

  const getRoleTag = (role) => {
    switch (role) {
      case 'Admin':
        return <Tag color="red" icon={<SafetyCertificateOutlined />}>Quản trị viên (Admin)</Tag>;
      case 'KySuThietBi':
        return <Tag color="blue" icon={<ToolOutlined />}>Kỹ sư Thiết bị</Tag>;
      case 'KeToanTaiSan':
        return <Tag color="purple" icon={<DollarOutlined />}>Kế toán Tài sản</Tag>;
      default:
        return <Tag color="green" icon={<MedicineBoxOutlined />}>Bác sĩ / Nhân viên Y tế</Tag>;
    }
  };

  const columns = [
    {
      title: 'Cán bộ / Nhân viên',
      key: 'hoTen',
      width: 245,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <Space size="middle" style={{ maxWidth: 225 }}>
          <Avatar
            style={{
              flexShrink: 0,
              backgroundColor:
                r.role === 'Admin'
                  ? '#cf1322'
                  : r.role === 'KySuThietBi'
                  ? '#0f4c81'
                  : r.role === 'KeToanTaiSan'
                  ? '#722ed1'
                  : '#16a34a',
            }}
            icon={<UserOutlined />}
          >
            {r.hoTen?.charAt(r.hoTen.lastIndexOf(' ') + 1) || 'U'}
          </Avatar>
          <div style={{ minWidth: 0 }}>
            <Tooltip title={r.hoTen}>
              <Text strong ellipsis style={{ color: '#0f4c81', display: 'block', fontSize: '13.5px', maxWidth: 165 }}>
                {r.hoTen}
              </Text>
            </Tooltip>
            <Tooltip title={r.email}>
              <Text type="secondary" ellipsis style={{ fontSize: '12px', display: 'block', maxWidth: 165 }}>
                {r.email}
              </Text>
            </Tooltip>
          </div>
        </Space>
      ),
    },
    {
      title: 'Khoa / Đơn vị công tác',
      dataIndex: 'tenKhoaPhong',
      key: 'tenKhoaPhong',
      width: 210,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text || 'Phòng CNTT và Quản trị'}>
          <Tag color="geekblue" icon={<ApartmentOutlined />} style={{ maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block' }}>
            {text || 'Phòng CNTT và Quản trị'}
          </Tag>
        </Tooltip>
      ),
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      width: 140,
      render: (phone) =>
        phone ? (
          <span>
            <PhoneOutlined style={{ color: '#52c41a', marginRight: '6px' }} />
            {phone}
          </span>
        ) : (
          <Text type="secondary">-</Text>
        ),
    },
    {
      title: 'Vai trò phân quyền',
      dataIndex: 'role',
      key: 'role',
      width: 220,
      render: (role) => getRoleTag(role),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 130,
      align: 'center',
      render: () => <Badge status="success" text="Hoạt động" />,
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 145,
      fixed: 'right',
      align: 'center',
      render: (_, r) => {
        const isSelf = currentUser?.email === r.email;
        return (
          <Space size="small">
            <Tooltip title="Chỉnh sửa thông tin và Vai trò">
              <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(r)} />
            </Tooltip>
            <Tooltip title="Đặt lại mật khẩu">
              <Button size="small" icon={<KeyOutlined />} onClick={() => handleOpenReset(r)} />
            </Tooltip>
            {!isSelf && (
              <Popconfirm
                title="Xóa tài khoản này?"
                description={`Bạn có chắc muốn xóa tài khoản của cán bộ "${r.hoTen}" khỏi hệ thống?`}
                onConfirm={() => handleDeleteUser(r.id, r.hoTen)}
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <Tooltip title="Xóa tài khoản">
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Tooltip>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Header Trang */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <TeamOutlined /> Quản Lý Cán Bộ và Phân Quyền Người Dùng
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Quản trị định danh tài khoản cán bộ nhân viên, bảo mật đa tầng theo mô hình kiểm soát truy cập dựa trên vai trò (RBAC).
          </Text>
        </div>

        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchUsers} loading={loading}>
            Làm mới
          </Button>
          <Button icon={<FileExcelOutlined />} onClick={handleExportExcel} style={{ color: '#16a34a', borderColor: '#86efac' }}>
            Xuất File Excel
          </Button>
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={() => {
              formCreate.resetFields();
              formCreate.setFieldsValue({
                role: 'KySuThietBi',
                password: 'MediAsset@123',
                khoaPhongId: khoaPhongs.length > 0 ? khoaPhongs[0].id : undefined,
              });
              setIsCreateModalOpen(true);
            }}
            style={{ backgroundColor: '#0f4c81' }}
          >
            Thêm Cán Bộ Mới
          </Button>
        </Space>
      </div>

      {/* 2. Thẻ Thống kê số lượng 4 Vai trò */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #0f4c81' }}>
            <Statistic
              title={<Text strong>Tổng số cán bộ</Text>}
              value={userList.length}
              valueStyle={{ color: '#0f4c81', fontWeight: 'bold' }}
              prefix={<TeamOutlined />}
              suffix="người"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #1677ff' }}>
            <Statistic
              title={<Text strong>Kỹ sư Thiết bị y tế</Text>}
              value={userList.filter((u) => u.role === 'KySuThietBi').length}
              valueStyle={{ color: '#1677ff', fontWeight: 'bold' }}
              prefix={<ToolOutlined />}
              suffix="kỹ sư"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #722ed1' }}>
            <Statistic
              title={<Text strong>Kế toán Quản trị tài sản</Text>}
              value={userList.filter((u) => u.role === 'KeToanTaiSan').length}
              valueStyle={{ color: '#722ed1', fontWeight: 'bold' }}
              prefix={<DollarOutlined />}
              suffix="cán bộ"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #52c41a' }}>
            <Statistic
              title={<Text strong>Bác sĩ / NV Y tế lâm sàng</Text>}
              value={userList.filter((u) => u.role === 'NhanVienYTe').length}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
              prefix={<MedicineBoxOutlined />}
              suffix="bác sĩ"
            />
          </Card>
        </Col>
      </Row>

      {/* 3. Bảng Dữ liệu và Bộ lọc Tra cứu */}
      <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
        <Row gutter={[12, 12]} style={{ marginBottom: '16px' }} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input
              placeholder="Tìm theo Họ tên, Email, Số điện thoại..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Tất cả Vai trò phân quyền"
              value={selectedRole}
              onChange={setSelectedRole}
              allowClear
              style={{ width: '100%' }}
            >
              {ROLE_OPTIONS.map((r) => (
                <Option key={r.value} value={r.value}>
                  {r.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Tất cả Khoa / Phòng"
              value={selectedKhoa}
              onChange={setSelectedKhoa}
              allowClear
              style={{ width: '100%' }}
            >
              {khoaPhongs.map((k) => (
                <Option key={k.id} value={k.id}>
                  {k.tenKhoa}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Button
              onClick={() => {
                setSearchText('');
                setSelectedRole(undefined);
                setSelectedKhoa(undefined);
              }}
            >
              Đặt lại
            </Button>
          </Col>
        </Row>

        <Table
          dataSource={filteredList}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 'max-content' }}
        />
      </Card>

      {/* 4. Modal Thêm Cán Bộ Mới */}
      <Modal
        title={
          <Space>
            <UserAddOutlined style={{ color: '#0f4c81' }} />
            <span style={{ color: '#0f4c81', fontWeight: 600 }}>Thêm Mới Cán Bộ và Phân Quyền Hệ Thống</span>
          </Space>
        }
        open={isCreateModalOpen}
        onCancel={() => setIsCreateModalOpen(false)}
        onOk={() => formCreate.submit()}
        confirmLoading={submittingCreate}
        okText="Lưu Cán Bộ"
        cancelText="Đóng"
        width={650}
        destroyOnClose
      >
        <Form form={formCreate} layout="vertical" onFinish={handleCreateUser} style={{ marginTop: '16px' }}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="hoTen"
                label="Họ và tên cán bộ"
                rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
              >
                <Input placeholder="Ví dụ: KS. Nguyễn Hoàng Nam" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="email"
                label="Địa chỉ Email (Tên đăng nhập)"
                rules={[
                  { required: true, message: 'Vui lòng nhập Email' },
                  { type: 'email', message: 'Email không đúng định dạng' },
                ]}
              >
                <Input placeholder="Ví dụ: nam.nguyen@mediasset.vn" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="password"
                label="Mật khẩu đăng nhập ban đầu"
                rules={[{ required: true, min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' }]}
                initialValue="MediAsset@123"
              >
                <Input.Password placeholder="Mặc định: MediAsset@123" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="phoneNumber" label="Số điện thoại di động">
                <Input placeholder="Ví dụ: 0912.345.678" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item
                name="khoaPhongId"
                label="Khoa / Phòng công tác"
                rules={[{ required: true, message: 'Vui lòng chọn khoa phòng' }]}
              >
                <Select placeholder="Chọn Khoa / Đơn vị tiếp nhận cán bộ">
                  {khoaPhongs.map((k) => (
                    <Option key={k.id} value={k.id}>
                      {k.tenKhoa}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item
                name="role"
                label="Vai trò phân quyền hệ thống (Role-Based Access Control)"
                rules={[{ required: true, message: 'Vui lòng chỉ định vai trò' }]}
                initialValue="KySuThietBi"
              >
                <Select placeholder="Chọn quyền hạn">
                  {ROLE_OPTIONS.map((r) => (
                    <Option key={r.value} value={r.value}>
                      {r.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* 5. Modal Chỉnh Sửa Thông Tin Cán Bộ */}
      <Modal
        title={
          <Space>
            <EditOutlined style={{ color: '#0f4c81' }} />
            <span style={{ color: '#0f4c81', fontWeight: 600 }}>Cập Nhật Thông Tin và Quyền Hạn Cán Bộ</span>
          </Space>
        }
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        onOk={handleSaveEdit}
        confirmLoading={submittingEdit}
        okText="Lưu Thay Đổi"
        cancelText="Đóng"
        width={600}
        destroyOnClose
      >
        <Form form={formEdit} layout="vertical" style={{ marginTop: '16px' }}>
          <Form.Item
            name="hoTen"
            label="Họ và tên cán bộ"
            rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
          >
            <Input placeholder="Họ và tên" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Địa chỉ Email / Gmail (Tên đăng nhập)"
            rules={[
              { required: true, message: 'Vui lòng nhập địa chỉ Email / Gmail' },
              { type: 'email', message: 'Địa chỉ Email không đúng định dạng' },
            ]}
          >
            <Input placeholder="Ví dụ: canbo@gmail.com" />
          </Form.Item>
          <Form.Item name="phoneNumber" label="Số điện thoại di động">
            <Input placeholder="Số điện thoại" />
          </Form.Item>
          <Form.Item name="khoaPhongId" label="Khoa / Phòng công tác">
            <Select placeholder="Chọn Khoa / Đơn vị">
              {khoaPhongs.map((k) => (
                <Option key={k.id} value={k.id}>
                  {k.tenKhoa}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="role"
            label="Vai trò phân quyền hệ thống"
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select placeholder="Chọn quyền hạn">
              {ROLE_OPTIONS.map((r) => (
                <Option key={r.value} value={r.value}>
                  {r.label}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* 6. Modal Đặt Lại Mật Khẩu */}
      <Modal
        title={
          <Space>
            <KeyOutlined style={{ color: '#faad14' }} />
            <span style={{ color: '#0f4c81', fontWeight: 600 }}>Đặt Lại Mật Khẩu Tài Khoản</span>
          </Space>
        }
        open={isResetModalOpen}
        onCancel={() => setIsResetModalOpen(false)}
        onOk={handleSaveReset}
        confirmLoading={submittingReset}
        okText="Xác Nhận Đổi Mật Khẩu"
        cancelText="Đóng"
        width={480}
        destroyOnClose
      >
        {resettingUser && (
          <div style={{ marginTop: '12px' }}>
            <div style={{ marginBottom: '14px', background: '#f8fafc', padding: '10px 14px', borderRadius: '6px' }}>
              <div>
                Tài khoản: <strong>{resettingUser.hoTen}</strong>
              </div>
              <div style={{ color: '#595959', fontSize: '12px' }}>Email: {resettingUser.email}</div>
            </div>

            <Form form={formReset} layout="vertical">
              <Form.Item
                name="newPassword"
                label="Mật khẩu mới"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                  { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
                ]}
              >
                <Input.Password placeholder="Nhập mật khẩu mới" prefix={<LockOutlined />} />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label="Xác nhận mật khẩu mới"
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: 'Vui lòng xác nhận lại mật khẩu' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder="Nhập lại mật khẩu mới" prefix={<LockOutlined />} />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default QuanLyNguoiDung;
