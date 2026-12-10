import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
import {
  Card,
  Tabs,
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
  Popconfirm,
  Tooltip,
  Descriptions,
  Divider,
  InputNumber,
  Badge,
  Slider,
  Switch,
  Alert,
  DatePicker,
  AutoComplete,
} from 'antd';
import {
  ToolOutlined,
  DollarOutlined,
  PlusOutlined,
  ReloadOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  SafetyCertificateOutlined,
  ExclamationCircleOutlined,
  FileSearchOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  PrinterOutlined,
  AuditOutlined,
  InfoCircleOutlined,
  SlidersOutlined,
  RiseOutlined,
  FallOutlined,
  MedicineBoxOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';
import { hasPermission } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const formatVND = (v) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v || 0);

// Phân cấp chất lượng kỹ thuật
const PHAN_CAP_MAP = {
  1: { label: 'Cấp 1 (Chất lượng rất tốt > 80%)', short: 'Cấp 1', color: 'success', desc: 'Vận hành hoàn hảo, an toàn tuyệt đối' },
  2: { label: 'Cấp 2 (Chất lượng tốt 65% - 80%)', short: 'Cấp 2', color: 'blue', desc: 'Vận hành ổn định, hao mòn tự nhiên nhẹ' },
  3: { label: 'Cấp 3 (Xuống cấp 50% - 65%)', short: 'Cấp 3', color: 'warning', desc: 'Cần bảo dưỡng lớn, thay linh kiện tiêu hao' },
  4: { label: 'Cấp 4 (Kém < 50%)', short: 'Cấp 4', color: 'error', desc: 'Không đủ an toàn, đề xuất ngừng dùng hoặc thanh lý' },
};

export default function DanhGiaLai() {
  const { user } = useAuth();
  const canEvaluateTech = hasPermission(user?.role, 'danhgialai.kythuat');
  const canEvaluateFinance = hasPermission(user?.role, 'danhgialai.giatri');
  const canDelete = hasPermission(user?.role, 'danhgialai.delete');

  const [activeTab, setActiveTab] = useState('kyThuat'); // 'kyThuat' hoặc 'giaTri'
  const [loading, setLoading] = useState(false);
  const [danhSach, setDanhSach] = useState([]);
  const [thietBiList, setThietBiList] = useState([]);
  const [thongKe, setThongKe] = useState({
    tongSoDanhGia: 0,
    soDanhGiaKyThuat: 0,
    soDanhGiaGiaTri: 0,
    thietBiCap1: 0,
    thietBiCap2: 0,
    thietBiCap3: 0,
    thietBiCap4: 0,
    tongChenhLechGiaTri: 0,
  });

  // Filters
  const [searchText, setSearchText] = useState('');
  const [filterCap, setFilterCap] = useState(undefined);

  // Modals
  const [isModalKyThuatOpen, setIsModalKyThuatOpen] = useState(false);
  const [isModalGiaTriOpen, setIsModalGiaTriOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookValueLocked, setBookValueLocked] = useState(false);

  // Forms
  const [formKyThuat] = Form.useForm();
  const [formGiaTri] = Form.useForm();
  const watchedOldVal = Form.useWatch('giaTriTaiChinhCu', formGiaTri);
  const watchedNewVal = Form.useWatch('giaTriTaiChinhMoi', formGiaTri);

  // Tải danh sách đánh giá lại
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/DanhGiaLai');
      if (res.data?.success) {
        setDanhSach(res.data.data || []);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đánh giá lại:', err);
      message.error('Không thể tải dữ liệu đánh giá lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Tải thống kê
  const fetchThongKe = useCallback(async () => {
    try {
      const res = await apiClient.get('/DanhGiaLai/thong-ke');
      if (res.data?.success) {
        setThongKe(res.data.data || {});
      }
    } catch (err) {
      console.warn('Lỗi tải thống kê:', err);
    }
  }, []);

  // Tải tối đa 5 thiết bị mẫu phục vụ nút Nạp mẫu kiểm thử
  const fetchDevices = useCallback(async () => {
    try {
      const res = await apiClient.get('/ThietBi', { params: { pageSize: 5 } });
      if (res.data?.success) {
        setThietBiList(res.data.data.items || []);
      }
    } catch (err) {
      console.warn('Lỗi tải danh mục thiết bị mẫu:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchThongKe();
    fetchDevices();
  }, [fetchData, fetchThongKe, fetchDevices]);

  // Danh sách đã lọc theo từng Tab
  const danhSachKyThuat = useMemo(() => {
    return danhSach.filter((d) => {
      if (d.loaiDanhGia !== 0) return false;
      if (filterCap !== undefined && d.phanCapChatLuong !== filterCap) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        return (
          (d.soPhieu && d.soPhieu.toLowerCase().includes(q)) ||
          (d.maDinhDanh && d.maDinhDanh.toLowerCase().includes(q)) ||
          (d.tenThietBi && d.tenThietBi.toLowerCase().includes(q)) ||
          (d.tenKhoaPhong && d.tenKhoaPhong.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [danhSach, filterCap, searchText]);

  const danhSachGiaTri = useMemo(() => {
    return danhSach.filter((d) => {
      if (d.loaiDanhGia !== 1) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        return (
          (d.soPhieu && d.soPhieu.toLowerCase().includes(q)) ||
          (d.maDinhDanh && d.maDinhDanh.toLowerCase().includes(q)) ||
          (d.tenThietBi && d.tenThietBi.toLowerCase().includes(q)) ||
          (d.lyDoDanhGia && d.lyDoDanhGia.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [danhSach, searchText]);

  // Nạp mẫu kiểm thử Đánh giá Kỹ thuật
  const handleFillSampleKT = () => {
    if (thietBiList.length > 0) {
      formKyThuat.setFieldsValue({
        thietBiId: thietBiList[0].id,
        ngayDanhGia: dayjs(),
        tyLeChatLuong: 85,
        phanCapChatLuong: 1,
        datAnToanDien: true,
        datDoChinhXac: true,
        datAnToanBucXa: true,
        ketLuanKyThuat: 'Thiết bị hoạt động ổn định, các chức năng cơ khí và mạch điện tử đo kiểm đạt chuẩn. Đủ điều kiện kỹ thuật tiếp tục sử dụng phục vụ người bệnh.',
        nguoiDanhGia: user?.hoTen || 'Kiều Đức Anh',
        thanhPhanHoiDong: 'ThS. Trần Quang Minh (Trưởng phòng VTTBYT), Kiều Đức Anh (Kỹ sư thiết bị), BSCKII. Phạm Thanh Sơn (Trưởng khoa)',
        ghiChu: 'Thời hạn đánh giá kỹ thuật định kỳ tiếp theo: 12 tháng.',
      });
      message.info('Đã nạp mẫu đánh giá tình trạng kỹ thuật.');
    }
  };

  // Nạp mẫu kiểm thử Đánh giá Giá trị tài sản
  const handleFillSampleTC = () => {
    if (thietBiList.length > 0) {
      formGiaTri.setFieldsValue({
        thietBiId: thietBiList.length > 1 ? thietBiList[1].id : thietBiList[0].id,
        ngayDanhGia: dayjs(),
        giaTriTaiChinhCu: 1200000000,
        giaTriTaiChinhMoi: 1050000000,
        lyDoDanhGia: 'Kiểm kê và đánh giá lại giá trị tài sản cố định theo giá thị trường hiện hành cuối năm.',
        giuNguyenKhauHao: true, // Không tự động thay đổi số năm khấu hao
        nguoiDanhGia: user?.hoTen || 'CN. Phạm Thanh Thảo (Kế toán trưởng)',
        thanhPhanHoiDong: 'PGS.TS. Lê Đình Hoàng (Giám đốc), CN. Phạm Thanh Thảo (Kế toán trưởng), ThS. Trần Quang Minh (Trưởng phòng VTTBYT)',
        ghiChu: 'Ghi nhận chênh lệch giảm 150.000.000 VNĐ vào quỹ hao mòn tài sản, giữ nguyên chu kỳ trích khấu hao 60 tháng theo sổ kế toán.',
      });
      message.info('Đã nạp mẫu đánh giá lại giá trị tài sản.');
    }
  };

  // Lưu Đánh giá Kỹ thuật
  const handleSubmitKT = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        thietBiId: values.thietBiId,
        loaiDanhGia: 0, // Kỹ thuật
        ngayDanhGia: values.ngayDanhGia ? values.ngayDanhGia.toISOString() : new Date().toISOString(),
        tyLeChatLuong: values.tyLeChatLuong,
        phanCapChatLuong: values.phanCapChatLuong,
        datAnToanDien: values.datAnToanDien,
        datDoChinhXac: values.datDoChinhXac,
        datAnToanBucXa: values.datAnToanBucXa,
        ketLuanKyThuat: values.ketLuanKyThuat,
        nguoiDanhGia: values.nguoiDanhGia,
        thanhPhanHoiDong: values.thanhPhanHoiDong,
        ghiChu: values.ghiChu,
      };

      const res = await apiClient.post('/DanhGiaLai', payload);
      if (res.data?.success) {
        message.success('Đã lập phiếu đánh giá tình trạng kỹ thuật thành công!');
        setIsModalKyThuatOpen(false);
        formKyThuat.resetFields();
        fetchData();
        fetchThongKe();
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Có lỗi khi lưu đánh giá kỹ thuật.');
    } finally {
      setSubmitting(false);
    }
  };

  // Lưu Đánh giá Giá trị tài sản
  const handleSubmitTC = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        thietBiId: values.thietBiId,
        loaiDanhGia: 1, // Tài chính / Giá trị
        ngayDanhGia: values.ngayDanhGia ? values.ngayDanhGia.toISOString() : new Date().toISOString(),
        giaTriTaiChinhCu: values.giaTriTaiChinhCu || 0,
        giaTriTaiChinhMoi: values.giaTriTaiChinhMoi || 0,
        lyDoDanhGia: values.lyDoDanhGia,
        giuNguyenKhauHao: values.giuNguyenKhauHao !== false, // Mặc định true
        nguoiDanhGia: values.nguoiDanhGia,
        thanhPhanHoiDong: values.thanhPhanHoiDong,
        ghiChu: values.ghiChu,
      };

      const res = await apiClient.post('/DanhGiaLai', payload);
      if (res.data?.success) {
        message.success('Đã lưu kết quả đánh giá lại giá trị tài sản thành công!');
        setIsModalGiaTriOpen(false);
        formGiaTri.resetFields();
        fetchData();
        fetchThongKe();
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Có lỗi khi lưu đánh giá giá trị.');
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa phiếu
  const handleDelete = async (id) => {
    try {
      const res = await apiClient.delete(`/DanhGiaLai/${id}`);
      if (res.data?.success) {
        message.success('Đã xóa hồ sơ đánh giá lại.');
        fetchData();
        fetchThongKe();
      }
    } catch {
      message.error('Không thể xóa hồ sơ.');
    }
  };

  // Xuất Excel
  const handleExportExcel = () => {
    const listToExport = activeTab === 'kyThuat' ? danhSachKyThuat : danhSachGiaTri;
    if (listToExport.length === 0) {
      message.warning('Không có dữ liệu phù hợp để xuất Excel.');
      return;
    }

    if (activeTab === 'kyThuat') {
      const headers = [
        'STT',
        'Số Phiếu',
        'Mã Định Danh',
        'Tên Thiết Bị Y Tế',
        'Khoa / Phòng',
        'Ngày Đánh Giá',
        'Tỷ Lệ Chất Lượng (%)',
        'Phân Cấp Chất Lượng',
        'An Toàn Điện',
        'Độ Chính Xác',
        'An Toàn Bức Xạ',
        'Kết Luận Kỹ Thuật',
        'Người Chủ Trì Đánh Giá',
      ];
      const data = listToExport.map((r, i) => [
        i + 1,
        r.soPhieu || '',
        r.maDinhDanh || '',
        r.tenThietBi || '',
        r.tenKhoaPhong || '',
        r.ngayDanhGia ? dayjs(r.ngayDanhGia).format('DD/MM/YYYY') : '',
        `${r.tyLeChatLuong || 0}%`,
        r.phanCapChatLuongText || '',
        r.datAnToanDien ? 'Đạt' : 'Không đạt',
        r.datDoChinhXac ? 'Đạt' : 'Không đạt',
        r.datAnToanBucXa ? 'Đạt' : 'Không đạt',
        r.ketLuanKyThuat || '',
        r.nguoiDanhGia || '',
      ]);

      exportStyledExcel({
        fileName: 'So_Theo_Doi_Danh_Gia_Ky_Thuat_2026',
        sheetName: 'Đánh Giá Kỹ Thuật',
        title: 'SỔ THEO DÕI VÀ ĐÁNH GIÁ TÌNH TRẠNG KỸ THUẬT TRANG THIẾT BỊ Y TẾ',
        subTitle: 'HỆ THỐNG QUẢN LÝ TÀI SẢN BỆNH VIỆN MEDIASSET',
        headers,
        data,
        author: user?.hoTen || 'Phòng Kỹ thuật TTBYT',
        columnWidths: [6, 18, 16, 32, 22, 14, 14, 26, 14, 14, 14, 40, 24],
        signatures: true,
      });
    } else {
      const headers = [
        'STT',
        'Số Phiếu',
        'Mã Định Danh',
        'Tên Thiết Bị Y Tế',
        'Khoa / Phòng',
        'Ngày Đánh Giá',
        'Giá Trị Cũ (VNĐ)',
        'Giá Trị Mới (VNĐ)',
        'Chênh Lệch (VNĐ)',
        'Quy Tắc Khấu Hao',
        'Lý Do Đánh Giá Lại',
        'Hội Đồng Thẩm Định',
      ];
      const data = listToExport.map((r, i) => [
        i + 1,
        r.soPhieu || '',
        r.maDinhDanh || '',
        r.tenThietBi || '',
        r.tenKhoaPhong || '',
        r.ngayDanhGia ? dayjs(r.ngayDanhGia).format('DD/MM/YYYY') : '',
        Number(r.giaTriTaiChinhCu) || 0,
        Number(r.giaTriTaiChinhMoi) || 0,
        Number(r.chenhLechGiaTri) || 0,
        r.giuNguyenKhauHao ? 'Giữ nguyên số năm khấu hao' : 'Điều chỉnh khấu hao',
        r.lyDoDanhGia || '',
        r.thanhPhanHoiDong || '',
      ]);

      exportStyledExcel({
        fileName: 'Bang_Danh_Gia_Lai_Gia_Tri_Tai_San_2026',
        sheetName: 'Đánh Giá Giá Trị',
        title: 'BẢNG THEO DÕI ĐÁNH GIÁ LẠI GIÁ TRỊ TÀI SẢN CỐ ĐỊNH TRANG THIẾT BỊ Y TẾ',
        subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • HỒ SƠ ĐÁNH GIÁ LẠI TÀI SẢN',
        headers,
        data,
        author: user?.hoTen || 'Phòng Tài chính Kế toán',
        columnWidths: [6, 18, 16, 32, 22, 14, 18, 18, 18, 26, 36, 30],
        signatures: true,
      });
    }
    message.success(`Đã xuất báo cáo Excel thành công cho ${listToExport.length} hồ sơ!`);
  };

  // In / Xuất PDF
  const handleOpenPrint = (record) => {
    setSelectedRecord(record);
    setIsPrintModalOpen(true);
  };

  const handleExecutePrint = () => {
    printHtmlElement('print-danh-gia-lai-area', {
      title: `BienBan_DanhGiaLai_${selectedRecord?.soPhieu || 'TTBYT'}`,
      landscape: false,
    });
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    message.loading({ content: 'Đang khởi tạo file PDF Biên bản đánh giá lại...', key: 'pdfDGL' });
    try {
      await exportElementToPdf('print-danh-gia-lai-area', `BienBan_DanhGiaLai_${selectedRecord?.soPhieu || 'TTBYT'}`, { landscape: false });
      message.success({ content: 'Xuất file PDF thành công!', key: 'pdfDGL' });
    } catch {
      message.error({ content: 'Lỗi khi tạo file PDF.', key: 'pdfDGL' });
    } finally {
      setExportingPdf(false);
    }
  };

  // Cột Bảng Đánh Giá Kỹ Thuật
  const columnsKyThuat = [
    {
      title: 'Số phiếu',
      dataIndex: 'soPhieu',
      width: 140,
      render: (v) => <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{v}</Text>,
    },
    {
      title: 'Thiết bị và Khoa phòng',
      key: 'thietBi',
      width: 245,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tag color="blue">{r.maDinhDanh}</Tag>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ marginTop: 2, display: 'block', maxWidth: 225 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <Tooltip title={r.tenKhoaPhong || 'Khoa Lâm sàng'}>
            <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', maxWidth: 225 }}>{r.tenKhoaPhong || 'Khoa Lâm sàng'}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Ngày đánh giá',
      dataIndex: 'ngayDanhGia',
      width: 120,
      render: (v) => dayjs(v).format('DD/MM/YYYY'),
    },
    {
      title: 'Tỷ lệ chất lượng',
      dataIndex: 'tyLeChatLuong',
      width: 150,
      render: (v) => (
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: v >= 80 ? '#15803d' : v >= 50 ? '#d97706' : '#b91c1c' }}>
            {v}% chất lượng
          </div>
          <Slider value={v} max={100} disabled style={{ margin: '4px 0' }} />
        </div>
      ),
    },
    {
      title: 'Phân cấp chất lượng',
      dataIndex: 'phanCapChatLuong',
      width: 160,
      render: (cap) => {
        const item = PHAN_CAP_MAP[cap] || { label: 'Chưa phân cấp', color: 'default' };
        return <Tag color={item.color} style={{ fontWeight: 600 }}>{item.label}</Tag>;
      },
    },
    {
      title: 'Tiêu chuẩn an toàn',
      key: 'safety',
      width: 150,
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          <Tag color={r.datAnToanDien ? 'success' : 'error'} style={{ fontSize: 11 }}>
            {r.datAnToanDien ? '✓ Đạt an toàn điện' : '✗ Rò điện nguy hiểm'}
          </Tag>
          <Tag color={r.datDoChinhXac ? 'success' : 'error'} style={{ fontSize: 11 }}>
            {r.datDoChinhXac ? '✓ Chuẩn đo lường' : '✗ Sai số đo lường'}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Kết luận và Thao tác',
      key: 'action',
      width: 175,
      fixed: 'right',
      align: 'center',
      render: (_, r) => (
        <Space wrap>
          <Button
            size="small"
            icon={<PrinterOutlined />}
            onClick={() => handleOpenPrint(r)}
            style={{ color: '#0f4c81', borderColor: '#0f4c81' }}
          >
            Biên bản
          </Button>
          <Button
            size="small"
            icon={<FileSearchOutlined />}
            onClick={() => { setSelectedRecord(r); setIsDetailModalOpen(true); }}
          />
          {canDelete && (
            <Popconfirm
              title="Xóa hồ sơ đánh giá này?"
              onConfirm={() => handleDelete(r.id)}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  // Cột Bảng Đánh Giá Giá Trị Tài Sản
  const columnsGiaTri = [
    {
      title: 'Số phiếu',
      dataIndex: 'soPhieu',
      width: 140,
      render: (v) => <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{v}</Text>,
    },
    {
      title: 'Thiết bị và Khoa phòng',
      key: 'thietBi',
      width: 245,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tag color="cyan">{r.maDinhDanh}</Tag>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ marginTop: 2, display: 'block', maxWidth: 225 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <Tooltip title={r.tenKhoaPhong || 'Khoa Quản lý'}>
            <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', maxWidth: 225 }}>{r.tenKhoaPhong || 'Khoa Quản lý'}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Ngày đánh giá',
      dataIndex: 'ngayDanhGia',
      width: 120,
      render: (v) => dayjs(v).format('DD/MM/YYYY'),
    },
    {
      title: 'Giá trị sổ sách cũ',
      dataIndex: 'GiaTriTaiChinhCu',
      width: 150,
      align: 'right',
      render: (v, r) => <Text>{formatVND(r.giaTriTaiChinhCu)}</Text>,
    },
    {
      title: 'Giá trị đánh giá lại mới',
      dataIndex: 'GiaTriTaiChinhMoi',
      width: 160,
      align: 'right',
      render: (v, r) => <Text strong style={{ color: '#0f4c81', fontSize: 13 }}>{formatVND(r.giaTriTaiChinhMoi)}</Text>,
    },
    {
      title: 'Chênh lệch tài sản',
      key: 'chenhLech',
      width: 160,
      align: 'right',
      render: (_, r) => {
        const cl = r.chenhLechGiaTri || (r.giaTriTaiChinhMoi - r.giaTriTaiChinhCu);
        return (
          <Tag color={cl > 0 ? 'green' : cl < 0 ? 'red' : 'default'} style={{ fontWeight: 700, fontSize: 12 }}>
            {cl > 0 ? <><RiseOutlined /> +{formatVND(cl)}</> : cl < 0 ? <><FallOutlined /> {formatVND(cl)}</> : '0 đ'}
          </Tag>
        );
      },
    },
    {
      title: 'Quy tắc khấu hao',
      dataIndex: 'giuNguyenKhauHao',
      width: 170,
      render: (v) => (
        <Tooltip title="Cập nhật giá thị trường không tự động làm thay đổi số năm khấu hao đã thiết lập">
          <Tag color="blue" icon={<CheckCircleOutlined />}>
            Giữ nguyên chu kỳ KH
          </Tag>
        </Tooltip>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 170,
      fixed: 'right',
      align: 'center',
      render: (_, r) => (
        <Space wrap>
          <Button
            size="small"
            icon={<PrinterOutlined />}
            onClick={() => handleOpenPrint(r)}
            style={{ color: '#0f4c81', borderColor: '#0f4c81' }}
          >
            Biên bản
          </Button>
          <Button
            size="small"
            icon={<FileSearchOutlined />}
            onClick={() => { setSelectedRecord(r); setIsDetailModalOpen(true); }}
          />
          {canDelete && (
            <Popconfirm
              title="Xóa hồ sơ đánh giá này?"
              onConfirm={() => handleDelete(r.id)}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: 10 }}>
            <SlidersOutlined /> Đánh Giá Lại Trang Thiết Bị Y Tế
          </Title>
          <Text type="secondary">
            Tách biệt rõ ràng 2 nghiệp vụ: <strong>Đánh giá tình trạng kỹ thuật</strong> và <strong>Đánh giá lại giá trị tài sản</strong> (Không tự động thay đổi số năm khấu hao).
          </Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => { fetchData(); fetchThongKe(); }}>
            Làm mới
          </Button>
          <Button icon={<FileExcelOutlined />} onClick={handleExportExcel} style={{ backgroundColor: '#16a34a', color: '#fff', borderColor: '#16a34a' }}>
            Xuất Excel ({activeTab === 'kyThuat' ? 'Kỹ thuật' : 'Tài chính'})
          </Button>
          {canEvaluateTech && (
            <Button
              type="primary"
              icon={<ToolOutlined />}
              onClick={() => { formKyThuat.resetFields(); setIsModalKyThuatOpen(true); }}
              style={{ backgroundColor: '#0f4c81' }}
            >
              Đánh giá tình trạng kỹ thuật
            </Button>
          )}
          {canEvaluateFinance && (
            <Button
              type="primary"
              icon={<DollarOutlined />}
              onClick={() => { formGiaTri.resetFields(); setIsModalGiaTriOpen(true); }}
              style={{ backgroundColor: '#722ed1', borderColor: '#722ed1' }}
            >
              Đánh giá lại giá trị tài sản
            </Button>
          )}
        </Space>
      </div>

      {/* Banner lưu ý nghiệp vụ tách riêng biệt */}
      <Alert
        message="QUY TẮC NGHIỆP VỤ ĐÁNH GIÁ LẠI THEO CHUẨN BỘ Y TẾ VÀ BỘ TÀI CHÍNH"
        description={
          <div>
            1. <strong>Đánh giá tình trạng kỹ thuật:</strong> Xác định tỷ lệ chất lượng còn lại (%), phân cấp Cấp 1 đến Cấp 4, đo kiểm an toàn điện - bức xạ và kết luận điều kiện tiếp tục vận hành trên bệnh nhân.<br />
            2. <strong>Đánh giá lại giá trị tài sản:</strong> Xác định lại nguyên giá/giá trị thị trường hiện hành. <em>Hệ thống giữ nguyên số năm khấu hao đã thiết lập, không để việc cập nhật giá thị trường tự động làm đảo lộn kế hoạch trích khấu hao tài sản công.</em>
          </div>
        }
        type="info"
        showIcon
        style={{ borderRadius: 8 }}
      />

      {/* Thẻ Thống kê KPI */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #0f4c81' }}>
            <Statistic
              title="Tổng số hồ sơ đánh giá"
              value={thongKe.tongSoDanhGia || danhSach.length}
              valueStyle={{ color: '#0f4c81', fontWeight: 'bold' }}
              prefix={<AuditOutlined />}
              suffix="phiếu"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #52c41a' }}>
            <Statistic
              title="Đạt an toàn (Cấp 1 và 2)"
              value={(thongKe.thietBiCap1 || 0) + (thongKe.thietBiCap2 || 0)}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
              prefix={<CheckCircleOutlined />}
              suffix="thiết bị"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #faad14' }}>
            <Statistic
              title="Cần đại tu / Kém (Cấp 3 và 4)"
              value={(thongKe.thietBiCap3 || 0) + (thongKe.thietBiCap4 || 0)}
              valueStyle={{ color: '#faad14', fontWeight: 'bold' }}
              prefix={<ExclamationCircleOutlined />}
              suffix="thiết bị"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #722ed1' }}>
            <Statistic
              title="Số lượt đánh giá giá trị"
              value={thongKe.soDanhGiaGiaTri || danhSachGiaTri.length}
              valueStyle={{ color: '#722ed1', fontWeight: 'bold' }}
              prefix={<DollarOutlined />}
              suffix="hồ sơ"
            />
          </Card>
        </Col>
      </Row>

      {/* Main Tabs Card: Tách biệt rõ ràng 2 nghiệp vụ */}
      <Card
        bordered={false}
        style={{ borderRadius: 12, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={(k) => { setActiveTab(k); setSearchText(''); setFilterCap(undefined); }}
          items={[
            {
              key: 'kyThuat',
              label: (
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  <ToolOutlined style={{ marginRight: 6 }} />
                  1. Đánh giá tình trạng kỹ thuật ({danhSachKyThuat.length})
                </span>
              ),
              children: (
                <div>
                  {/* Toolbar Kỹ thuật */}
                  <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={12} md={8}>
                      <Input.Search
                        placeholder="Tìm mã thiết bị, tên thiết bị, số phiếu..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        allowClear
                      />
                    </Col>
                    <Col xs={24} sm={12} md={6}>
                      <Select
                        placeholder="Lọc theo Phân cấp chất lượng"
                        value={filterCap}
                        onChange={setFilterCap}
                        allowClear
                        style={{ width: '100%' }}
                      >
                        <Option value={1}>Cấp 1 (&gt; 80% - Rất tốt)</Option>
                        <Option value={2}>Cấp 2 (65% - 80% - Tốt)</Option>
                        <Option value={3}>Cấp 3 (50% - 65% - Cần đại tu)</Option>
                        <Option value={4}>Cấp 4 (&lt; 50% - Kém, không an toàn)</Option>
                      </Select>
                    </Col>
                  </Row>

                  <Table
                    columns={columnsKyThuat}
                    dataSource={danhSachKyThuat}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} phiếu kỹ thuật` }}
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              ),
            },
            {
              key: 'giaTri',
              label: (
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  <DollarOutlined style={{ marginRight: 6 }} />
                  2. Đánh giá lại giá trị tài sản ({danhSachGiaTri.length})
                </span>
              ),
              children: (
                <div>
                  {/* Toolbar Giá trị tài sản */}
                  <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={12} md={8}>
                      <Input.Search
                        placeholder="Tìm mã thiết bị, lý do đánh giá, số phiếu..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        allowClear
                      />
                    </Col>
                  </Row>

                  <Table
                    columns={columnsGiaTri}
                    dataSource={danhSachGiaTri}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 8, showTotal: (t) => `Tổng ${t} phiếu tài chính` }}
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* MODAL 1: Lập Phiếu Đánh Giá Tình Trạng Kỹ Thuật */}
      <Modal
        title={
          <Space>
            <ToolOutlined style={{ color: '#0f4c81' }} />
            <span>Lập Phiếu Đánh Giá Tình Trạng Kỹ Thuật Thiết Bị</span>
          </Space>
        }
        open={isModalKyThuatOpen}
        onCancel={() => { setIsModalKyThuatOpen(false); formKyThuat.resetFields(); }}
        footer={null}
        width={680}
        destroyOnClose
      >
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#0369a1', fontSize: 13 }}>
            Đo kiểm các thông số kỹ thuật, tỷ lệ % chất lượng và phân cấp an toàn.
          </Text>
          <Button size="small" type="dashed" onClick={handleFillSampleKT}>
            Nạp mẫu kiểm thử
          </Button>
        </div>

        <Form form={formKyThuat} layout="vertical" onFinish={handleSubmitKT}>
          <Form.Item label="Trang thiết bị y tế" name="thietBiId" rules={[{ required: true, message: 'Vui lòng chọn thiết bị' }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị y tế..."
              disableItem={(t) =>
                t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy'
              }
              formatLabel={(t) => {
                const isLocked = t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                  t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy';
                const khoa = t.tenKhoaPhong || t.tenKhoa || '';
                return `[${t.maDinhDanh}] ${t.tenThietBi}${khoa ? ` - ${khoa}` : ''}${isLocked ? ' [ĐÃ THU HỒI / THANH LÝ - KHÓA]' : ''}`;
              }}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Ngày đánh giá kỹ thuật" name="ngayDanhGia" initialValue={dayjs()} rules={[{ required: true }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Người chủ trì đánh giá" name="nguoiDanhGia" initialValue={user?.hoTen || ''} rules={[{ required: true, message: 'Vui lòng nhập người chủ trì' }]}>
                <Input placeholder="Họ tên kỹ sư..." />
              </Form.Item>
            </Col>
          </Row>

          {/* Tỷ lệ chất lượng và Phân cấp */}
          <Card size="small" style={{ background: '#fafafa', marginBottom: 16 }}>
            <Form.Item label={<Text strong>Tỷ lệ chất lượng thực tế còn lại (%)</Text>} name="tyLeChatLuong" initialValue={80} rules={[{ required: true }]}>
              <Slider
                marks={{ 0: '0%', 50: '50% (Cấp 3)', 65: '65% (Cấp 2)', 80: '80% (Cấp 1)', 100: '100%' }}
                max={100}
                onChange={(val) => {
                  const autoCap = val >= 80 ? 1 : val >= 65 ? 2 : val >= 50 ? 3 : 4;
                  formKyThuat.setFieldsValue({ phanCapChatLuong: autoCap });
                }}
              />
            </Form.Item>

            <Form.Item label="Phân cấp chất lượng kỹ thuật (tự tính theo %)" name="phanCapChatLuong" initialValue={1} rules={[{ required: true }]}>
              <Select disabled>
                <Option value={1}>Cấp 1 (Chất lượng rất tốt &gt; 80% - Vận hành an toàn tuyệt đối)</Option>
                <Option value={2}>Cấp 2 (Chất lượng tốt 65% - 80% - Hao mòn nhẹ, đang dùng tốt)</Option>
                <Option value={3}>Cấp 3 (Xuống cấp 50% - 65% - Cần đại tu, thay thế linh kiện)</Option>
                <Option value={4}>Cấp 4 (Kém &lt; 50% - Không đảm bảo an toàn, đề xuất ngừng dùng)</Option>
              </Select>
            </Form.Item>
          </Card>

          {/* Checklist tiêu chí an toàn */}
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Kiểm tra các tiêu chuẩn an toàn kỹ thuật y tế:</div>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={8}>
              <Form.Item name="datAnToanDien" valuePropName="checked" initialValue={true}>
                <Switch checkedChildren="Đạt an toàn điện" unCheckedChildren="Lỗi rò điện" defaultChecked />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="datDoChinhXac" valuePropName="checked" initialValue={true}>
                <Switch checkedChildren="Đạt độ chính xác" unCheckedChildren="Sai số đo lường" defaultChecked />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="datAnToanBucXa" valuePropName="checked" initialValue={true}>
                <Switch checkedChildren="Đạt an toàn bức xạ" unCheckedChildren="Lỗi bức xạ" defaultChecked />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Kết luận của hội đồng kỹ thuật" name="ketLuanKyThuat" rules={[{ required: true, message: 'Nhập kết luận kỹ thuật' }]}>
            <AutoComplete
              options={[
                { value: 'Thiết bị hoạt động ổn định, đạt tiêu chuẩn an toàn, đủ điều kiện tiếp tục sử dụng lâm sàng.' },
                { value: 'Thiết bị hao mòn nhẹ theo thời gian, cần bảo dưỡng và thay thế linh kiện tiêu hao định kỳ.' },
                { value: 'Thiết bị xuống cấp, cần đại tu hoặc hiệu chuẩn lại trước khi đưa vào sử dụng.' },
                { value: 'Thiết bị không đảm bảo an toàn kỹ thuật, đề xuất ngừng vận hành và thu hồi thanh lý.' },
              ]}
              filterOption={(input, option) =>
                (option?.value ?? '').toLowerCase().includes(input.toLowerCase())
              }
            >
              <TextArea rows={3} placeholder="Chọn mẫu kết luận hoặc nhập đánh giá chi tiết hiện trạng các khối chức năng..." />
            </AutoComplete>
          </Form.Item>

          <Form.Item label="Thành phần Hội đồng đánh giá" name="thanhPhanHoiDong" initialValue="ThS. Trần Quang Minh (Trưởng phòng VTTBYT), Kiều Đức Anh (Kỹ sư phụ trách), Đại diện Khoa lâm sàng">
            <Input placeholder="Ghi rõ họ tên và chức danh các thành viên hội đồng..." />
          </Form.Item>

          <Form.Item label="Ghi chú và Khuyến nghị kỹ thuật" name="ghiChu">
            <Input placeholder="Kế hoạch bảo dưỡng định kỳ tiếp theo hoặc danh mục phụ tùng cần dự phòng..." />
          </Form.Item>

          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsModalKyThuatOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#0f4c81' }}>
                Lưu phiếu đánh giá kỹ thuật
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* MODAL 2: Lập Phiếu Đánh Giá Lại Giá Trị Tài Sản */}
      <Modal
        title={
          <Space>
            <DollarOutlined style={{ color: '#722ed1' }} />
            <span>Lập Phiếu Đánh Giá Lại Giá Trị Tài Sản Cố Định</span>
          </Space>
        }
        open={isModalGiaTriOpen}
        onCancel={() => { setIsModalGiaTriOpen(false); formGiaTri.resetFields(); }}
        footer={null}
        width={680}
        destroyOnClose
      >
        <div style={{ background: '#f9f0ff', border: '1px solid #d3adf7', borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#531dab', fontSize: 13 }}>
            Đánh giá lại giá trị sổ sách và thẩm định giá thị trường tài sản.
          </Text>
          <Button size="small" type="dashed" onClick={handleFillSampleTC}>
            Nạp mẫu kiểm thử
          </Button>
        </div>

        <Form form={formGiaTri} layout="vertical" onFinish={handleSubmitTC}>
          <Form.Item label="Trang thiết bị y tế cần đánh giá lại giá trị" name="thietBiId" rules={[{ required: true, message: 'Vui lòng chọn thiết bị' }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị..."
              onSelectDevice={async (dev) => {
                if (!dev) {
                  setBookValueLocked(false);
                  return;
                }
                try {
                  const res = await apiClient.get('/ThongTinKhauHao', {
                    params: { search: dev.maDinhDanh, pageSize: 5 },
                  });
                  const list = res.data?.data?.items || [];
                  const match = list.find((k) => k.thietBiId === dev.id);
                  if (match) {
                    const bookValue = match.giaTriConLai ?? match.nguyenGia;
                    if (typeof bookValue === 'number') {
                      formGiaTri.setFieldsValue({ giaTriTaiChinhCu: bookValue });
                      setBookValueLocked(true);
                      return;
                    }
                  }
                } catch {}
                setBookValueLocked(false);
                formGiaTri.setFieldsValue({ giaTriTaiChinhCu: undefined });
              }}
              formatLabel={(t) => {
                const khoa = t.tenKhoaPhong || t.tenKhoa || '';
                return `[${t.maDinhDanh}] ${t.tenThietBi}${khoa ? ` - ${khoa}` : ''}`;
              }}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Ngày đánh giá lại" name="ngayDanhGia" initialValue={dayjs()} rules={[{ required: true }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Người lập biểu / Thẩm định" name="nguoiDanhGia" initialValue={user?.hoTen || ''} rules={[{ required: true, message: 'Vui lòng nhập người thẩm định' }]}>
                <Input placeholder="Họ tên cán bộ thẩm định..." />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={bookValueLocked ? 'Giá trị cũ trên sổ sách (Khóa theo KH)' : 'Giá trị tài chính cũ trên sổ sách (VNĐ)'}
                name="giaTriTaiChinhCu"
                rules={[{ required: true, message: 'Nhập giá trị sổ sách cũ' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  disabled={bookValueLocked}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v.replace(/,/g, '')}
                  placeholder="VD: 1,000,000,000"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Giá trị đánh giá lại mới (VNĐ)" name="giaTriTaiChinhMoi" rules={[{ required: true, message: 'Nhập giá trị đánh giá mới' }]}>
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v.replace(/,/g, '')}
                  placeholder="VD: 850,000,000"
                />
              </Form.Item>
            </Col>
          </Row>
          {typeof watchedOldVal === 'number' && typeof watchedNewVal === 'number' && (
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '8px 12px', marginBottom: 14, fontSize: 12.5 }}>
              Chênh lệch đánh giá lại:{' '}
              <strong style={{ color: watchedNewVal - watchedOldVal >= 0 ? '#16a34a' : '#dc2626' }}>
                {watchedNewVal - watchedOldVal >= 0 ? '+' : ''}
                {(watchedNewVal - watchedOldVal).toLocaleString('vi-VN')} VNĐ
              </strong>
            </div>
          )}

          <Form.Item label="Lý do đánh giá lại giá trị tài sản" name="lyDoDanhGia" rules={[{ required: true, message: 'Nhập lý do đánh giá lại' }]}>
            <Select>
              <Option value="Kiểm kê định kỳ đánh giá lại giá trị tài sản theo giá thị trường">
                Kiểm kê định kỳ theo giá thị trường
              </Option>
              <Option value="Tái định giá sau khi đầu tư nâng cấp, thay thế cụm linh kiện chính hãng">
                Tái định giá sau khi nâng cấp linh kiện lớn
              </Option>
              <Option value="Xác định giá trị tài sản phục vụ mua bảo hiểm rủi ro y tế">
                Xác định giá trị phục vụ bảo hiểm
              </Option>
              <Option value="Định giá phục vụ dự án liên doanh liên kết / xã hội hóa y tế">
                Phục vụ liên doanh liên kết xã hội hóa
              </Option>
            </Select>
          </Form.Item>

          {/* QUY TẮC KHẤU HAO QUAN TRỌNG */}
          <Card size="small" style={{ background: '#e6f7ff', border: '1px solid #91caff', marginBottom: 16 }}>
            <Form.Item
              name="giuNguyenKhauHao"
              valuePropName="checked"
              initialValue={true}
              style={{ marginBottom: 4 }}
            >
              <Switch checkedChildren="Giữ nguyên thời gian trích khấu hao" unCheckedChildren="Tự động tính lại năm KH" defaultChecked />
            </Form.Item>
            <Text type="secondary" style={{ fontSize: 12 }}>
              <InfoCircleOutlined style={{ marginRight: 4, color: '#1677ff' }} />
              <strong>Khuyến nghị chuẩn mực kế toán:</strong> Cập nhật giá thị trường chỉ ghi nhận chênh lệch nguồn vốn, <em>không tự động làm thay đổi số năm trích khấu hao ban đầu</em> theo danh mục của Bộ Tài chính.
            </Text>
          </Card>

          <Form.Item label="Hội đồng Thẩm định giá tài sản" name="thanhPhanHoiDong" initialValue="PGS.TS. Lê Đình Hoàng (Chủ tịch Hội đồng/Giám đốc), CN. Phạm Thanh Thảo (Kế toán trưởng), ThS. Trần Quang Minh (Trưởng phòng VTTBYT)">
            <Input placeholder="Ghi rõ thành phần hội đồng thẩm định..." />
          </Form.Item>

          <Form.Item label="Ghi chú và Phương án hạch toán chênh lệch" name="ghiChu">
            <TextArea rows={2} placeholder="Hạch toán chênh lệch tăng/giảm vào Quỹ phát triển hoạt động sự nghiệp..." />
          </Form.Item>

          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsModalGiaTriOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#722ed1', borderColor: '#722ed1' }}>
                Lưu kết quả đánh giá giá trị
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* MODAL 3: In / Xuất PDF Biên Bản A4 */}
      <Modal
        title={
          <Space>
            <PrinterOutlined style={{ color: '#0f4c81' }} />
            <span>Biên Bản Đánh Giá Lại Trang Thiết Bị Y Tế</span>
          </Space>
        }
        open={isPrintModalOpen}
        onCancel={() => { setIsPrintModalOpen(false); setSelectedRecord(null); }}
        width={850}
        footer={[
          <Button key="close" onClick={() => setIsPrintModalOpen(false)}>Đóng</Button>,
          <Button
            key="pdf"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdf}
            style={{ backgroundColor: '#dc2626', color: '#fff', borderColor: '#dc2626' }}
          >
            Xuất PDF
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handleExecutePrint}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In Biên Bản
          </Button>,
        ]}
      >
        {selectedRecord && (
          <div
            id="print-danh-gia-lai-area"
            style={{
              padding: '24px 30px',
              fontFamily: '"Times New Roman", Times, serif',
              color: '#000',
              lineHeight: 1.5,
              background: '#fff',
            }}
          >
            {/* Header Quốc hiệu */}
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={10} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  BỆNH VIỆN ĐA KHOA MEDIASSET
                </div>
                <div style={{ fontSize: '12px', fontWeight: 'bold' }}>
                  {selectedRecord.loaiDanhGia === 0 ? 'HỘI ĐỒNG ĐÁNH GIÁ KỸ THUẬT' : 'HỘI ĐỒNG THẨM ĐỊNH GIÁ TÀI SẢN'}
                </div>
                <div style={{ fontSize: '11px', marginTop: 4 }}>
                  Số: {selectedRecord.soPhieu || 'DGL-2026/01'}
                </div>
              </Col>
              <Col span={14} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </div>
                <div style={{ fontSize: '12px', fontWeight: 'bold' }}>
                  Độc lập - Tự do - Hạnh phúc
                </div>
                <div style={{ fontSize: '11px', fontStyle: 'italic', marginTop: 4 }}>
                  Hà Nội, ngày {dayjs().format('DD')} tháng {dayjs().format('MM')} năm {dayjs().format('YYYY')}
                </div>
              </Col>
            </Row>

            <Divider style={{ margin: '10px 0', borderColor: '#333' }} />

            <div style={{ textAlign: 'center', margin: '16px 0 14px' }}>
              <div style={{ fontSize: '18px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                {selectedRecord.loaiDanhGia === 0
                  ? 'BIÊN BẢN ĐÁNH GIÁ TÌNH TRẠNG KỸ THUẬT TRANG THIẾT BỊ Y TẾ'
                  : 'BIÊN BẢN HỌP HỘI ĐỒNG ĐÁNH GIÁ LẠI GIÁ TRỊ TÀI SẢN CỐ ĐỊNH'}
              </div>
              <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
                {selectedRecord.loaiDanhGia === 0
                  ? '(Biên bản đánh giá hiện trạng kỹ thuật trang thiết bị y tế)'
                  : '(Biên bản đánh giá lại giá trị tài sản cố định)'}
              </div>
            </div>

            {/* Thông tin thiết bị */}
            <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>I. THÔNG TIN THIẾT BỊ ĐÁNH GIÁ:</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', marginBottom: 16 }}>
              <tbody>
                <tr>
                  <td style={{ border: '1px solid #333', padding: '6px 10px', width: '35%', background: '#fafafa', fontWeight: 'bold' }}>Tên thiết bị y tế:</td>
                  <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold' }}>{selectedRecord.tenThietBi}</td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Mã định danh quản lý:</td>
                  <td style={{ border: '1px solid #333', padding: '6px 10px', fontFamily: 'monospace', fontWeight: 'bold' }}>{selectedRecord.maDinhDanh}</td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Khoa / Phòng sử dụng:</td>
                  <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{selectedRecord.tenKhoaPhong || 'Khoa Lâm sàng'}</td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Ngày thực hiện đánh giá:</td>
                  <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{dayjs(selectedRecord.ngayDanhGia).format('DD/MM/YYYY')}</td>
                </tr>
              </tbody>
            </table>

            {/* Nội dung kết quả đánh giá */}
            <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>
              {selectedRecord.loaiDanhGia === 0 ? 'II. KẾT QUẢ ĐÁNH GIÁ TÌNH TRẠNG KỸ THUẬT:' : 'II. KẾT QUẢ ĐÁNH GIÁ LẠI GIÁ TRỊ TÀI SẢN:'}
            </div>

            {selectedRecord.loaiDanhGia === 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', marginBottom: 16 }}>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', width: '35%', background: '#fafafa', fontWeight: 'bold' }}>Tỷ lệ chất lượng còn lại:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold', color: '#0f4c81' }}>{selectedRecord.tyLeChatLuong}% chất lượng thực tế</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Phân cấp chất lượng:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold' }}>{selectedRecord.phanCapChatLuongText || `Cấp ${selectedRecord.phanCapChatLuong}`}</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Tiêu chuẩn an toàn điện:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{selectedRecord.datAnToanDien ? '✓ Đạt chuẩn cách điện và tiếp đất an toàn' : '⛔ Không đạt'}</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Độ chính xác đo lường:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{selectedRecord.datDoChinhXac ? '✓ Sai số nằm trong giới hạn cho phép' : '⛔ Sai số vượt ngưỡng'}</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Kết luận kỹ thuật:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', fontStyle: 'italic' }}>{selectedRecord.ketLuanKyThuat}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', marginBottom: 16 }}>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', width: '35%', background: '#fafafa', fontWeight: 'bold' }}>Giá trị trên sổ sách cũ:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{formatVND(selectedRecord.giaTriTaiChinhCu)}</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Giá trị đánh giá lại mới:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold', color: '#0f4c81' }}>{formatVND(selectedRecord.giaTriTaiChinhMoi)}</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Chênh lệch giá trị:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold' }}>{formatVND(selectedRecord.chenhLechGiaTri)}</td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Chính sách khấu hao:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold', color: '#15803d' }}>
                      {selectedRecord.giuNguyenKhauHao ? '✓ GIỮ NGUYÊN SỐ NĂM TRÍCH KHẤU HAO (Theo quy chuẩn kế toán)' : 'Điều chỉnh chu kỳ khấu hao'}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Lý do đánh giá:</td>
                    <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{selectedRecord.lyDoDanhGia}</td>
                  </tr>
                </tbody>
              </table>
            )}

            {/* III. Thành phần hội đồng và Chữ ký */}
            <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>III. THÀNH PHẦN HỘI ĐỒNG ĐÁNH GIÁ:</div>
            <div style={{ fontSize: '12.5px', marginBottom: 20 }}>
              {selectedRecord.thanhPhanHoiDong || 'ThS. Trần Quang Minh (Trưởng phòng VTTBYT), CN. Phạm Thanh Thảo (Kế toán trưởng), Đại diện Khoa lâm sàng'}
            </div>

            {selectedRecord.loaiDanhGia === 0 ? (
              <Row gutter={16} style={{ marginTop: 30, textAlign: 'center' }}>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>ĐẠI DIỆN KHOA PHÒNG</div>
                  <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                  <div style={{ height: 60 }} />
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>Đại diện Khoa</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>KỸ SƯ CHỦ TRÌ ĐÁNH GIÁ</div>
                  <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                  <div style={{ height: 60 }} />
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>{selectedRecord.nguoiDanhGia || 'Kiều Đức Anh'}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>TRƯỞNG PHÒNG VTTBYT</div>
                  <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, xác nhận)</div>
                  <div style={{ height: 60 }} />
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>ThS. Trần Quang Minh</div>
                </Col>
              </Row>
            ) : (
              <Row gutter={16} style={{ marginTop: 30, textAlign: 'center' }}>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>TRƯỞNG PHÒNG VTTBYT</div>
                  <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                  <div style={{ height: 60 }} />
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>ThS. Trần Quang Minh</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>KẾ TOÁN TRƯỞNG</div>
                  <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                  <div style={{ height: 60 }} />
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>CN. Phạm Thanh Thảo</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>GIÁM ĐỐC BỆNH VIỆN</div>
                  <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, đóng dấu)</div>
                  <div style={{ height: 60 }} />
                  <div style={{ fontWeight: 'bold', fontSize: '12px' }}>PGS.TS. Lê Đình Hoàng</div>
                </Col>
              </Row>
            )}
          </div>
        )}
      </Modal>

      {/* MODAL 4: Xem Chi Tiết */}
      <Modal
        title={
          <Space>
            <FileSearchOutlined style={{ color: '#0f4c81' }} />
            <span>Chi Tiết Hồ Sơ Đánh Giá Lại</span>
          </Space>
        }
        open={isDetailModalOpen}
        onCancel={() => { setIsDetailModalOpen(false); setSelectedRecord(null); }}
        footer={[
          <Button key="close" onClick={() => setIsDetailModalOpen(false)}>Đóng</Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={() => { setIsDetailModalOpen(false); setIsPrintModalOpen(true); }}
            style={{ backgroundColor: '#0f4c81' }}
          >
            In Biên Bản
          </Button>,
        ]}
        width={650}
      >
        {selectedRecord && (
          <Descriptions column={1} bordered size="small" style={{ marginTop: 12 }}>
            <Descriptions.Item label="Số phiếu đánh giá">
              <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{selectedRecord.soPhieu}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Loại đánh giá">
              <Tag color={selectedRecord.loaiDanhGia === 0 ? 'blue' : 'purple'}>
                {selectedRecord.loaiDanhGiaText}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Thiết bị y tế">
              [{selectedRecord.maDinhDanh}] {selectedRecord.tenThietBi}
            </Descriptions.Item>
            <Descriptions.Item label="Khoa phòng">
              {selectedRecord.tenKhoaPhong}
            </Descriptions.Item>
            <Descriptions.Item label="Ngày thực hiện">
              {dayjs(selectedRecord.ngayDanhGia).format('DD/MM/YYYY')}
            </Descriptions.Item>
            {selectedRecord.loaiDanhGia === 0 ? (
              <>
                <Descriptions.Item label="Tỷ lệ chất lượng">
                  {selectedRecord.tyLeChatLuong}% - {selectedRecord.phanCapChatLuongText}
                </Descriptions.Item>
                <Descriptions.Item label="Kết luận kỹ thuật">
                  {selectedRecord.ketLuanKyThuat}
                </Descriptions.Item>
              </>
            ) : (
              <>
                <Descriptions.Item label="Giá trị cũ / mới">
                  {formatVND(selectedRecord.giaTriTaiChinhCu)} → <strong>{formatVND(selectedRecord.giaTriTaiChinhMoi)}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Chênh lệch giá trị">
                  {formatVND(selectedRecord.chenhLechGiaTri)}
                </Descriptions.Item>
                <Descriptions.Item label="Chính sách khấu hao">
                  {selectedRecord.giuNguyenKhauHao ? 'Giữ nguyên số năm khấu hao ban đầu' : 'Điều chỉnh khấu hao'}
                </Descriptions.Item>
                <Descriptions.Item label="Lý do đánh giá lại">
                  {selectedRecord.lyDoDanhGia}
                </Descriptions.Item>
              </>
            )}
            <Descriptions.Item label="Hội đồng đánh giá">
              {selectedRecord.thanhPhanHoiDong}
            </Descriptions.Item>
            <Descriptions.Item label="Ghi chú">
              {selectedRecord.ghiChu || 'Không có ghi chú'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
