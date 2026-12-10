import React, { useState, useEffect, useCallback } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
import {
  Table,
  Card,
  Row,
  Col,
  Input,
  Select,
  Button,
  Modal,
  Form,
  DatePicker,
  Space,
  Tag,
  Typography,
  message,
  Tabs,
  Avatar,
  Descriptions,
  Alert,
  Tooltip,
} from 'antd';
import {
  SwapOutlined,
  SearchOutlined,
  PlusOutlined,
  EnvironmentOutlined,
  UserOutlined,
  CalendarOutlined,
  ReloadOutlined,
  FileTextOutlined,
  ArrowRightOutlined,
  PrinterOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  PaperClipOutlined,
  MedicineBoxOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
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
const { TextArea } = Input;

export default function LuanChuyen() {
  const { user, setIsLoginModalOpen } = useAuth();
  const [activeTab, setActiveTab] = useState('ban-giao');

  // ─── Bàn giao state ───
  const [bgData, setBgData] = useState([]);
  const [bgLoading, setBgLoading] = useState(false);
  const [bgTotal, setBgTotal] = useState(0);
  const [bgPage, setBgPage] = useState(1);
  const [bgSearch, setBgSearch] = useState('');
  const [bgModalOpen, setBgModalOpen] = useState(false);

  // ─── Điều chuyển state ───
  const [dcData, setDcData] = useState([]);
  const [dcLoading, setDcLoading] = useState(false);
  const [dcTotal, setDcTotal] = useState(0);
  const [dcPage, setDcPage] = useState(1);
  const [dcSearch, setDcSearch] = useState('');
  const [dcModalOpen, setDcModalOpen] = useState(false);

  // ─── Shared ───
  const [thietBiList, setThietBiList] = useState([]);
  const [khoaPhongs, setKhoaPhongs] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDcSourceKhoaId, setSelectedDcSourceKhoaId] = useState(null);
  const [formBG] = Form.useForm();
  const [formDC] = Form.useForm();

  // ─── Modal In Biên bản Bàn giao ───
  const [selectedBanGiao, setSelectedBanGiao] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  // ─── Modal In Biên bản Điều chuyển ───
  const [selectedDieuChuyen, setSelectedDieuChuyen] = useState(null);
  const [printDcModalOpen, setPrintDcModalOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const PAGE_SIZE = 10;

  // ─── Fetch ───
  const fetchBanGiao = useCallback(async () => {
    setBgLoading(true);
    try {
      const res = await apiClient.get('/LuanChuyen/ban-giao', {
        params: { page: bgPage, pageSize: PAGE_SIZE, search: bgSearch || undefined },
      });
      if (res.data?.success) {
        setBgData(res.data.data);
        setBgTotal(res.data.totalCount);
      }
    } catch {
      message.error('Không thể tải danh sách phiếu bàn giao thiết bị.');
    } finally {
      setBgLoading(false);
    }
  }, [bgPage, bgSearch]);

  const fetchDieuChuyen = useCallback(async () => {
    setDcLoading(true);
    try {
      const res = await apiClient.get('/LuanChuyen/dieu-chuyen', {
        params: { page: dcPage, pageSize: PAGE_SIZE, search: dcSearch || undefined },
      });
      if (res.data?.success) {
        setDcData(res.data.data);
        setDcTotal(res.data.totalCount);
      }
    } catch {
      message.error('Không thể tải lịch sử điều chuyển thiết bị.');
    } finally {
      setDcLoading(false);
    }
  }, [dcPage, dcSearch]);

  const fetchShared = useCallback(async () => {
    try {
      const [tbRes, kpRes] = await Promise.all([
        apiClient.get('/ThietBi', { params: { pageSize: 5 } }),
        apiClient.get('/KhoaPhong'),
      ]);
      if (tbRes.data?.success) {
        const list = tbRes.data.data?.items ?? (Array.isArray(tbRes.data.data) ? tbRes.data.data : []);
        setThietBiList(list);
      }
      if (kpRes.data?.success) {
        setKhoaPhongs(kpRes.data.data ?? []);
      }
    } catch { }
  }, []);

  useEffect(() => { fetchShared(); }, [fetchShared]);
  useEffect(() => { if (activeTab === 'ban-giao') fetchBanGiao(); }, [fetchBanGiao, activeTab]);
  useEffect(() => { if (activeTab === 'dieu-chuyen') fetchDieuChuyen(); }, [fetchDieuChuyen, activeTab]);

  // ─── Bàn giao ───
  const handleCreateBG = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        thietBiId: values.thietBiId,
        nguoiBanGiao: values.nguoiBanGiao.trim(),
        nguoiNhan: values.nguoiNhan.trim(),
        khoaPhongNhanId: values.khoaPhongNhanId,
        viTriBanGiao: values.viTriBanGiao?.trim(),
        ngayBanGiao: values.ngayBanGiao.toISOString(),
        tinhTrangBanGiao:
          values.tinhTrangBanGiao?.trim() ||
          'Thiết bị mới 100%, kết nối phụ kiện hoàn chỉnh, kiểm tra vận hành thử nghiệm an toàn, đủ điều kiện đưa vào sử dụng.',
        bienBanDinhKem: values.bienBanDinhKem || '/uploads/samples/BienBan_BanGiao_NghiemThu.pdf',
      };
      const res = await apiClient.post('/LuanChuyen/ban-giao', payload);
      if (res.data?.success) {
        message.success(res.data.message || 'Lập phiếu bàn giao thành công!');
        setBgModalOpen(false);
        formBG.resetFields();
        fetchBanGiao();
        fetchShared();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Tạo phiếu bàn giao thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadSampleBG = () => {
    if (thietBiList.length === 0) { message.warning('Chưa có thiết bị.'); return; }
    const dev = thietBiList[0];
    const kp = khoaPhongs.find((k) => k.id !== dev.khoaPhongId) || khoaPhongs[0];
    formBG.setFieldsValue({
      thietBiId: dev.id,
      nguoiBanGiao: user?.hoTen || 'Kiều Đức Anh (Phòng Vật tư - TTBYT)',
      nguoiNhan: 'Kiều Đức Anh (Trưởng khoa Tiếp nhận)',
      khoaPhongNhanId: kp?.id,
      viTriBanGiao: `Phòng điều trị số 02 - Khoa ${kp?.tenKhoa || 'Lâm sàng'}`,
      ngayBanGiao: dayjs(),
      tinhTrangBanGiao:
        'Thiết bị kiểm tra đạt chuẩn an toàn điện y tế. Đã bàn giao đầy đủ tài liệu HDSD, phụ kiện tiêu chuẩn.',
      bienBanDinhKem: '/uploads/samples/BienBan_BanGiao_NghiemThu.pdf',
    });
    message.success('Đã nạp thông tin biên bản bàn giao mẫu!');
  };

  // ─── Điều chuyển ───
  const handleCreateDC = async (values) => {
    setSubmitting(true);
    try {
      const res = await apiClient.post('/LuanChuyen/dieu-chuyen', {
        thietBiId: values.thietBiId,
        khoaPhongMoiId: values.khoaPhongMoiId,
        nguoiPheDuyet: values.nguoiPheDuyet,
        ngayChuyen: values.ngayChuyen.toISOString(),
        tinhTrangKhiChuyen: values.tinhTrangKhiChuyen,
        bienBanDinhKem: values.bienBanDinhKem || '/uploads/samples/BienBan_DieuChuyen_NoiBo.pdf',
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Điều chuyển thiết bị thành công!');
        setDcModalOpen(false);
        formDC.resetFields();
        fetchDieuChuyen();
        fetchShared();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Tạo lệnh điều chuyển thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadSampleDC = () => {
    if (thietBiList.length === 0) { message.warning('Chưa có thiết bị.'); return; }
    const dev = thietBiList[1] || thietBiList[0];
    const kp = khoaPhongs.find((k) => k.id !== dev.khoaPhongId) || khoaPhongs[0];
    formDC.setFieldsValue({
      thietBiId: dev.id,
      khoaPhongMoiId: kp?.id,
      nguoiPheDuyet: user?.hoTen || 'ThS. Trần Quang Minh (Trưởng phòng VT-TTBYT)',
      ngayChuyen: dayjs(),
      tinhTrangKhiChuyen:
        'Thiết bị hoạt động bình thường, đã kiểm tra an toàn điện trước khi điều chuyển. Bàn giao đầy đủ phụ kiện và tài liệu kỹ thuật kèm theo.',
      bienBanDinhKem: '/uploads/samples/BienBan_DieuChuyen_NoiBo.pdf',
    });
    message.success('Đã nạp thông tin lệnh điều chuyển mẫu!');
  };

  // ─── Xóa ───
  const handleDeleteBG = async (id) => {
    try {
      const res = await apiClient.delete(`/LuanChuyen/ban-giao/${id}`);
      if (res.data?.success) { message.success('Đã xóa phiếu bàn giao.'); fetchBanGiao(); }
    } catch { message.error('Không thể xóa phiếu bàn giao.'); }
  };

  const handleDeleteDC = async (id) => {
    try {
      const res = await apiClient.delete(`/LuanChuyen/dieu-chuyen/${id}`);
      if (res.data?.success) { message.success('Đã xóa bản ghi điều chuyển.'); fetchDieuChuyen(); }
    } catch { message.error('Không thể xóa bản ghi điều chuyển.'); }
  };

  // ─── Xuất Excel Bàn giao ───
  const handleExportExcelBG = () => {
    if (bgData.length === 0) { message.warning('Không có dữ liệu bàn giao để xuất Excel.'); return; }
    exportStyledExcel({
      fileName: 'SoBanGiao_DuaVaoSuDung_TTBYT_2026',
      sheetName: 'Bàn Giao và Đưa Vào Sử Dụng',
      title: 'SỔ THEO DÕI BÀN GIAO VÀ ĐƯA VÀO SỬ DỤNG TRANG THIẾT BỊ Y TẾ',
      subTitle: 'BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
      author: user?.hoTen || 'Kiều Đức Anh',
      headers: ['STT', 'Mã Định Danh', 'Tên Thiết Bị Y Tế', 'Model', 'Số Serial', 'Hãng Sản Xuất',
        'Người Bàn Giao', 'Người Nhận', 'Khoa / Phòng Tiếp Nhận', 'Vị Trí Lắp Đặt', 'Ngày Bàn Giao', 'Hiện Trạng Vận Hành'],
      data: bgData.map((item, idx) => [
        idx + 1, item.maDinhDanh || '', item.tenThietBi || '', item.model || '', item.soSerial || '',
        item.hangSanXuat || '', item.nguoiBanGiao || '', item.nguoiNhan || '',
        item.tenKhoaPhongNhan || '', item.viTriBanGiao || '',
        item.ngayBanGiao ? dayjs(item.ngayBanGiao).format('DD/MM/YYYY') : '',
        item.tinhTrangBanGiao || 'Đủ điều kiện vận hành',
      ]),
      columnWidths: [6, 18, 36, 18, 18, 24, 28, 28, 26, 32, 18, 45],
      signatures: true,
    });
    message.success(`Đã xuất ${bgData.length} biên bản bàn giao ra file Excel!`);
  };

  // ─── Xuất Excel Điều chuyển ───
  const handleExportExcelDC = () => {
    if (dcData.length === 0) { message.warning('Không có dữ liệu điều chuyển để xuất Excel.'); return; }
    exportStyledExcel({
      fileName: 'LichSuDieuChuyen_ThietBiYTe_2026',
      sheetName: 'Điều Chuyển Nội Bộ',
      title: 'SỔ THEO DÕI ĐIỀU CHUYỂN TRANG THIẾT BỊ Y TẾ GIỮA CÁC KHOA PHÒNG',
      subTitle: 'BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
      author: user?.hoTen || 'ThS. Trần Quang Minh',
      headers: ['STT', 'Mã Định Danh', 'Tên Thiết Bị Y Tế', 'Khoa / Phòng Cũ', 'Khoa / Phòng Mới',
        'Người Phê Duyệt', 'Ngày Chuyển', 'Tình Trạng Khi Chuyển', 'Biên Bản Đính Kèm'],
      data: dcData.map((item, idx) => [
        idx + 1, item.maDinhDanh || '', item.tenThietBi || '',
        item.tenKhoaCu || 'Kho tổng vật tư', item.tenKhoaMoi || '',
        item.nguoiPheDuyet || '',
        item.ngayChuyen ? dayjs(item.ngayChuyen).format('DD/MM/YYYY') : '',
        item.tinhTrangKhiChuyen || '', item.bienBanDinhKem || '',
      ]),
      columnWidths: [6, 18, 38, 30, 30, 28, 18, 45, 36],
      signatures: true,
    });
    message.success(`Đã xuất ${dcData.length} lệnh điều chuyển ra file Excel!`);
  };

  // ─── In và Xuất PDF Biên bản Bàn giao ───
  const handlePrintBanGiao = () => {
    printHtmlElement('print-bien-ban-area', {
      title: `BienBan_BanGiao_${selectedBanGiao?.maDinhDanh || 'TTBYT'}`,
      landscape: false,
    });
  };

  const handleExportPdfBanGiao = async () => {
    if (!selectedBanGiao) return;
    setExportingPdf(true);
    message.loading({ content: 'Đang tạo file PDF biên bản bàn giao...', key: 'pdfBG' });
    try {
      await exportElementToPdf('print-bien-ban-area', `BienBan_BanGiao_${selectedBanGiao.maDinhDanh}`, { landscape: false });
      message.success({ content: 'Đã xuất file PDF thành công!', key: 'pdfBG' });
    } catch {
      message.error({ content: 'Không thể xuất file PDF.', key: 'pdfBG' });
    } finally {
      setExportingPdf(false);
    }
  };

  // ─── In và Xuất PDF Biên bản Điều chuyển ───
  const handlePrintDieuChuyen = () => {
    printHtmlElement('print-bien-ban-dc-area', {
      title: `BienBan_DieuChuyen_${selectedDieuChuyen?.maDinhDanh || 'TTBYT'}`,
      landscape: false,
    });
  };

  const handleExportPdfDieuChuyen = async () => {
    if (!selectedDieuChuyen) return;
    setExportingPdf(true);
    message.loading({ content: 'Đang tạo file PDF biên bản điều chuyển...', key: 'pdfDC' });
    try {
      await exportElementToPdf('print-bien-ban-dc-area', `BienBan_DieuChuyen_${selectedDieuChuyen.maDinhDanh}`, { landscape: false });
      message.success({ content: 'Đã xuất file PDF thành công!', key: 'pdfDC' });
    } catch {
      message.error({ content: 'Không thể xuất file PDF.', key: 'pdfDC' });
    } finally {
      setExportingPdf(false);
    }
  };

  // ─── Cột Bàn giao ───
  const bgColumns = [
    {
      title: 'STT', key: 'stt', width: 50, align: 'center',
      render: (_, __, index) => (bgPage - 1) * PAGE_SIZE + index + 1
    },
    {
      title: 'Thiết bị y tế bàn giao', key: 'thietBi', width: 260, ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Space size={4} wrap>
            <Tag color="blue" style={{ fontWeight: 'bold', margin: 0 }}>{r.maDinhDanh}</Tag>
            {r.model && <Tag color="cyan" style={{ margin: 0 }}>Model: {r.model}</Tag>}
          </Space>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ color: '#0f4c81', marginTop: 4, fontSize: '13.5px', display: 'block', maxWidth: 240 }}>
              {r.tenThietBi}
            </Text>
          </Tooltip>
          <Tooltip title={`SN: ${r.soSerial || '—'}${r.hangSanXuat ? ` • ${r.hangSanXuat}` : ''}`}>
            <Text ellipsis style={{ fontSize: '11px', color: '#64748b', display: 'block', maxWidth: 240 }}>
              SN: {r.soSerial || '—'} {r.hangSanXuat ? `• ${r.hangSanXuat}` : ''}
            </Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Người bàn giao (Bên giao)', dataIndex: 'nguoiBanGiao', width: 205, ellipsis: { showTitle: false },
      render: (v) => (
        <Tooltip title={v}>
          <Space style={{ maxWidth: 185 }}>
            <Avatar size={24} icon={<UserOutlined />} style={{ background: '#0284c7', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <Text strong ellipsis style={{ color: '#1e293b', fontSize: '12.5px', display: 'block', maxWidth: 145 }}>{v}</Text>
              <div style={{ fontSize: '10.5px', color: '#64748b' }}>Phòng Vật tư - TTBYT</div>
            </div>
          </Space>
        </Tooltip>
      ),
    },
    {
      title: 'Người nhận (Bên nhận)', dataIndex: 'nguoiNhan', width: 205, ellipsis: { showTitle: false },
      render: (v, r) => (
        <Tooltip title={`${v} (${r.tenKhoaPhongNhan || 'Khoa lâm sàng'})`}>
          <Space style={{ maxWidth: 185 }}>
            <Avatar size={24} icon={<UserOutlined />} style={{ background: '#16a34a', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <Text strong ellipsis style={{ color: '#1e293b', fontSize: '12.5px', display: 'block', maxWidth: 145 }}>{v}</Text>
              <Text ellipsis style={{ fontSize: '10.5px', color: '#16a34a', display: 'block', maxWidth: 145 }}>{r.tenKhoaPhongNhan || 'Khoa lâm sàng'}</Text>
            </div>
          </Space>
        </Tooltip>
      ),
    },
    {
      title: 'Vị trí và Địa điểm lắp đặt', dataIndex: 'viTriBanGiao', width: 220, ellipsis: { showTitle: false },
      render: (v, r) => (
        <div style={{ minWidth: 0 }}>
          {r.tenKhoaPhongNhan && <Tag color="purple" style={{ marginBottom: 4, display: 'inline-block' }}>{r.tenKhoaPhongNhan}</Tag>}
          {v ? (
            <Tooltip title={v}>
              <div style={{ fontSize: '12px', color: '#334155', display: 'flex', alignItems: 'center', gap: 4, maxWidth: 200 }}>
                <EnvironmentOutlined style={{ color: '#ea580c', flexShrink: 0 }} />
                <Text ellipsis style={{ fontSize: '12px' }}>{v}</Text>
              </div>
            </Tooltip>
          ) : <Text type="secondary" italic>Chưa chỉ định phòng</Text>}
        </div>
      ),
    },
    {
      title: 'Ngày bàn giao', dataIndex: 'ngayBanGiao', width: 125, align: 'center',
      render: (v) => (
        <div>
          <div style={{ fontWeight: 600, color: '#1e293b' }}>{dayjs(v).format('DD/MM/YYYY')}</div>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>{dayjs(v).format('HH:mm')}</div>
        </div>
      ),
    },
    {
      title: 'Biên bản và Hồ sơ', key: 'bienBan', width: 155, align: 'center',
      render: (_, r) => (
        <Space direction="vertical" size={2} style={{ width: '100%', alignItems: 'center' }}>
          <Button type="primary" size="small" ghost icon={<PrinterOutlined />}
            onClick={() => { setSelectedBanGiao(r); setPrintModalOpen(true); }}
            style={{ fontSize: '12px' }}>
            Biên bản A4
          </Button>
          {r.bienBanDinhKem && (
            <a href={r.bienBanDinhKem.startsWith('http') ? r.bienBanDinhKem : `http://localhost:5010${r.bienBanDinhKem}`}
              target="_blank" rel="noreferrer"
              style={{ fontSize: '11px', color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              <PaperClipOutlined /> Tệp đính kèm
            </a>
          )}
        </Space>
      ),
    },
    {
      title: 'Thao tác', key: 'action', width: 85, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Button danger size="small" type="text" icon={<DeleteOutlined />}
          onClick={() => Modal.confirm({
            title: 'Xóa phiếu bàn giao này?',
            content: `Thiết bị [${r.maDinhDanh}] ${r.tenThietBi} sẽ được gỡ khỏi sổ bàn giao.`,
            okText: 'Xác nhận xóa', okType: 'danger', cancelText: 'Hủy',
            onOk: () => handleDeleteBG(r.id),
          })} />
      ),
    },
  ];

  // ─── Cột Điều chuyển ───
  const dcColumns = [
    {
      title: 'STT', key: 'stt', width: 55, align: 'center',
      render: (_, __, index) => (dcPage - 1) * PAGE_SIZE + index + 1
    },
    {
      title: 'Thiết bị y tế điều chuyển', key: 'thietBi', width: 250, ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tag color="blue">{r.maDinhDanh}</Tag>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ color: '#0f4c81', marginTop: 2, display: 'block', maxWidth: 230 }}>{r.tenThietBi}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Luân chuyển giữa các khoa', key: 'route', width: 300,
      render: (_, r) => (
        <Space wrap size={4}>
          <Tag color="orange">{r.tenKhoaCu || 'Kho tổng vật tư'}</Tag>
          <ArrowRightOutlined style={{ color: '#0f4c81' }} />
          <Tag color="green">{r.tenKhoaMoi}</Tag>
        </Space>
      ),
    },
    {
      title: 'Ngày chuyển', dataIndex: 'ngayChuyen', width: 130, align: 'center',
      render: (v) => (
        <div>
          <div style={{ fontWeight: 600, color: '#1e293b' }}>{dayjs(v).format('DD/MM/YYYY')}</div>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>{dayjs(v).format('HH:mm')}</div>
        </div>
      ),
    },
    {
      title: 'Người phê duyệt', dataIndex: 'nguoiPheDuyet', width: 185, ellipsis: { showTitle: false },
      render: (v) => v ? (
        <Tooltip title={v}>
          <Space style={{ maxWidth: 165 }}>
            <Avatar size={22} icon={<UserOutlined />} style={{ background: '#0f4c81', flexShrink: 0 }} />
            <Text ellipsis style={{ fontSize: '12px', maxWidth: 130 }}>{v}</Text>
          </Space>
        </Tooltip>
      ) : <Text type="secondary">—</Text>,
    },
    {
      title: 'Tình trạng khi chuyển', dataIndex: 'tinhTrangKhiChuyen', width: 220, ellipsis: { showTitle: false },
      render: (v) => v ? (
        <Tooltip title={v}>
          <Text ellipsis style={{ display: 'block', maxWidth: 200 }}>{v}</Text>
        </Tooltip>
      ) : <Text type="secondary">—</Text>,
    },
    {
      title: 'Biên bản và Hồ sơ', key: 'bienBanDC', width: 155, align: 'center',
      render: (_, r) => (
        <Space direction="vertical" size={2} style={{ width: '100%', alignItems: 'center' }}>
          <Button type="primary" size="small" ghost icon={<PrinterOutlined />}
            onClick={() => { setSelectedDieuChuyen(r); setPrintDcModalOpen(true); }}
            style={{ fontSize: '12px' }}>
            Biên bản A4
          </Button>
          {r.bienBanDinhKem && (
            <a href={r.bienBanDinhKem.startsWith('http') ? r.bienBanDinhKem : `http://localhost:5010${r.bienBanDinhKem}`}
              target="_blank" rel="noreferrer"
              style={{ fontSize: '11px', color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              <PaperClipOutlined /> Tệp đính kèm
            </a>
          )}
        </Space>
      ),
    },
    {
      title: 'Thao tác', key: 'action', width: 85, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Button danger size="small" type="text" icon={<DeleteOutlined />}
          onClick={() => Modal.confirm({
            title: 'Xóa bản ghi điều chuyển?',
            content: `Thiết bị [${r.maDinhDanh}] – Lệnh điều chuyển ngày ${dayjs(r.ngayChuyen).format('DD/MM/YYYY')} sẽ bị xóa.`,
            okText: 'Xác nhận xóa', okType: 'danger', cancelText: 'Hủy',
            onOk: () => handleDeleteDC(r.id),
          })} />
      ),
    },
  ];

  // ═══════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ─── Header ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: 10 }}>
            <SwapOutlined style={{ color: '#0284c7' }} />
            Bàn Giao và Điều Chuyển Thiết Bị Y Tế
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Nghiệp vụ luân chuyển: Ghi nhận bàn giao đưa vào sử dụng và điều chuyển nội bộ giữa các khoa phòng.
          </Text>
        </div>

        <Space wrap>
          {activeTab === 'ban-giao' && (
            <Button icon={<FileExcelOutlined style={{ color: '#16a34a' }} />}
              onClick={handleExportExcelBG}
              style={{ borderColor: '#86efac', color: '#16a34a' }}>
              Xuất File Excel
            </Button>
          )}
          {activeTab === 'dieu-chuyen' && (
            <Button icon={<FileExcelOutlined style={{ color: '#16a34a' }} />}
              onClick={handleExportExcelDC}
              style={{ borderColor: '#86efac', color: '#16a34a' }}>
              Xuất File Excel
            </Button>
          )}
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              if (!hasPermission(user?.role, 'luanchuyen.create')) {
                notifyPermissionDenied(user, 'luanchuyen.create', () => setIsLoginModalOpen(true));
                return;
              }
              if (activeTab === 'ban-giao') {
                formBG.resetFields();
                formBG.setFieldsValue({
                  nguoiBanGiao: user?.hoTen || 'Kiều Đức Anh (Phòng Vật tư - TTBYT)',
                  ngayBanGiao: dayjs(),
                  tinhTrangBanGiao: 'Thiết bị mới 100%, đầy đủ phụ kiện và tài liệu kỹ thuật, đã nghiệm thu an toàn điện y tế và đủ điều kiện đưa vào sử dụng.',
                });
                setBgModalOpen(true);
              } else {
                formDC.resetFields();
                formDC.setFieldsValue({
                  nguoiPheDuyet: user?.hoTen || 'ThS. Trần Quang Minh (Trưởng phòng VT-TTBYT)',
                  ngayChuyen: dayjs(),
                });
                setDcModalOpen(true);
              }
            }}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}>
            {activeTab === 'ban-giao' ? 'Lập Phiếu Bàn Giao và Đưa Vào Sử Dụng' : 'Tạo Lệnh Điều Chuyển Nội Bộ'}
          </Button>
        </Space>
      </div>

      {/* Thông báo phân quyền nếu người dùng không thuộc nhóm có quyền điều phối */}
      {!hasPermission(user?.role, 'luanchuyen.create') && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            <span>
              Chế độ theo dõi luân chuyển: Bạn đang đăng nhập với vai trò <strong>{user?.roleName || 'Cán bộ y tế'}</strong>.
            </span>
          }
          description="Tài khoản của bạn có quyền theo dõi lịch sử bàn giao và di chuyển máy móc. Chức năng Lập lệnh điều chuyển nội bộ và Ký biên bản bàn giao thiết bị yêu cầu phân quyền Kỹ sư TTBYT hoặc Quản trị viên (Admin)."
          style={{ marginBottom: 16, borderRadius: 8 }}
          action={
            <Button size="small" type="link" onClick={() => setIsLoginModalOpen(true)}>
              Đổi tài khoản Kỹ sư / Admin
            </Button>
          }
        />
      )}

      {/* ─── Tabs ─── */}
      <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          size="middle"
          items={[
            {
              key: 'ban-giao',
              label: (
                <Space>
                  <FileTextOutlined style={{ color: '#0284c7' }} />
                  <span style={{ fontWeight: 600 }}>Sổ Bàn Giao và Đưa Vào Sử Dụng ({bgTotal})</span>
                </Space>
              ),
              children: (
                <div>
                  <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={16} md={10}>
                      <Input
                        placeholder="Tìm theo Mã thiết bị, Người bàn giao, Người nhận..."
                        value={bgSearch}
                        onChange={(e) => setBgSearch(e.target.value)}
                        onPressEnter={() => { setBgPage(1); fetchBanGiao(); }}
                        allowClear
                        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                      />
                    </Col>
                    <Col xs={24} sm={8} md={6}>
                      <Space>
                        <Button type="primary" onClick={() => { setBgPage(1); fetchBanGiao(); }} style={{ background: '#0f4c81' }}>Tìm kiếm</Button>
                        <Button icon={<ReloadOutlined />} onClick={() => { setBgSearch(''); setBgPage(1); fetchBanGiao(); }}>Làm mới</Button>
                      </Space>
                    </Col>
                  </Row>
                  <Table columns={bgColumns} dataSource={bgData} loading={bgLoading} rowKey="id"
                    pagination={{ current: bgPage, pageSize: PAGE_SIZE, total: bgTotal, onChange: (p) => setBgPage(p), showTotal: (t) => `Tổng số ${t} biên bản bàn giao` }}
                    scroll={{ x: 'max-content' }} />
                </div>
              ),
            },
            {
              key: 'dieu-chuyen',
              label: (
                <Space>
                  <SwapOutlined style={{ color: '#16a34a' }} />
                  <span style={{ fontWeight: 600 }}>Lịch Sử Điều Chuyển Giữa Các Khoa ({dcTotal})</span>
                </Space>
              ),
              children: (
                <div>
                  <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={16} md={10}>
                      <Input
                        placeholder="Tìm theo Mã thiết bị, Tên thiết bị, Người phê duyệt..."
                        value={dcSearch}
                        onChange={(e) => setDcSearch(e.target.value)}
                        onPressEnter={() => { setDcPage(1); fetchDieuChuyen(); }}
                        allowClear
                        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                      />
                    </Col>
                    <Col xs={24} sm={8} md={6}>
                      <Space>
                        <Button type="primary" onClick={() => { setDcPage(1); fetchDieuChuyen(); }} style={{ background: '#0f4c81' }}>Tìm kiếm</Button>
                        <Button icon={<ReloadOutlined />} onClick={() => { setDcSearch(''); setDcPage(1); fetchDieuChuyen(); }}>Làm mới</Button>
                      </Space>
                    </Col>
                  </Row>
                  <Table columns={dcColumns} dataSource={dcData} loading={dcLoading} rowKey="id"
                    pagination={{ current: dcPage, pageSize: PAGE_SIZE, total: dcTotal, onChange: (p) => setDcPage(p), showTotal: (t) => `Tổng số ${t} lệnh điều chuyển` }}
                    scroll={{ x: 'max-content' }} />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* ═══ MODAL 1: LẬP PHIẾU BÀN GIAO ═══ */}
      <Modal
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginRight: 24 }}>
            <Space>
              <FileTextOutlined style={{ color: '#0f4c81', fontSize: '18px' }} />
              <span style={{ color: '#0f4c81', fontWeight: 600 }}>Lập Phiếu Bàn Giao và Đưa Vào Sử Dụng Thiết Bị Y Tế</span>
            </Space>
            <Button size="small" type="dashed" onClick={handleLoadSampleBG}>+ Nạp mẫu kiểm thử</Button>
          </div>
        }
        open={bgModalOpen}
        onCancel={() => { setBgModalOpen(false); formBG.resetFields(); }}
        footer={null}
        width={680}
        destroyOnClose
      >
        <Form form={formBG} layout="vertical" onFinish={handleCreateBG} style={{ marginTop: 16 }}>
          <Alert
            type="info"
            showIcon
            message="Quy định kiểm soát thu hồi và phân công sử dụng:"
            description="Thiết bị y tế đã thu hồi (đang lưu kho thu hồi, chờ thanh lý hoặc đã thanh lý) sẽ tự động chuyển trạng thái KHÓA SỬ DỤNG, không tiếp tục được phân công bàn giao hoặc điều chuyển lâm sàng theo quy định quản lý tài sản bệnh viện."
            style={{ marginBottom: 16 }}
          />
          <Form.Item label="Thiết bị y tế bàn giao" name="thietBiId"
            rules={[{ required: true, message: 'Vui lòng chọn thiết bị y tế bàn giao' }]}
            tooltip="Hệ thống sẽ cập nhật trạng thái thiết bị thành 'Đang sử dụng' và chuyển khoa phòng nếu có">
            <ThietBiRemoteSelect
              placeholder="Tìm kiếm theo mã định danh hoặc tên máy..."
              onSelectDevice={(dev) => {
                if (!dev) return;
                const targetKhoa = khoaPhongs.find((k) => k.id === dev.khoaPhongId);
                formBG.setFieldsValue({
                  ...(dev.khoaPhongId ? { khoaPhongNhanId: dev.khoaPhongId } : {}),
                  ...(targetKhoa?.viTri ? { viTriBanGiao: targetKhoa.viTri } : {}),
                  ...(targetKhoa?.truongKhoa ? { nguoiNhan: targetKhoa.truongKhoa } : {}),
                  nguoiBanGiao: formBG.getFieldValue('nguoiBanGiao') || user?.hoTen || undefined,
                  ngayBanGiao: formBG.getFieldValue('ngayBanGiao') || dayjs(),
                });
              }}
              disableItem={(t) =>
                t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy'
              }
              formatLabel={(t) => {
                const isLocked = t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                  t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy';
                return isLocked
                  ? `[${t.maDinhDanh}] ${t.tenThietBi} - [ĐÃ THU HỒI / THANH LÝ - KHÓA SỬ DỤNG]`
                  : `[${t.maDinhDanh}] ${t.tenThietBi} - ${t.tenKhoaPhong || t.tenKhoa || 'Kho vật tư'}`;
              }}
            />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Khoa / Phòng tiếp nhận" name="khoaPhongNhanId"
                rules={[{ required: true, message: 'Vui lòng chọn khoa phòng nhận thiết bị' }]}>
                <Select
                  showSearch
                  optionFilterProp="children"
                  placeholder="Chọn khoa phòng lâm sàng tiếp nhận"
                  onChange={(khoaId) => {
                    const khoa = khoaPhongs.find((k) => k.id === khoaId);
                    if (khoa) {
                      formBG.setFieldsValue({
                        ...(khoa.viTri ? { viTriBanGiao: khoa.viTri } : {}),
                        ...(khoa.truongKhoa ? { nguoiNhan: khoa.truongKhoa } : {}),
                      });
                    }
                  }}
                >
                  {khoaPhongs.map((k) => <Option key={k.id} value={k.id}>{k.tenKhoa}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Vị trí lắp đặt cụ thể" name="viTriBanGiao"
                rules={[{ required: true, message: 'Vui lòng ghi rõ vị trí lắp đặt' }]}>
                <Input placeholder="Ví dụ: Phòng Hồi sức Cấp cứu số 02 - Giường 05" prefix={<EnvironmentOutlined />} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Người bàn giao (Bên giao)" name="nguoiBanGiao"
                rules={[{ required: true, message: 'Vui lòng nhập họ tên người bàn giao' }]}>
                <Input placeholder="Ví dụ: Kiều Đức Anh (Phòng Vật tư - TTBYT)" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Người nhận (Bên nhận)" name="nguoiNhan"
                rules={[{ required: true, message: 'Vui lòng nhập họ tên người tiếp nhận' }]}>
                <Input placeholder="Ví dụ: ĐD. Đặng Thu Thảo (Điều dưỡng trưởng khoa)" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Ngày bàn giao và đưa vào vận hành" name="ngayBanGiao"
                rules={[{ required: true, message: 'Chọn ngày bàn giao' }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Đường dẫn tệp Biên bản đính kèm" name="bienBanDinhKem">
                <Input placeholder="Tự động liên kết mẫu chuẩn hoặc dán đường dẫn file" prefix={<PaperClipOutlined />} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Hiện trạng vận hành và kết luận bàn giao đưa vào sử dụng" name="tinhTrangBanGiao">
            <TextArea rows={3} placeholder="Ví dụ: Thiết bị mới 100%, chạy thử nghiệm an toàn, kết nối nguồn điện ổn định..." />
          </Form.Item>
          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => { setBgModalOpen(false); formBG.resetFields(); }}>Hủy bỏ</Button>
              <Button type="primary" htmlType="submit" loading={submitting}
                icon={<CheckCircleOutlined />} style={{ background: '#0f4c81', borderColor: '#0f4c81' }}>
                Xác Nhận Bàn Giao và Đưa Vào Sử Dụng
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ═══ MODAL 2: TẠO LỆNH ĐIỀU CHUYỂN NỘI BỘ ═══ */}
      <Modal
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginRight: 24 }}>
            <Space>
              <SwapOutlined style={{ color: '#0f4c81', fontSize: '18px' }} />
              <span style={{ color: '#0f4c81', fontWeight: 600 }}>Tạo Lệnh Điều Chuyển Thiết Bị Y Tế Nội Bộ</span>
            </Space>
            <Button size="small" type="dashed" onClick={handleLoadSampleDC}>+ Nạp mẫu kiểm thử</Button>
          </div>
        }
        open={dcModalOpen}
        onCancel={() => { setDcModalOpen(false); formDC.resetFields(); }}
        footer={null}
        width={620}
        destroyOnClose
      >
        <Form form={formDC} layout="vertical" onFinish={handleCreateDC} style={{ marginTop: 16 }}>
          <Alert
            type="info"
            showIcon
            message="Kiểm tra trạng thái thiết bị trước khi điều chuyển:"
            description="Thiết bị đã thu hồi hoặc đang thanh lý sẽ không hiển thị quyền điều chuyển nhằm đảm bảo tuân thủ trạng thái niêm phong kho thu hồi."
            style={{ marginBottom: 16 }}
          />
          <Form.Item label="Thiết bị cần điều chuyển" name="thietBiId"
            rules={[{ required: true, message: 'Chọn thiết bị' }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị..."
              onSelectDevice={(dev) => {
                setSelectedDcSourceKhoaId(dev?.khoaPhongId || null);
                if (dev) {
                  formDC.setFieldsValue({
                    ngayChuyen: formDC.getFieldValue('ngayChuyen') || dayjs(),
                  });
                }
              }}
              disableItem={(t) =>
                t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy'
              }
              formatLabel={(t) => {
                const isLocked = t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                  t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy';
                return isLocked
                  ? `[${t.maDinhDanh}] ${t.tenThietBi} - [ĐÃ THU HỒI / THANH LÝ - KHÓA SỬ DỤNG]`
                  : `[${t.maDinhDanh}] ${t.tenThietBi} - ${t.tenKhoaPhong || t.tenKhoa || ''}`;
              }}
            />
          </Form.Item>
          <Form.Item label="Khoa / Phòng đích (chuyển đến)" name="khoaPhongMoiId"
            rules={[
              { required: true, message: 'Chọn khoa phòng đích' },
              {
                validator: (_, val) =>
                  selectedDcSourceKhoaId && val === selectedDcSourceKhoaId
                    ? Promise.reject(new Error('Khoa phòng đích phải khác khoa phòng hiện tại của thiết bị.'))
                    : Promise.resolve(),
              },
            ]}>
            <Select showSearch placeholder="Chọn khoa/phòng..." optionFilterProp="children">
              {khoaPhongs.map((k) => {
                const isCurrent = selectedDcSourceKhoaId && k.id === selectedDcSourceKhoaId;
                return (
                  <Option key={k.id} value={k.id} disabled={isCurrent}>
                    {k.tenKhoa}{isCurrent ? ' (Khoa hiện tại)' : ''}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Ngày chuyển" name="ngayChuyen"
                rules={[{ required: true, message: 'Chọn ngày chuyển' }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Người phê duyệt" name="nguoiPheDuyet">
                <Input placeholder="Họ tên người phê duyệt lệnh điều chuyển" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Đường dẫn tệp Biên bản điều chuyển đính kèm" name="bienBanDinhKem">
            <Input placeholder="Tự động liên kết mẫu chuẩn hoặc dán đường dẫn file" prefix={<PaperClipOutlined />} />
          </Form.Item>
          <Form.Item
            label={
              <Space>
                <span>Tình trạng thiết bị khi chuyển</span>
                <Tag color="blue" style={{ fontSize: '11px' }}>Cập nhật đơn vị quản lý và nơi sử dụng</Tag>
              </Space>
            }
            name="tinhTrangKhiChuyen"
            tooltip="Mô tả rõ tình trạng thiết bị, hệ thống sẽ tự động cập nhật đơn vị quản lý và nơi sử dụng mới cho thiết bị">
            <TextArea rows={3} placeholder="Ví dụ: Thiết bị hoạt động bình thường, đã kiểm tra an toàn điện trước khi điều chuyển..." maxLength={500} showCount />
          </Form.Item>
          <div style={{ textAlign: 'right', marginTop: 8 }}>
            <Space>
              <Button onClick={() => { setDcModalOpen(false); formDC.resetFields(); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}
                icon={<CheckCircleOutlined />} style={{ background: '#0f4c81', borderColor: '#0f4c81' }}>
                Xác Nhận Điều Chuyển và Cập Nhật Đơn Vị Quản Lý
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ═══ MODAL 3: IN BIÊN BẢN BÀN GIAO A4 ═══ */}
      <Modal
        open={printModalOpen}
        onCancel={() => setPrintModalOpen(false)}
        width={850}
        footer={[
          <Button key="close" onClick={() => setPrintModalOpen(false)}>Đóng</Button>,
          selectedBanGiao?.bienBanDinhKem && (
            <Button key="download" icon={<PaperClipOutlined />}
              onClick={() => {
                const url = selectedBanGiao.bienBanDinhKem.startsWith('http')
                  ? selectedBanGiao.bienBanDinhKem
                  : `http://localhost:5010${selectedBanGiao.bienBanDinhKem}`;
                window.open(url, '_blank');
              }}>
              Mở Tệp Scan Đính Kèm
            </Button>
          ),
          <Button
            key="exportPdf"
            type="primary"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdfBanGiao}
            style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
          >
            Xuất File PDF
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrintBanGiao}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In Biên Bản
          </Button>,
        ]}
      >
        {selectedBanGiao && (
          <div id="print-bien-ban-area" style={{ padding: '10px 16px', color: '#1e293b', background: '#fff' }}>
            <style>{`
              @media print {
                @page { size: A4 portrait; margin: 0 !important; }
                body * { visibility: hidden; }
                #print-bien-ban-area, #print-bien-ban-area * { visibility: visible; }
                #print-bien-ban-area {
                  position: absolute; left: 0; top: 0; width: 100%;
                  padding: 15mm 20mm !important; box-sizing: border-box; background: #fff !important;
                }
                .ant-modal-footer, .ant-modal-close { display: none !important; }
              }
            `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f4c81', paddingBottom: 10, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '11pt', fontWeight: 'bold', color: '#0f4c81' }}>BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET</div>
                <div style={{ fontSize: '10pt', fontWeight: 600 }}>PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ</div>
                <div style={{ fontSize: '9pt', color: '#64748b' }}>Hệ thống quản lý tài sản: MediAssetVN</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11pt', fontWeight: 'bold' }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>Độc lập - Tự do - Hạnh phúc</div>
                <div style={{ fontSize: '9pt', color: '#64748b' }}>
                  Hà Nội, ngày {dayjs(selectedBanGiao.ngayBanGiao).format('DD')} tháng {dayjs(selectedBanGiao.ngayBanGiao).format('MM')} năm {dayjs(selectedBanGiao.ngayBanGiao).format('YYYY')}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: '15pt', fontWeight: 'bold', color: '#0f4c81', margin: '4px 0', textTransform: 'uppercase' }}>
                BIÊN BẢN BÀN GIAO VÀ ĐƯA VÀO SỬ DỤNG
              </h2>
              <div style={{ fontSize: '12pt', fontWeight: 'bold', color: '#334155' }}>TRANG THIẾT BỊ Y TẾ CHUYÊN DÙNG</div>
              <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b', marginTop: 4 }}>
                (Biên bản bàn giao và tiếp nhận đưa trang thiết bị y tế vào sử dụng)
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                I. ĐẠI DIỆN CÁC BÊN GIAO NHẬN
              </div>
              <Row gutter={24}>
                <Col span={12}>
                  <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 'bold', color: '#0284c7', marginBottom: 4 }}>1. BÊN GIAO (Đơn vị quản lý tài sản):</div>
                    <div style={{ fontSize: '10pt' }}>• Họ tên: <strong>{selectedBanGiao.nguoiBanGiao}</strong></div>
                    <div style={{ fontSize: '9.5pt', color: '#64748b' }}>• Đơn vị: Phòng Vật tư và Trang thiết bị y tế</div>
                    <div style={{ fontSize: '9.5pt', color: '#64748b' }}>• Trách nhiệm: Bàn giao máy, tài liệu kỹ thuật và đào tạo HDSD</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 'bold', color: '#16a34a', marginBottom: 4 }}>2. BÊN NHẬN (Đơn vị khai thác sử dụng):</div>
                    <div style={{ fontSize: '10pt' }}>• Họ tên: <strong>{selectedBanGiao.nguoiNhan}</strong></div>
                    <div style={{ fontSize: '9.5pt', color: '#64748b' }}>• Khoa tiếp nhận: <strong>{selectedBanGiao.tenKhoaPhongNhan || 'Khoa lâm sàng'}</strong></div>
                    <div style={{ fontSize: '9.5pt', color: '#64748b' }}>• Vị trí lắp đặt: <strong>{selectedBanGiao.viTriBanGiao || 'Phòng điều trị'}</strong></div>
                  </div>
                </Col>
              </Row>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                II. NỘI DUNG VÀ THÔNG SỐ TRANG THIẾT BỊ BÀN GIAO
              </div>
              <Descriptions bordered size="small" column={2}>
                <Descriptions.Item label="Mã định danh (Asset Code)">
                  <strong style={{ color: '#0f4c81' }}>{selectedBanGiao.maDinhDanh}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Tên thiết bị y tế">
                  <strong>{selectedBanGiao.tenThietBi}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Model máy">{selectedBanGiao.model || 'Tiêu chuẩn'}</Descriptions.Item>
                <Descriptions.Item label="Số Serial (SN)">
                  <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{selectedBanGiao.soSerial || '—'}</span>
                </Descriptions.Item>
                <Descriptions.Item label="Hãng sản xuất">{selectedBanGiao.hangSanXuat || 'Chính hãng'}</Descriptions.Item>
                <Descriptions.Item label="Thời điểm bàn giao">{dayjs(selectedBanGiao.ngayBanGiao).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>
                <Descriptions.Item label="Địa điểm và Vị trí lắp đặt" span={2}>
                  <EnvironmentOutlined style={{ color: '#ea580c', marginRight: 4 }} />
                  <strong>{selectedBanGiao.viTriBanGiao}</strong> ({selectedBanGiao.tenKhoaPhongNhan})
                </Descriptions.Item>
              </Descriptions>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                III. HỒ SƠ VÀ TÀI LIỆU KÈM THEO
              </div>
              <Row gutter={12}>
                {['✓ Hóa đơn mua sắm', '✓ Biên bản nghiệm thu KT', '✓ Tài liệu HDSD tiếng Việt', '✓ Hồ sơ bảo hành chính hãng'].map((item, i) => (
                  <Col span={6} key={i}>
                    <div style={{ border: '1px dashed #bae6fd', background: '#f0f9ff', padding: '6px 8px', borderRadius: 4, textAlign: 'center', fontSize: '9pt' }}>{item}</div>
                  </Col>
                ))}
              </Row>
            </div>

            <div style={{ marginBottom: 24, background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1' }}>
              <div style={{ fontWeight: 'bold', marginBottom: 4 }}>IV. KẾT LUẬN VÀ CAM KẾT ĐƯA VÀO VẬN HÀNH:</div>
              <div style={{ fontSize: '9.5pt', lineHeight: 1.6 }}>
                {selectedBanGiao.tinhTrangBanGiao ||
                  'Thiết bị đã được kiểm tra an toàn điện y tế, hoàn tất chạy thử nghiệm lâm sàng, phụ kiện tiêu chuẩn đầy đủ. Bên nhận đã được hướng dẫn quy trình vận hành và cam kết bảo quản, sử dụng đúng quy trình chuyên môn.'}
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <Row gutter={16} style={{ textAlign: 'center' }}>
                {[
                  { title: 'NGƯỜI BÀN GIAO', name: selectedBanGiao.nguoiBanGiao },
                  { title: 'NGƯỜI TIẾP NHẬN', name: selectedBanGiao.nguoiNhan },
                  { title: 'TRƯỞNG PHÒNG VT-TTBYT', name: 'ThS. Trần Quang Minh' },
                  { title: 'GIÁM ĐỐC BỆNH VIỆN', name: 'PGS.TS. Lê Đình Hoàng' },
                ].map((s, i) => (
                  <Col span={6} key={i}>
                    <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>{s.title}</div>
                    <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b' }}>(Ký và ghi rõ họ tên)</div>
                    <div style={{ height: 60 }}></div>
                    <div style={{ fontWeight: 'bold' }}>{s.name}</div>
                  </Col>
                ))}
              </Row>
            </div>
          </div>
        )}
      </Modal>

      {/* ═══ MODAL 4: IN BIÊN BẢN ĐIỀU CHUYỂN A4 ═══ */}
      <Modal
        open={printDcModalOpen}
        onCancel={() => setPrintDcModalOpen(false)}
        width={850}
        footer={[
          <Button key="close" onClick={() => setPrintDcModalOpen(false)}>Đóng</Button>,
          selectedDieuChuyen?.bienBanDinhKem && (
            <Button key="download" icon={<PaperClipOutlined />}
              onClick={() => {
                const url = selectedDieuChuyen.bienBanDinhKem.startsWith('http')
                  ? selectedDieuChuyen.bienBanDinhKem
                  : `http://localhost:5010${selectedDieuChuyen.bienBanDinhKem}`;
                window.open(url, '_blank');
              }}>
              Mở Tệp Scan Đính Kèm
            </Button>
          ),
          <Button
            key="exportPdf"
            type="primary"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdfDieuChuyen}
            style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
          >
            Xuất File PDF
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrintDieuChuyen}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In Biên Bản
          </Button>,
        ]}
      >
        {selectedDieuChuyen && (
          <div id="print-bien-ban-dc-area" style={{ padding: '10px 16px', color: '#1e293b', background: '#fff' }}>
            <style>{`
              @media print {
                @page { size: A4 portrait; margin: 0 !important; }
                body * { visibility: hidden; }
                #print-bien-ban-area, #print-bien-ban-area * { visibility: visible; }
                #print-bien-ban-area {
                  position: absolute; left: 0; top: 0; width: 100%;
                  padding: 15mm 20mm !important; box-sizing: border-box; background: #fff !important;
                }
                .ant-modal-footer, .ant-modal-close { display: none !important; }
              }
            `}</style>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f4c81', paddingBottom: 10, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '11pt', fontWeight: 'bold', color: '#0f4c81' }}>BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET</div>
                <div style={{ fontSize: '10pt', fontWeight: 600 }}>PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ</div>
                <div style={{ fontSize: '9pt', color: '#64748b' }}>Hệ thống quản lý tài sản: MediAssetVN</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11pt', fontWeight: 'bold' }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>Độc lập - Tự do - Hạnh phúc</div>
                <div style={{ fontSize: '9pt', color: '#64748b' }}>
                  Hà Nội, ngày {dayjs(selectedDieuChuyen.ngayChuyen).format('DD')} tháng {dayjs(selectedDieuChuyen.ngayChuyen).format('MM')} năm {dayjs(selectedDieuChuyen.ngayChuyen).format('YYYY')}
                </div>
              </div>
            </div>

            {/* Tiêu đề */}
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: '15pt', fontWeight: 'bold', color: '#0f4c81', margin: '4px 0', textTransform: 'uppercase' }}>
                BIÊN BẢN ĐIỀU CHUYỂN TRANG THIẾT BỊ Y TẾ
              </h2>
              <div style={{ fontSize: '11pt', fontWeight: 'bold', color: '#334155' }}>ĐIỀU CHUYỂN NỘI BỘ GIỮA CÁC KHOA / PHÒNG</div>
              <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b', marginTop: 4 }}>
                (Quyết định điều chuyển trang thiết bị y tế nội bộ bệnh viện)
              </div>
            </div>

            {/* I. Lý do điều chuyển */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                I. THÔNG TIN ĐIỀU CHUYỂN
              </div>
              <Row gutter={24}>
                <Col span={12}>
                  <div style={{ background: '#fff7ed', padding: '10px 14px', borderRadius: 6, border: '1px solid #fed7aa' }}>
                    <div style={{ fontWeight: 'bold', color: '#ea580c', marginBottom: 4 }}>ĐƠN VỊ QUẢN LÝ CŨ (Bàn giao):</div>
                    <div style={{ fontSize: '11pt', fontWeight: 700, color: '#1e293b' }}>{selectedDieuChuyen.tenKhoaCu || 'Kho tổng vật tư'}</div>
                    <div style={{ fontSize: '9.5pt', color: '#64748b', marginTop: 4 }}>Trả lại thiết bị theo quyết định điều chuyển nội bộ</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: 6, border: '1px solid #bbf7d0' }}>
                    <div style={{ fontWeight: 'bold', color: '#16a34a', marginBottom: 4 }}>ĐƠN VỊ TIẾP NHẬN MỚI (Nhận bàn giao):</div>
                    <div style={{ fontSize: '11pt', fontWeight: 700, color: '#1e293b' }}>{selectedDieuChuyen.tenKhoaMoi}</div>
                    <div style={{ fontSize: '9.5pt', color: '#64748b', marginTop: 4 }}>Tiếp nhận quản lý, khai thác và bảo quản thiết bị</div>
                  </div>
                </Col>
              </Row>
            </div>

            {/* II. Thông tin thiết bị */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                II. THÔNG SỐ TRANG THIẾT BỊ Y TẾ ĐIỀU CHUYỂN
              </div>
              <Descriptions bordered size="small" column={2}>
                <Descriptions.Item label="Mã định danh (Asset Code)">
                  <strong style={{ color: '#0f4c81' }}>{selectedDieuChuyen.maDinhDanh}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Tên thiết bị y tế">
                  <strong>{selectedDieuChuyen.tenThietBi}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Người phê duyệt điều chuyển">
                  <strong>{selectedDieuChuyen.nguoiPheDuyet || 'Trưởng phòng VT-TTBYT'}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Ngày điều chuyển hiệu lực">
                  <strong>{dayjs(selectedDieuChuyen.ngayChuyen).format('DD/MM/YYYY')}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Luân chuyển" span={2}>
                  <Space>
                    <Tag color="orange" style={{ fontSize: '11pt', padding: '2px 10px' }}>{selectedDieuChuyen.tenKhoaCu || 'Kho tổng vật tư'}</Tag>
                    <ArrowRightOutlined style={{ color: '#0f4c81', fontSize: '16px' }} />
                    <Tag color="green" style={{ fontSize: '11pt', padding: '2px 10px' }}>{selectedDieuChuyen.tenKhoaMoi}</Tag>
                  </Space>
                </Descriptions.Item>
              </Descriptions>
            </div>

            {/* III. Tình trạng và kết luận */}
            <div style={{ marginBottom: 24, background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1' }}>
              <div style={{ fontWeight: 'bold', marginBottom: 4 }}>III. TÌNH TRẠNG THIẾT BỊ VÀ KẾT LUẬN ĐIỀU CHUYỂN:</div>
              <div style={{ fontSize: '9.5pt', lineHeight: 1.6 }}>
                {selectedDieuChuyen.tinhTrangKhiChuyen ||
                  'Thiết bị hoạt động bình thường, đủ điều kiện điều chuyển. Hai bên đã kiểm tra, bàn giao đầy đủ thiết bị, phụ kiện và tài liệu kỹ thuật kèm theo. Khoa/Phòng tiếp nhận cam kết quản lý, bảo quản và sử dụng đúng quy trình.'}
              </div>
              <div style={{ marginTop: 10, fontSize: '9pt', fontStyle: 'italic', color: '#16a34a', fontWeight: 600 }}>
                ✓ Đã cập nhật đơn vị quản lý và nơi sử dụng thiết bị trong hệ thống MediAssetVN.
              </div>
            </div>

            {/* Chữ ký */}
            <div style={{ marginTop: 20 }}>
              <Row gutter={16} style={{ textAlign: 'center' }}>
                {[
                  { title: 'ĐƠN VỊ BÀN GIAO', name: selectedDieuChuyen.tenKhoaCu || 'Kho tổng vật tư' },
                  { title: 'ĐƠN VỊ TIẾP NHẬN', name: selectedDieuChuyen.tenKhoaMoi },
                  { title: 'NGƯỜI PHÊ DUYỆT', name: selectedDieuChuyen.nguoiPheDuyet || 'Trưởng phòng VT-TTBYT' },
                  { title: 'GIÁM ĐỐC BỆNH VIỆN', name: 'PGS.TS. Lê Đình Hoàng' },
                ].map((s, i) => (
                  <Col span={6} key={i}>
                    <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>{s.title}</div>
                    <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b' }}>(Ký và ghi rõ họ tên)</div>
                    <div style={{ height: 60 }}></div>
                    <div style={{ fontWeight: 'bold', fontSize: '9.5pt' }}>{s.name}</div>
                  </Col>
                ))}
              </Row>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
