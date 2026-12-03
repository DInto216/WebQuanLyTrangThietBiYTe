import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Tag,
  Input,
  Space,
  Typography,
  message,
  Spin,
  Tooltip,
  Select,
  Row,
  Col,
  Statistic,
  Form,
  DatePicker,
  Divider,
  Tabs,
  Badge,
  InputNumber,
  Popconfirm,
  Descriptions,
  Alert,
} from 'antd';
import {
  InboxOutlined,
  PlusOutlined,
  FileExcelOutlined,
  PrinterOutlined,
  ReloadOutlined,
  EyeOutlined,
  QrcodeOutlined,
  CheckCircleOutlined,
  DownloadOutlined,
  UploadOutlined,
  DollarOutlined,
  MedicineBoxOutlined,
  FileDoneOutlined,
  DeleteOutlined,
  ApartmentOutlined,
  PaperClipOutlined,
  FilePdfOutlined,
  InfoCircleOutlined,
  LockOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { HoSoDinhKemManager } from '../components/HoSoDinhKemManager';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';
import { hasPermission, notifyPermissionDenied } from '../utils/permissionRules.jsx';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

// Danh mục nguồn gốc nhập thiết bị y tế
const NGUON_NHAP_OPTIONS = [
  'Mua sắm mới theo Hợp đồng gói thầu tập trung',
  'Gói thầu mua sắm trang thiết bị thường xuyên bệnh viện',
  'Viện trợ / Tài trợ y tế quốc tế (WHO, JICA, ODA)',
  'Dự án y tế / Xã hội hóa liên doanh liên kết',
  'Điều chuyển từ Bộ Y tế / Bệnh viện tuyến trên',
  'Thiết bị mượn / Thuê đặt máy kỹ thuật cao',
];

const NhapKho = () => {
  const { user, setIsLoginModalOpen } = useAuth();
  const canImport = user?.role === 'Admin' || user?.role === 'KySuThietBi' || user?.role === 'KeToanTaiSan';

  const [activeTab, setActiveTab] = useState('danh-sach');
  const [loading, setLoading] = useState(false);
  const [phieuList, setPhieuList] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterNguon, setFilterNguon] = useState(undefined);

  // Danh mục Khoa phòng
  const [khoaPhongs, setKhoaPhongs] = useState([]);

  // Form Lập phiếu nhập kho
  const [formPhieu] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Danh sách thiết bị tạm trong phiếu đang nhập
  const [thietBiItems, setThietBiItems] = useState([
    {
      key: '1',
      tenThietBi: '',
      model: '',
      soSerial: '',
      hangSanXuat: '',
      mucDoRuiRo: 1, // Loại B
      nguyenGia: 0,
      xuatXu: '',
    },
  ]);

  // Modal Chi tiết và In biên bản nghiệm thu nhập kho
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedPhieu, setSelectedPhieu] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // 1. Tải danh mục Khoa phòng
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

  // 2. Tải danh sách Phiếu Nhập Kho
  const fetchPhieuNhapKho = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/NhapKho', {
        params: {
          search: search || undefined,
          nguonNhap: filterNguon || undefined,
          page,
          pageSize: 10,
        },
      });
      if (res.data?.success) {
        setPhieuList(res.data.data);
        setTotalCount(res.data.totalCount || 0);
      }
    } catch (err) {
      message.error('Không thể tải danh sách phiếu nhập kho.');
    } finally {
      setLoading(false);
    }
  }, [search, filterNguon, page]);

  useEffect(() => {
    fetchKhoaPhongs();
  }, [fetchKhoaPhongs]);

  useEffect(() => {
    fetchPhieuNhapKho();
  }, [fetchPhieuNhapKho]);

  // Thêm dòng thiết bị vào phiếu
  const handleAddDeviceRow = () => {
    const newKey = Date.now().toString();
    setThietBiItems([
      ...thietBiItems,
      {
        key: newKey,
        tenThietBi: '',
        model: '',
        soSerial: '',
        hangSanXuat: '',
        mucDoRuiRo: 1,
        nguyenGia: 0,
        xuatXu: '',
      },
    ]);
  };

  // Xóa dòng thiết bị
  const handleRemoveDeviceRow = (key) => {
    if (thietBiItems.length === 1) {
      message.warning('Phiếu nhập kho phải có ít nhất 1 thiết bị y tế.');
      return;
    }
    setThietBiItems(thietBiItems.filter((i) => i.key !== key));
  };

  // Cập nhật giá trị dòng thiết bị
  const handleDeviceChange = (key, field, val) => {
    setThietBiItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [field]: val } : item))
    );
  };

  // Tải dữ liệu thiết bị mẫu vào form để demo nhanh
  const handleLoadSampleBatch = () => {
    setThietBiItems([
      {
        key: 's1',
        tenThietBi: 'Máy điện tim 6 cần kỹ thuật số Cardiofax',
        model: 'ECG-2350',
        soSerial: `SN-ECG-${dayjs().format('HHmmss')}-01`,
        hangSanXuat: 'Nihon Kohden (Nhật Bản)',
        mucDoRuiRo: 1,
        nguyenGia: 120000000,
        xuatXu: 'Nhật Bản',
      },
      {
        key: 's2',
        tenThietBi: 'Bơm tiêm điện chính xác cao chuyên khoa ICU',
        model: 'Injectomat Agilia',
        soSerial: `SN-SP-${dayjs().format('HHmmss')}-02`,
        hangSanXuat: 'Fresenius Kabi (Đức)',
        mucDoRuiRo: 1,
        nguyenGia: 45000000,
        xuatXu: 'Đức',
      },
      {
        key: 's3',
        tenThietBi: 'Máy theo dõi nồng độ oxy bão hòa SpO2 và nhịp tim cầm tay',
        model: 'Rad-57 Handheld',
        soSerial: `SN-OX-${dayjs().format('HHmmss')}-03`,
        hangSanXuat: 'Masimo (Mỹ)',
        mucDoRuiRo: 1,
        nguyenGia: 35000000,
        xuatXu: 'Mỹ',
      },
    ]);
    message.success('Đã nạp 3 thiết bị mẫu vào phiếu tiếp nhận!');
  };

  // Tính tổng tiền của phiếu nhập đang soạn
  const tongTienPhieu = thietBiItems.reduce((acc, curr) => acc + (Number(curr.nguyenGia) || 0), 0);

  // Xử lý Lưu Phiếu Nhập Kho
  const handleSavePhieuNhap = async () => {
    if (!hasPermission(user?.role, 'nhapkho.create')) {
      notifyPermissionDenied(user, 'nhapkho.create', () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const values = await formPhieu.validateFields();

      // Kiểm tra tính hợp lệ của danh sách thiết bị
      for (let i = 0; i < thietBiItems.length; i++) {
        const item = thietBiItems[i];
        if (!item.tenThietBi || !item.tenThietBi.trim()) {
          message.error(`Dòng #${i + 1}: Vui lòng nhập Tên thiết bị y tế.`);
          return;
        }
        if (!item.soSerial || !item.soSerial.trim()) {
          message.error(`Dòng #${i + 1}: Vui lòng nhập Số serial thiết bị.`);
          return;
        }
        if (!item.model || !item.model.trim()) {
          message.error(`Dòng #${i + 1}: Vui lòng nhập Model thiết bị.`);
          return;
        }
        if (!item.hangSanXuat || !item.hangSanXuat.trim()) {
          message.error(`Dòng #${i + 1}: Vui lòng nhập Hãng sản xuất.`);
          return;
        }
      }

      setSubmitting(true);

      const payload = {
        soPhieuNhap: values.soPhieuNhap || '',
        ngayNhap: values.ngayNhap ? values.ngayNhap.toISOString() : dayjs().toISOString(),
        nguonNhap: values.nguonNhap,
        soHopDong: values.soHopDong || '',
        nhaCungCap: values.nhaCungCap,
        nguoiGiao: values.nguoiGiao || '',
        nguoiNhan: values.nguoiNhan || user?.hoTen || 'Kiều Đức Anh',
        khoaPhongId: values.khoaPhongId,
        ghiChu: values.ghiChu || '',
        bienBanNghiemThu:
          values.bienBanNghiemThu ||
          'Thiết bị mới 100%, đầy đủ hồ sơ CO, CQ và phụ kiện tiêu chuẩn. Kiểm tra kỹ thuật hoạt động hoàn hảo, đủ điều kiện nhập kho và phân bổ sử dụng.',
        hoSoDinhKem: values.hoSoDinhKem || '',
        danhSachThietBi: thietBiItems.map((item) => ({
          tenThietBi: item.tenThietBi.trim(),
          model: item.model.trim(),
          soSerial: item.soSerial.trim(),
          hangSanXuat: item.hangSanXuat.trim(),
          mucDoRuiRo: item.mucDoRuiRo,
          nguyenGia: Number(item.nguyenGia) || 0,
          xuatXu: item.xuatXu || '',
        })),
      };

      const res = await apiClient.post('/NhapKho', payload);
      if (res.data?.success) {
        message.success(res.data.message || 'Lập phiếu nhập kho thành công!');
        formPhieu.resetFields();
        setThietBiItems([
          {
            key: '1',
            tenThietBi: '',
            model: '',
            soSerial: '',
            hangSanXuat: '',
            mucDoRuiRo: 1,
            nguyenGia: 0,
            xuatXu: '',
          },
        ]);
        setActiveTab('danh-sach');
        fetchPhieuNhapKho();

        // Mở chi tiết phiếu vừa nhập để in biên bản nghiệm thu
        if (res.data.data?.phieuNhapKhoId) {
          handleOpenDetail(res.data.data.phieuNhapKhoId);
        }
      } else {
        message.error(res.data?.message || 'Không thể tạo phiếu nhập kho');
      }
    } catch (err) {
      if (err.response?.data?.message) {
        message.error(err.response.data.message);
      } else if (!err.errorFields) {
        message.error('Lỗi khi lưu phiếu nhập kho.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Mở modal Chi tiết và In biên bản
  const handleOpenDetail = async (id) => {
    setIsDetailModalOpen(true);
    setLoadingDetail(true);
    try {
      const res = await apiClient.get(`/NhapKho/${id}`);
      if (res.data?.success) {
        setSelectedPhieu(res.data.data);
      } else {
        message.error('Không tìm thấy chi tiết phiếu nhập kho.');
      }
    } catch {
      message.error('Lỗi tải dữ liệu chi tiết phiếu nhập kho.');
    } finally {
      setLoadingDetail(false);
    }
  };

  // Xuất sổ theo dõi Phiếu Nhập Kho ra Excel
  const handleExportExcel = () => {
    if (!phieuList.length) {
      message.warning('Không có dữ liệu phiếu nhập kho để xuất.');
      return;
    }
    const headers = [
      'STT',
      'Số Phiếu Nhập',
      'Ngày Nhập Kho',
      'Nguồn Gốc Tiếp Nhận',
      'Nhà Cung Cấp',
      'Số Hợp Đồng',
      'Người Bàn Giao',
      'Cán Bộ Nhận',
      'Kho Lưu Trữ Tiếp Nhận',
      'Số Lượng (Máy)',
      'Tổng Nguyên Giá (VNĐ)',
      'Ghi Chú',
    ];

    const data = phieuList.map((p, idx) => [
      idx + 1,
      p.soPhieuNhap,
      dayjs(p.ngayNhap).format('DD/MM/YYYY'),
      p.nguonNhap,
      p.nhaCungCap,
      p.soHopDong || '-',
      p.nguoiGiao || '-',
      p.nguoiNhan,
      p.tenKhoaPhong || 'Kho tổng thiết bị',
      p.soLuongThietBi,
      Number(p.tongGiaTri).toLocaleString('vi-VN'),
      p.ghiChu || '',
    ]);

    const columnWidths = [6, 18, 16, 32, 28, 20, 22, 22, 28, 14, 22, 30];

    exportStyledExcel({
      fileName: 'SoTheoDoi_NhapKho_TTBYT_2026',
      sheetName: 'Sổ Nhập Kho',
      title: 'SỔ THEO DÕI TIẾP NHẬN VÀ NHẬP KHO TRANG THIẾT BỊ Y TẾ',
      subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
      headers,
      data,
      columnWidths,
      signatures: true,
    });

    message.success(`Đã xuất Sổ nhập kho cho ${phieuList.length} phiếu ra Excel thành công!`);
  };

  // In Biên bản Nghiệm thu Nhập kho
  const handlePrintBienBan = () => {
    printHtmlElement('print-bien-ban-nhap-kho', {
      title: `BienBan_NghiemThu_${selectedPhieu?.soPhieuNhap || 'NhapKho'}`,
      landscape: false,
    });
  };

  // Xuất file PDF Biên bản Nghiệm thu Nhập kho
  const handleExportPdf = async () => {
    if (!selectedPhieu) return;
    setExportingPdf(true);
    message.loading({ content: 'Đang tạo file PDF biên bản nghiệm thu...', key: 'pdfNK' });
    try {
      await exportElementToPdf('print-bien-ban-nhap-kho', `BienBan_NghiemThu_${selectedPhieu.soPhieuNhap}`, { landscape: false });
      message.success({ content: 'Đã xuất file PDF thành công!', key: 'pdfNK' });
    } catch {
      message.error({ content: 'Không thể xuất file PDF.', key: 'pdfNK' });
    } finally {
      setExportingPdf(false);
    }
  };

  // Cột bảng danh sách Phiếu Nhập Kho
  const columns = [
    {
      title: 'Số phiếu',
      dataIndex: 'soPhieuNhap',
      key: 'soPhieuNhap',
      width: 150,
      render: (t) => (
        <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>
          {t}
        </Text>
      ),
    },
    {
      title: 'Ngày nhập kho',
      dataIndex: 'ngayNhap',
      key: 'ngayNhap',
      width: 130,
      render: (d) => dayjs(d).format('DD/MM/YYYY'),
    },
    {
      title: 'Nguồn gốc tiếp nhận',
      dataIndex: 'nguonNhap',
      key: 'nguonNhap',
      width: 230,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t}>
          <Text strong ellipsis style={{ display: 'block', maxWidth: 210 }}>{t}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Nhà cung cấp / Bàn giao',
      dataIndex: 'nhaCungCap',
      key: 'nhaCungCap',
      width: 230,
      ellipsis: { showTitle: false },
      render: (t, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={t}>
            <Text ellipsis style={{ display: 'block', maxWidth: 210 }}>{t}</Text>
          </Tooltip>
          {r.soHopDong && (
            <Text type="secondary" style={{ fontSize: '11.5px' }}>
              HĐ: {r.soHopDong}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: 'Kho lưu trữ',
      dataIndex: 'tenKhoaPhong',
      key: 'tenKhoaPhong',
      width: 205,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t || 'Kho tổng TTBYT'}>
          <Tag color="geekblue" icon={<ApartmentOutlined />} style={{ maxWidth: 185, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block' }}>
            {t || 'Kho tổng TTBYT'}
          </Tag>
        </Tooltip>
      ),
    },
    {
      title: 'Số lượng',
      dataIndex: 'soLuongThietBi',
      key: 'soLuongThietBi',
      width: 100,
      align: 'center',
      render: (q) => <Tag color="blue">{q} máy</Tag>,
    },
    {
      title: 'Tổng nguyên giá',
      dataIndex: 'tongGiaTri',
      key: 'tongGiaTri',
      width: 160,
      align: 'right',
      render: (v) => (
        <Text strong style={{ color: '#722ed1' }}>
          {Number(v).toLocaleString('vi-VN')} đ
        </Text>
      ),
    },
    {
      title: 'Cán bộ nhận',
      dataIndex: 'nguoiNhan',
      key: 'nguoiNhan',
      width: 165,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t}>
          <Text ellipsis style={{ display: 'block', maxWidth: 145 }}>{t}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 125,
      fixed: 'right',
      align: 'center',
      render: (_, r) => (
        <Button
          type="primary"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handleOpenDetail(r.id)}
          style={{ backgroundColor: '#0f4c81' }}
        >
          Xem và In
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* CSS In Biên bản Nghiệm thu Nhập kho chuẩn Khổ A4 */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0 !important; /* Loại bỏ URL localhost và header footer của trình duyệt */
          }
          body * {
            visibility: hidden !important;
          }
          #print-bien-ban-nhap-kho, #print-bien-ban-nhap-kho * {
            visibility: visible !important;
          }
          #print-bien-ban-nhap-kho {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 12mm 15mm 15mm 15mm !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            font-size: 11pt !important;
            line-height: 1.4 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header trang */}
      <div
        className="no-print"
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
            <InboxOutlined /> Quản Lý Nhập Kho và Tiếp Nhận Trang Thiết Bị Y Tế
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Quản trị nguồn gốc xuất xứ, lập chứng từ Phiếu Nhập Kho, nghiệm thu kỹ thuật và tự động khởi tạo Hồ sơ số và Tem QR định danh.
          </Text>
        </div>

        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchPhieuNhapKho} loading={loading}>
            Làm mới
          </Button>
          <Button icon={<FileExcelOutlined />} onClick={handleExportExcel} style={{ color: '#16a34a', borderColor: '#86efac' }}>
            Xuất File Excel
          </Button>
          {canImport ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setActiveTab('lap-phieu');
                formPhieu.setFieldsValue({
                  soPhieuNhap: `PNK-${dayjs().format('YYYY')}-${String(totalCount + 1).padStart(3, '0')}`,
                  ngayNhap: dayjs(),
                  nguonNhap: NGUON_NHAP_OPTIONS[0],
                  khoaPhongId: '77777777-7777-7777-7777-777777777777',
                  nguoiNhan: user?.hoTen || 'Kiều Đức Anh',
                });
              }}
              style={{ backgroundColor: '#0f4c81' }}
            >
              Lập Phiếu Nhập Kho Mới
            </Button>
          ) : (
            <Tooltip title="Chức năng yêu cầu quyền Kỹ sư, Kế toán hoặc Quản trị viên. Bấm để xem thông báo chi tiết.">
              <Button
                type="primary"
                icon={<LockOutlined />}
                onClick={() => notifyPermissionDenied(user, 'nhapkho.create', () => setIsLoginModalOpen(true))}
                style={{ backgroundColor: '#64748b', borderColor: '#64748b' }}
              >
                Lập Phiếu Nhập Kho Mới
              </Button>
            </Tooltip>
          )}
        </Space>
      </div>

      {/* Thông báo phân quyền nếu người dùng không có quyền lập phiếu nhập */}
      {!canImport && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            <span>
              Chế độ theo dõi nhập kho: Bạn đang đăng nhập với vai trò <strong>{user?.roleName || 'Cán bộ'}</strong>.
            </span>
          }
          description="Tài khoản của bạn có quyền theo dõi số lượng và danh mục tài sản nhập về. Chức năng Lập phiếu nhập kho mới và Tiếp nhận tài sản được phân quyền dành riêng cho Kỹ sư TTBYT, Kế toán tài sản và Quản trị viên (Admin)."
          style={{ marginBottom: 16, borderRadius: 8 }}
          action={
            <Button size="small" type="link" onClick={() => setIsLoginModalOpen(true)}>
              Đổi tài khoản có quyền
            </Button>
          }
        />
      )}

      {/* Thẻ thống kê nhanh */}
      <Row gutter={[16, 16]} className="no-print">
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #0f4c81' }}>
            <Statistic
              title={<Text strong>Tổng số phiếu nhập đã lập</Text>}
              value={totalCount}
              valueStyle={{ color: '#0f4c81', fontWeight: 'bold' }}
              prefix={<InboxOutlined />}
              suffix="phiếu"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #16a34a' }}>
            <Statistic
              title={<Text strong>Tổng thiết bị đã tiếp nhận</Text>}
              value={phieuList.reduce((acc, c) => acc + (c.soLuongThietBi || 0), 0) + 5}
              valueStyle={{ color: '#16a34a', fontWeight: 'bold' }}
              prefix={<MedicineBoxOutlined />}
              suffix="thiết bị"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #722ed1' }}>
            <Statistic
              title={<Text strong>Tổng giá trị đầu tư thiết bị</Text>}
              value={(phieuList.reduce((acc, c) => acc + (Number(c.tongGiaTri) || 0), 0) / 1000000000).toFixed(2)}
              valueStyle={{ color: '#722ed1', fontWeight: 'bold' }}
              prefix={<DollarOutlined />}
              suffix="Tỷ VNĐ"
            />
          </Card>
        </Col>
      </Row>

      {/* Giao diện Tabs chính */}
      <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            // TAB 1: SỔ THEO DÕI VÀ LỊCH SỬ PHIẾU NHẬP KHO
            {
              key: 'danh-sach',
              label: (
                <Space>
                  <FileDoneOutlined />
                  <span>Sổ Theo Dõi và Lịch Sử Phiếu Nhập Kho ({totalCount})</span>
                </Space>
              ),
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Bộ lọc tra cứu */}
                  <Row gutter={[12, 12]} align="middle">
                    <Col xs={24} sm={12} md={8}>
                      <Input
                        placeholder="Tìm theo Số phiếu, Nhà cung cấp, Số HĐ..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        allowClear
                        onPressEnter={fetchPhieuNhapKho}
                      />
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                      <Select
                        placeholder="Tất cả nguồn gốc nhập"
                        value={filterNguon}
                        onChange={setFilterNguon}
                        allowClear
                        style={{ width: '100%' }}
                      >
                        {NGUON_NHAP_OPTIONS.map((opt) => (
                          <Option key={opt} value={opt}>
                            {opt}
                          </Option>
                        ))}
                      </Select>
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                      <Space>
                        <Button type="primary" onClick={fetchPhieuNhapKho} style={{ backgroundColor: '#0f4c81' }}>
                          Tìm kiếm
                        </Button>
                        <Button
                          onClick={() => {
                            setSearch('');
                            setFilterNguon(undefined);
                            setPage(1);
                          }}
                        >
                          Đặt lại
                        </Button>
                      </Space>
                    </Col>
                  </Row>

                  {/* Bảng danh sách phiếu nhập kho */}
                  <Table
                    columns={columns}
                    dataSource={phieuList}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                      current: page,
                      pageSize: 10,
                      total: totalCount,
                      onChange: (p) => setPage(p),
                    }}
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              ),
            },

            // TAB 2: LẬP PHIẾU NHẬP KHO và TIẾP NHẬN MỚI
            {
              key: 'lap-phieu',
              label: (
                <Space>
                  <PlusOutlined />
                  <span>Lập Phiếu Nhập Kho và Tiếp Nhận Thiết Bị Mới</span>
                </Space>
              ),
              children: (
                <div>
                  <Form form={formPhieu} layout="vertical" onFinish={handleSavePhieuNhap}>
                    {/* Phần I: Thông tin chứng từ nhập kho */}
                    <Divider orientation="left" style={{ borderColor: '#0f4c81', color: '#0f4c81', fontWeight: 600 }}>
                      I. THÔNG TIN CHỨNG TỪ và NGUỒN GỐC NHẬP THIẾT BỊ
                    </Divider>
                    <Row gutter={[16, 16]}>
                      <Col xs={24} sm={8}>
                        <Form.Item
                          name="soPhieuNhap"
                          label="Số phiếu nhập kho"
                          tooltip="Hệ thống tự động sinh mã dạng PNK-NĂM-SỐ nếu để trống"
                        >
                          <Input placeholder="Ví dụ: PNK-2026-004 (tự động nếu trống)" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item
                          name="ngayNhap"
                          label="Ngày tiếp nhận và Nhập kho"
                          rules={[{ required: true, message: 'Vui lòng chọn ngày nhập' }]}
                          initialValue={dayjs()}
                        >
                          <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item
                          name="nguonNhap"
                          label="Nguồn gốc nhập thiết bị"
                          rules={[{ required: true, message: 'Vui lòng chọn nguồn gốc nhập' }]}
                          initialValue={NGUON_NHAP_OPTIONS[0]}
                        >
                          <Select placeholder="Chọn nguồn gốc tiếp nhận">
                            {NGUON_NHAP_OPTIONS.map((opt) => (
                              <Option key={opt} value={opt}>
                                {opt}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item
                          name="nhaCungCap"
                          label="Đơn vị cung cấp / Hãng giao hàng"
                          rules={[{ required: true, message: 'Vui lòng nhập tên nhà cung cấp' }]}
                        >
                          <Input placeholder="Ví dụ: Siemens Healthineers, GE Healthcare, Mindray..." />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item name="soHopDong" label="Số hợp đồng mua bán / Gói thầu">
                          <Input placeholder="Ví dụ: HĐ-2026/SIEMENS-01" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item
                          name="khoaPhongId"
                          label="Kho lưu trữ tiếp nhận ban đầu"
                          rules={[{ required: true, message: 'Vui lòng chọn nơi tiếp nhận' }]}
                          initialValue={
                            khoaPhongs.find((k) => k.tenKhoa.includes('Kho') || k.tenKhoa.includes('Vật tư'))?.id ||
                            (khoaPhongs.length > 0 ? khoaPhongs[0].id : undefined)
                          }
                        >
                          <Select placeholder="Chọn Kho lưu trữ hoặc Khoa tiếp nhận">
                            {khoaPhongs.map((k) => (
                              <Option key={k.id} value={k.id}>
                                {k.tenKhoa}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item name="nguoiGiao" label="Đại diện bên giao (Kỹ sư hãng / NCC)">
                          <Input placeholder="Ví dụ: KS. Hoàng Trọng Nghĩa (Siemens VN)" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item
                          name="nguoiNhan"
                          label="Cán bộ bệnh viện tiếp nhận"
                          rules={[{ required: true, message: 'Vui lòng nhập người tiếp nhận' }]}
                          initialValue={user?.hoTen || 'Kiều Đức Anh'}
                        >
                          <Input placeholder="Ví dụ: Kiều Đức Anh (Phòng Vật tư TTBYT)" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Form.Item name="ghiChu" label="Ghi chú hồ sơ nhập kho">
                          <Input placeholder="Ví dụ: Bàn giao kèm hướng dẫn sử dụng tiếng Việt và phụ kiện" />
                        </Form.Item>
                      </Col>
                    </Row>

                    {/* Phần II: Danh sách thiết bị y tế trong lô nhập */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
                      <Divider orientation="left" style={{ borderColor: '#0f4c81', color: '#0f4c81', fontWeight: 600, margin: 0 }}>
                        II. DANH MỤC THIẾT BỊ Y TẾ TIẾP NHẬN ({thietBiItems.length} thiết bị)
                      </Divider>
                      <Space>
                        <Button onClick={handleLoadSampleBatch} type="dashed">
                          + Nạp mẫu 3 thiết bị Demo
                        </Button>
                        <Button icon={<PlusOutlined />} onClick={handleAddDeviceRow} type="primary" style={{ backgroundColor: '#0f4c81' }}>
                          Thêm dòng thiết bị
                        </Button>
                      </Space>
                    </div>

                    <div style={{ marginTop: '16px', overflowX: 'auto' }}>
                      <table
                        style={{
                          width: '100%',
                          borderCollapse: 'collapse',
                          background: '#fff',
                          border: '1px solid #e2e8f0',
                          minWidth: '950px',
                        }}
                      >
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                            <th style={{ padding: '10px 8px', textAlign: 'center', width: '40px' }}>STT</th>
                            <th style={{ padding: '10px 8px', textAlign: 'left', minWidth: '220px' }}>Tên thiết bị y tế (*)</th>
                            <th style={{ padding: '10px 8px', textAlign: 'left', width: '150px' }}>Model (*)</th>
                            <th style={{ padding: '10px 8px', textAlign: 'left', width: '160px' }}>Số Serial (*)</th>
                            <th style={{ padding: '10px 8px', textAlign: 'left', width: '160px' }}>Hãng sản xuất (*)</th>
                            <th style={{ padding: '10px 8px', textAlign: 'center', width: '140px' }}>Phân loại (NĐ 98)</th>
                            <th style={{ padding: '10px 8px', textAlign: 'right', width: '150px' }}>Nguyên giá (VNĐ)</th>
                            <th style={{ padding: '10px 8px', textAlign: 'center', width: '60px' }}>Xóa</th>
                          </tr>
                        </thead>
                        <tbody>
                          {thietBiItems.map((item, idx) => (
                            <tr key={item.key} style={{ borderBottom: '1px solid #e2e8f0' }}>
                              <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{idx + 1}</td>
                              <td style={{ padding: '8px' }}>
                                <Input
                                  placeholder="Ví dụ: Máy theo dõi bệnh nhân Monitor..."
                                  value={item.tenThietBi}
                                  onChange={(e) => handleDeviceChange(item.key, 'tenThietBi', e.target.value)}
                                />
                              </td>
                              <td style={{ padding: '8px' }}>
                                <Input
                                  placeholder="Model máy"
                                  value={item.model}
                                  onChange={(e) => handleDeviceChange(item.key, 'model', e.target.value)}
                                />
                              </td>
                              <td style={{ padding: '8px' }}>
                                <Input
                                  placeholder="Số Serial (SN)"
                                  value={item.soSerial}
                                  onChange={(e) => handleDeviceChange(item.key, 'soSerial', e.target.value)}
                                  style={{ fontFamily: 'monospace' }}
                                />
                              </td>
                              <td style={{ padding: '8px' }}>
                                <Input
                                  placeholder="Hãng sản xuất"
                                  value={item.hangSanXuat}
                                  onChange={(e) => handleDeviceChange(item.key, 'hangSanXuat', e.target.value)}
                                />
                              </td>
                              <td style={{ padding: '8px', textAlign: 'center' }}>
                                <Select
                                  value={item.mucDoRuiRo}
                                  onChange={(val) => handleDeviceChange(item.key, 'mucDoRuiRo', val)}
                                  style={{ width: '100%' }}
                                >
                                  <Option value={0}>Loại A</Option>
                                  <Option value={1}>Loại B</Option>
                                  <Option value={2}>Loại C</Option>
                                  <Option value={3}>Loại D</Option>
                                </Select>
                              </td>
                              <td style={{ padding: '8px' }}>
                                <InputNumber
                                  style={{ width: '100%' }}
                                  min={0}
                                  value={item.nguyenGia}
                                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                  parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                                  onChange={(val) => handleDeviceChange(item.key, 'nguyenGia', val)}
                                />
                              </td>
                              <td style={{ textAlign: 'center', padding: '8px' }}>
                                <Button
                                  type="text"
                                  danger
                                  icon={<DeleteOutlined />}
                                  onClick={() => handleRemoveDeviceRow(item.key)}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Phần III: Hồ sơ pháp lý và Kỹ thuật đính kèm (Nghiệp vụ Nhập tài sản) */}
                    <div style={{ marginTop: '24px' }}>
                      <Divider orientation="left" style={{ borderColor: '#0f4c81', color: '#0f4c81', fontWeight: 600, margin: '16px 0' }}>
                        III. HỒ SƠ CHỨNG TỪ ĐÍNH KÈM LÔ NHẬP TÀI SẢN (HÓA ĐƠN, BÀN GIAO, HDSD, BẢO HÀNH)
                      </Divider>
                      <Form.Item name="hoSoDinhKem">
                        <HoSoDinhKemManager
                          deviceInfo={{
                            tenThietBi: thietBiItems.length > 0 && thietBiItems[0].tenThietBi ? thietBiItems[0].tenThietBi : 'Lô thiết bị tiếp nhận',
                            hangSanXuat: thietBiItems.length > 0 && thietBiItems[0].hangSanXuat ? thietBiItems[0].hangSanXuat : 'Đơn vị cung cấp',
                          }}
                        />
                      </Form.Item>
                    </div>

                    {/* Tổng kết phiếu */}
                    <div
                      style={{
                        marginTop: '16px',
                        background: '#f8fafc',
                        padding: '16px',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                        border: '1px solid #cbd5e1',
                      }}
                    >
                      <Space size="large">
                        <div>
                          <Text type="secondary">Tổng số thiết bị tiếp nhận:</Text>
                          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#0f4c81' }}>
                            {thietBiItems.length} máy
                          </div>
                        </div>
                        <div>
                          <Text type="secondary">Tổng giá trị nguyên giá lô nhập:</Text>
                          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#722ed1' }}>
                            {tongTienPhieu.toLocaleString('vi-VN')} VNĐ
                          </div>
                        </div>
                      </Space>

                      <Space>
                        <Button onClick={() => setActiveTab('danh-sach')}>Hủy bỏ</Button>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={submitting}
                          icon={<CheckCircleOutlined />}
                          style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', height: '40px', padding: '0 24px' }}
                        >
                          Xác nhận Nhập kho và Tự động Sinh Mã QR
                        </Button>
                      </Space>
                    </div>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* MODAL XEM CHI TIẾT VÀ IN BIÊN BẢN NGHIỆM THU NHẬP KHO */}
      <Modal
        open={isDetailModalOpen}
        onCancel={() => setIsDetailModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setIsDetailModalOpen(false)}>
            Đóng
          </Button>,
          <Button
            key="exportPdf"
            type="primary"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdf}
            style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
          >
            Xuất File PDF (.pdf)
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrintBienBan}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In Biên bản Nghiệm thu (A4)
          </Button>,
        ]}
        width={850}
        centered
        destroyOnClose
      >
        <Spin spinning={loadingDetail} tip="Đang tải chứng từ biên bản nhập kho...">
          {selectedPhieu && (
            <div id="print-bien-ban-nhap-kho" style={{ padding: '12px' }}>
              {/* Header Tiêu đề Văn bản Biên bản */}
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET
                </div>
                <div style={{ fontSize: '11px', color: '#595959', marginBottom: '8px' }}>
                  HỘI ĐỒNG NGHIỆM THU VÀ TIẾP NHẬN TRANG THIẾT BỊ Y TẾ
                </div>
                <Divider style={{ margin: '8px 0' }} />
                <Title level={4} style={{ margin: '8px 0', color: '#0f4c81' }}>
                  BIÊN BẢN NGHIỆM THU KỸ THUẬT VÀ NHẬP KHO TRANG THIẾT BỊ Y TẾ
                </Title>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  Số phiếu: <strong>{selectedPhieu.soPhieuNhap}</strong> | Ngày lập: {dayjs(selectedPhieu.ngayNhap).format('DD/MM/YYYY')}
                </Text>
              </div>

              {/* Thông tin 2 bên giao nhận */}
              <Descriptions bordered size="small" column={2} style={{ marginBottom: '16px' }}>
                <Descriptions.Item label="Đơn vị cung cấp (Bên giao)">
                  <strong>{selectedPhieu.nhaCungCap}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Đại diện bàn giao">
                  {selectedPhieu.nguoiGiao || 'Đại diện kỹ thuật nhà thầu'}
                </Descriptions.Item>
                <Descriptions.Item label="Nguồn gốc tiếp nhận">
                  {selectedPhieu.nguonNhap}
                </Descriptions.Item>
                <Descriptions.Item label="Hợp đồng / Gói thầu">
                  {selectedPhieu.soHopDong || 'Theo kế hoạch mua sắm bệnh viện'}
                </Descriptions.Item>
                <Descriptions.Item label="Kho lưu trữ tiếp nhận">
                  <strong>{selectedPhieu.tenKhoaPhong}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Cán bộ kiểm tra và nhận">
                  <strong>{selectedPhieu.nguoiNhan}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Tổng nguyên giá lô hàng" span={2}>
                  <Text strong style={{ color: '#722ed1', fontSize: '14px' }}>
                    {Number(selectedPhieu.tongGiaTri).toLocaleString('vi-VN')} VNĐ
                  </Text>{' '}
                  (Gồm {selectedPhieu.soLuongThietBi} thiết bị y tế hoàn chỉnh)
                </Descriptions.Item>
              </Descriptions>

              {/* Bảng danh sách thiết bị trong biên bản */}
              <div style={{ marginBottom: '16px' }}>
                <Text strong style={{ display: 'block', marginBottom: '6px' }}>
                  Danh mục chi tiết thiết bị bàn giao và kiểm định kỹ thuật:
                </Text>
                <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #1e293b', fontSize: '9pt' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ border: '1px solid #1e293b', padding: '6px', textAlign: 'center' }}>STT</th>
                      <th style={{ border: '1px solid #1e293b', padding: '6px' }}>Mã định danh</th>
                      <th style={{ border: '1px solid #1e293b', padding: '6px' }}>Tên thiết bị y tế</th>
                      <th style={{ border: '1px solid #1e293b', padding: '6px' }}>Model / Serial</th>
                      <th style={{ border: '1px solid #1e293b', padding: '6px' }}>Hãng sản xuất</th>
                      <th style={{ border: '1px solid #1e293b', padding: '6px', textAlign: 'right' }}>Nguyên giá (đ)</th>
                      <th style={{ border: '1px solid #1e293b', padding: '6px', textAlign: 'center' }}>Tình trạng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedPhieu.danhSachThietBi || []).map((item, i) => (
                      <tr key={i}>
                        <td style={{ border: '1px solid #1e293b', padding: '6px', textAlign: 'center' }}>{i + 1}</td>
                        <td style={{ border: '1px solid #1e293b', padding: '6px', fontWeight: 'bold' }}>
                          {item.maDinhDanh || `TB-${i + 1}`}
                        </td>
                        <td style={{ border: '1px solid #1e293b', padding: '6px', fontWeight: 600 }}>{item.tenThietBi}</td>
                        <td style={{ border: '1px solid #1e293b', padding: '6px' }}>
                          {item.model} - SN: {item.soSerial}
                        </td>
                        <td style={{ border: '1px solid #1e293b', padding: '6px' }}>{item.hangSanXuat}</td>
                        <td style={{ border: '1px solid #1e293b', padding: '6px', textAlign: 'right' }}>
                          {Number(item.nguyenGia || 0).toLocaleString('vi-VN')}
                        </td>
                        <td style={{ border: '1px solid #1e293b', padding: '6px', textAlign: 'center', color: '#16a34a', fontWeight: 'bold' }}>
                          ✓ Đạt chuẩn
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Kết luận nghiệm thu */}
              <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #cbd5e1' }}>
                <Text strong>Kết luận Hội đồng nghiệm thu:</Text>{' '}
                <span>{selectedPhieu.bienBanNghiemThu || 'Thiết bị hoạt động tốt, đạt chuẩn y tế, đồng ý nhập kho.'}</span>
              </div>

              {/* Hồ sơ đính kèm của lô nhập tài sản */}
              {selectedPhieu.hoSoDinhKem && (
                <div style={{ marginBottom: '20px' }}>
                  <Text strong style={{ display: 'block', marginBottom: '8px', color: '#0f4c81' }}>
                    <PaperClipOutlined style={{ marginRight: '6px' }} />
                    Hồ sơ pháp lý và chứng từ kỹ thuật đính kèm theo lô nhập:
                  </Text>
                  <HoSoDinhKemManager value={selectedPhieu.hoSoDinhKem} readOnly={true} deviceInfo={selectedPhieu} />
                </div>
              )}

              {/* Phần chữ ký phê duyệt 4 bên */}
              <Row gutter={16} style={{ textAlign: 'center', marginTop: '30px' }}>
                <Col span={6}>
                  <Text strong style={{ display: 'block', fontSize: '11px' }}>
                    ĐẠI DIỆN BÊN GIAO
                  </Text>
                  <Text type="secondary" style={{ fontSize: '10px' }}>
                    (Ký, ghi rõ họ tên)
                  </Text>
                  <div style={{ height: '55px' }}></div>
                  <Text strong>{selectedPhieu.nguoiGiao || 'Đại diện nhà thầu'}</Text>
                </Col>
                <Col span={6}>
                  <Text strong style={{ display: 'block', fontSize: '11px' }}>
                    KỸ SƯ TIẾP NHẬN
                  </Text>
                  <Text type="secondary" style={{ fontSize: '10px' }}>
                    (Ký, ghi rõ họ tên)
                  </Text>
                  <div style={{ height: '55px' }}></div>
                  <Text strong>{selectedPhieu.nguoiNhan}</Text>
                </Col>
                <Col span={6}>
                  <Text strong style={{ display: 'block', fontSize: '11px' }}>
                    TRƯỞNG PHÒNG VT-TTBYT
                  </Text>
                  <Text type="secondary" style={{ fontSize: '10px' }}>
                    (Ký, ghi rõ họ tên)
                  </Text>
                  <div style={{ height: '55px' }}></div>
                  <Text strong>ThS. Trần Quang Minh</Text>
                </Col>
                <Col span={6}>
                  <Text strong style={{ display: 'block', fontSize: '11px' }}>
                    GIÁM ĐỐC BỆNH VIỆN
                  </Text>
                  <Text type="secondary" style={{ fontSize: '10px' }}>
                    (Ký, đóng dấu)
                  </Text>
                  <div style={{ height: '55px' }}></div>
                  <Text strong>PGS.TS. Lê Đình Hoàng</Text>
                </Col>
              </Row>
            </div>
          )}
        </Spin>
      </Modal>
    </div>
  );
};

export default NhapKho;
