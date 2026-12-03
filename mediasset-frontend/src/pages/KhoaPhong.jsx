import React, { useState, useEffect, useCallback } from 'react';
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
  Row,
  Col,
  Statistic,
  message,
  Drawer,
  List,
  Badge,
  Popconfirm,
  Tooltip,
  Divider,
  Alert,
} from 'antd';
import {
  ApartmentOutlined,
  PlusOutlined,
  MedicineBoxOutlined,
  PhoneOutlined,
  ReloadOutlined,
  EyeOutlined,
  HomeOutlined,
  EditOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
  UserOutlined,
  FileExcelOutlined,
  ExperimentOutlined,
  InfoCircleOutlined,
  LockOutlined,
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { hasPermission, notifyPermissionDenied } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

/**
 * Trang Quản lý Danh mục Khoa / Phòng Bệnh Viện (KhoaPhong)
 * Cung cấp đầy đủ tính năng Thêm - Sửa - Xóa - Xem thiết bị trực thuộc - Xuất Excel.
 */
const KhoaPhong = () => {
  const { user, setIsLoginModalOpen } = useAuth();
  const [loading, setLoading] = useState(false);
  const [danhSachKhoa, setDanhSachKhoa] = useState([]);
  const [search, setSearch] = useState('');

  // Modals
  const [isModalCreateOpen, setIsModalCreateOpen] = useState(false);
  const [isModalEditOpen, setIsModalEditOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [selectedKhoa, setSelectedKhoa] = useState(null);
  const [thietBiTrongKhoa, setThietBiTrongKhoa] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formCreate] = Form.useForm();
  const [formEdit] = Form.useForm();

  // Tải danh sách khoa phòng
  const loadKhoaPhong = useCallback(async (keyword = '') => {
    setLoading(true);
    try {
      const params = {};
      if (keyword) params.search = keyword.trim();
      const res = await apiClient.get('/KhoaPhong', { params });
      if (res.data?.success) {
        setDanhSachKhoa(res.data.data || []);
      }
    } catch (err) {
      console.error('Lỗi tải danh mục khoa phòng:', err);
      message.error('Không thể tải danh sách khoa phòng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKhoaPhong(search);
  }, [loadKhoaPhong, search]);

  // Xem chi tiết các thiết bị thuộc khoa
  const handleViewDevices = async (khoa) => {
    setSelectedKhoa(khoa);
    setDrawerOpen(true);
    setLoadingDevices(true);
    try {
      const res = await apiClient.get(`/ThietBi?khoaPhongId=${khoa.id}&pageSize=100`);
      if (res.data?.success) {
        const items = res.data.data?.items ?? (Array.isArray(res.data.data) ? res.data.data : []);
        setThietBiTrongKhoa(items);
      }
    } catch (err) {
      console.error('Lỗi khi tải thiết bị thuộc khoa:', err);
      message.error('Không thể tải danh sách thiết bị thuộc khoa này.');
    } finally {
      setLoadingDevices(false);
    }
  };

  // Nạp dữ liệu mẫu nhanh khi thêm khoa phòng
  const handleFillSample = () => {
    const samples = [
      {
        maKhoa: 'K-UB',
        tenKhoa: 'Khoa Ung bướu và Xạ trị',
        truongKhoa: 'PGS.TS. Trần Đình Cường',
        viTri: 'Tầng 3 - Tòa nhà Kỹ thuật cao',
        soDienThoai: '024-3825-1120',
        ghiChu: 'Quản lý hệ thống máy xạ trị gia tốc, buồng pha chế thuốc hóa chất vô trùng.',
      },
      {
        maKhoa: 'K-NPT',
        tenKhoa: 'Khoa Ngoại Tiêu hóa - Gan mật',
        truongKhoa: 'TS.BS. Lê Quang Minh',
        viTri: 'Tầng 5 - Nhà A',
        soDienThoai: '024-3825-1122',
        ghiChu: 'Phòng mổ nội soi ổ bụng độ phân giải 4K, dao siêu âm cầm máu.',
      },
      {
        maKhoa: 'K-TK',
        tenKhoa: 'Khoa Nội Thần kinh và Đột quỵ',
        truongKhoa: 'BS.CKII. Nguyễn Thị Bích',
        viTri: 'Tầng 4 - Nhà C',
        soDienThoai: '024-3825-1125',
        ghiChu: 'Tiếp nhận cấp cứu đột quỵ não, máy điện não vi tính, máy đo lưu huyết não.',
      },
    ];

    const randomSample = samples[Math.floor(Math.random() * samples.length)];
    formCreate.setFieldsValue(randomSample);
    message.info(`Đã điền mẫu: ${randomSample.tenKhoa}`);
  };

  // Thêm mới khoa phòng
  const handleCreate = async (values) => {
    setSubmitting(true);
    try {
      const res = await apiClient.post('/KhoaPhong', values);
      if (res.data?.success) {
        message.success(res.data.message || 'Thêm mới Khoa/Phòng thành công!');
        setIsModalCreateOpen(false);
        formCreate.resetFields();
        loadKhoaPhong(search);
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Lỗi khi thêm khoa phòng.');
    } finally {
      setSubmitting(false);
    }
  };

  // Mở modal tạo mới với kiểm tra phân quyền
  const handleOpenCreate = () => {
    if (!hasPermission(user?.role, 'khoaphong.create')) {
      notifyPermissionDenied(user, 'khoaphong.create', () => setIsLoginModalOpen(true));
      return;
    }
    formCreate.resetFields();
    setIsModalCreateOpen(true);
  };

  // Mở modal sửa với kiểm tra phân quyền
  const handleOpenEdit = (record) => {
    if (!hasPermission(user?.role, 'khoaphong.edit')) {
      notifyPermissionDenied(user, 'khoaphong.edit', () => setIsLoginModalOpen(true));
      return;
    }
    setSelectedKhoa(record);
    formEdit.setFieldsValue({
      maKhoa: record.maKhoa,
      tenKhoa: record.tenKhoa,
      truongKhoa: record.truongKhoa,
      viTri: record.viTri,
      soDienThoai: record.soDienThoai,
      ghiChu: record.ghiChu,
    });
    setIsModalEditOpen(true);
  };

  // Cập nhật thông tin khoa phòng
  const handleUpdate = async (values) => {
    if (!selectedKhoa) return;
    setSubmitting(true);
    try {
      const res = await apiClient.put(`/KhoaPhong/${selectedKhoa.id}`, values);
      if (res.data?.success) {
        message.success(res.data.message || 'Cập nhật Khoa/Phòng thành công!');
        setIsModalEditOpen(false);
        formEdit.resetFields();
        setSelectedKhoa(null);
        loadKhoaPhong(search);
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Lỗi khi cập nhật khoa phòng.');
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa khoa phòng với kiểm tra phân quyền
  const handleDelete = async (record) => {
    if (!hasPermission(user?.role, 'khoaphong.delete')) {
      notifyPermissionDenied(user, 'khoaphong.delete', () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const res = await apiClient.delete(`/KhoaPhong/${record.id}`);
      if (res.data?.success) {
        message.success(res.data.message || `Đã xóa Khoa/Phòng [${record.tenKhoa}] thành công!`);
        loadKhoaPhong(search);
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa khoa phòng này.');
    }
  };

  // Xuất Excel danh sách khoa phòng
  const handleExportExcel = () => {
    if (danhSachKhoa.length === 0) {
      message.warning('Không có dữ liệu khoa phòng để xuất Excel.');
      return;
    }

    const headers = [
      'STT',
      'Mã Khoa',
      'Tên Khoa / Phòng',
      'Trưởng Khoa / Phụ Trách',
      'Vị Trí / Khu Nhà',
      'Đường Dây Nóng',
      'Số Thiết Bị Quản Lý',
      'Số Nhân Viên',
      'Ghi Chú',
    ];

    const excelData = danhSachKhoa.map((k, i) => [
      i + 1,
      k.maKhoa || '',
      k.tenKhoa || '',
      k.truongKhoa || 'Chưa cập nhật',
      k.viTri || 'Chưa cập nhật',
      k.soDienThoai || '',
      k.soLuongThietBi || 0,
      k.soLuongNhanVien || 0,
      k.ghiChu || '',
    ]);

    exportStyledExcel({
      fileName: 'Danh_Muc_Khoa_Phong_Benh_Vien_2026',
      sheetName: 'Khoa Phòng',
      title: 'DANH MỤC KHOA / PHÒNG CHỨC NĂNG và PHÂN BỔ THIẾT BỊ Y TẾ',
      subTitle: 'HỆ THỐNG QUẢN LÝ TÀI SẢN BỆNH VIỆN MEDIASSET',
      headers,
      data: excelData,
      author: user?.hoTen || 'Phòng Vật tư TTBYT',
      columnWidths: [6, 14, 32, 24, 25, 18, 20, 16, 35],
      signatures: true,
    });
    message.success(`Đã xuất file Excel cho ${danhSachKhoa.length} khoa phòng!`);
  };

  const columns = [
    {
      title: 'STT',
      key: 'stt',
      width: 60,
      align: 'center',
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Mã khoa',
      dataIndex: 'maKhoa',
      key: 'maKhoa',
      width: 110,
      render: (code) => <Tag color="blue" style={{ fontWeight: 600 }}>{code || 'N/A'}</Tag>,
    },
    {
      title: 'Tên Khoa / Phòng',
      dataIndex: 'tenKhoa',
      key: 'tenKhoa',
      width: 245,
      ellipsis: { showTitle: false },
      render: (text, record) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={text}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: 225 }}>
              <ApartmentOutlined style={{ color: '#0f4c81', fontSize: '15px', flexShrink: 0 }} />
              <Text strong ellipsis style={{ fontSize: '14px', color: '#0f4c81' }}>{text}</Text>
            </div>
          </Tooltip>
          {record.ghiChu && (
            <Tooltip title={record.ghiChu}>
              <Text ellipsis style={{ fontSize: 11, color: '#6b7280', marginTop: 2, display: 'block', maxWidth: 225 }}>{record.ghiChu}</Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: 'Trưởng khoa / Phụ trách',
      dataIndex: 'truongKhoa',
      key: 'truongKhoa',
      width: 190,
      ellipsis: { showTitle: false },
      render: (leader) => (
        <Tooltip title={leader || 'Chưa cập nhật'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: 170 }}>
            <UserOutlined style={{ color: '#0284c7', flexShrink: 0 }} />
            <Text ellipsis>{leader || '—'}</Text>
          </div>
        </Tooltip>
      ),
    },
    {
      title: 'Vị trí / Khu nhà',
      dataIndex: 'viTri',
      key: 'viTri',
      width: 185,
      ellipsis: { showTitle: false },
      render: (loc) => (
        <Tooltip title={loc || 'Chưa cập nhật'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: 165 }}>
            <EnvironmentOutlined style={{ color: '#f59e0b', flexShrink: 0 }} />
            <Text ellipsis>{loc || '—'}</Text>
          </div>
        </Tooltip>
      ),
    },
    {
      title: 'Đường dây nóng',
      dataIndex: 'soDienThoai',
      key: 'soDienThoai',
      width: 140,
      render: (phone) => (
        <Space>
          <PhoneOutlined style={{ color: '#52c41a' }} />
          <span>{phone || 'Chưa cập nhật'}</span>
        </Space>
      ),
    },
    {
      title: 'Thiết bị',
      dataIndex: 'soLuongThietBi',
      key: 'soLuongThietBi',
      width: 100,
      align: 'center',
      render: (count) => (
        <Badge
          count={count || 0}
          showZero
          style={{
            backgroundColor: count > 0 ? '#1677ff' : '#9ca3af',
            fontSize: '12px',
            fontWeight: 600,
            padding: '0 8px',
          }}
        />
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 230,
      fixed: 'right',
      render: (_, record) => {
        const hasDevices = (record.soLuongThietBi || 0) > 0;
        const isMainStorage = record.tenKhoa.includes('Kho tổng') || record.tenKhoa.includes('Phòng Vật tư');

        return (
          <Space size="small">
            <Tooltip title="Xem danh sách thiết bị y tế tại khoa này">
              <Button
                type="primary"
                ghost
                icon={<EyeOutlined />}
                size="small"
                onClick={() => handleViewDevices(record)}
              >
                Xem máy ({record.soLuongThietBi || 0})
              </Button>
            </Tooltip>

            <Tooltip title="Chỉnh sửa thông tin khoa phòng">
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleOpenEdit(record)}
                style={{ color: '#d97706', borderColor: '#d97706' }}
              >
                Sửa
              </Button>
            </Tooltip>

            {isMainStorage ? (
              <Tooltip title="Kho tổng / Phòng Vật tư mặc định của bệnh viện, không thể xóa">
                <Button size="small" disabled danger type="text" icon={<DeleteOutlined />} />
              </Tooltip>
            ) : hasDevices ? (
              <Tooltip title={`Khoa đang quản lý ${record.soLuongThietBi} thiết bị, cần điều chuyển máy trước khi xóa`}>
                <Button size="small" disabled danger type="text" icon={<DeleteOutlined />} />
              </Tooltip>
            ) : (
              <Popconfirm
                title={`Xóa Khoa/Phòng [${record.tenKhoa}]?`}
                description="Hành động này không thể hoàn tác. Bạn có chắc chắn muốn xóa?"
                onConfirm={() => handleDelete(record)}
                okText="Xóa khoa"
                okButtonProps={{ danger: true }}
                cancelText="Hủy"
              >
                <Button size="small" danger type="text" icon={<DeleteOutlined />} />
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  const totalDevices = danhSachKhoa.reduce((acc, k) => acc + (k.soLuongThietBi || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header trang */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <HomeOutlined /> Danh Mục Khoa / Phòng Bệnh Viện
          </Title>
          <Text type="secondary">
            Quản lý sơ đồ cơ cấu tổ chức khoa phòng, thông tin liên lạc và theo dõi việc phân bổ trang thiết bị y tế toàn viện.
          </Text>
        </div>
        <Space wrap>
          <Button
            icon={<FileExcelOutlined />}
            onClick={handleExportExcel}
            style={{ backgroundColor: '#16a34a', color: '#fff', borderColor: '#16a34a' }}
          >
            Xuất Excel
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => loadKhoaPhong(search)} loading={loading}>
            Làm mới
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleOpenCreate}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            Thêm Khoa / Phòng Mới
          </Button>
        </Space>
      </div>

      {/* Thông báo phân quyền rõ ràng nếu người dùng không có quyền quản trị */}
      {!hasPermission(user?.role, 'khoaphong.create') && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            <span>
              Chế độ tra cứu phân bổ khoa phòng: Bạn đang đăng nhập với vai trò <strong>{user?.roleName || 'Cán bộ'}</strong>.
            </span>
          }
          description="Tài khoản của bạn có quyền xem danh sách khoa và số lượng máy móc. Chức năng Thêm mới, Sửa và Xóa khoa phòng được phân quyền dành riêng cho Quản trị viên (Admin) và Kỹ sư TTBYT."
          style={{ marginBottom: '20px', borderRadius: 8 }}
          action={
            <Button size="small" type="link" onClick={() => setIsLoginModalOpen(true)}>
              Đổi tài khoản Admin
            </Button>
          }
        />
      )}

      {/* Thẻ thống kê KPI */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #0f4c81', borderRadius: 8 }}>
            <Statistic
              title={<Text strong>Tổng số Khoa / Phòng chức năng</Text>}
              value={danhSachKhoa.length}
              valueStyle={{ color: '#0f4c81', fontWeight: 'bold' }}
              prefix={<ApartmentOutlined />}
              suffix="khoa"
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #1677ff', borderRadius: 8 }}>
            <Statistic
              title={<Text strong>Tổng thiết bị y tế đã phân bổ</Text>}
              value={totalDevices}
              valueStyle={{ color: '#1677ff', fontWeight: 'bold' }}
              prefix={<MedicineBoxOutlined />}
              suffix="thiết bị"
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #52c41a', borderRadius: 8 }}>
            <Statistic
              title={<Text strong>Khoa đang quản lý nhiều thiết bị nhất</Text>}
              value={
                danhSachKhoa.length > 0
                  ? danhSachKhoa.reduce((prev, curr) => (curr.soLuongThietBi > prev.soLuongThietBi ? curr : prev), danhSachKhoa[0])?.tenKhoa
                  : 'N/A'
              }
              valueStyle={{ color: '#52c41a', fontSize: '16px', fontWeight: 'bold' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Bảng danh sách khoa phòng */}
      <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
        <div style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder="Tìm kiếm theo tên khoa, mã khoa, trưởng khoa, vị trí, số điện thoại..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={(v) => loadKhoaPhong(v)}
            allowClear
            style={{ maxWidth: 450 }}
          />
        </div>

        <Table
          dataSource={danhSachKhoa}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10, showTotal: (t) => `Tổng số ${t} khoa phòng` }}
          scroll={{ x: 'max-content' }}
        />
      </Card>

      {/* ============================================================ */}
      {/* MODAL THÊM KHOA PHÒNG MỚI */}
      {/* ============================================================ */}
      <Modal
        title={
          <Space>
            <PlusOutlined style={{ color: '#0f4c81' }} />
            <span>Thêm Mới Khoa / Phòng Chức Năng</span>
          </Space>
        }
        open={isModalCreateOpen}
        onCancel={() => { setIsModalCreateOpen(false); formCreate.resetFields(); }}
        footer={null}
        width={600}
        destroyOnClose
      >
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#0369a1', fontSize: 13 }}>
            <InfoCircleOutlined style={{ marginRight: 6 }} />
            Điền đầy đủ thông tin để phục vụ phân bổ thiết bị và theo dõi tài sản.
          </Text>
          <Button size="small" type="dashed" icon={<ExperimentOutlined />} onClick={handleFillSample}>
            Nạp mẫu nhanh
          </Button>
        </div>

        <Form form={formCreate} layout="vertical" onFinish={handleCreate}>
          <Row gutter={16}>
            <Col span={10}>
              <Form.Item
                name="maKhoa"
                label="Mã Khoa / Phòng"
                extra="Để trống để hệ thống tự sinh mã (VD: KP-08)"
              >
                <Input placeholder="VD: K-UB, K-NPT..." />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item
                name="tenKhoa"
                label="Tên Khoa / Phòng"
                rules={[{ required: true, message: 'Vui lòng nhập tên khoa phòng!' }]}
              >
                <Input placeholder="VD: Khoa Ung bướu, Khoa Thần kinh..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="truongKhoa" label="Trưởng khoa / Cán bộ phụ trách">
                <Input placeholder="VD: PGS.TS. Trần Đình Cường" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="soDienThoai"
                label="Số điện thoại trực ban / Hotline"
                rules={[{ required: true, message: 'Vui lòng nhập số điện thoại liên hệ!' }]}
              >
                <Input placeholder="VD: 024-3825-1120" prefix={<PhoneOutlined />} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="viTri" label="Vị trí / Tầng / Tòa nhà">
            <Input placeholder="VD: Tầng 3 - Tòa nhà Kỹ thuật cao, Khu A..." prefix={<EnvironmentOutlined />} />
          </Form.Item>

          <Form.Item name="ghiChu" label="Ghi chú chức năng và quản lý thiết bị">
            <TextArea rows={2} placeholder="Mô tả chức năng nhiệm vụ, trang thiết bị trọng điểm của khoa..." />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: '20px' }}>
            <Space>
              <Button onClick={() => { setIsModalCreateOpen(false); formCreate.resetFields(); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#0f4c81' }}>
                Lưu Khoa Phòng Mới
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL CHỈNH SỬA KHOA PHÒNG */}
      {/* ============================================================ */}
      <Modal
        title={
          <Space>
            <EditOutlined style={{ color: '#d97706' }} />
            <span>Chỉnh Sửa Thông Tin Khoa / Phòng</span>
          </Space>
        }
        open={isModalEditOpen}
        onCancel={() => { setIsModalEditOpen(false); formEdit.resetFields(); setSelectedKhoa(null); }}
        footer={null}
        width={600}
        destroyOnClose
      >
        <Form form={formEdit} layout="vertical" onFinish={handleUpdate}>
          <Row gutter={16}>
            <Col span={10}>
              <Form.Item name="maKhoa" label="Mã Khoa / Phòng">
                <Input placeholder="VD: K-CC, K-ICU..." />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item
                name="tenKhoa"
                label="Tên Khoa / Phòng"
                rules={[{ required: true, message: 'Vui lòng nhập tên khoa phòng!' }]}
              >
                <Input placeholder="VD: Khoa Cấp cứu..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="truongKhoa" label="Trưởng khoa / Cán bộ phụ trách">
                <Input placeholder="Họ tên trưởng khoa..." prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="soDienThoai"
                label="Số điện thoại trực ban / Hotline"
                rules={[{ required: true, message: 'Vui lòng nhập số điện thoại!' }]}
              >
                <Input placeholder="VD: 024-3825-1102" prefix={<PhoneOutlined />} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="viTri" label="Vị trí / Tầng / Tòa nhà">
            <Input placeholder="VD: Tầng 1 - Nhà A..." prefix={<EnvironmentOutlined />} />
          </Form.Item>

          <Form.Item name="ghiChu" label="Ghi chú chức năng và quản lý thiết bị">
            <TextArea rows={2} placeholder="Ghi chú chức năng..." />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: '20px' }}>
            <Space>
              <Button onClick={() => { setIsModalEditOpen(false); setSelectedKhoa(null); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#d97706', borderColor: '#d97706' }}>
                Lưu Thay Đổi
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* DRAWER XEM THIẾT BỊ THUỘC KHOA */}
      {/* ============================================================ */}
      <Drawer
        title={
          selectedKhoa ? (
            <Space>
              <ApartmentOutlined style={{ color: '#0f4c81' }} />
              <span>Thiết bị đang đặt tại: <strong>{selectedKhoa.tenKhoa}</strong> ({thietBiTrongKhoa.length} máy)</span>
            </Space>
          ) : (
            'Danh sách thiết bị'
          )
        }
        width={580}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        <List
          loading={loadingDevices}
          dataSource={thietBiTrongKhoa}
          locale={{ emptyText: 'Chưa có thiết bị nào được phân bổ cho khoa này.' }}
          renderItem={(item) => (
            <List.Item
              style={{
                background: '#fafafa',
                borderRadius: '8px',
                marginBottom: '10px',
                padding: '12px 16px',
                border: '1px solid #f0f0f0',
              }}
            >
              <div style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong style={{ fontSize: '14px', color: '#0f4c81' }}>
                    {item.tenThietBi}
                  </Text>
                  <Tag color="blue">{item.maDinhDanh}</Tag>
                </div>
                <div style={{ fontSize: '12px', color: '#595959', marginTop: '4px' }}>
                  Model: {item.model || 'N/A'} | Serial: {item.soSerial || 'N/A'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                  <Text type="secondary" style={{ fontSize: '11px' }}>
                    Hãng: {item.hangSanXuat}
                  </Text>
                  <Tag
                    color={
                      item.trangThai === 0 || item.trangThaiText === 'Sẵn sàng sử dụng'
                        ? 'success'
                        : item.trangThai === 1 || item.trangThaiText === 'Đang sử dụng'
                        ? 'processing'
                        : item.trangThai === 3 || item.trangThaiText === 'Đang sửa chữa'
                        ? 'error'
                        : item.trangThai === 4 || item.trangThaiText === 'Chờ thu hồi'
                        ? 'magenta'
                        : item.trangThai === 5 || item.trangThaiText === 'Chờ thanh lý'
                        ? 'purple'
                        : item.trangThai === 6 || item.trangThaiText === 'Đã thanh lý'
                        ? 'default'
                        : 'warning'
                    }
                  >
                    {item.trangThaiText || 'Đang sử dụng'}
                  </Tag>
                </div>
              </div>
            </List.Item>
          )}
        />
      </Drawer>
    </div>
  );
};

export default KhoaPhong;
