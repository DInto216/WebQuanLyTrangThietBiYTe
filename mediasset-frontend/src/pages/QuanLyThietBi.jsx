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
  Popconfirm,
  Descriptions,
  Divider,
  Alert,
  Tabs,
  Timeline,
  Empty,
  Switch,
  InputNumber,
} from 'antd';
import {
  QrcodeOutlined,
  SearchOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  MedicineBoxOutlined,
  CheckCircleOutlined,
  PlayCircleOutlined,
  ToolOutlined,
  WarningOutlined,
  DownloadOutlined,
  CopyOutlined,
  StopOutlined,
  SafetyCertificateOutlined,
  HistoryOutlined,
  ClockCircleOutlined,
  FileDoneOutlined,
  SwapOutlined,
  FileExcelOutlined,
  PaperClipOutlined,
  InfoCircleOutlined,
  LockOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { HoSoDinhKemManager } from '../components/HoSoDinhKemManager';
import { printHtmlElement } from '../utils/pdfExport';
import { hasPermission, notifyPermissionDenied } from '../utils/permissionRules.jsx';

const { Title, Text } = Typography;
const { Option } = Select;

// Ánh xạ trạng thái thiết bị sang hiển thị UI
const TRANG_THAI_MAP = {
  0: { label: 'Sẵn sàng sử dụng', color: 'success', key: 'SanSangSuDung' },
  1: { label: 'Đang sử dụng', color: 'processing', key: 'DangSuDung' },
  2: { label: 'Đang bảo trì', color: 'warning', key: 'DangBaoTri' },
  3: { label: 'Đang sửa chữa', color: 'error', key: 'DangSuaChua' },
  4: { label: 'Chờ thu hồi', color: 'magenta', key: 'ChoThuHoi' },
  5: { label: 'Chờ thanh lý', color: 'purple', key: 'ChoThanhLy' },
  6: { label: 'Đã thanh lý', color: 'default', key: 'DaThanhLy' },
};

// Ánh xạ phân loại mức độ rủi ro theo Nghị định 98/2021/NĐ-CP
const MUC_DO_RUI_RO_MAP = {
  0: { label: 'Loại A (Rủi ro thấp)', shortLabel: 'Loại A', color: 'success', key: 'LoaiA', desc: 'Băng ca, giường cơ, nhiệt kế, đèn khám...' },
  1: { label: 'Loại B (Rủi ro TB thấp)', shortLabel: 'Loại B', color: 'blue', key: 'LoaiB', desc: 'Máy hút dịch, máy đo SpO2, máy siêu âm...' },
  2: { label: 'Loại C (Rủi ro TB cao)', shortLabel: 'Loại C', color: 'orange', key: 'LoaiC', desc: 'Máy X-quang, dao mổ điện, Patient Monitor...' },
  3: { label: 'Loại D (Rủi ro cao)', shortLabel: 'Loại D', color: 'error', key: 'LoaiD', desc: 'Máy thở xâm nhập ICU, máy sốc tim, máy gây mê...' },
};

const QuanLyThietBi = () => {
  const { user, setIsLoginModalOpen } = useAuth();
  const canCreateOrEdit = user?.role === 'Admin' || user?.role === 'KySuThietBi';
  const canDelete = user?.role === 'Admin';
  const isMedicalStaff = user?.role === 'NhanVienYTe';

  // Trạng thái dữ liệu
  const [loading, setLoading] = useState(false);
  const [devices, setDevices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState({
    tongSoThietBi: 0,
    sanSangSuDung: 0,
    dangSuDung: 0,
    dangBaoTri: 0,
    dangSuaChua: 0,
  });

  // Bộ lọc và tìm kiếm
  const [searchText, setSearchText] = useState('');
  const [selectedDept, setSelectedDept] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  // Modal Thêm / Sửa
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [form] = Form.useForm();

  // Modal Chi tiết
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [deviceHistory, setDeviceHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Modal QR Code
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [qrCodeBase64, setQrCodeBase64] = useState('');
  const [qrDevice, setQrDevice] = useState(null);
  const [loadingQR, setLoadingQR] = useState(false);

  // 1. Tải danh sách Khoa / Phòng
  const fetchDepartments = useCallback(async () => {
    try {
      const res = await apiClient.get('/KhoaPhong');
      if (res.data && res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.warn('Không thể tải danh mục khoa phòng từ backend:', err);
    }
  }, []);

  // 2. Tải thống kê
  const fetchStats = useCallback(async () => {
    try {
      const res = await apiClient.get('/ThietBi/thong-ke');
      if (res.data && res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.warn('Không thể tải thống kê thiết bị:', err);
    }
  }, []);

  // 3. Tải danh sách thiết bị
  const fetchDevices = useCallback(
    async (page = 1, pageSize = 10) => {
      setLoading(true);
      try {
        const params = {
          page,
          pageSize,
        };
        if (searchText.trim()) params.keyword = searchText.trim();
        if (selectedDept) params.khoaPhongId = selectedDept;
        if (selectedStatus !== null && selectedStatus !== undefined) params.trangThai = selectedStatus;
        if (selectedRisk !== null && selectedRisk !== undefined) params.mucDoRuiRo = selectedRisk;

        const res = await apiClient.get('/ThietBi', { params });
        if (res.data && res.data.success) {
          const { items, totalCount, page: curPage, pageSize: pSize } = res.data.data;
          setDevices(items);
          setPagination({
            current: curPage,
            pageSize: pSize,
            total: totalCount,
          });
        }
      } catch (err) {
        console.error('Lỗi khi tải danh sách thiết bị:', err);
        message.error('Không thể kết nối tới máy chủ hệ thống. Vui lòng kiểm tra lại kết nối.');
      } finally {
        setLoading(false);
      }
    },
    [searchText, selectedDept, selectedStatus, selectedRisk]
  );

  // Nạp dữ liệu ban đầu
  useEffect(() => {
    fetchDepartments();
    fetchStats();
    fetchDevices(1, pagination.pageSize);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Xử lý tìm kiếm và lọc
  const handleFilterSubmit = () => {
    fetchDevices(1, pagination.pageSize);
  };

  const handleResetFilter = () => {
    setSearchText('');
    setSelectedDept(null);
    setSelectedStatus(null);
    setSelectedRisk(null);
    setTimeout(() => {
      apiClient
        .get('/ThietBi', { params: { page: 1, pageSize: pagination.pageSize } })
        .then((res) => {
          if (res.data?.success) {
            setDevices(res.data.data.items);
            setPagination({
              current: 1,
              pageSize: res.data.data.pageSize,
              total: res.data.data.totalCount,
            });
          }
        });
    }, 50);
  };

  // Mở modal thêm mới với kiểm tra phân quyền
  const handleOpenCreateModal = () => {
    if (!hasPermission(user?.role, 'thietbi.create')) {
      notifyPermissionDenied(user, 'thietbi.create', () => setIsLoginModalOpen(true));
      return;
    }
    setEditingDevice(null);
    form.resetFields();
    form.setFieldsValue({
      trangThai: 0,
      mucDoRuiRo: 1,
      ngayMua: dayjs(),
      ngayLapDat: dayjs(),
      khoaPhongId: departments.length > 0 ? departments[0].id : undefined,
      canKiemDinh: false,
      canHieuChuan: false,
      chuKyKiemDinhThang: 12,
      chuKyHieuChuanThang: 12,
      quyChuanKiemDinh: '',
    });
    setIsFormModalOpen(true);
  };

  // Mở modal chỉnh sửa với kiểm tra phân quyền
  const handleOpenEditModal = (record) => {
    if (!hasPermission(user?.role, 'thietbi.edit')) {
      notifyPermissionDenied(user, 'thietbi.edit', () => setIsLoginModalOpen(true));
      return;
    }
    setEditingDevice(record);
    form.resetFields();
    form.setFieldsValue({
      maDinhDanh: record.maDinhDanh,
      tenThietBi: record.tenThietBi,
      soSerial: record.soSerial,
      model: record.model,
      hangSanXuat: record.hangSanXuat,
      khoaPhongId: record.khoaPhongId,
      trangThai: record.trangThai,
      mucDoRuiRo: record.mucDoRuiRo ?? 1,
      ngayMua: record.ngayMua ? dayjs(record.ngayMua) : dayjs(),
      ngayLapDat: record.ngayLapDat ? dayjs(record.ngayLapDat) : dayjs(),
      hoSoDinhKem: record.hoSoDinhKem,
      canKiemDinh: record.canKiemDinh || false,
      canHieuChuan: record.canHieuChuan || false,
      chuKyKiemDinhThang: record.chuKyKiemDinhThang || 12,
      chuKyHieuChuanThang: record.chuKyHieuChuanThang || 12,
      quyChuanKiemDinh: record.quyChuanKiemDinh || '',
    });
    setIsFormModalOpen(true);
  };

  // Lưu thiết bị (Tạo mới hoặc Cập nhật)
  const handleSaveDevice = async () => {
    try {
      const values = await form.validateFields();
      setFormSubmitting(true);

      const payload = {
        tenThietBi: values.tenThietBi,
        soSerial: values.soSerial,
        model: values.model,
        hangSanXuat: values.hangSanXuat,
        khoaPhongId: values.khoaPhongId,
        trangThai: values.trangThai,
        mucDoRuiRo: values.mucDoRuiRo ?? 1,
        ngayMua: values.ngayMua.toISOString(),
        ngayLapDat: values.ngayLapDat.toISOString(),
        hoSoDinhKem: values.hoSoDinhKem || '',
        canKiemDinh: !!values.canKiemDinh,
        canHieuChuan: !!values.canHieuChuan,
        chuKyKiemDinhThang: values.chuKyKiemDinhThang || 12,
        chuKyHieuChuanThang: values.chuKyHieuChuanThang || 12,
        quyChuanKiemDinh: values.quyChuanKiemDinh || '',
      };

      if (editingDevice) {
        // Cập nhật
        const res = await apiClient.put(`/ThietBi/${editingDevice.id}`, payload);
        if (res.data && res.data.success) {
          message.success('Cập nhật thiết bị thành công!');
          setIsFormModalOpen(false);
          fetchDevices(pagination.current, pagination.pageSize);
          fetchStats();
        } else {
          message.error(res.data?.message || 'Cập nhật thất bại');
        }
      } else {
        // Tạo mới
        payload.maDinhDanh = values.maDinhDanh || '';
        const res = await apiClient.post('/ThietBi', payload);
        if (res.data && res.data.success) {
          message.success('Nhập kho thiết bị mới thành công!');
          setIsFormModalOpen(false);
          fetchDevices(1, pagination.pageSize);
          fetchStats();
        } else {
          message.error(res.data?.message || 'Nhập kho thất bại');
        }
      }
    } catch (err) {
      if (err.response?.data?.message) {
        message.error(err.response.data.message);
      } else if (!err.errorFields) {
        message.error('Đã xảy ra lỗi khi lưu thông tin thiết bị.');
      }
    } finally {
      setFormSubmitting(false);
    }
  };

  // Xóa thiết bị với kiểm tra phân quyền
  const handleDeleteDevice = async (id) => {
    if (!hasPermission(user?.role, 'thietbi.delete')) {
      notifyPermissionDenied(user, 'thietbi.delete', () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const res = await apiClient.delete(`/ThietBi/${id}`);
      if (res.data && res.data.success) {
        message.success(res.data.message || 'Xóa thiết bị thành công');
        fetchDevices(pagination.current, pagination.pageSize);
        fetchStats();
      } else {
        message.error(res.data?.message || 'Xóa thiết bị thất bại');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa thiết bị.');
    }
  };

  // Mở modal xem chi tiết và tải toàn diện dòng thời gian vòng đời thiết bị (Lifecycle History Timeline)
  const handleOpenDetailModal = async (record) => {
    setSelectedDevice(record);
    setIsDetailModalOpen(true);
    setLoadingHistory(true);
    setDeviceHistory([]);

    try {
      // 1. Tải thông tin chi tiết thiết bị
      const res = await apiClient.get(`/ThietBi/${record.id}`);
      if (res.data && res.data.success) {
        setSelectedDevice(res.data.data);
      }
    } catch (err) {
      console.warn('Không thể nạp chi tiết thiết bị:', err);
    }

    // 2. Tải song song tất cả các dữ kiện lịch sử liên quan đến thiết bị này
    try {
      const [baoTriRes, kiemDinhRes, baoHongRes, dieuChuyenRes, banGiaoRes, thanhLyRes] = await Promise.allSettled([
        apiClient.get('/BaoTriKiemDinh/bao-tri', { params: { keyword: record.maDinhDanh } }),
        apiClient.get('/BaoTriKiemDinh/kiem-dinh', { params: { keyword: record.maDinhDanh } }),
        apiClient.get('/BaoTriKiemDinh/bao-hong', { params: { keyword: record.maDinhDanh } }),
        apiClient.get('/LuanChuyen/dieu-chuyen', { params: { thietBiId: record.id } }),
        apiClient.get('/LuanChuyen/ban-giao', { params: { thietBiId: record.id } }),
        apiClient.get('/ThanhLy', { params: { search: record.maDinhDanh, pageSize: 50 } }),
      ]);

      const timelineEvents = [];

      // Dữ kiện 1: Tiếp nhận và nghiệm thu ban đầu
      if (record.ngayLapDat || record.ngayMua) {
        timelineEvents.push({
          id: `init-${record.id}`,
          date: record.ngayLapDat || record.ngayMua,
          title: 'Tiếp nhận và Bàn giao đưa vào vận hành ban đầu',
          tag: 'Khởi tạo',
          tagColor: 'green',
          color: '#10b981',
          icon: <CheckCircleOutlined style={{ fontSize: '15px', color: '#10b981' }} />,
          description: `Bàn giao chính thức cho ${record.tenKhoaPhong || 'Khoa phòng lâm sàng'}. Model: ${record.model}, Hãng: ${record.hangSanXuat}, Số serial: ${record.soSerial}.`,
        });
      }

      // Dữ kiện 2: Lịch bảo trì kỹ thuật
      if (baoTriRes.status === 'fulfilled' && baoTriRes.value.data?.data) {
        const list = baoTriRes.value.data.data.filter(
          (b) => b.thietBiId === record.id || b.maDinhDanh === record.maDinhDanh
        );
        list.forEach((b) => {
          timelineEvents.push({
            id: `bt-${b.id}`,
            date: b.ngayBaoTriDuKien,
            title: `Bảo dưỡng kỹ thuật định kỳ: ${b.trangThaiText || 'Theo kế hoạch'}`,
            tag: 'Bảo trì',
            tagColor: b.trangThai === 2 ? 'green' : 'blue',
            color: b.trangThai === 2 ? '#10b981' : '#0284c7',
            icon: <ToolOutlined style={{ fontSize: '15px', color: b.trangThai === 2 ? '#10b981' : '#0284c7' }} />,
            description: `Kỹ sư phụ trách: ${b.nguoiThucHien || 'Đội kỹ thuật y sinh'}. ${b.ghiChu ? `Nội dung: ${b.ghiChu}` : ''}`,
          });
        });
      }

      // Dữ kiện 3: Biên bản kiểm định / hiệu chuẩn an toàn
      if (kiemDinhRes.status === 'fulfilled' && kiemDinhRes.value.data?.data) {
        const list = kiemDinhRes.value.data.data.filter(
          (k) => k.thietBiId === record.id || k.maDinhDanh === record.maDinhDanh
        );
        list.forEach((k) => {
          const isDat = k.ketQua === 0 || k.ketQuaText?.includes('Đạt');
          timelineEvents.push({
            id: `kd-${k.id}`,
            date: k.ngayKiemDinh,
            title: `Kiểm định an toàn y tế: ${k.ketQuaText || (isDat ? 'Đạt chuẩn' : 'Không đạt')}`,
            tag: isDat ? 'Đạt chuẩn' : 'Cảnh báo KĐ',
            tagColor: isDat ? 'green' : 'red',
            color: isDat ? '#10b981' : '#ef4444',
            icon: <SafetyCertificateOutlined style={{ fontSize: '15px', color: isDat ? '#10b981' : '#ef4444' }} />,
            description: `Đơn vị kiểm định: ${k.donViKiemDinh}. Hạn kiểm định kế tiếp: ${dayjs(k.ngayHetHan).format('DD/MM/YYYY')}.`,
          });
        });
      }

      // Dữ kiện 4: Phiếu báo hỏng và nghiệm thu sự cố
      if (baoHongRes.status === 'fulfilled' && baoHongRes.value.data?.data) {
        const list = baoHongRes.value.data.data.filter(
          (p) => p.thietBiId === record.id || p.maDinhDanh === record.maDinhDanh
        );
        list.forEach((p) => {
          timelineEvents.push({
            id: `bh-${p.id}`,
            date: p.ngayBao,
            title: `Sự cố kỹ thuật lâm sàng [Ưu tiên: ${p.mucDoUuTienText || 'Trung bình'}]`,
            tag: p.daXuLy ? 'Đã khắc phục' : 'Đang xử lý',
            tagColor: p.daXuLy ? 'purple' : 'red',
            color: p.daXuLy ? '#8b5cf6' : '#ef4444',
            icon: <WarningOutlined style={{ fontSize: '15px', color: p.daXuLy ? '#8b5cf6' : '#ef4444' }} />,
            description: (
              <div>
                <div>Cán bộ báo hỏng: <strong>{p.nguoiBao}</strong>. Triệu chứng: <em>"{p.moTaLoi}"</em></div>
                {p.daXuLy && (
                  <div style={{ marginTop: '4px', color: '#166534', background: '#dcfce7', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>
                    ✓ Nghiệm thu bởi: <strong>{p.NguoiXuLy || p.nguoiXuLy || 'Kỹ sư TTBYT'}</strong> ({p.ngayXuLy ? dayjs(p.ngayXuLy).format('DD/MM/YYYY') : 'Đã duyệt'}): {p.ketQuaXuLy || 'Hoàn tất sửa chữa và đưa lại hoạt động bình thường.'}
                  </div>
                )}
              </div>
            ),
          });
        });
      }

      // Dữ kiện 5: Lịch sử điều chuyển khoa/phòng
      if (dieuChuyenRes.status === 'fulfilled' && dieuChuyenRes.value.data?.data) {
        const list = Array.isArray(dieuChuyenRes.value.data.data) ? dieuChuyenRes.value.data.data : [];
        list.forEach((d) => {
          timelineEvents.push({
            id: `dc-${d.id}`,
            date: d.ngayChuyen,
            title: `Điều chuyển vị trí: ${d.tenKhoaCu || 'Khoa xuất'} ➔ ${d.tenKhoaMoi || 'Khoa đích'}`,
            tag: 'Điều chuyển',
            tagColor: 'cyan',
            color: '#06b6d4',
            icon: <SwapOutlined style={{ fontSize: '15px', color: '#06b6d4' }} />,
            description: `Người phê duyệt: ${d.nguoiPheDuyet || 'Lãnh đạo đơn vị'}. Tình trạng khi chuyển giao: ${d.tinhTrangKhiChuyen || 'Hoạt động tốt'}.`,
          });
        });
      }

      // Dữ kiện 6: Bàn giao trách nhiệm
      if (banGiaoRes.status === 'fulfilled' && banGiaoRes.value.data?.data) {
        const list = Array.isArray(banGiaoRes.value.data.data) ? banGiaoRes.value.data.data : [];
        list.forEach((bg) => {
          timelineEvents.push({
            id: `bg-${bg.id}`,
            date: bg.ngayBanGiao,
            title: `Biên bản bàn giao thiết bị: ${bg.viTriBanGiao || 'Phòng quản lý'}`,
            tag: 'Bàn giao',
            tagColor: 'blue',
            color: '#3b82f6',
            icon: <FileDoneOutlined style={{ fontSize: '15px', color: '#3b82f6' }} />,
            description: `Bàn giao từ: ${bg.nguoiBanGiao} sang ${bg.nguoiNhan}.`,
          });
        });
      }

      // Dữ kiện 7: Quy trình thu hồi và thanh lý (5 bước)
      if (thanhLyRes.status === 'fulfilled' && thanhLyRes.value.data?.data) {
        const list = (Array.isArray(thanhLyRes.value.data.data) ? thanhLyRes.value.data.data : []).filter(
          (tl) => tl.thietBiId === record.id || tl.maDinhDanh === record.maDinhDanh
        );
        list.forEach((tl) => {
          if (tl.ngayDeXuat) {
            timelineEvents.push({
              id: `tl-b1-${tl.id}`,
              date: tl.ngayDeXuat,
              title: `Đề xuất thu hồi / thanh lý (${tl.soPhieu || 'Hồ sơ TL'})`,
              tag: 'Đề xuất TL',
              tagColor: 'orange',
              color: '#f97316',
              icon: <WarningOutlined style={{ fontSize: '15px', color: '#f97316' }} />,
              description: `Người đề xuất: ${tl.nguoiDeXuat || 'Cán bộ phụ trách'}. Hình thức: ${tl.hinhThucXuLyText || 'Thanh lý'}. ${tl.lyDoThanhLy ? `Lý do: ${tl.lyDoThanhLy}` : ''}`,
            });
          }
          if (tl.ngayPheDuyet) {
            timelineEvents.push({
              id: `tl-b2-${tl.id}`,
              date: tl.ngayPheDuyet,
              title: 'Phê duyệt chủ trương thu hồi và thanh lý',
              tag: 'Duyệt TL',
              tagColor: 'gold',
              color: '#eab308',
              icon: <CheckCircleOutlined style={{ fontSize: '15px', color: '#eab308' }} />,
              description: `Người phê duyệt: ${tl.nguoiPheDuyet || 'Ban Giám đốc'}. ${tl.yKienPheDuyet || ''}`,
            });
          }
          if (tl.ngayBanGiaoKho) {
            timelineEvents.push({
              id: `tl-b3-${tl.id}`,
              date: tl.ngayBanGiaoKho,
              title: 'Thu hồi bàn giao về kho và khóa sử dụng',
              tag: 'Thu hồi',
              tagColor: 'volcano',
              color: '#ea580c',
              icon: <SafetyCertificateOutlined style={{ fontSize: '15px', color: '#ea580c' }} />,
              description: `Bàn giao: ${tl.nguoiBanGiao || 'Khoa sử dụng'} ➔ Tiếp nhận: ${tl.nguoiTiepNhanKho || 'Kho thu hồi'} (${tl.khoThuHoi || 'Kho thanh lý'}).`,
            });
          }
          if (tl.ngayQuyetDinh) {
            timelineEvents.push({
              id: `tl-b4-${tl.id}`,
              date: tl.ngayQuyetDinh,
              title: `Ban hành Quyết định thanh lý ${tl.soQuyetDinh ? `số ${tl.soQuyetDinh}` : ''}`,
              tag: 'Quyết định TL',
              tagColor: 'purple',
              color: '#9333ea',
              icon: <FileDoneOutlined style={{ fontSize: '15px', color: '#9333ea' }} />,
              description: `Người ký: ${tl.nguoiKyQuyetDinh || 'Giám đốc'}. ${tl.noiDungQuyetDinh || ''}`,
            });
          }
          if (tl.ngayHoanThanh) {
            timelineEvents.push({
              id: `tl-b5-${tl.id}`,
              date: tl.ngayHoanThanh,
              title: 'Hoàn tất thanh lý và xóa sổ tài sản',
              tag: 'Đã thanh lý',
              tagColor: 'red',
              color: '#dc2626',
              icon: <CheckCircleOutlined style={{ fontSize: '15px', color: '#dc2626' }} />,
              description: `Thực hiện: ${tl.nguoiThucHien || 'Kế toán tài sản'}. Đơn vị tiếp nhận: ${tl.donViTiepNhanXuLy || 'Đơn vị xử lý'}. ${tl.ghiChuXoaSo || ''}`,
            });
          }
        });
      }

      // Sắp xếp sự kiện theo thứ tự thời gian mới nhất lên đầu
      timelineEvents.sort((a, b) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf());
      setDeviceHistory(timelineEvents);
    } catch (err) {
      console.warn('Lỗi khi nạp dữ liệu lịch sử vòng đời:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Sinh và hiển thị mã QR
  const handleGenerateQR = async (device) => {
    setQrDevice(device);
    setLoadingQR(true);
    setIsQRModalOpen(true);

    try {
      const res = await apiClient.post('/ThietBi/tao-qr', {
        maDinhDanh: device.maDinhDanh,
        clientOrigin: window.location.origin,
      });

      if (res.data && res.data.success) {
        setQrCodeBase64(res.data.data.qrCodeBase64);
      } else {
        message.error(res.data?.message || 'Không thể sinh mã QR định danh.');
      }
    } catch (err) {
      console.error('Lỗi khi gọi API sinh mã QR:', err);
      message.error(err.response?.data?.message || 'Không thể kết nối máy chủ API.');
    } finally {
      setLoadingQR(false);
    }
  };

  // Tải ảnh QR về máy
  const handleDownloadQR = () => {
    if (!qrCodeBase64) return;
    const link = document.createElement('a');
    link.href = qrCodeBase64;
    link.download = `QR_${qrDevice?.maDinhDanh || 'ThietBi'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    message.success('Đã tải xuống mã QR!');
  };

  // Copy mã định danh
  const handleCopyMaDinhDanh = (text) => {
    navigator.clipboard.writeText(text);
    message.success(`Đã sao chép: ${text}`);
  };

  // Xuất file Excel (.xlsx) danh sách thiết bị chuẩn định dạng
  const [exporting, setExporting] = useState(false);
  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await apiClient.get('/ThietBi', { params: { pageSize: 1000 } });
      const items = res.data?.data?.items ?? [];
      if (!items.length) {
        message.warning('Không có thiết bị để xuất.');
        return;
      }

      const headers = [
        'STT',
        'Mã Định Danh',
        'Tên Thiết Bị Y Tế',
        'Phân Loại Rủi Ro (NĐ 98)',
        'Model',
        'Số Serial',
        'Hãng Sản Xuất',
        'Khoa / Phòng Quản Lý',
        'Ngày Mua',
        'Ngày Lắp Đặt',
        'Nguyên Giá (VNĐ)',
        'Trạng Thái Kỹ Thuật',
        'Điều Kiện Vận Hành'
      ];

      const data = items.map((t, index) => [
        index + 1,
        t.maDinhDanh || '',
        t.tenThietBi || '',
        t.mucDoRuiRoText || (t.mucDoRuiRo === 3 ? 'Loại D (Rủi ro cao)' : t.mucDoRuiRo === 2 ? 'Loại C (Rủi ro TB cao)' : t.mucDoRuiRo === 1 ? 'Loại B (Rủi ro TB thấp)' : 'Loại A (Rủi ro thấp)'),
        t.model || '',
        t.soSerial || '',
        t.hangSanXuat || '',
        t.tenKhoaPhong || '',
        t.ngayMua ? dayjs(t.ngayMua).format('DD/MM/YYYY') : '',
        t.ngayLapDat ? dayjs(t.ngayLapDat).format('DD/MM/YYYY') : '',
        t.nguyenGia ? Number(t.nguyenGia).toLocaleString('vi-VN') : '0',
        t.trangThaiText || '',
        t.duDieuKienSuDung === false ? 'CẤM SỬ DỤNG' : 'Đủ điều kiện vận hành'
      ]);

      const columnWidths = [6, 18, 36, 25, 20, 20, 24, 26, 16, 16, 22, 22, 25];

      exportStyledExcel({
        fileName: 'DanhSach_ThietBiYTe_MediaAsset',
        sheetName: 'Danh Sách TTBYT',
        title: 'DANH MỤC TRANG THIẾT BỊ Y TẾ TOÀN VIỆN',
        subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
        author: user?.hoTen || 'Kiều Đức Anh',
        headers,
        data,
        columnWidths,
        signatures: true,
      });

      message.success(`Đã xuất danh sách ${items.length} thiết bị ra file Excel thành công!`);
    } catch {
      message.error('Không thể xuất dữ liệu thiết bị.');
    } finally {
      setExporting(false);
    }
  };

  // Cấu hình các cột cho Bảng
  const columns = [
    {
      title: 'Mã định danh',
      dataIndex: 'maDinhDanh',
      key: 'maDinhDanh',
      width: 175,
      render: (text) => (
        <Space size="small">
          <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>
            {text}
          </Text>
          <Tooltip title="Sao chép mã định danh">
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined style={{ fontSize: '12px', color: '#8c8c8c' }} />}
              onClick={() => handleCopyMaDinhDanh(text)}
            />
          </Tooltip>
        </Space>
      ),
    },
    {
      title: 'Tên thiết bị và Thông số',
      dataIndex: 'tenThietBi',
      key: 'tenThietBi',
      width: 280,
      ellipsis: { showTitle: false },
      render: (text, record) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={text}>
            <Text strong ellipsis style={{ fontSize: '14px', color: '#1f1f1f', display: 'block', maxWidth: 260 }}>
              {text}
            </Text>
          </Tooltip>
          <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <Tooltip title={`Model: ${record.model || '-'}`}>
              <Tag color="cyan" style={{ fontSize: '11px', marginInlineEnd: 0, maxWidth: 135, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Model: {record.model || '-'}
              </Tag>
            </Tooltip>
            <Tooltip title={`Hãng: ${record.hangSanXuat || '-'}`}>
              <Text type="secondary" ellipsis style={{ fontSize: '12px', maxWidth: 120 }}>
                Hãng: {record.hangSanXuat || '-'}
              </Text>
            </Tooltip>
          </div>
        </div>
      ),
    },
    {
      title: 'Số Serial',
      dataIndex: 'soSerial',
      key: 'soSerial',
      width: 150,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text || 'Chưa có số Serial'}>
          <Text ellipsis style={{ fontFamily: 'monospace', color: '#595959', display: 'block', maxWidth: 130 }}>
            {text || '-'}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: 'Khoa / Phòng quản lý',
      dataIndex: 'tenKhoaPhong',
      key: 'tenKhoaPhong',
      width: 195,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text || '-'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: 175 }}>
            <MedicineBoxOutlined style={{ color: '#0f4c81', flexShrink: 0 }} />
            <Text ellipsis style={{ fontWeight: 500 }}>
              {text || '-'}
            </Text>
          </div>
        </Tooltip>
      ),
    },
    {
      title: 'Ngày lắp đặt',
      dataIndex: 'ngayLapDat',
      key: 'ngayLapDat',
      width: 120,
      render: (date) => (date ? dayjs(date).format('DD/MM/YYYY') : '-'),
    },
    {
      title: 'Trạng thái và An toàn',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 175,
      render: (trangThai, record) => {
        const info = TRANG_THAI_MAP[trangThai] || { label: record.trangThaiText || 'Khác', color: 'default' };
        return (
          <Space direction="vertical" size={3}>
            <Tag color={info.color} style={{ margin: 0 }}>{info.label}</Tag>
            {record.canKiemDinh && record.canHieuChuan ? (
              <Tag color="blue" style={{ fontSize: '10px', margin: 0 }}>KĐ và HC bắt buộc</Tag>
            ) : record.canKiemDinh ? (
              <Tag color="cyan" style={{ fontSize: '10px', margin: 0 }}>Bắt buộc KĐ (TT05)</Tag>
            ) : record.canHieuChuan ? (
              <Tag color="purple" style={{ fontSize: '10px', margin: 0 }}>Bắt buộc HC (ĐLVN)</Tag>
            ) : null}
            {record.duDieuKienSuDung === false ? (
              <Tooltip title={`Cảnh báo an toàn: ${record.lyDoCanhBaoAnToan || 'Không đủ điều kiện sử dụng'}`}>
                <Tag color="error" icon={<StopOutlined />} style={{ fontSize: '11px', margin: 0, fontWeight: 'bold' }}>
                  CẤM SỬ DỤNG
                </Tag>
              </Tooltip>
            ) : (
              <Tag color="success" icon={<CheckCircleOutlined />} style={{ fontSize: '10px', margin: 0 }}>
                Đạt an toàn
              </Tag>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Phân loại rủi ro (NĐ 98)',
      dataIndex: 'mucDoRuiRo',
      key: 'mucDoRuiRo',
      width: 165,
      render: (mucDoRuiRo, record) => {
        const info = MUC_DO_RUI_RO_MAP[mucDoRuiRo] || { shortLabel: record.mucDoRuiRoText || 'Loại B', color: 'blue', desc: 'Phân loại rủi ro thiết bị' };
        return (
          <Tooltip title={`${info.label || info.shortLabel}: ${info.desc || ''}`}>
            <Tag color={info.color} style={{ fontWeight: 600, padding: '2px 8px' }}>
              {info.shortLabel}
            </Tag>
          </Tooltip>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center',
      fixed: 'right',
      width: canDelete ? 165 : canCreateOrEdit ? 135 : 95,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết hồ sơ kỹ thuật">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleOpenDetailModal(record)}
            />
          </Tooltip>

          <Tooltip title="Sinh và In tem nhãn QR định danh">
            <Button
              type="primary"
              size="small"
              icon={<QrcodeOutlined />}
              onClick={() => handleGenerateQR(record)}
              style={{ backgroundColor: '#0f4c81' }}
            />
          </Tooltip>

          {canCreateOrEdit && (
            <Tooltip title={record.trangThai === 6 || record.trangThai === 'DaThanhLy' ? 'Thiết bị đã thanh lý, bị khóa chỉnh sửa' : 'Chỉnh sửa thông tin'}>
              <Button
                size="small"
                icon={<EditOutlined />}
                disabled={record.trangThai === 6 || record.trangThai === 'DaThanhLy'}
                onClick={() => handleOpenEditModal(record)}
              />
            </Tooltip>
          )}

          {canDelete && (
            <Tooltip title="Xóa thiết bị">
              <Popconfirm
                title="Xóa thiết bị này?"
                description="Hệ thống sẽ xóa hoặc lưu vết thanh lý thiết bị này. Bạn có chắc chắn?"
                onConfirm={() => handleDeleteDevice(record.id)}
                okText="Đồng ý"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Header Tiêu đề và Nút bấm chính */}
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
          <Title level={4} style={{ margin: 0, color: '#0f4c81' }}>
            Quản lý và Định danh Trang thiết bị Y tế
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Hệ thống quản trị danh mục thiết bị, hồ sơ lý lịch kỹ thuật và khởi tạo mã QR định danh tiêu chuẩn y tế.
          </Text>
        </div>

        <Space wrap>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              fetchDevices(pagination.current, pagination.pageSize);
              fetchStats();
              fetchDepartments();
            }}
            loading={loading}
          >
            Làm mới
          </Button>
          <Button
            icon={<FileExcelOutlined />}
            loading={exporting}
            onClick={handleExportExcel}
            style={{ color: '#16a34a', borderColor: '#86efac' }}
          >
            Xuất File Excel
          </Button>
          {canCreateOrEdit ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreateModal}
              style={{ backgroundColor: '#0f4c81' }}
            >
              Thêm thiết bị
            </Button>
          ) : (
            <Tooltip title="Chức năng yêu cầu quyền Kỹ sư TTBYT hoặc Quản trị viên (Admin). Bấm để xem thông báo chi tiết.">
              <Button
                type="primary"
                icon={<LockOutlined />}
                onClick={() => notifyPermissionDenied(user, 'thietbi.create', () => setIsLoginModalOpen(true))}
                style={{ backgroundColor: '#64748b', borderColor: '#64748b' }}
              >
                Thêm thiết bị
              </Button>
            </Tooltip>
          )}
        </Space>
      </div>

      {/* Thông báo phân quyền nếu cán bộ không phải Kỹ sư / Admin */}
      {!canCreateOrEdit && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            <span>
              Chế độ tra cứu hồ sơ thiết bị: Bạn đang đăng nhập với vai trò <strong>{user?.roleName || 'Cán bộ y tế'}</strong>.
            </span>
          }
          description="Bạn có quyền tra cứu thông số kỹ thuật, lịch sử và tạo phiếu báo hỏng khẩn cấp. Quyền Thêm mới hồ sơ kỹ thuật, Sửa cấu hình và Xóa thiết bị thuộc thẩm quyền của Kỹ sư TTBYT và Quản trị viên (Admin)."
          style={{ marginBottom: 16, borderRadius: 8 }}
          action={
            <Button size="small" type="link" onClick={() => setIsLoginModalOpen(true)}>
              Đổi tài khoản Kỹ sư / Admin
            </Button>
          }
        />
      )}

      {/* 2. Thẻ Thống kê nhanh */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6} lg={4} xl={4}>
          <Card
            hoverable
            onClick={() => {
              setSelectedStatus(null);
              fetchDevices(1, pagination.pageSize);
            }}
            style={{
              borderRadius: '8px',
              borderLeft: '4px solid #0f4c81',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: '12px' }}>Tổng số thiết bị</Text>}
              value={stats.tongSoThietBi}
              prefix={<MedicineBoxOutlined style={{ color: '#0f4c81' }} />}
              valueStyle={{ color: '#0f4c81', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6} lg={5} xl={5}>
          <Card
            hoverable
            onClick={() => {
              setSelectedStatus(0);
              fetchDevices(1, pagination.pageSize);
            }}
            style={{
              borderRadius: '8px',
              borderLeft: '4px solid #52c41a',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: '12px' }}>Sẵn sàng sử dụng</Text>}
              value={stats.sanSangSuDung}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6} lg={5} xl={5}>
          <Card
            hoverable
            onClick={() => {
              setSelectedStatus(1);
              fetchDevices(1, pagination.pageSize);
            }}
            style={{
              borderRadius: '8px',
              borderLeft: '4px solid #1677ff',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: '12px' }}>Đang sử dụng</Text>}
              value={stats.dangSuDung}
              prefix={<PlayCircleOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6} lg={5} xl={5}>
          <Card
            hoverable
            onClick={() => {
              setSelectedStatus(2);
              fetchDevices(1, pagination.pageSize);
            }}
            style={{
              borderRadius: '8px',
              borderLeft: '4px solid #fa8c16',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: '12px' }}>Đang bảo trì</Text>}
              value={stats.dangBaoTri}
              prefix={<ToolOutlined style={{ color: '#fa8c16' }} />}
              valueStyle={{ color: '#fa8c16', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6} lg={5} xl={5}>
          <Card
            hoverable
            onClick={() => {
              setSelectedStatus(3);
              fetchDevices(1, pagination.pageSize);
            }}
            style={{
              borderRadius: '8px',
              borderLeft: '4px solid #ff4d4f',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text type="secondary" style={{ fontSize: '12px' }}>Đang sửa chữa</Text>}
              value={stats.dangSuaChua}
              prefix={<WarningOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ color: '#ff4d4f', fontWeight: 600 }}
            />
          </Card>
        </Col>
      </Row>

      {/* 3. Thanh tìm kiếm và bộ lọc nâng cao */}
      <Card
        bordered={false}
        style={{
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          borderRadius: '10px',
        }}
      >
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={24} md={12} lg={7}>
            <Input
              placeholder="Tìm theo Mã định danh, Tên thiết bị, Model, Serial, Hãng..."
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={handleFilterSubmit}
              allowClear
            />
          </Col>

          <Col xs={24} sm={12} md={6} lg={5}>
            <Select
              placeholder="Chọn Khoa / Phòng"
              value={selectedDept}
              onChange={(val) => setSelectedDept(val)}
              allowClear
              style={{ width: '100%' }}
            >
              {departments.map((dept) => (
                <Option key={dept.id} value={dept.id}>
                  {dept.tenKhoa}
                </Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} sm={12} md={6} lg={4}>
            <Select
              placeholder="Trạng thái"
              value={selectedStatus}
              onChange={(val) => setSelectedStatus(val)}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value={0}>Sẵn sàng sử dụng</Option>
              <Option value={1}>Đang sử dụng</Option>
              <Option value={2}>Đang bảo trì</Option>
              <Option value={3}>Đang sửa chữa</Option>
              <Option value={4}>Chờ thu hồi</Option>
              <Option value={5}>Chờ thanh lý</Option>
              <Option value={6}>Đã thanh lý</Option>
            </Select>
          </Col>

          <Col xs={24} sm={12} md={12} lg={4}>
            <Select
              placeholder="Mức độ rủi ro"
              value={selectedRisk}
              onChange={(val) => setSelectedRisk(val)}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value={0}>Loại A - Rủi ro thấp</Option>
              <Option value={1}>Loại B - Rủi ro TB thấp</Option>
              <Option value={2}>Loại C - Rủi ro TB cao</Option>
              <Option value={3}>Loại D - Rủi ro cao</Option>
            </Select>
          </Col>

          <Col xs={24} sm={12} md={12} lg={4} style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button type="primary" onClick={handleFilterSubmit} style={{ backgroundColor: '#0f4c81' }}>
              Lọc
            </Button>
            <Button onClick={handleResetFilter}>Đặt lại</Button>
          </Col>
        </Row>

        <Divider style={{ margin: '16px 0' }} />

        {/* 4. Bảng danh sách thiết bị y tế */}
        <Table
          columns={columns}
          dataSource={devices}
          rowKey="id"
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            pageSizeOptions: ['5', '10', '20', '50'],
            showTotal: (total) => `Tổng cộng ${total} thiết bị`,
            onChange: (page, pageSize) => fetchDevices(page, pageSize),
          }}
          bordered
          size="middle"
          scroll={{ x: 'max-content' }}
        />
      </Card>

      {/* 5. Modal Nhập kho / Chỉnh sửa Thiết bị */}
      <Modal
        title={
          <Space>
            <MedicineBoxOutlined style={{ color: '#0f4c81' }} />
            <span style={{ color: '#0f4c81', fontWeight: 600 }}>
              {editingDevice ? 'Chỉnh sửa Thiết bị Y tế' : 'Thêm mới Hồ sơ Thiết bị Y tế'}
            </span>
          </Space>
        }
        open={isFormModalOpen}
        onOk={handleSaveDevice}
        onCancel={() => setIsFormModalOpen(false)}
        confirmLoading={formSubmitting}
        okText={editingDevice ? 'Lưu thay đổi' : 'Thêm thiết bị'}
        cancelText="Đóng"
        width={720}
        centered
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: '16px' }}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="maDinhDanh"
                label="Mã định danh thiết bị"
                tooltip="Bỏ trống hệ thống sẽ tự động sinh mã theo chuẩn TB-MED-NĂM-SỐ"
              >
                <Input
                  placeholder="Ví dụ: TB-XQ-2026-001 (tự động nếu trống)"
                  disabled={!!editingDevice}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                name="tenThietBi"
                label="Tên thiết bị y tế"
                rules={[{ required: true, message: 'Vui lòng nhập tên thiết bị' }]}
              >
                <Input placeholder="Ví dụ: Máy chụp X-Quang kỹ thuật số" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="model"
                label="Model / Ký hiệu máy"
                rules={[{ required: true, message: 'Vui lòng nhập model' }]}
              >
                <Input placeholder="Ví dụ: Multix Impact" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                name="soSerial"
                label="Số Serial / Số khung"
                rules={[{ required: true, message: 'Vui lòng nhập số serial' }]}
              >
                <Input placeholder="Ví dụ: SN-XQ-88992" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="hangSanXuat"
                label="Hãng sản xuất và Xuất xứ"
                rules={[{ required: true, message: 'Vui lòng nhập hãng sản xuất' }]}
              >
                <Input placeholder="Ví dụ: Siemens Healthineers (Đức)" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                name="khoaPhongId"
                label="Khoa / Phòng quản lý và vận hành"
                rules={[{ required: true, message: 'Vui lòng chọn khoa phòng' }]}
              >
                <Select placeholder="Chọn khoa phòng">
                  {departments.map((dept) => (
                    <Option key={dept.id} value={dept.id}>
                      {dept.tenKhoa}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={6}>
              <Form.Item
                name="ngayMua"
                label="Ngày mua sắm"
                rules={[{ required: true, message: 'Chọn ngày mua' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col xs={24} sm={6}>
              <Form.Item
                name="ngayLapDat"
                label="Ngày nghiệm thu"
                rules={[{ required: true, message: 'Chọn ngày lắp đặt' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col xs={24} sm={6}>
              <Form.Item
                name="trangThai"
                label="Trạng thái"
                rules={[{ required: true, message: 'Chọn trạng thái' }]}
              >
                <Select placeholder="Chọn trạng thái">
                  <Option value={0}>Sẵn sàng sử dụng</Option>
                  <Option value={1}>Đang sử dụng</Option>
                  <Option value={2}>Đang bảo trì</Option>
                  <Option value={3}>Đang sửa chữa</Option>
                  <Option value={4}>Chờ thu hồi</Option>
                  <Option value={5}>Chờ thanh lý</Option>
                  <Option value={6}>Đã thanh lý</Option>
                </Select>
              </Form.Item>
            </Col>

            <Col xs={24} sm={6}>
              <Form.Item
                name="mucDoRuiRo"
                label="Phân loại rủi ro (NĐ 98)"
                rules={[{ required: true, message: 'Chọn mức độ rủi ro' }]}
                tooltip="Phân loại rủi ro: Loại A (thấp), Loại B (TB thấp), Loại C (TB cao), Loại D (cao - bắt buộc kiểm định nghiêm ngặt)"
              >
                <Select placeholder="Phân loại rủi ro">
                  <Option value={0}>Loại A - Rủi ro thấp</Option>
                  <Option value={1}>Loại B - Rủi ro TB thấp</Option>
                  <Option value={2}>Loại C - Rủi ro TB cao</Option>
                  <Option value={3}>Loại D - Rủi ro cao</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Card
            size="small"
            title={<Space><SafetyCertificateOutlined style={{ color: '#0f4c81' }} /><span style={{ fontSize: 13, fontWeight: 600 }}>Quy chuẩn Kiểm định và Hiệu chuẩn</span></Space>}
            style={{ marginBottom: 16, background: '#f8fafc', borderColor: '#e2e8f0' }}
          >
            <Row gutter={16} align="middle">
              <Col xs={24} sm={6}>
                <Form.Item
                  name="canKiemDinh"
                  label="Bắt buộc Kiểm định kỹ thuật"
                  valuePropName="checked"
                  tooltip="Thiết bị thuộc danh mục bắt buộc kiểm định an toàn kỹ thuật (X-quang, CT, MRI, máy thở, máy sốc tim...)"
                >
                  <Switch checkedChildren="Có" unCheckedChildren="Không" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={6}>
                <Form.Item
                  name="chuKyKiemDinhThang"
                  label="Chu kỳ kiểm định (tháng)"
                  tooltip="Chu kỳ kiểm định định kỳ (thông thường 12 hoặc 24 tháng)"
                >
                  <InputNumber min={1} max={60} style={{ width: '100%' }} placeholder="12" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={6}>
                <Form.Item
                  name="canHieuChuan"
                  label="Bắt buộc Hiệu chuẩn đo lường"
                  valuePropName="checked"
                  tooltip="Thiết bị có chức năng đo lường y tế bắt buộc hiệu chuẩn định kỳ"
                >
                  <Switch checkedChildren="Có" unCheckedChildren="Không" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={6}>
                <Form.Item
                  name="chuKyHieuChuanThang"
                  label="Chu kỳ hiệu chuẩn (tháng)"
                  tooltip="Chu kỳ hiệu chuẩn định kỳ (thông thường 6 hoặc 12 tháng)"
                >
                  <InputNumber min={1} max={60} style={{ width: '100%' }} placeholder="12" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item
              name="quyChuanKiemDinh"
              label="Tiêu chuẩn / Quy chuẩn kiểm định áp dụng (QCVN / ĐLVN)"
              style={{ marginBottom: 4 }}
            >
              <Input placeholder="Ví dụ: QCVN 02:2019/BYT, ĐLVN 330:2016, IEC 60601-2-12..." />
            </Form.Item>
          </Card>

          <Form.Item
            name="hoSoDinhKem"
            label="Hồ sơ và Chứng từ đính kèm (Nghiệp vụ Nhập tài sản: Hóa đơn, Biên bản bàn giao, HDSD, Bảo hành)"
          >
            <HoSoDinhKemManager deviceInfo={form.getFieldsValue()} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 6. Modal Chi tiết Thiết bị */}
      <Modal
        title={
          <Space>
            <EyeOutlined style={{ color: '#0f4c81' }} />
            <span style={{ color: '#0f4c81', fontWeight: 600 }}>Hồ sơ Kỹ thuật Thiết bị Y tế</span>
          </Space>
        }
        open={isDetailModalOpen}
        onCancel={() => setIsDetailModalOpen(false)}
        footer={[
          <Button
            key="qr"
            icon={<QrcodeOutlined />}
            type="primary"
            style={{ backgroundColor: '#0f4c81' }}
            onClick={() => {
              setIsDetailModalOpen(false);
              handleGenerateQR(selectedDevice);
            }}
          >
            In mã QR tem nhãn
          </Button>,
          <Button key="close" onClick={() => setIsDetailModalOpen(false)}>
            Đóng
          </Button>,
        ]}
        width={820}
        centered
      >
        {selectedDevice && (
          <div style={{ marginTop: '8px' }}>
            <Tabs
              defaultActiveKey="info"
              items={[
                {
                  key: 'info',
                  label: (
                    <span>
                      <MedicineBoxOutlined style={{ marginRight: '6px' }} />
                      Hồ sơ Kỹ thuật và An toàn
                    </span>
                  ),
                  children: (
                    <div>
                      {selectedDevice.duDieuKienSuDung === false ? (
                        <Alert
                          message="CẢNH BÁO AN TOÀN: THIẾT BỊ KHÔNG ĐỦ ĐIỀU KIỆN SỬ DỤNG TRÊN BỆNH NHÂN!"
                          description={
                            <div>
                              <div><strong>Lý do:</strong> {selectedDevice.lyDoCanhBaoAnToan || 'Thiết bị đang bảo trì, sửa chữa hoặc đã quá hạn kiểm định.'}</div>
                              <div style={{ marginTop: '4px', fontSize: '12px', color: '#cf1322' }}>
                                ⚠️ Nghiêm cấm nhân viên y tế đưa thiết bị vào quy trình khám chữa bệnh cho đến khi hoàn thành nghiệm thu kỹ thuật.
                              </div>
                            </div>
                          }
                          type="error"
                          showIcon
                          icon={<StopOutlined style={{ fontSize: '24px' }} />}
                          style={{ marginBottom: '16px', border: '1.5px solid #ffa39e' }}
                        />
                      ) : (
                        <Alert
                          message="ĐỦ ĐIỀU KIỆN VẬN HÀNH TRÊN BỆNH NHÂN"
                          description={`Thiết bị đạt chuẩn kỹ thuật y tế. Hạn kiểm định an toàn hợp lệ: ${selectedDevice.ngayHetHanKiemDinh ? dayjs(selectedDevice.ngayHetHanKiemDinh).format('DD/MM/YYYY') : 'Đầy đủ hiệu lực'}.`}
                          type="success"
                          showIcon
                          icon={<SafetyCertificateOutlined style={{ fontSize: '24px' }} />}
                          style={{ marginBottom: '16px' }}
                        />
                      )}

                      <Descriptions bordered column={{ xs: 1, sm: 2 }} size="small">
                        <Descriptions.Item label="Mã định danh">
                          <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>
                            {selectedDevice.maDinhDanh}
                          </Text>
                        </Descriptions.Item>

                        <Descriptions.Item label="Trạng thái">
                          {(() => {
                            const info = TRANG_THAI_MAP[selectedDevice.trangThai] || {
                              label: selectedDevice.trangThaiText || 'Khác',
                              color: 'default',
                            };
                            return <Tag color={info.color}>{info.label}</Tag>;
                          })()}
                        </Descriptions.Item>

                        <Descriptions.Item label="Tên thiết bị" span={2}>
                          <Text strong style={{ fontSize: '15px' }}>
                            {selectedDevice.tenThietBi}
                          </Text>
                        </Descriptions.Item>

                        <Descriptions.Item label="Model">
                          <Tag color="blue">{selectedDevice.model}</Tag>
                        </Descriptions.Item>

                        <Descriptions.Item label="Phân loại rủi ro (NĐ 98)">
                          {(() => {
                            const info = MUC_DO_RUI_RO_MAP[selectedDevice.mucDoRuiRo] || {
                              label: selectedDevice.mucDoRuiRoText || 'Loại B (Rủi ro TB thấp)',
                              color: 'blue',
                            };
                            return (
                              <Tag color={info.color} style={{ fontWeight: 600 }}>
                                {info.label}
                              </Tag>
                            );
                          })()}
                        </Descriptions.Item>

                        <Descriptions.Item label="Số Serial">
                          <Text style={{ fontFamily: 'monospace' }}>{selectedDevice.soSerial}</Text>
                        </Descriptions.Item>

                        <Descriptions.Item label="Hãng sản xuất">{selectedDevice.hangSanXuat}</Descriptions.Item>

                        <Descriptions.Item label="Khoa / Phòng quản lý">
                          <Text strong>{selectedDevice.tenKhoaPhong}</Text>
                        </Descriptions.Item>

                        <Descriptions.Item label="Ngày mua sắm">
                          {selectedDevice.ngayMua ? dayjs(selectedDevice.ngayMua).format('DD/MM/YYYY') : '-'}
                        </Descriptions.Item>

                        <Descriptions.Item label="Ngày lắp đặt">
                          {selectedDevice.ngayLapDat ? dayjs(selectedDevice.ngayLapDat).format('DD/MM/YYYY') : '-'}
                        </Descriptions.Item>

                        <Descriptions.Item label="Quy định Kiểm định / Hiệu chuẩn" span={2}>
                          <Space wrap>
                            {selectedDevice.canKiemDinh ? (
                              <Tag color="cyan">Bắt buộc Kiểm định (Chu kỳ: {selectedDevice.chuKyKiemDinhThang || 12} tháng)</Tag>
                            ) : (
                              <Tag color="default">Không thuộc diện bắt buộc KĐ</Tag>
                            )}
                            {selectedDevice.canHieuChuan ? (
                              <Tag color="purple">Bắt buộc Hiệu chuẩn (Chu kỳ: {selectedDevice.chuKyHieuChuanThang || 12} tháng)</Tag>
                            ) : (
                              <Tag color="default">Không thuộc diện bắt buộc HC</Tag>
                            )}
                            {selectedDevice.quyChuanKiemDinh && (
                              <Text style={{ fontSize: 12, color: '#0369a1' }}>
                                • Tiêu chuẩn: <strong>{selectedDevice.quyChuanKiemDinh}</strong>
                              </Text>
                            )}
                          </Space>
                        </Descriptions.Item>

                        <Descriptions.Item label="Hồ sơ chứng từ đính kèm" span={2}>
                          {selectedDevice.hoSoDinhKem ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Tag color="blue" icon={<PaperClipOutlined />}>
                                Đã đính kèm hồ sơ
                              </Tag>
                              <Text type="secondary" style={{ fontSize: '12px' }}>
                                (Xem chi tiết 4 loại hồ sơ tại tab "Hồ sơ chứng từ đính kèm")
                              </Text>
                            </div>
                          ) : (
                            <Text type="secondary" italic>
                              Chưa có hồ sơ đính kèm
                            </Text>
                          )}
                        </Descriptions.Item>
                      </Descriptions>
                    </div>
                  ),
                },
                {
                  key: 'documents',
                  label: (
                    <span>
                      <PaperClipOutlined style={{ marginRight: '6px', color: '#0284c7' }} />
                      Hồ sơ chứng từ đính kèm (4 loại)
                    </span>
                  ),
                  children: (
                    <div style={{ padding: '8px 4px' }}>
                      <HoSoDinhKemManager
                        value={selectedDevice.hoSoDinhKem}
                        readOnly={true}
                        deviceInfo={selectedDevice}
                      />
                    </div>
                  ),
                },
                {
                  key: 'timeline',
                  label: (
                    <span>
                      <HistoryOutlined style={{ marginRight: '6px' }} />
                      Dòng thời gian vòng đời ({deviceHistory.length})
                    </span>
                  ),
                  children: (
                    <div style={{ maxHeight: '480px', overflowY: 'auto', padding: '12px 16px' }}>
                      <Spin spinning={loadingHistory} tip="Đang tổng hợp dữ liệu lịch sử từ các phân hệ...">
                        {deviceHistory.length === 0 ? (
                          <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Chưa có bản ghi sự cố, bảo trì hoặc điều chuyển nào cho thiết bị này."
                          />
                        ) : (
                          <Timeline
                            mode="left"
                            items={deviceHistory.map((item) => ({
                              key: item.id,
                              dot: item.icon,
                              color: item.color,
                              label: (
                                <Text strong style={{ fontSize: '12.5px', color: '#475569' }}>
                                  {item.date ? dayjs(item.date).format('DD/MM/YYYY') : 'Gần đây'}
                                </Text>
                              ),
                              children: (
                                <div
                                  style={{
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    padding: '10px 14px',
                                    marginBottom: '4px',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    <Text strong style={{ fontSize: '13.5px', color: '#0f4c81' }}>
                                      {item.title}
                                    </Text>
                                    <Tag color={item.tagColor} style={{ margin: 0, fontSize: '11px' }}>
                                      {item.tag}
                                    </Tag>
                                  </div>
                                  <div style={{ fontSize: '12.5px', color: '#334155' }}>
                                    {item.description}
                                  </div>
                                </div>
                              ),
                            }))}
                          />
                        )}
                      </Spin>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </Modal>

      {/* 7. Modal Sinh và In Tem Dán Mã QR */}
      <Modal
        title={
          <Space>
            <QrcodeOutlined style={{ color: '#0f4c81' }} />
            <span style={{ color: '#0f4c81', fontWeight: 600 }}>Tem dán Mã QR Định danh Thiết bị</span>
          </Space>
        }
        open={isQRModalOpen}
        onCancel={() => setIsQRModalOpen(false)}
        footer={[
          <Button key="download" icon={<DownloadOutlined />} onClick={handleDownloadQR}>
            Tải ảnh PNG
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={() => printHtmlElement('printable-asset-tag', { title: `Tem_Tai_San_${qrDevice?.maDinhDanh || 'QR'}`, landscape: false })}
            style={{ backgroundColor: '#0f4c81' }}
          >
            In tem dán
          </Button>,
          <Button key="close" onClick={() => setIsQRModalOpen(false)}>
            Đóng
          </Button>,
        ]}
        centered
        width={460}
      >
        <Spin spinning={loadingQR} tip="Đang sinh mã QR định danh từ máy chủ API...">
          {qrDevice && (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              {/* Thẻ mô phỏng Tem kiểm định nhãn dán tiêu chuẩn bệnh viện */}
              <div
                id="printable-asset-tag"
                style={{
                  background: '#ffffff',
                  border: '2px solid #0f4c81',
                  borderRadius: '10px',
                  padding: '16px',
                  display: 'inline-block',
                  textAlign: 'center',
                  boxShadow: '0 4px 16px rgba(15, 76, 129, 0.12)',
                  maxWidth: '340px',
                }}
              >
                <div style={{ borderBottom: '1.5px solid #0f4c81', paddingBottom: '8px', marginBottom: '12px' }}>
                  <Text strong style={{ fontSize: '11px', color: '#0f4c81', letterSpacing: '0.5px', display: 'block' }}>
                    BỆNH VIỆN ĐA KHOA MEDIASSET
                  </Text>
                  <Text style={{ fontSize: '10px', color: '#595959' }}>
                    TEM ĐỊNH DANH TRANG THIẾT BỊ Y TẾ
                  </Text>
                </div>

                {qrCodeBase64 ? (
                  <img
                    src={qrCodeBase64}
                    alt={`Mã QR ${qrDevice.maDinhDanh}`}
                    style={{
                      width: '200px',
                      height: '200px',
                      display: 'block',
                      margin: '0 auto',
                      borderRadius: '4px',
                    }}
                  />
                ) : (
                  <div style={{ width: '200px', height: '200px', background: '#fafafa', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Spin />
                  </div>
                )}

                <div style={{ marginTop: '12px', borderTop: '1px dashed #d9d9d9', paddingTop: '8px' }}>
                  <Text strong style={{ fontSize: '15px', color: '#0f4c81', display: 'block', fontFamily: 'monospace' }}>
                    {qrDevice.maDinhDanh}
                  </Text>
                  <Text strong style={{ fontSize: '13px', display: 'block', color: '#262626' }}>
                    {qrDevice.tenThietBi}
                  </Text>
                  <Text type="secondary" style={{ fontSize: '11px', display: 'block' }}>
                    Model: {qrDevice.model} - SN: {qrDevice.soSerial}
                  </Text>
                  <Text type="secondary" style={{ fontSize: '11px', display: 'block' }}>
                    Khoa: {qrDevice.tenKhoaPhong}
                  </Text>
                </div>
              </div>

              <div style={{ marginTop: '16px' }}>
                <Alert
                  message="Dùng camera điện thoại hoặc máy quét mã vạch 2D để tra cứu nhanh hồ sơ thiết bị tại chỗ."
                  type="info"
                  showIcon
                  style={{ textAlign: 'left', fontSize: '12px' }}
                />
              </div>
            </div>
          )}
        </Spin>
      </Modal>
    </div>
  );
};

export default QuanLyThietBi;
