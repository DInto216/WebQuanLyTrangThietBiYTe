import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
import {
  Card,
  Tabs,
  Table,
  Button,
  Modal,
  Tag,
  Input,
  Space,
  Typography,
  message,
  Select,
  Row,
  Col,
  Statistic,
  Form,
  DatePicker,
  Popconfirm,
  Badge,
  Tooltip,
  Alert,
  Switch,
  InputNumber,
  Divider,
  AutoComplete,
} from 'antd';
import {
  ToolOutlined,
  SafetyCertificateOutlined,
  AlertOutlined,
  PlusOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  SearchOutlined,
  CheckOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  PrinterOutlined,
  FilePdfOutlined,
  SyncOutlined,
  ExperimentOutlined,
  ApartmentOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';
import { hasPermission, notifyPermissionDenied } from '../utils/permissionRules.jsx';

const { Title, Text } = Typography;
const { Option } = Select;

const BaoTriKiemDinh = () => {
  const { user, setIsLoginModalOpen } = useAuth();
  const [activeTab, setActiveTab] = useState('baoTri');
  const [loading, setLoading] = useState(false);

  // Dữ liệu chung
  const [devices, setDevices] = useState([]);
  const [stats, setStats] = useState({
    tongLichBaoTri: 0,
    baoTriDangThucHien: 0,
    baoTriHoanThanh: 0,
    tongLichKiemDinh: 0,
    kiemDinhSapHetHan: 0,
    kiemDinhQuaHan: 0,
    tongPhieuBaoHong: 0,
    baoHongKhanCap: 0,
  });

  // Tab 1: Bảo trì
  const [maintenanceList, setMaintenanceList] = useState([]);
  const [mKeyword, setMKeyword] = useState('');
  const [mStatus, setMStatus] = useState(null);
  const [isMModalOpen, setIsMModalOpen] = useState(false);
  const [editingM, setEditingM] = useState(null);
  const [mForm] = Form.useForm();

  // Tab 2: Kiểm định và Hiệu chuẩn
  const [inspectionList, setInspectionList] = useState([]);
  const [iKeyword, setIKeyword] = useState('');
  const [iWarning, setIWarning] = useState(null);
  const [iLoaiHinh, setILoaiHinh] = useState(null); // null = all, 0 = KiemDinh, 1 = HieuChuan, 2 = Both
  const [iChiCanThucHien, setIChiCanThucHien] = useState(false);
  const [isIModalOpen, setIsIModalOpen] = useState(false);
  const [editingI, setEditingI] = useState(null);
  const [iForm] = Form.useForm();

  // Tab 3: Báo hỏng
  const [breakdownList, setBreakdownList] = useState([]);
  const [bKeyword, setBKeyword] = useState('');
  const [bPriority, setBPriority] = useState(null);
  const [isBModalOpen, setIsBModalOpen] = useState(false);
  const [editingB, setEditingB] = useState(null);
  const [bForm] = Form.useForm();

  // In / Xuất PDF Biên bản
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printData, setPrintData] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Danh sách gợi ý lựa chọn từ dữ liệu đã tồn tại
  const kySuOptions = useMemo(() => {
    const unique = new Set([
      'Kỹ sư Kiều Đức Anh',
      'Kỹ sư Nguyễn Văn A',
      'Phòng Vật tư - Trang thiết bị Y tế',
      ...maintenanceList.map((m) => m.nguoiThucHien).filter(Boolean),
    ]);
    return Array.from(unique).map((value) => ({ value }));
  }, [maintenanceList]);

  const donViKiemDinhOptions = useMemo(() => {
    const unique = new Set([
      'Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1 (Quatest 1)',
      'Trung tâm Kiểm định An toàn Thiết bị Y tế',
      'Viện Trang thiết bị và Công trình Y tế',
      ...inspectionList.map((i) => i.donViKiemDinh).filter(Boolean),
    ]);
    return Array.from(unique).map((value) => ({ value }));
  }, [inspectionList]);

  const quyChuanOptions = useMemo(() => {
    const unique = new Set([
      'QCVN 02:2019/BYT',
      'ĐLVN 330:2016',
      'IEC 60601-2-12',
      'ĐLVN 24:2017',
      ...inspectionList.map((i) => i.quyChuanApDung).filter(Boolean),
    ]);
    return Array.from(unique).map((value) => ({ value }));
  }, [inspectionList]);

  // 1. Tải tối đa 5 thiết bị mẫu phục vụ các nút Nạp mẫu kiểm thử
  const fetchDevices = useCallback(async () => {
    try {
      const res = await apiClient.get('/ThietBi', { params: { pageSize: 5 } });
      if (res.data?.success) {
        setDevices(res.data.data.items);
      }
    } catch (err) {
      console.warn('Lỗi tải danh mục thiết bị mẫu:', err);
    }
  }, []);

  // 2. Tải thống kê
  const fetchStats = useCallback(async () => {
    try {
      const res = await apiClient.get('/BaoTriKiemDinh/thong-ke');
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.warn('Lỗi tải thống kê bảo trì:', err);
    }
  }, []);

  // 3. Tải Lịch bảo trì
  const fetchMaintenance = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (mKeyword.trim()) params.keyword = mKeyword.trim();
      if (mStatus !== null && mStatus !== undefined) params.trangThai = mStatus;

      const res = await apiClient.get('/BaoTriKiemDinh/bao-tri', { params });
      if (res.data?.success) {
        setMaintenanceList(res.data.data);
      }
    } catch (err) {
      console.error('Lỗi tải lịch bảo trì:', err);
    } finally {
      setLoading(false);
    }
  }, [mKeyword, mStatus]);

  // 4. Tải Lịch kiểm định và Hiệu chuẩn
  const fetchInspection = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (iKeyword.trim()) params.keyword = iKeyword.trim();
      if (iWarning) params.canhBao = iWarning;
      if (iLoaiHinh !== null && iLoaiHinh !== undefined) params.loaiHinh = iLoaiHinh;
      if (iChiCanThucHien) params.chiCanThucHien = true;

      const res = await apiClient.get('/BaoTriKiemDinh/kiem-dinh', { params });
      if (res.data?.success) {
        setInspectionList(res.data.data);
      }
    } catch (err) {
      console.error('Lỗi tải lịch kiểm định / hiệu chuẩn:', err);
    } finally {
      setLoading(false);
    }
  }, [iKeyword, iWarning, iLoaiHinh, iChiCanThucHien]);

  // 5. Tải Phiếu báo hỏng
  const fetchBreakdown = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (bKeyword.trim()) params.keyword = bKeyword.trim();
      if (bPriority !== null && bPriority !== undefined) params.mucDo = bPriority;

      const res = await apiClient.get('/BaoTriKiemDinh/bao-hong', { params });
      if (res.data?.success) {
        setBreakdownList(res.data.data);
      }
    } catch (err) {
      console.error('Lỗi tải phiếu báo hỏng:', err);
    } finally {
      setLoading(false);
    }
  }, [bKeyword, bPriority]);

  // Nạp dữ liệu ban đầu
  useEffect(() => {
    fetchDevices();
    fetchStats();
    fetchMaintenance();
    fetchInspection();
    fetchBreakdown();
  }, [fetchDevices, fetchStats, fetchMaintenance, fetchInspection, fetchBreakdown]);

  // ==================== XỬ LÝ TAB 1: BẢO TRÌ ====================
  const handleOpenMModal = (record = null) => {
    if (!hasPermission(user?.role, 'baotri.create')) {
      notifyPermissionDenied(user, 'baotri.create', () => setIsLoginModalOpen(true));
      return;
    }
    setEditingM(record);
    mForm.resetFields();
    if (record) {
      mForm.setFieldsValue({
        thietBiId: record.thietBiId,
        ngayBaoTriDuKien: dayjs(record.ngayBaoTriDuKien),
        nguoiThucHien: record.nguoiThucHien,
        trangThai: record.trangThai,
        ghiChu: record.ghiChu,
      });
    } else {
      mForm.setFieldsValue({
        thietBiId: devices.length > 0 ? devices[0].id : undefined,
        ngayBaoTriDuKien: dayjs().add(7, 'day'),
        trangThai: 0,
      });
    }
    setIsMModalOpen(true);
  };

  const handleSaveM = async () => {
    try {
      const values = await mForm.validateFields();
      const payload = {
        ngayBaoTriDuKien: values.ngayBaoTriDuKien.toISOString(),
        nguoiThucHien: values.nguoiThucHien || '',
        trangThai: values.trangThai,
        ghiChu: values.ghiChu || '',
      };

      if (editingM) {
        const res = await apiClient.put(`/BaoTriKiemDinh/bao-tri/${editingM.id}`, payload);
        if (res.data?.success) {
          message.success('Cập nhật lịch bảo trì thành công!');
          setIsMModalOpen(false);
          fetchMaintenance();
          fetchStats();
        }
      } else {
        payload.thietBiId = values.thietBiId;
        const res = await apiClient.post('/BaoTriKiemDinh/bao-tri', payload);
        if (res.data?.success) {
          message.success('Lập lịch bảo trì thành công!');
          setIsMModalOpen(false);
          fetchMaintenance();
          fetchStats();
        }
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Có lỗi khi lưu lịch bảo trì.');
    }
  };

  const handleQuickCompleteM = async (record) => {
    if (!hasPermission(user?.role, 'baotri.execute')) {
      notifyPermissionDenied(user, 'baotri.execute', () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const payload = {
        ngayBaoTriDuKien: record.ngayBaoTriDuKien,
        nguoiThucHien: record.nguoiThucHien,
        trangThai: 2, // Hoàn thành
        ghiChu: record.ghiChu ? `${record.ghiChu} (Đã nghiệm thu)` : 'Đã nghiệm thu hoàn thành bảo trì',
      };
      const res = await apiClient.put(`/BaoTriKiemDinh/bao-tri/${record.id}`, payload);
      if (res.data?.success) {
        message.success(`Đã xác nhận hoàn thành bảo trì cho thiết bị ${record.maDinhDanh}`);
        fetchMaintenance();
        fetchStats();
      }
    } catch {
      message.error('Không thể cập nhật trạng thái.');
    }
  };

  const handleDeleteM = async (id) => {
    if (!hasPermission(user?.role, 'baotri.create')) {
      notifyPermissionDenied(user, 'baotri.create', () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const res = await apiClient.delete(`/BaoTriKiemDinh/bao-tri/${id}`);
      if (res.data?.success) {
        message.success('Đã xóa lịch bảo trì');
        fetchMaintenance();
        fetchStats();
      }
    } catch {
      message.error('Không thể xóa lịch bảo trì');
    }
  };

  // ==================== XỬ LÝ TAB 2: KIỂM ĐỊNH và HIỆU CHUẨN ====================
  const handleOpenIModal = (record = null) => {
    if (!hasPermission(user?.role, 'baotri.create')) {
      notifyPermissionDenied(user, 'baotri.create', () => setIsLoginModalOpen(true));
      return;
    }
    setEditingI(record);
    iForm.resetFields();
    if (record) {
      iForm.setFieldsValue({
        thietBiId: record.thietBiId,
        loaiHinh: record.loaiHinh ?? 0,
        soGiayChungNhan: record.soGiayChungNhan,
        ngayKiemDinh: dayjs(record.ngayKiemDinh),
        donViKiemDinh: record.donViKiemDinh,
        kiemDinhVien: record.kiemDinhVien,
        ketQua: record.ketQua,
        ngayHetHan: dayjs(record.ngayHetHan),
        chiPhi: record.chiPhi || 0,
        quyChuanApDung: record.quyChuanApDung,
        noiDungKetLuan: record.noiDungKetLuan,
      });
    } else {
      const defaultDev = devices.length > 0 ? devices[0] : null;
      iForm.setFieldsValue({
        thietBiId: defaultDev ? defaultDev.id : undefined,
        loaiHinh: 0,
        soGiayChungNhan: `GCKD-${dayjs().format('YYYY')}-${Math.floor(100 + Math.random() * 900)}`,
        ngayKiemDinh: dayjs(),
        ketQua: 1,
        ngayHetHan: dayjs().add(1, 'year'),
        donViKiemDinh: 'Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1 (Quatest 1)',
        kiemDinhVien: 'KS. Phan Trọng Tín (Thẻ KĐV: ATBX-0914)',
        chiPhi: 5500000,
        quyChuanApDung: defaultDev?.quyChuanKiemDinh || 'QCVN 02:2019/BYT',
        noiDungKetLuan: 'Thiết bị đo kiểm các chỉ tiêu an toàn điện môi, sai số đo lường trong phạm vi cho phép. ĐẠT TIÊU CHUẨN AN TOÀN VẬN HÀNH.',
      });
    }
    setIsIModalOpen(true);
  };

  const handleSaveI = async () => {
    try {
      const values = await iForm.validateFields();
      const payload = {
        loaiHinh: values.loaiHinh ?? 0,
        soGiayChungNhan: values.soGiayChungNhan,
        ngayKiemDinh: values.ngayKiemDinh.toISOString(),
        donViKiemDinh: values.donViKiemDinh,
        kiemDinhVien: values.kiemDinhVien,
        ketQua: values.ketQua,
        ngayHetHan: values.ngayHetHan.toISOString(),
        chiPhi: values.chiPhi || 0,
        quyChuanApDung: values.quyChuanApDung,
        noiDungKetLuan: values.noiDungKetLuan,
      };

      if (editingI) {
        const res = await apiClient.put(`/BaoTriKiemDinh/kiem-dinh/${editingI.id}`, payload);
        if (res.data?.success) {
          message.success('Cập nhật thông tin kiểm định / hiệu chuẩn thành công!');
          setIsIModalOpen(false);
          fetchInspection();
          fetchStats();
        }
      } else {
        payload.thietBiId = values.thietBiId;
        const res = await apiClient.post('/BaoTriKiemDinh/kiem-dinh', payload);
        if (res.data?.success) {
          message.success('Ghi nhận kiểm định / hiệu chuẩn thành công!');
          setIsIModalOpen(false);
          fetchInspection();
          fetchStats();
        }
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Có lỗi khi lưu kết quả kiểm định / hiệu chuẩn.');
    }
  };

  // Nạp nhanh mẫu Kiểm định (an toàn kỹ thuật / bức xạ)
  const handleFillSampleKD = () => {
    const devXQ = devices.find(d => (d.tenThietBi + d.maDinhDanh).toLowerCase().includes('xq') || d.canKiemDinh) || (devices.length > 0 ? devices[0] : null);
    if (devXQ) {
      iForm.setFieldsValue({
        thietBiId: devXQ.id,
        loaiHinh: 0, // Kiểm định
        soGiayChungNhan: `GCKD-ATBX-${dayjs().format('YYYY')}/088`,
        donViKiemDinh: 'Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1 (QUATEST 1)',
        kiemDinhVien: 'KS. Phan Trọng Tín (Thẻ KĐV: ATBX-0914)',
        ngayKiemDinh: dayjs(),
        ngayHetHan: dayjs().add(12, 'month'),
        chiPhi: 8500000,
        quyChuanApDung: 'QCVN 02:2019/BYT - Quy chuẩn quốc gia an toàn bức xạ X-quang y tế',
        ketQua: 1, // Đạt
        noiDungKetLuan: 'Điện áp đỉnh kVp sai số +1.2% (cho phép ±5%), thời gian phát tia sai số +0.8%, độ rò rỉ buồng che < 0.1 mGy/h. ĐẠT YÊU CẦU KIỂM ĐỊNH AN TOÀN.',
      });
      message.info('Đã nạp mẫu hồ sơ Kiểm định an toàn kỹ thuật bức xạ (X-quang).');
    }
  };

  // Nạp nhanh mẫu Hiệu chuẩn (chuẩn đo lường / máy thở / máy sốc tim)
  const handleFillSampleHC = () => {
    const devTho = devices.find(d => (d.tenThietBi + d.maDinhDanh).toLowerCase().includes('thở') || d.canHieuChuan) || (devices.length > 1 ? devices[1] : devices[0]);
    if (devTho) {
      iForm.setFieldsValue({
        thietBiId: devTho.id,
        loaiHinh: 1, // Hiệu chuẩn
        soGiayChungNhan: `GCHC-DLVN-${dayjs().format('YYYY')}/142`,
        donViKiemDinh: 'Viện Trang thiết bị và Công trình Y tế (Bộ Y tế)',
        kiemDinhVien: 'ThS. Đỗ Hoàng Long (Chuyên viên đo lường cao cấp)',
        ngayKiemDinh: dayjs(),
        ngayHetHan: dayjs().add(12, 'month'),
        chiPhi: 6200000,
        quyChuanApDung: 'ĐLVN IEC 60601-2-12: Phương pháp hiệu chuẩn máy giúp thở y tế',
        ketQua: 1, // Đạt
        noiDungKetLuan: 'Hiệu chuẩn thể tích khí lưu thông VT sai số trung bình +2.1% (ngưỡng cho phép ±5%), nồng độ Oxy FiO2 sai lệch 0.5% O2, áp lực đường thở PEEP sai lệch 0.3 cmH2O. ĐẠT CHUẨN ĐO LƯỜNG LÂM SÀNG.',
      });
      message.info('Đã nạp mẫu hồ sơ Hiệu chuẩn đo lường thiết bị (Máy thở).');
    }
  };

  // Nạp toàn bộ dữ liệu mẫu KĐ và HC vào CSDL
  const handleSeedInspectionSample = async () => {
    try {
      message.loading({ content: 'Đang nạp 3 hồ sơ mẫu Kiểm định và Hiệu chuẩn chuẩn y tế...', key: 'seedKD' });
      const res = await apiClient.post('/BaoTriKiemDinh/kiem-dinh/nap-mau');
      if (res.data?.success) {
        message.success({ content: res.data.message || 'Đã nạp dữ liệu mẫu thành công!', key: 'seedKD' });
        fetchInspection();
        fetchStats();
        fetchDevices();
      }
    } catch (err) {
      message.error({ content: err.response?.data?.message || 'Lỗi khi nạp mẫu.', key: 'seedKD' });
    }
  };

  const handleDeleteI = async (id) => {
    if (!hasPermission(user?.role, 'baotri.create')) {
      notifyPermissionDenied(user, 'baotri.create', () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const res = await apiClient.delete(`/BaoTriKiemDinh/kiem-dinh/${id}`);
      if (res.data?.success) {
        message.success('Đã xóa bản ghi kiểm định');
        fetchInspection();
        fetchStats();
      }
    } catch {
      message.error('Không thể xóa bản ghi kiểm định');
    }
  };

  // Gia hạn nhanh kiểm định (+12 tháng)
  const handleQuickRenewI = async (record) => {
    try {
      const res = await apiClient.post(`/BaoTriKiemDinh/kiem-dinh/${record.id}/gia-han`, {
        ngayKiemDinh: new Date().toISOString(),
        donViKiemDinh: record.donViKiemDinh || 'Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng (Quatest)',
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đã gia hạn kiểm định 12 tháng thành công!');
        fetchInspection();
        fetchStats();
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể gia hạn kiểm định.');
    }
  };

  // Tự động tính ngày hết hạn khi thay đổi ngày kiểm định hoặc chu kỳ
  const handleInspectionDateChange = (date, months = 12) => {
    if (date) {
      iForm.setFieldsValue({
        ngayHetHan: date.add(months, 'month'),
      });
    }
  };

  // ==================== XỬ LÝ TAB 3: BÁO HỎNG ====================
  const handleOpenBModal = (record = null) => {
    setEditingB(record);
    bForm.resetFields();
    if (record) {
      bForm.setFieldsValue({
        thietBiId: record.thietBiId,
        ngayBao: dayjs(record.ngayBao),
        nguoiBao: record.nguoiBao,
        moTaLoi: record.moTaLoi,
        mucDoUuTien: record.mucDoUuTien,
        thoiGianNgungHoatDong: record.thoiGianNgungHoatDong,
      });
    } else {
      bForm.setFieldsValue({
        thietBiId: devices.length > 0 ? devices[0].id : undefined,
        ngayBao: dayjs(),
        mucDoUuTien: 1,
        thoiGianNgungHoatDong: 4,
      });
    }
    setIsBModalOpen(true);
  };

  const handleSaveB = async () => {
    try {
      const values = await bForm.validateFields();
      const payload = {
        moTaLoi: values.moTaLoi,
        mucDoUuTien: values.mucDoUuTien,
        thoiGianNgungHoatDong: values.thoiGianNgungHoatDong || 0,
      };

      if (editingB) {
        const res = await apiClient.put(`/BaoTriKiemDinh/bao-hong/${editingB.id}`, payload);
        if (res.data?.success) {
          message.success('Cập nhật phiếu báo hỏng thành công!');
          setIsBModalOpen(false);
          fetchBreakdown();
          fetchStats();
        }
      } else {
        payload.thietBiId = values.thietBiId;
        payload.ngayBao = values.ngayBao.toISOString();
        payload.nguoiBao = values.nguoiBao;
        const res = await apiClient.post('/BaoTriKiemDinh/bao-hong', payload);
        if (res.data?.success) {
          message.success('Lập phiếu báo hỏng thành công! Trạng thái thiết bị đã được chuyển sang "Đang sửa chữa".');
          setIsBModalOpen(false);
          fetchBreakdown();
          fetchStats();
        }
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Có lỗi khi lưu phiếu báo hỏng.');
    }
  };

  const handleDeleteB = async (id) => {
    try {
      const res = await apiClient.delete(`/BaoTriKiemDinh/bao-hong/${id}`);
      if (res.data?.success) {
        message.success('Đã xóa phiếu báo hỏng');
        fetchBreakdown();
        fetchStats();
      }
    } catch {
      message.error('Không thể xóa phiếu báo hỏng');
    }
  };

  // Nạp mẫu dữ liệu kiểm thử Bảo trì
  const handleFillSampleM = () => {
    if (devices.length > 0) {
      mForm.setFieldsValue({
        thietBiId: devices[0].id,
        ngayBaoTriDuKien: dayjs().add(5, 'day'),
        nguoiThucHien: 'Kiều Đức Anh',
        trangThai: 0,
        ghiChu: 'Bảo dưỡng định kỳ cấp 2: Vệ sinh khối quang học, cân chỉnh điện áp nguồn cao thế, tra dầu động cơ chuyển động bàn và đo kiểm tra độ an toàn rò điện tiếp đất.',
      });
      message.info('Đã nạp mẫu lịch bảo trì định kỳ.');
    }
  };

  // Nạp mẫu dữ liệu kiểm thử Kiểm định
  const handleFillSampleI = () => {
    if (devices.length > 0) {
      iForm.setFieldsValue({
        thietBiId: devices[0].id,
        donViKiemDinh: 'Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1 (Quatest 1)',
        ngayKiemDinh: dayjs(),
        ngayHetHan: dayjs().add(12, 'month'),
        ketQua: 1, // Đạt chuẩn
        ghiChu: 'Đã hoàn thành đo kiểm tra các chỉ tiêu an toàn bức xạ và liều chiếu theo QCVN 11:2018/BYT. Cấp tem kiểm định số KĐ-2026-8819.',
      });
      message.info('Đã nạp mẫu hồ sơ kiểm định an toàn.');
    }
  };

  // Xuất Sổ theo dõi Bảo trì định kỳ (Excel .xlsx chuẩn)
  const handleExportMaintenanceExcel = () => {
    if (!maintenanceList.length) {
      message.warning('Không có dữ liệu bảo trì để xuất.');
      return;
    }
    const headers = [
      'STT',
      'Mã Định Danh',
      'Tên Thiết Bị Y Tế',
      'Khoa / Phòng Quản Lý',
      'Ngày Bảo Trì Dự Kiến',
      'Kỹ Sư Phụ Trách',
      'Trạng Thái',
      'Ghi Chú Kỹ Thuật và Hạng Mục Bảo Dưỡng',
    ];
    const data = maintenanceList.map((m, index) => [
      index + 1,
      m.maDinhDanh || '',
      m.tenThietBi || '',
      m.tenKhoaPhong || '',
      m.ngayBaoTriDuKien ? dayjs(m.ngayBaoTriDuKien).format('DD/MM/YYYY HH:mm') : '',
      m.nguoiThucHien || '',
      m.trangThaiText || (m.trangThai === 2 ? 'Đã hoàn thành' : m.trangThai === 1 ? 'Đang thực hiện' : 'Chưa thực hiện'),
      m.ghiChu || '',
    ]);

    exportStyledExcel({
      fileName: 'SoTheoDoi_BaoTri_TTBYT_2026',
      sheetName: 'Lịch Bảo Trì TTBYT',
      title: 'SỔ THEO DÕI VÀ KẾ HOẠCH BẢO TRÌ BẢO DƯỠNG TRANG THIẾT BỊ Y TẾ',
      subTitle: 'HỆ THỐNG QUẢN LÝ TÀI SẢN BỆNH VIỆN MEDIASSET',
      headers,
      data,
      author: 'Phòng Vật tư TTBYT',
      columnWidths: [6, 18, 36, 25, 22, 22, 18, 45],
      signatures: true,
    });
    message.success(`Đã xuất file Excel cho ${maintenanceList.length} lịch bảo trì!`);
  };

  // Mở modal in ấn
  const handleOpenPrint = (type, record) => {
    setPrintData({ type, record });
    setIsPrintModalOpen(true);
  };

  const handleExecutePrint = () => {
    printHtmlElement('print-bao-tri-kiem-dinh-area', {
      title: `BienBan_${printData?.type === 'kiemDinh' ? 'KiemDinh' : 'BaoTri'}_${printData?.record?.maDinhDanh || 'TTBYT'}`,
      landscape: false,
    });
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    message.loading({ content: 'Đang khởi tạo file PDF Biên bản...', key: 'pdfBK' });
    try {
      await exportElementToPdf('print-bao-tri-kiem-dinh-area', `BienBan_${printData?.type === 'kiemDinh' ? 'KiemDinh' : 'BaoTri'}_${printData?.record?.maDinhDanh || 'TTBYT'}`, { landscape: false });
      message.success({ content: 'Xuất file PDF thành công!', key: 'pdfBK' });
    } catch {
      message.error({ content: 'Lỗi khi tạo file PDF.', key: 'pdfBK' });
    } finally {
      setExportingPdf(false);
    }
  };

  // Xuất sổ theo dõi Kiểm định và Hiệu chuẩn (Excel .xlsx chuẩn)
  const handleExportInspectionExcel = () => {
    if (!inspectionList.length) {
      message.warning('Không có dữ liệu kiểm định để xuất.');
      return;
    }
    const headers = [
      'STT',
      'Mã Định Danh',
      'Số Giấy Chứng Nhận / Số Tem',
      'Tên Thiết Bị Y Tế',
      'Model / Serial',
      'Khoa / Phòng Quản Lý',
      'Diện Quy Định Bắt Buộc',
      'Hình Thức Thực Hiện',
      'Đơn Vị Đo Kiểm',
      'Kiểm Định Viên / Kỹ Sư',
      'Quy Chuẩn Đo Lường Áp Dụng',
      'Chi Phí Thực Hiện (VNĐ)',
      'Ngày Thực Hiện',
      'Ngày Hết Hạn Hiệu Lực',
      'Tình Trạng Hạn An Toàn',
      'Kết Luận Đạt / Không Đạt',
    ];
    const data = inspectionList.map((k, index) => {
      let dienBatBuoc = 'Không bắt buộc';
      if (k.canKiemDinh && k.canHieuChuan) dienBatBuoc = 'Bắt buộc Kiểm định và Hiệu chuẩn';
      else if (k.canKiemDinh) dienBatBuoc = 'Bắt buộc Kiểm định';
      else if (k.canHieuChuan) dienBatBuoc = 'Bắt buộc Hiệu chuẩn (Đo lường ĐLVN)';

      return [
        index + 1,
        k.maDinhDanh || '',
        k.soGiayChungNhan || '',
        k.tenThietBi || '',
        `${k.model || ''} / ${k.soSerial || ''}`,
        k.tenKhoaPhong || '',
        dienBatBuoc,
        k.loaiHinhText || (k.loaiHinh === 1 ? 'Hiệu chuẩn đo lường' : 'Kiểm định kỹ thuật'),
        k.donViKiemDinh || '',
        k.kiemDinhVien || '',
        k.quyChuanApDung || '',
        k.chiPhi ? new Intl.NumberFormat('vi-VN').format(k.chiPhi) : '0',
        k.ngayKiemDinh ? dayjs(k.ngayKiemDinh).format('DD/MM/YYYY') : '',
        k.ngayHetHan ? dayjs(k.ngayHetHan).format('DD/MM/YYYY') : '',
        k.mucDoCanhBao === 'QuaHan' ? 'Quá hạn an toàn' : k.mucDoCanhBao === 'SapHetHan' ? 'Sắp hết hạn (≤ 30 ngày)' : 'Còn hạn hiệu lực',
        k.ketQuaText || (k.ketQua === 1 ? 'Đạt chuẩn' : 'Không đạt'),
      ];
    });

    const columnWidths = [6, 16, 22, 32, 22, 24, 28, 22, 32, 22, 32, 18, 16, 16, 22, 20];

    exportStyledExcel({
      fileName: 'SoTheoDoi_KiemDinh_HieuChuan_TTBYT_2026',
      sheetName: 'Kiểm Định và Hiệu Chuẩn',
      title: 'SỔ THEO DÕI KIỂM ĐỊNH AN TOÀN VÀ HIỆU CHUẨN ĐO LƯỜNG TRANG THIẾT BỊ Y TẾ',
      subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
      headers,
      data,
      columnWidths,
      signatures: true,
    });

    message.success(`Đã xuất Sổ kiểm định và hiệu chuẩn cho ${inspectionList.length} thiết bị ra file Excel thành công!`);
  };

  // Xuất Báo cáo sự cố và Báo hỏng (Excel .xlsx chuẩn)
  const handleExportBreakdownExcel = () => {
    if (!breakdownList.length) {
      message.warning('Không có dữ liệu báo hỏng để xuất.');
      return;
    }
    const headers = [
      'STT',
      'Mã Định Danh',
      'Tên Thiết Bị Y Tế',
      'Khoa / Phòng',
      'Ngày Báo Hỏng',
      'Người Báo Hỏng',
      'Mức Độ Ưu Tiên',
      'Thời Gian Dừng Máy (Giờ)',
      'Hiện Tượng Hư Hỏng',
      'Trạng Thái Xử Lý',
      'Kỹ Sư Nghiệm Thu',
      'Kết Quả Khắc Phục',
    ];
    const data = breakdownList.map((b, index) => [
      index + 1,
      b.maDinhDanh || '',
      b.tenThietBi || '',
      b.tenKhoaPhong || '',
      b.ngayBao ? dayjs(b.ngayBao).format('DD/MM/YYYY HH:mm') : '',
      b.nguoiBao || '',
      b.mucDoUuTienText || '',
      b.thoiGianNgungHoatDong || 0,
      b.moTaLoi || '',
      b.daXuLy ? 'Đã hoàn thành sửa chữa' : 'Chờ xử lý kỹ thuật',
      b.nguoiXuLy || '',
      b.ketQuaXuLy || '',
    ]);

    const columnWidths = [6, 18, 36, 24, 20, 22, 18, 16, 38, 22, 24, 40];

    exportStyledExcel({
      fileName: 'BaoCao_SuCo_BaoHong_TTBYT',
      sheetName: 'Sự Cố và Sửa Chữa',
      title: 'BÁO CÁO TỔNG HỢP SỰ CỐ VÀ SỬA CHỮA THIẾT BỊ Y TẾ',
      subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
      headers,
      data,
      columnWidths,
      signatures: true,
    });

    message.success(`Đã xuất báo cáo ${breakdownList.length} sự cố ra file Excel thành công!`);
  };

  // Cấu hình cột Bảng Bảo trì
  const mColumns = [
    {
      title: 'Mã định danh',
      dataIndex: 'maDinhDanh',
      key: 'maDinhDanh',
      width: 160,
      render: (text) => <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{text}</Text>,
    },
    {
      title: 'Thiết bị và Khoa phòng',
      key: 'thietBi',
      width: 260,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 240 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <Tooltip title={r.tenKhoaPhong}>
            <Text type="secondary" ellipsis style={{ fontSize: '12px', display: 'block', maxWidth: 240 }}>{r.tenKhoaPhong}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Ngày bảo trì dự kiến',
      dataIndex: 'ngayBaoTriDuKien',
      key: 'ngayBaoTriDuKien',
      width: 160,
      render: (date) => dayjs(date).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Người thực hiện',
      dataIndex: 'nguoiThucHien',
      key: 'nguoiThucHien',
      width: 170,
      ellipsis: { showTitle: false },
      render: (text) =>
        text ? (
          <Tooltip title={text}>
            <Text ellipsis style={{ display: 'block', maxWidth: 150 }}>{text}</Text>
          </Tooltip>
        ) : (
          <Text type="secondary" italic>Chưa phân công</Text>
        ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 150,
      render: (st, r) => {
        let color = 'default';
        if (st === 0) color = 'default';
        if (st === 1) color = 'processing';
        if (st === 2) color = 'success';
        if (st === 3) color = 'error';
        return <Tag color={color}>{r.trangThaiText}</Tag>;
      },
    },
    {
      title: 'Ghi chú kỹ thuật',
      dataIndex: 'ghiChu',
      key: 'ghiChu',
      width: 220,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text || 'Không có ghi chú'}>
          <Text ellipsis style={{ display: 'block', maxWidth: 200 }}>{text || '-'}</Text>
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
        <Space size="small">
          <Tooltip title="In Phiếu Bảo Dưỡng">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => handleOpenPrint('baoTri', r)} style={{ color: '#0f4c81' }} />
          </Tooltip>
          {r.trangThai !== 2 && (
            <Tooltip title="Nghiệm thu hoàn thành bảo trì">
              <Button
                size="small"
                type="primary"
                icon={<CheckOutlined />}
                style={{ backgroundColor: '#52c41a' }}
                onClick={() => handleQuickCompleteM(r)}
              />
            </Tooltip>
          )}
          <Tooltip title="Sửa lịch">
            <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenMModal(r)} />
          </Tooltip>
          <Tooltip title="Xóa lịch">
            <Popconfirm title="Xóa lịch bảo trì này?" onConfirm={() => handleDeleteM(r.id)} okText="Xóa" cancelText="Hủy">
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // Cấu hình cột Bảng Kiểm định và Hiệu chuẩn
  const iColumns = [
    {
      title: 'Mã TB và Số GCN/Tem',
      key: 'maSoGcn',
      width: 175,
      render: (_, r) => (
        <div>
          <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace', fontSize: 13 }}>{r.maDinhDanh}</Text>
          {r.soGiayChungNhan && (
            <div style={{ marginTop: 2 }}>
              <Tooltip title={r.soGiayChungNhan}>
                <Tag color="cyan" style={{ fontSize: 11, padding: '0 4px', margin: 0, fontFamily: 'monospace', maxWidth: 155, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block' }}>
                  {r.soGiayChungNhan}
                </Tag>
              </Tooltip>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Thiết bị và Khoa phòng',
      key: 'thietBi',
      width: 260,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={`${r.tenThietBi}${r.model ? ` - Model: ${r.model}` : ''}`}>
            <Text strong ellipsis style={{ color: '#1e293b', display: 'block', maxWidth: 240 }}>
              {r.tenThietBi}
            </Text>
          </Tooltip>
          {r.model && (
            <Tooltip title={`Model: ${r.model}`}>
              <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', maxWidth: 240 }}>
                Model: {r.model}
              </Text>
            </Tooltip>
          )}
          <Tooltip title={r.tenKhoaPhong}>
            <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', maxWidth: 240 }}>
              <ApartmentOutlined style={{ marginRight: 4 }} />
              {r.tenKhoaPhong}
            </Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Diện bắt buộc',
      key: 'dienBatBuoc',
      width: 155,
      render: (_, r) => {
        if (r.canKiemDinh && r.canHieuChuan) {
          return <Tag color="blue" style={{ fontSize: 11 }}>Bắt buộc KĐ và HC</Tag>;
        }
        if (r.canKiemDinh) {
          return <Tag color="cyan" style={{ fontSize: 11 }}>Bắt buộc KĐ (TT05)</Tag>;
        }
        if (r.canHieuChuan) {
          return <Tag color="purple" style={{ fontSize: 11 }}>Bắt buộc HC (ĐLVN)</Tag>;
        }
        return <Tag color="default" style={{ fontSize: 11 }}>Không bắt buộc</Tag>;
      },
    },
    {
      title: 'Hình thức',
      dataIndex: 'loaiHinh',
      key: 'loaiHinh',
      width: 140,
      render: (lh) => {
        if (lh === 1) {
          return <Tag color="purple" style={{ fontWeight: 600 }}><ExperimentOutlined style={{ marginRight: 4 }} />Hiệu chuẩn</Tag>;
        }
        if (lh === 2) {
          return <Tag color="cyan" style={{ fontWeight: 600 }}><SafetyCertificateOutlined style={{ marginRight: 4 }} />KĐ và HC</Tag>;
        }
        return <Tag color="geekblue" style={{ fontWeight: 600 }}><SafetyCertificateOutlined style={{ marginRight: 4 }} />Kiểm định</Tag>;
      },
    },
    {
      title: 'Đơn vị và Kỹ sư thực hiện',
      key: 'donViKiemDinh',
      width: 220,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.donViKiemDinh}>
            <Text ellipsis style={{ fontWeight: 500, color: '#334155', fontSize: 12, display: 'block', maxWidth: 200 }}>{r.donViKiemDinh}</Text>
          </Tooltip>
          {r.kiemDinhVien && (
            <Tooltip title={`KĐV: ${r.kiemDinhVien}`}>
              <Text ellipsis style={{ fontSize: 11, color: '#64748b', marginTop: 2, display: 'block', maxWidth: 200 }}>
                KĐV: {r.kiemDinhVien}
              </Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: 'Quy chuẩn và Chi phí',
      key: 'quyChuanChiPhi',
      width: 170,
      render: (_, r) => (
        <div>
          <Tooltip title={r.quyChuanApDung || 'QCVN / ĐLVN'}>
            <Text ellipsis style={{ fontSize: 11, color: '#475569', display: 'block', maxWidth: 150 }}>{r.quyChuanApDung || 'QCVN / ĐLVN'}</Text>
          </Tooltip>
          {r.chiPhi > 0 && (
            <div style={{ fontSize: 12, fontWeight: 600, color: '#059669', marginTop: 2 }}>
              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(r.chiPhi)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Thời hạn và Cảnh báo',
      key: 'thoiHan',
      width: 180,
      render: (_, r) => {
        let tagColor = 'success';
        let tagText = `Còn hạn (${r.soNgayConLai} ngày)`;
        if (r.mucDoCanhBao === 'QuaHan') {
          tagColor = 'error';
          tagText = `Quá hạn (${Math.abs(r.soNgayConLai)} ngày)`;
        } else if (r.mucDoCanhBao === 'SapHetHan') {
          tagColor = 'warning';
          tagText = `Sắp hết hạn (${r.soNgayConLai} ngày)`;
        }

        return (
          <div>
            <div style={{ fontSize: 12 }}>Hạn: <strong>{dayjs(r.ngayHetHan).format('DD/MM/YYYY')}</strong></div>
            <div style={{ marginTop: 2 }}>
              <Tag color={tagColor} style={{ fontSize: 11 }}>{tagText}</Tag>
            </div>
          </div>
        );
      },
    },
    {
      title: 'Kết quả',
      dataIndex: 'ketQua',
      key: 'ketQua',
      width: 120,
      align: 'center',
      render: (kq, r) => (
        <Tag color={kq === 1 ? 'success' : 'error'} style={{ fontWeight: 600 }}>
          {kq === 1 ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />} {r.ketQuaText || (kq === 1 ? 'Đạt chuẩn' : 'Không đạt')}
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 175,
      fixed: 'right',
      align: 'center',
      render: (_, r) => (
        <Space size="small">
          <Tooltip title={`In ${r.loaiHinh === 1 ? 'Biên bản Hiệu chuẩn' : 'Giấy chứng nhận Kiểm định'} A4`}>
            <Button size="small" icon={<PrinterOutlined />} onClick={() => handleOpenPrint('kiemDinh', r)} style={{ color: '#0f4c81', borderColor: '#93c5fd' }} />
          </Tooltip>
          <Tooltip title="Tự động gia hạn chu kỳ (+12 tháng)">
            <Popconfirm
              title={`Gia hạn hồ sơ ${r.loaiHinh === 1 ? 'hiệu chuẩn' : 'kiểm định'} cho ${r.maDinhDanh}?`}
              description="Tự động gia hạn thêm chu kỳ định kỳ từ ngày hôm nay và xác nhận đạt chuẩn an toàn."
              onConfirm={() => handleQuickRenewI(r)}
              okText="Gia hạn"
              cancelText="Hủy"
            >
              <Button
                size="small"
                type="primary"
                icon={<SafetyCertificateOutlined />}
                style={{ backgroundColor: '#10b981', borderColor: '#10b981' }}
              />
            </Popconfirm>
          </Tooltip>
          <Tooltip title="Sửa hồ sơ">
            <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenIModal(r)} />
          </Tooltip>
          <Tooltip title="Xóa">
            <Popconfirm title="Xóa hồ sơ kiểm định / hiệu chuẩn này?" onConfirm={() => handleDeleteI(r.id)} okText="Xóa" cancelText="Hủy">
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // Cấu hình cột Bảng Báo hỏng
  const bColumns = [
    {
      title: 'Mã định danh',
      dataIndex: 'maDinhDanh',
      key: 'maDinhDanh',
      width: 160,
      render: (text) => <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{text}</Text>,
    },
    {
      title: 'Thiết bị và Khoa phòng',
      key: 'thietBi',
      width: 260,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 240 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <Tooltip title={r.tenKhoaPhong}>
            <Text type="secondary" ellipsis style={{ fontSize: '12px', display: 'block', maxWidth: 240 }}>{r.tenKhoaPhong}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Ngày báo',
      dataIndex: 'ngayBao',
      key: 'ngayBao',
      width: 145,
      render: (date) => dayjs(date).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Người báo hỏng',
      dataIndex: 'nguoiBao',
      key: 'nguoiBao',
      width: 165,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text}>
          <Text ellipsis style={{ display: 'block', maxWidth: 145 }}>{text}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Mức độ ưu tiên',
      dataIndex: 'mucDoUuTien',
      key: 'mucDoUuTien',
      width: 140,
      render: (md, r) => {
        let color = 'default';
        if (md === 1) color = 'processing';
        if (md === 2) color = 'warning';
        if (md === 3) color = 'error';
        return <Tag color={color}>{r.mucDoUuTienText}</Tag>;
      },
    },
    {
      title: 'Mô tả sự cố lỗi',
      dataIndex: 'moTaLoi',
      key: 'moTaLoi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text || 'Không có mô tả'}>
          <Text ellipsis style={{ display: 'block', maxWidth: 220 }}>{text || '-'}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Downtime',
      dataIndex: 'thoiGianNgungHoatDong',
      key: 'thoiGianNgungHoatDong',
      width: 100,
      render: (val) => `${val}h`,
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 105,
      fixed: 'right',
      align: 'center',
      render: (_, r) => (
        <Space size="small">
          <Tooltip title="Sửa phiếu">
            <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenBModal(r)} />
          </Tooltip>
          <Tooltip title="Xóa">
            <Popconfirm title="Xóa phiếu báo hỏng?" onConfirm={() => handleDeleteB(r.id)} okText="Xóa" cancelText="Hủy">
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Tiêu đề và nút bấm chung */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <Title level={4} style={{ margin: 0, color: '#0f4c81' }}>
            Bảo trì, Kiểm định và Xử lý Báo hỏng Kỹ thuật
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Giám sát thời hạn kiểm định/hiệu chuẩn định kỳ, quản lý lịch bảo dưỡng và điều phối sửa chữa sự cố hỏng hóc.
          </Text>
        </div>

        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              fetchStats();
              fetchMaintenance();
              fetchInspection();
              fetchBreakdown();
            }}
            loading={loading}
          >
            Làm mới
          </Button>
        </Space>
      </div>

      {/* Thông báo phân quyền nếu người dùng không phải Kỹ sư / Admin */}
      {!hasPermission(user?.role, 'baotri.create') && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            <span>
              Chế độ theo dõi kỹ thuật: Bạn đang đăng nhập với vai trò <strong>{user?.roleName || 'Cán bộ y tế'}</strong>.
            </span>
          }
          description="Bạn có quyền tra cứu lịch sử bảo dưỡng và hồ sơ kiểm định an toàn của thiết bị. Quyền Lập lịch bảo trì, Nghiệm thu kỹ thuật và Cập nhật giấy chứng nhận kiểm định thuộc thẩm quyền của Kỹ sư TTBYT và Quản trị viên (Admin)."
          style={{ marginBottom: '4px', borderRadius: 8 }}
          action={
            <Button size="small" type="link" onClick={() => setIsLoginModalOpen(true)}>
              Đổi tài khoản Kỹ sư
            </Button>
          }
        />
      )}

      {/* 2. Thẻ KPI tổng quan */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => setActiveTab('baoTri')}
            style={{ borderRadius: '8px', borderLeft: '4px solid #1677ff', cursor: 'pointer' }}
          >
            <Statistic
              title={<Text type="secondary">Lịch bảo trì (Tổng / Đang làm)</Text>}
              value={`${stats.tongLichBaoTri} / ${stats.baoTriDangThucHien}`}
              prefix={<ToolOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => setActiveTab('kiemDinh')}
            style={{ borderRadius: '8px', borderLeft: '4px solid #faad14', cursor: 'pointer' }}
          >
            <Statistic
              title={<Text type="secondary">Kiểm định sắp hết hạn (≤ 30 ngày)</Text>}
              value={stats.kiemDinhSapHetHan}
              prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#faad14', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => setActiveTab('kiemDinh')}
            style={{ borderRadius: '8px', borderLeft: '4px solid #52c41a', cursor: 'pointer' }}
          >
            <Statistic
              title={<Text type="secondary">Tổng số hồ sơ kiểm định</Text>}
              value={stats.tongLichKiemDinh}
              prefix={<SafetyCertificateOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a', fontWeight: 600 }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => setActiveTab('baoHong')}
            style={{ borderRadius: '8px', borderLeft: '4px solid #ff4d4f', cursor: 'pointer' }}
          >
            <Statistic
              title={<Text type="secondary">Phiếu báo hỏng (Khẩn cấp / Cao)</Text>}
              value={`${stats.tongPhieuBaoHong} / ${stats.baoHongKhanCap}`}
              prefix={<AlertOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ color: '#ff4d4f', fontWeight: 600 }}
            />
          </Card>
        </Col>
      </Row>

      {/* 3. Cụm Tabs chức năng chính */}
      <Card bordered={false} style={{ borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key)}
          items={[
            // TAB 1: BẢO TRÌ
            {
              key: 'baoTri',
              label: (
                <Space>
                  <ToolOutlined />
                  <span>Lịch bảo trì định kỳ</span>
                  <Badge count={stats.baoTriDangThucHien} style={{ backgroundColor: '#1677ff' }} />
                </Space>
              ),
              children: (
                <div>
                  <Row gutter={[16, 16]} style={{ marginBottom: '16px' }} justify="space-between">
                    <Col xs={24} md={14}>
                      <Space wrap>
                        <Input
                          placeholder="Tìm theo Mã TB, Tên TB, Kỹ sư..."
                          prefix={<SearchOutlined />}
                          value={mKeyword}
                          onChange={(e) => setMKeyword(e.target.value)}
                          onPressEnter={fetchMaintenance}
                          style={{ width: 280 }}
                          allowClear
                        />
                        <Select
                          placeholder="Trạng thái bảo trì"
                          value={mStatus}
                          onChange={(val) => setMStatus(val)}
                          allowClear
                          style={{ width: 180 }}
                        >
                          <Option value={0}>Lên lịch</Option>
                          <Option value={1}>Đang thực hiện</Option>
                          <Option value={2}>Hoàn thành</Option>
                          <Option value={3}>Đã hủy</Option>
                        </Select>
                        <Button type="primary" onClick={fetchMaintenance} style={{ backgroundColor: '#0f4c81' }}>
                          Lọc
                        </Button>
                      </Space>
                    </Col>
                    <Col xs={24} md={10} style={{ textAlign: 'right' }}>
                      <Space>
                        <Button
                          icon={<FileExcelOutlined />}
                          onClick={handleExportMaintenanceExcel}
                          style={{ color: '#16a34a', borderColor: '#86efac' }}
                        >
                          Xuất Sổ Bảo Trì
                        </Button>
                        <Button
                          type="primary"
                          icon={<PlusOutlined />}
                          onClick={() => handleOpenMModal()}
                          style={{ backgroundColor: '#0f4c81' }}
                        >
                          Lập lịch bảo trì mới
                        </Button>
                      </Space>
                    </Col>
                  </Row>

                  <Table
                    columns={mColumns}
                    dataSource={maintenanceList}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    bordered
                    size="middle"
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              ),
            },

            // TAB 2: KIỂM ĐỊNH
            {
              key: 'kiemDinh',
              label: (
                <Space>
                  <SafetyCertificateOutlined />
                  <span>Kiểm định và Hiệu chuẩn</span>
                  {stats.kiemDinhSapHetHan > 0 && (
                    <Badge count={stats.kiemDinhSapHetHan} style={{ backgroundColor: '#faad14' }} />
                  )}
                </Space>
              ),
              children: (
                <div>
                  {stats.kiemDinhSapHetHan > 0 && (
                    <Alert
                      message={`Có ${stats.kiemDinhSapHetHan} thiết bị y tế sắp hết hạn kiểm định trong vòng 30 ngày tới. Vui lòng liên hệ đơn vị đo lường để lập kế hoạch tái kiểm định bắt buộc.`}
                      type="warning"
                      showIcon
                      style={{ marginBottom: '16px' }}
                    />
                  )}

                  <Row gutter={[16, 16]} style={{ marginBottom: '16px' }} justify="space-between" align="middle">
                    <Col xs={24} lg={15}>
                      <Space wrap size="middle">
                        <Input
                          placeholder="Tìm Mã TB, Tên TB, Số GCN, Đơn vị..."
                          prefix={<SearchOutlined />}
                          value={iKeyword}
                          onChange={(e) => setIKeyword(e.target.value)}
                          onPressEnter={fetchInspection}
                          style={{ width: 230 }}
                          allowClear
                        />
                        <Select
                          placeholder="Hình thức thực hiện"
                          value={iLoaiHinh}
                          onChange={(val) => setILoaiHinh(val)}
                          allowClear
                          style={{ width: 170 }}
                        >
                          <Option value={0}>Kiểm định an toàn</Option>
                          <Option value={1}>Hiệu chuẩn đo lường</Option>
                          <Option value={2}>Kiểm định và Hiệu chuẩn</Option>
                        </Select>
                        <Select
                          placeholder="Cảnh báo hạn"
                          value={iWarning}
                          onChange={(val) => setIWarning(val)}
                          allowClear
                          style={{ width: 160 }}
                        >
                          <Option value="SapHetHan">Sắp hết hạn (≤ 30 ngày)</Option>
                          <Option value="QuaHan">Đã quá hạn an toàn</Option>
                          <Option value="ConHan">Còn hạn hiệu lực</Option>
                        </Select>
                        <Space size="small" style={{ background: '#f1f5f9', padding: '4px 10px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                          <Switch
                            checked={iChiCanThucHien}
                            onChange={(checked) => setIChiCanThucHien(checked)}
                            size="small"
                          />
                          <span style={{ fontSize: 12, fontWeight: 500, color: '#334155' }}>Chỉ diện bắt buộc</span>
                        </Space>
                        <Button type="primary" onClick={fetchInspection} style={{ backgroundColor: '#0f4c81' }}>
                          Lọc
                        </Button>
                      </Space>
                    </Col>
                    <Col xs={24} lg={9} style={{ textAlign: 'right' }}>
                      <Space wrap>
                        <Button
                          icon={<SyncOutlined />}
                          onClick={handleSeedInspectionSample}
                          style={{ color: '#0284c7', borderColor: '#7dd3fc' }}
                          title="Nạp dữ liệu mẫu Kiểm định an toàn và Hiệu chuẩn đo lường để kiểm thử"
                        >
                          Nạp mẫu KĐ và HC
                        </Button>
                        <Button
                          icon={<FileExcelOutlined />}
                          onClick={handleExportInspectionExcel}
                          style={{ color: '#16a34a', borderColor: '#86efac' }}
                        >
                          Xuất Sổ KĐ/HC
                        </Button>
                        <Button
                          type="primary"
                          icon={<PlusOutlined />}
                          onClick={() => handleOpenIModal()}
                          style={{ backgroundColor: '#0f4c81' }}
                        >
                          Ghi nhận KĐ/HC mới
                        </Button>
                      </Space>
                    </Col>
                  </Row>

                  <Table
                    columns={iColumns}
                    dataSource={inspectionList}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    bordered
                    size="middle"
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              ),
            },

            // TAB 3: BÁO HỎNG
            {
              key: 'baoHong',
              label: (
                <Space>
                  <AlertOutlined />
                  <span>Phiếu báo hỏng và Sửa chữa</span>
                  {stats.tongPhieuBaoHong > 0 && (
                    <Badge count={stats.tongPhieuBaoHong} style={{ backgroundColor: '#ff4d4f' }} />
                  )}
                </Space>
              ),
              children: (
                <div>
                  <Row gutter={[16, 16]} style={{ marginBottom: '16px' }} justify="space-between">
                    <Col xs={24} md={14}>
                      <Space wrap>
                        <Input
                          placeholder="Tìm theo Mã TB, Người báo, Mô tả lỗi..."
                          prefix={<SearchOutlined />}
                          value={bKeyword}
                          onChange={(e) => setBKeyword(e.target.value)}
                          onPressEnter={fetchBreakdown}
                          style={{ width: 280 }}
                          allowClear
                        />
                        <Select
                          placeholder="Mức độ ưu tiên"
                          value={bPriority}
                          onChange={(val) => setBPriority(val)}
                          allowClear
                          style={{ width: 180 }}
                        >
                          <Option value={0}>Thấp</Option>
                          <Option value={1}>Trung bình</Option>
                          <Option value={2}>Cao</Option>
                          <Option value={3}>Khẩn cấp</Option>
                        </Select>
                        <Button type="primary" onClick={fetchBreakdown} style={{ backgroundColor: '#0f4c81' }}>
                          Lọc
                        </Button>
                      </Space>
                    </Col>
                    <Col xs={24} md={10} style={{ textAlign: 'right' }}>
                      <Space>
                        <Button
                          icon={<FileExcelOutlined />}
                          onClick={handleExportBreakdownExcel}
                          style={{ color: '#16a34a', borderColor: '#86efac' }}
                        >
                          Xuất Báo Cáo
                        </Button>
                        <Button
                          type="primary"
                          danger
                          icon={<PlusOutlined />}
                          onClick={() => handleOpenBModal()}
                        >
                          Lập phiếu báo hỏng
                        </Button>
                      </Space>
                    </Col>
                  </Row>

                  <Table
                    columns={bColumns}
                    dataSource={breakdownList}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    bordered
                    size="middle"
                    scroll={{ x: 'max-content' }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* MODAL 1: Lập / Sửa Lịch Bảo trì */}
      <Modal
        title={editingM ? 'Cập nhật Lịch Bảo trì' : 'Lập Lịch Bảo trì Định kỳ'}
        open={isMModalOpen}
        onOk={handleSaveM}
        onCancel={() => setIsMModalOpen(false)}
        okText="Lưu lịch"
        cancelText="Đóng"
        destroyOnClose
      >
        <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 8, padding: "10px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: "#0369a1", fontSize: 13 }}>Quy trình kiểm tra bảo dưỡng định kỳ trang thiết bị y tế.</Text><Button size="small" type="dashed" onClick={handleFillSampleM}>Nạp mẫu kiểm thử</Button></div>
        <Form form={mForm} layout="vertical">
          {!editingM && (
            <Form.Item name="thietBiId" label="Thiết bị y tế" rules={[{ required: true, message: 'Chọn thiết bị' }]}>
              <ThietBiRemoteSelect
                placeholder="Tìm mã định danh hoặc tên thiết bị bảo trì..."
                disableItem={(d) =>
                  d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                  d.trangThai === 'ChoThuHoi' || d.trangThai === 'ChoThanhLy' || d.trangThai === 'DaThanhLy'
                }
                formatLabel={(d) => {
                  const isLocked = d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                    d.trangThai === 'ChoThuHoi' || d.trangThai === 'ChoThanhLy' || d.trangThai === 'DaThanhLy';
                  return `${d.maDinhDanh} - ${d.tenThietBi} (${d.tenKhoaPhong})${isLocked ? ' [ĐÃ THU HỒI / THANH LÝ - KHÓA]' : ''}`;
                }}
              />
            </Form.Item>
          )}

          <Form.Item name="ngayBaoTriDuKien" label="Ngày bảo trì dự kiến" rules={[{ required: true, message: 'Chọn ngày' }]}>
            <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item name="nguoiThucHien" label="Kỹ sư / Đơn vị thực hiện">
            <AutoComplete
              options={kySuOptions}
              placeholder="Chọn hoặc nhập tên kỹ sư / đơn vị thực hiện..."
              filterOption={(input, option) =>
                (option?.value ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>

          <Form.Item name="trangThai" label="Trạng thái tiến độ" rules={[{ required: true }]}>
            <Select>
              <Option value={0}>Lên lịch</Option>
              <Option value={1}>Đang thực hiện</Option>
              <Option value={2}>Hoàn thành</Option>
              <Option value={3}>Đã hủy</Option>
            </Select>
          </Form.Item>

          <Form.Item name="ghiChu" label="Ghi chú kỹ thuật và Nội dung bảo dưỡng">
            <Input.TextArea rows={2} placeholder="Kiểm tra cảm biến, tra dầu mỡ, hiệu chỉnh dòng điện..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* MODAL 2: Ghi nhận Kiểm định và Hiệu chuẩn */}
      <Modal
        title={editingI ? 'Cập nhật Hồ sơ Kiểm định / Hiệu chuẩn' : 'Ghi nhận Kết quả Kiểm định an toàn và Hiệu chuẩn đo lường'}
        open={isIModalOpen}
        onOk={handleSaveI}
        onCancel={() => setIsIModalOpen(false)}
        okText="Lưu hồ sơ"
        cancelText="Đóng"
        width={720}
        destroyOnClose
      >
        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "10px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <Text style={{ color: "#15803d", fontSize: 13, fontWeight: 600 }}>Kiểm định an toàn kỹ thuật và hiệu chuẩn đo lường thiết bị</Text>
            <div style={{ fontSize: 11, color: '#166534' }}>Đo kiểm tra các chỉ tiêu an toàn bức xạ, an toàn điện môi và sai số đo lường lâm sàng.</div>
          </div>
          <Space>
            <Button size="small" type="dashed" onClick={handleFillSampleKD} style={{ color: '#0369a1', borderColor: '#38bdf8' }}>
              Mẫu KĐ (X-Quang)
            </Button>
            <Button size="small" type="dashed" onClick={handleFillSampleHC} style={{ color: '#7c3aed', borderColor: '#c084fc' }}>
              Mẫu HC (Máy thở)
            </Button>
          </Space>
        </div>
        <Form form={iForm} layout="vertical">
          <Row gutter={16}>
            {!editingI && (
              <Col xs={24} sm={14}>
                <Form.Item name="thietBiId" label="Thiết bị y tế thực hiện" rules={[{ required: true, message: 'Chọn thiết bị' }]}>
                  <ThietBiRemoteSelect
                    placeholder="Tìm mã định danh hoặc tên thiết bị y tế..."
                    onSelectDevice={(dev) => {
                      if (!dev) return;
                      let autoLoaiHinh;
                      if (dev.canKiemDinh && dev.canHieuChuan) autoLoaiHinh = 2;
                      else if (dev.canHieuChuan) autoLoaiHinh = 1;
                      else if (dev.canKiemDinh) autoLoaiHinh = 0;

                      const cycleMonths =
                        autoLoaiHinh === 1
                          ? dev.chuKyHieuChuanThang || 12
                          : dev.chuKyKiemDinhThang || 12;
                      const baseDate = iForm.getFieldValue('ngayKiemDinh') || dayjs();
                      iForm.setFieldsValue({
                        loaiHinh: autoLoaiHinh,
                        ngayHetHan: baseDate.add(cycleMonths, 'month'),
                        quyChuanApDung: dev.quyChuanKiemDinh || undefined,
                      });
                    }}
                    disableItem={(d) =>
                      d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                      d.trangThai === 'ChoThuHoi' || d.trangThai === 'ChoThanhLy' || d.trangThai === 'DaThanhLy'
                    }
                    formatLabel={(d) => {
                      const isLocked = d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                        d.trangThai === 'ChoThuHoi' || d.trangThai === 'ChoThanhLy' || d.trangThai === 'DaThanhLy';
                      let tagNote = '';
                      if (isLocked) tagNote = ' [ĐÃ THU HỒI / THANH LÝ - KHÓA]';
                      else if (d.canKiemDinh && d.canHieuChuan) tagNote = ' [KĐ và HC bắt buộc]';
                      else if (d.canKiemDinh) tagNote = ' [Bắt buộc KĐ]';
                      else if (d.canHieuChuan) tagNote = ' [Bắt buộc HC]';
                      return `${d.maDinhDanh} - ${d.tenThietBi} (${d.tenKhoaPhong})${tagNote}`;
                    }}
                  />
                </Form.Item>
              </Col>
            )}
            <Col xs={24} sm={editingI ? 12 : 10}>
              <Form.Item name="loaiHinh" label="Hình thức thực hiện" rules={[{ required: true, message: 'Chọn hình thức' }]}>
                <Select>
                  <Option value={0}>🛡️ Kiểm định kỹ thuật an toàn (Verification)</Option>
                  <Option value={1}>⚖️ Hiệu chuẩn đo lường (Calibration)</Option>
                  <Option value={2}>🔄 Kiểm định và Hiệu chuẩn đồng thời</Option>
                </Select>
              </Form.Item>
            </Col>
            {editingI && (
              <Col xs={24} sm={12}>
                <Form.Item name="soGiayChungNhan" label="Số Giấy chứng nhận / Số Tem">
                  <Input placeholder="VD: GCKD-ATBX-2026/088 hoặc GCHC-DLVN-2026/142" />
                </Form.Item>
              </Col>
            )}
          </Row>

          {!editingI && (
            <Form.Item name="soGiayChungNhan" label="Số Giấy chứng nhận / Số Tem KĐ/HC">
              <Input placeholder="Tự sinh nếu để trống (VD: GCKD-2026-001 hoặc GCHC-2026-002)" />
            </Form.Item>
          )}

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="ngayKiemDinh" label="Ngày thực hiện" rules={[{ required: true, message: 'Chọn ngày thực hiện' }]}>
                <DatePicker
                  format="DD/MM/YYYY"
                  style={{ width: '100%' }}
                  onChange={(date) => handleInspectionDateChange(date, 12)}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="ngayHetHan"
                label="Ngày hết hạn hiệu lực"
                dependencies={['ngayKiemDinh']}
                rules={[
                  { required: true, message: 'Chọn ngày hết hạn' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const ngayKD = getFieldValue('ngayKiemDinh');
                      if (!value || !ngayKD || value.isAfter(ngayKD, 'day')) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Ngày hết hạn phải sau ngày thực hiện kiểm định.'));
                    },
                  }),
                ]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ marginBottom: 14, background: '#f8fafc', padding: '6px 12px', borderRadius: 6 }}>
            <Text type="secondary" style={{ fontSize: 12, marginRight: 8 }}>Gia hạn nhanh chu kỳ:</Text>
            <Space size="small">
              <Button
                size="small"
                onClick={() => {
                  const curr = iForm.getFieldValue('ngayKiemDinh') || dayjs();
                  iForm.setFieldsValue({ ngayHetHan: curr.add(6, 'month') });
                }}
              >
                +6 tháng (Đo lường nhạy)
              </Button>
              <Button
                size="small"
                type="dashed"
                onClick={() => {
                  const curr = iForm.getFieldValue('ngayKiemDinh') || dayjs();
                  iForm.setFieldsValue({ ngayHetHan: curr.add(1, 'year') });
                }}
              >
                +12 tháng (Chuẩn định kỳ)
              </Button>
              <Button
                size="small"
                onClick={() => {
                  const curr = iForm.getFieldValue('ngayKiemDinh') || dayjs();
                  iForm.setFieldsValue({ ngayHetHan: curr.add(2, 'year') });
                }}
              >
                +24 tháng (Bức xạ/Điện môi)
              </Button>
            </Space>
          </div>

          <Row gutter={16}>
            <Col span={14}>
              <Form.Item name="donViKiemDinh" label="Đơn vị kiểm định / Hiệu chuẩn" rules={[{ required: true, message: 'Nhập đơn vị' }]}>
                <AutoComplete
                  options={donViKiemDinhOptions}
                  placeholder="Chọn hoặc nhập đơn vị kiểm định / hiệu chuẩn..."
                  filterOption={(input, option) =>
                    (option?.value ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="kiemDinhVien" label="Kiểm định viên / Chuyên viên">
                <Input placeholder="Ví dụ: KS. Phan Trọng Tín (Thẻ KĐV: 0914)" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={14}>
              <Form.Item name="quyChuanApDung" label="Tiêu chuẩn / Quy chuẩn áp dụng (QCVN / ĐLVN)">
                <AutoComplete
                  options={quyChuanOptions}
                  placeholder="Chọn hoặc nhập quy chuẩn áp dụng..."
                  filterOption={(input, option) =>
                    (option?.value ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="chiPhi" label="Chi phí thực hiện (VNĐ)">
                <InputNumber
                  style={{ width: '100%' }}
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                  min={0}
                  step={100000}
                  placeholder="Ví dụ: 5,500,000"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="ketQua" label="Kết luận kỹ thuật" rules={[{ required: true }]}>
            <Select>
              <Option value={1}>✅ Đạt tiêu chuẩn an toàn / Chuẩn đo lường (Đủ điều kiện phục vụ người bệnh)</Option>
              <Option value={0}>❌ Không đạt yêu cầu kỹ thuật (KÍCH HOẠT KHÓA AN TOÀN - Chuyển sang Sửa chữa)</Option>
            </Select>
          </Form.Item>

          <Form.Item name="noiDungKetLuan" label="Ghi chú sai số đo kiểm và Khuyến nghị kỹ thuật">
            <Input.TextArea
              rows={2}
              placeholder="Ghi rõ sai số điện áp kVp, thời gian phát tia, sai số thể tích khí thở, dòng rò an toàn điện môi..."
            />
          </Form.Item>

          <Alert
            message="Quy định kiểm tra an toàn kỹ thuật thiết bị y tế"
            description="Thiết bị thuộc diện bắt buộc kiểm định/hiệu chuẩn nếu quá hạn hoặc không đạt sẽ tự động bị KHÓA KHÔNG CHO PHÉP ĐƯA VÀO SỬ DỤNG ĐIỀU TRỊ LÂM SÀNG cho đến khi hoàn thành tái kiểm định đạt chuẩn."
            type="info"
            showIcon
          />
        </Form>
      </Modal>

      {/* MODAL 3: Lập Phiếu Báo hỏng */}
      <Modal
        title={editingB ? 'Cập nhật Phiếu Báo hỏng' : 'Lập Phiếu Báo hỏng Thiết bị Y tế'}
        open={isBModalOpen}
        onOk={handleSaveB}
        onCancel={() => setIsBModalOpen(false)}
        okText="Gửi báo hỏng"
        cancelText="Đóng"
        destroyOnClose
      >
        <Form form={bForm} layout="vertical" style={{ marginTop: 16 }}>
          {!editingB && (
            <Form.Item name="thietBiId" label="Thiết bị gặp sự cố" rules={[{ required: true, message: 'Chọn thiết bị' }]}>
              <ThietBiRemoteSelect
                placeholder="Tìm mã định danh hoặc tên thiết bị báo hỏng..."
                disableItem={(d) =>
                  d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                  d.trangThai === 'ChoThuHoi' || d.trangThai === 'ChoThanhLy' || d.trangThai === 'DaThanhLy'
                }
                formatLabel={(d) => {
                  const isLocked = d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                    d.trangThai === 'ChoThuHoi' || d.trangThai === 'ChoThanhLy' || d.trangThai === 'DaThanhLy';
                  return `${d.maDinhDanh} - ${d.tenThietBi} (${d.tenKhoaPhong})${isLocked ? ' [ĐÃ THU HỒI / THANH LÝ - KHÓA]' : ''}`;
                }}
              />
            </Form.Item>
          )}

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="nguoiBao" label="Người báo hỏng" rules={[{ required: true, message: 'Nhập họ tên' }]}>
                <Input placeholder="BS. Nguyễn Văn A..." disabled={!!editingB} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="mucDoUuTien" label="Mức độ khẩn cấp" rules={[{ required: true }]}>
                <Select>
                  <Option value={0}>Thấp</Option>
                  <Option value={1}>Trung bình</Option>
                  <Option value={2}>Cao</Option>
                  <Option value={3}>Khẩn cấp (Ngừng phòng cấp cứu/phẫu thuật)</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="moTaLoi" label="Mô tả hiện tượng lỗi / Triệu chứng hỏng hóc" rules={[{ required: true, message: 'Nhập mô tả lỗi' }]}>
            <Input.TextArea rows={3} placeholder="Mô tả chi tiết: máy không lên nguồn, xuất hiện mã lỗi E-xxx, chập cháy..." />
          </Form.Item>

          <Form.Item name="thoiGianNgungHoatDong" label="Thời gian gián đoạn / ngừng hoạt động dự kiến (giờ)">
            <Input type="number" min={0} placeholder="Ví dụ: 12" />
          </Form.Item>
        </Form>
      </Modal>

      {/* MODAL 4: IN VÀ XUẤT PDF BIÊN BẢN / GIẤY CHỨNG NHẬN A4 */}
      <Modal
        title={
          <Space>
            <PrinterOutlined style={{ color: '#0f4c81' }} />
            <span>
              {printData?.type === 'kiemDinh'
                ? printData?.record?.loaiHinh === 1
                  ? 'Biên Bản Hiệu Chuẩn Đo Lường Thiết Bị Y Tế (Khổ A4 Chuẩn)'
                  : 'Giấy Chứng Nhận Kiểm Định An Toàn Kỹ Thuật (Khổ A4 Chuẩn)'
                : 'Phiếu Bảo Dưỡng Kỹ Thuật Định Kỳ Thiết Bị Y Tế (Khổ A4 Chuẩn)'}
            </span>
          </Space>
        }
        open={isPrintModalOpen}
        onCancel={() => setIsPrintModalOpen(false)}
        width={880}
        footer={[
          <Button key="close" onClick={() => setIsPrintModalOpen(false)}>
            Đóng
          </Button>,
          <Button
            key="pdf"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdf}
            style={{ color: '#dc2626', borderColor: '#fca5a5' }}
          >
            Xuất File PDF A4
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handleExecutePrint}
            style={{ backgroundColor: '#0f4c81' }}
          >
            In Ngay
          </Button>,
        ]}
      >
        {printData && (
          <div className="print-preview-scroll">
            <div
              id="print-bao-tri-kiem-dinh-area"
              style={{
                padding: '30px 36px',
                backgroundColor: '#fff',
                color: '#000',
                fontFamily: 'Times New Roman, serif',
                fontSize: '13pt',
                lineHeight: 1.45,
                minWidth: 720,
              }}
            >
            {printData.type === 'kiemDinh' ? (
              <div>
                {/* Header Giấy chứng nhận */}
                <Row justify="space-between" align="top" style={{ borderBottom: '2px solid #0f4c81', paddingBottom: 14, marginBottom: 18 }}>
                  <Col span={13}>
                    <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#0f4c81' }}>
                      {printData.record?.donViKiemDinh || 'TRUNG TÂM KIỂM ĐỊNH ĐO LƯỜNG CHẤT LƯỢNG'}
                    </div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic', color: '#475569' }}>
                      Được chỉ định kiểm định/hiệu chuẩn TTBYT theo QĐ Bộ Y tế
                    </div>
                    <div style={{ fontSize: '10pt', marginTop: 4 }}>
                      Số: <strong style={{ fontFamily: 'monospace' }}>{printData.record?.soGiayChungNhan || 'GCKD-2026/01'}</strong>
                    </div>
                  </Col>
                  <Col span={11} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                      CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                    </div>
                    <div style={{ fontSize: '10.5pt', fontWeight: 'bold', borderBottom: '1px solid #333', display: 'inline-block', paddingBottom: 2 }}>
                      Độc lập - Tự do - Hạnh phúc
                    </div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic', marginTop: 4 }}>
                      Hà Nội, ngày {dayjs(printData.record?.ngayKiemDinh).format('DD')} tháng {dayjs(printData.record?.ngayKiemDinh).format('MM')} năm {dayjs(printData.record?.ngayKiemDinh).format('YYYY')}
                    </div>
                  </Col>
                </Row>

                {/* Tiêu đề chính */}
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <div style={{ fontSize: '17pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#0f4c81' }}>
                    {printData.record?.loaiHinh === 1
                      ? 'GIẤY CHỨNG NHẬN HIỆU CHUẨN ĐO LƯỜNG'
                      : 'GIẤY CHỨNG NHẬN KIỂM ĐỊNH AN TOÀN TRANG THIẾT BỊ Y TẾ'}
                  </div>
                  <div style={{ fontSize: '11pt', fontStyle: 'italic', color: '#64748b' }}>
                    {printData.record?.loaiHinh === 1
                      ? '(CALIBRATION CERTIFICATE và TEST REPORT)'
                      : '(MEDICAL DEVICE SAFETY VERIFICATION CERTIFICATE)'}
                  </div>
                </div>

                {/* Phần 1: Thông tin thiết bị và đơn vị sử dụng */}
                <div style={{ fontWeight: 'bold', fontSize: '12pt', textTransform: 'uppercase', marginBottom: 6, color: '#0f4c81' }}>
                  I. THÔNG TIN THIẾT BỊ ĐO KIỂM và ĐƠN VỊ SỬ DỤNG
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
                  <tbody>
                    <tr>
                      <td style={{ width: '28%', padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Tên thiết bị y tế:</td>
                      <td style={{ width: '72%', padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: '#0f4c81' }}>{printData.record?.tenThietBi}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Mã định danh quản lý:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontWeight: 'bold' }}>{printData.record?.maDinhDanh}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Ký hiệu Model / Serial:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1' }}>Model: <strong>{printData.record?.model || 'Tiêu chuẩn'}</strong> | Số Serial: <strong>{printData.record?.soSerial || 'Đang cập nhật'}</strong></td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Cơ sở quản lý và sử dụng:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1' }}><strong>{printData.record?.tenKhoaPhong}</strong> - Bệnh viện Đa khoa MediAsset</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Tiêu chuẩn / Quy chuẩn:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', color: '#0369a1' }}><strong>{printData.record?.quyChuanApDung || 'QCVN 02:2019/BYT và ĐLVN (Bộ Y tế chỉ định)'}</strong></td>
                    </tr>
                  </tbody>
                </table>

                {/* Phần 2: Kết quả đo kiểm */}
                <div style={{ fontWeight: 'bold', fontSize: '12pt', textTransform: 'uppercase', marginBottom: 6, color: '#0f4c81' }}>
                  II. KẾT QUẢ ĐO KIỂM và KẾT LUẬN KỸ THUẬT
                </div>
                <div style={{ border: '1px solid #cbd5e1', padding: '12px 14px', borderRadius: 4, background: '#fafafa', marginBottom: 16 }}>
                  <div style={{ marginBottom: 6 }}>
                    • <strong>Nội dung đo kiểm: </strong>
                    <span style={{ fontStyle: 'italic' }}>
                      {printData.record?.noiDungKetLuan || 'Đo kiểm an toàn điện môi, dòng rò tiếp đất, sai số thông số kỹ thuật đo lường theo tiêu chuẩn y tế hiện hành.'}
                    </span>
                  </div>
                  <div style={{ marginBottom: 6 }}>
                    • <strong>Chi phí dịch vụ kỹ thuật: </strong>
                    <span style={{ fontWeight: 'bold', color: '#059669' }}>
                      {printData.record?.chiPhi > 0 ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(printData.record?.chiPhi) : 'Đã thanh toán theo hợp đồng'}
                    </span>
                  </div>
                  <div style={{ marginTop: 8, padding: '8px 12px', background: printData.record?.ketQua === 1 ? '#f0fdf4' : '#fef2f2', border: `1px solid ${printData.record?.ketQua === 1 ? '#86efac' : '#fca5a5'}`, borderRadius: 4 }}>
                    • <strong>KẾT LUẬN CHÍNH THỨC: </strong>
                    <strong style={{ color: printData.record?.ketQua === 1 ? '#15803d' : '#dc2626', fontSize: '12.5pt' }}>
                      {printData.record?.ketQua === 1
                        ? (printData.record?.loaiHinh === 1 ? '✓ ĐẠT TIÊU CHUẨN ĐO LƯỜNG - ĐỦ ĐIỀU KIỆN SỬ DỤNG LÂM SÀNG' : '✓ ĐẠT TIÊU CHUẨN AN TOÀN KỸ THUẬT - ĐƯỢC PHÉP ĐƯA VÀO VẬN HÀNH')
                        : '✗ KHÔNG ĐẠT TIÊU CHUẨN KỸ THUẬT (KÍCH HOẠT KHÓA AN TOÀN - CẤM ĐIỀU TRỊ BỆNH NHÂN)'}
                    </strong>
                  </div>
                </div>

                {/* Phần 3: Thời hạn hiệu lực */}
                <div style={{ border: '2px dashed #0284c7', padding: '10px 14px', background: '#f0f9ff', borderRadius: 6, marginBottom: 24, textAlign: 'center' }}>
                  <div style={{ fontSize: '11.5pt', fontWeight: 'bold', color: '#0369a1' }}>
                    GIẤY CHỨNG NHẬN và TEM NIÊM PHONG CÓ HIỆU LỰC ĐẾN NGÀY:
                  </div>
                  <div style={{ fontSize: '16pt', fontWeight: 'bold', color: '#0f4c81', margin: '4px 0' }}>
                    {dayjs(printData.record?.ngayHetHan).format('DD / MM / YYYY')}
                  </div>
                  <div style={{ fontSize: '9.5pt', fontStyle: 'italic', color: '#64748b' }}>
                    (Tem kiểm định/hiệu chuẩn số {printData.record?.soGiayChungNhan} đã được dán niêm phong trực tiếp tại vị trí quy định của thiết bị)
                  </div>
                </div>

                {/* Chữ ký 3 bên */}
                <Row justify="space-between" style={{ marginTop: 24, textAlign: 'center' }}>
                  <Col span={7}>
                    <div style={{ fontWeight: 'bold' }}>KIỂM ĐỊNH VIÊN</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                    <div style={{ height: 65 }} />
                    <div style={{ fontWeight: 'bold', color: '#0f4c81' }}>{printData.record?.kiemDinhVien || 'KS. Phan Trọng Tín'}</div>
                  </Col>
                  <Col span={7}>
                    <div style={{ fontWeight: 'bold' }}>TRƯỞNG PHÒNG VTTBYT</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký, xác nhận tiếp nhận)</div>
                    <div style={{ height: 65 }} />
                    <div style={{ fontWeight: 'bold' }}>ThS. Trần Quang Minh</div>
                  </Col>
                  <Col span={8}>
                    <div style={{ fontWeight: 'bold' }}>ĐẠI DIỆN ĐƠN VỊ ĐO KIỂM</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký tên, đóng dấu)</div>
                    <div style={{ height: 65 }} />
                    <div style={{ fontWeight: 'bold' }}>LÃNH ĐẠO ĐƠN VỊ</div>
                  </Col>
                </Row>
              </div>
            ) : (
              <div>
                {/* Header Biên bản Bảo trì */}
                <Row justify="space-between" align="top" style={{ borderBottom: '2px solid #0f4c81', paddingBottom: 14, marginBottom: 18 }}>
                  <Col span={13}>
                    <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#0f4c81' }}>
                      BỆNH VIỆN ĐA KHOA MEDIASSET
                    </div>
                    <div style={{ fontSize: '10pt', color: '#475569' }}>
                      PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ
                    </div>
                  </Col>
                  <Col span={11} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                      CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                    </div>
                    <div style={{ fontSize: '10.5pt', fontWeight: 'bold', borderBottom: '1px solid #333', display: 'inline-block', paddingBottom: 2 }}>
                      Độc lập - Tự do - Hạnh phúc
                    </div>
                  </Col>
                </Row>

                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <div style={{ fontSize: '16pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#0f4c81' }}>
                    BIÊN BẢN BẢO DƯỠNG KỸ THUẬT ĐỊNH KỲ TRANG THIẾT BỊ Y TẾ
                  </div>
                  <div style={{ fontSize: '10.5pt', fontStyle: 'italic', color: '#64748b' }}>
                    (Phiếu ghi nhận bảo trì, căn chỉnh và kiểm tra an toàn vận hành)
                  </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
                  <tbody>
                    <tr>
                      <td style={{ width: '28%', padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Tên thiết bị:</td>
                      <td style={{ width: '72%', padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{printData.record?.tenThietBi}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Mã thiết bị:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontWeight: 'bold' }}>{printData.record?.maDinhDanh}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Khoa / Phòng sử dụng:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1' }}>{printData.record?.tenKhoaPhong}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Ngày thực hiện:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1' }}>{dayjs(printData.record?.ngayBaoTriDuKien).format('DD/MM/YYYY HH:mm')}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Kỹ sư phụ trách:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1' }}>{printData.record?.nguoiThucHien || 'Kỹ sư phòng VTTBYT'}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 'bold', background: '#f8fafc' }}>Nội dung kỹ thuật:</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontStyle: 'italic' }}>{printData.record?.ghiChu || 'Vệ sinh quang học, tra dầu mỡ ray chuyển động, kiểm tra an toàn điện môi và tiếp địa.'}</td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ marginTop: 24, textAlign: 'center' }}>
                  <Row justify="space-between">
                    <Col span={10}>
                      <div style={{ fontWeight: 'bold' }}>KỸ SƯ THỰC HIỆN BẢO DƯỠNG</div>
                      <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                      <div style={{ height: 60 }} />
                      <div style={{ fontWeight: 'bold' }}>{printData.record?.nguoiThucHien || 'Kỹ sư phụ trách'}</div>
                    </Col>
                    <Col span={10}>
                      <div style={{ fontWeight: 'bold' }}>ĐẠI DIỆN KHOA / PHÒNG SỬ DỤNG</div>
                      <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký nghiệm thu vận hành)</div>
                      <div style={{ height: 60 }} />
                      <div style={{ fontWeight: 'bold' }}>TRƯỞNG KHOA LÂM SÀNG</div>
                    </Col>
                  </Row>
                </div>
              </div>
            )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default BaoTriKiemDinh;
