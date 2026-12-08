import React, { useState, useEffect, useCallback } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
import {
  Table, Card, Row, Col, Statistic, Input, Select, Button, Modal,
  Form, DatePicker, Space, Tag, Typography, message, Steps, Popconfirm,
  Tooltip, Avatar, Divider, Descriptions, Alert, Badge, Timeline
} from 'antd';
import {
  DeleteOutlined, CheckCircleOutlined, ClockCircleOutlined,
  FileProtectOutlined, PlusOutlined, ReloadOutlined,
  UserOutlined, ExclamationCircleOutlined, StopOutlined,
  PrinterOutlined, FileExcelOutlined, FilePdfOutlined, EyeOutlined,
  LockOutlined, InboxOutlined, AuditOutlined, FileDoneOutlined,
  SafetyCertificateOutlined, ExperimentOutlined, DollarOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';
import { hasPermission, notifyPermissionDenied } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const TRANG_THAI_CONFIG = {
  0: { label: '1. Chờ phê duyệt', color: 'warning', icon: <ClockCircleOutlined /> },
  1: { label: '2. Đã duyệt - Chờ về kho', color: 'processing', icon: <AuditOutlined /> },
  2: { label: '3. Đã về kho - Khóa sử dụng', color: 'volcano', icon: <LockOutlined /> },
  3: { label: '4. Đã có quyết định xử lý', color: 'purple', icon: <FileProtectOutlined /> },
  4: { label: '5. Đã lưu chứng từ và Xóa sổ', color: 'success', icon: <CheckCircleOutlined /> },
};

const HINH_THUC_CONFIG = {
  0: { label: 'Bán đấu giá / Thanh lý', color: 'blue' },
  1: { label: 'Tiêu hủy chất thải y tế', color: 'red' },
  2: { label: 'Tận dụng linh kiện / Phụ tùng', color: 'orange' },
};

export default function ThanhLyThietBi() {
  const { user, setIsLoginModalOpen } = useAuth();
  const [data, setData] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [search, setSearch] = useState('');
  const [trangThaiFilter, setTrangThaiFilter] = useState(undefined);

  // Modals
  const [modalCreate, setModalCreate] = useState(false);
  const [modalApprove, setModalApprove] = useState(false);
  const [modalBanGiaoKho, setModalBanGiaoKho] = useState(false);
  const [modalQuyetDinh, setModalQuyetDinh] = useState(false);
  const [modalHoanThanh, setModalHoanThanh] = useState(false);
  const [modalDetail, setModalDetail] = useState(false);
  const [modalPrint, setModalPrint] = useState(false);
  const [printType, setPrintType] = useState('bienBanHoiDong'); // bienBanHoiDong | bienBanBanGiaoKho | quyetDinhXuLy

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [thietBiList, setThietBiList] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [formCreate] = Form.useForm();
  const [formApprove] = Form.useForm();
  const [formBanGiaoKho] = Form.useForm();
  const [formQuyetDinh] = Form.useForm();
  const [formHoanThanh] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, pageSize: PAGE_SIZE };
      if (search) params.search = search;
      if (trangThaiFilter !== undefined) params.trangThai = trangThaiFilter;
      const res = await apiClient.get('/ThanhLy', { params });
      if (res.data?.success) {
        setData(res.data.data);
        setTotalCount(res.data.totalCount);
      }
    } catch {
      message.error('Không thể tải danh sách thanh lý.');
    } finally {
      setLoading(false);
    }
  }, [page, search, trangThaiFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await apiClient.get('/ThanhLy/thong-ke');
      if (res.data?.success) setStats(res.data.data);
    } catch {}
  }, []);

  const fetchThietBi = useCallback(async () => {
    try {
      const res = await apiClient.get('/ThietBi', { params: { pageSize: 5 } });
      if (res.data?.success) {
        const list = res.data.data?.items ?? (Array.isArray(res.data.data) ? res.data.data : []);
        setThietBiList(list);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchData();
    fetchStats();
    fetchThietBi();
  }, [fetchData, fetchStats, fetchThietBi]);

  // Nạp toàn bộ dữ liệu mẫu 5 bước quy trình
  const handleSeedSamples = async () => {
    setLoading(true);
    try {
      const res = await apiClient.post('/ThanhLy/nap-mau-du-lieu');
      if (res.data?.success) {
        message.success(res.data.message || 'Đã nạp thành công bộ 5 hồ sơ mẫu quy trình!');
        fetchData();
        fetchStats();
        fetchThietBi();
      }
    } catch {
      message.error('Không thể nạp dữ liệu mẫu.');
    } finally {
      setLoading(false);
    }
  };

  // Điền nhanh mẫu vào Form tạo đề xuất
  const handleFillSampleCreate = () => {
    if (thietBiList.length > 0) {
      const target = thietBiList.find(t => t.trangThai !== 6) || thietBiList[0];
      formCreate.setFieldsValue({
        thietBiId: target.id,
        ngayDeXuat: dayjs(),
        nguoiDeXuat: user?.hoTen || 'Kiều Đức Anh',
        hinhThucXuLy: 1, // Tiêu hủy
        lyDoThanhLy: 'Thiết bị vận hành trên 10 năm, bo mạch phát cao tần cháy hỏng hoàn toàn không thể phục hồi, linh kiện phụ tùng hãng đã ngừng sản xuất (EOL), không đảm bảo an toàn bức xạ cho bệnh nhân theo QCVN Bộ Y tế.',
      });
      message.info('Đã điền mẫu dữ liệu đề xuất thanh lý.');
    } else {
      message.warning('Chưa có danh mục thiết bị để nạp mẫu.');
    }
  };

  // BƯỚC 1: Tạo đề xuất thanh lý
  const handleCreate = async (values) => {
    setSubmitting(true);
    try {
      const res = await apiClient.post('/ThanhLy', {
        thietBiId: values.thietBiId,
        soPhieu: values.soPhieu,
        ngayDeXuat: values.ngayDeXuat.toISOString(),
        nguoiDeXuat: values.nguoiDeXuat,
        lyDoThanhLy: values.lyDoThanhLy,
        hinhThucXuLy: values.hinhThucXuLy,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đã tạo đề xuất thanh lý thành công!');
        setModalCreate(false);
        formCreate.resetFields();
        fetchData();
        fetchStats();
        fetchThietBi();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Tạo đề xuất thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // BƯỚC 2: Phê duyệt đề xuất
  const handleApprove = async (values) => {
    if (!selectedRecord) return;
    setSubmitting(true);
    try {
      const res = await apiClient.put(`/ThanhLy/${selectedRecord.id}/phe-duyet`, {
        nguoiPheDuyet: values.nguoiPheDuyet,
        ngayPheDuyet: values.ngayPheDuyet ? values.ngayPheDuyet.toISOString() : new Date().toISOString(),
        yKienPheDuyet: values.yKienPheDuyet,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đã phê duyệt đề xuất thanh lý thành công!');
        setModalApprove(false);
        formApprove.resetFields();
        setSelectedRecord(null);
        fetchData();
        fetchStats();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Phê duyệt thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // BƯỚC 3: Bàn giao về kho thu hồi (Thiết bị chuyển Chờ thu hồi và BỊ KHÓA SỬ DỤNG)
  const handleBanGiaoKho = async (values) => {
    if (!selectedRecord) return;
    setSubmitting(true);
    try {
      const res = await apiClient.put(`/ThanhLy/${selectedRecord.id}/ban-giao-kho`, {
        ngayBanGiaoKho: values.ngayBanGiaoKho.toISOString(),
        nguoiBanGiao: values.nguoiBanGiao,
        nguoiTiepNhanKho: values.nguoiTiepNhanKho,
        khoThuHoi: values.khoThuHoi,
        tinhTrangKhiThuHoi: values.tinhTrangKhiThuHoi,
        bienBanBanGiaoKho: values.bienBanBanGiaoKho,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đã tiếp nhận bàn giao về kho thu hồi và KHÓA sử dụng thiết bị!');
        setModalBanGiaoKho(false);
        formBanGiaoKho.resetFields();
        setSelectedRecord(null);
        fetchData();
        fetchStats();
        fetchThietBi();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Bàn giao về kho thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // BƯỚC 4: Ra Quyết định xử lý
  const handleQuyetDinh = async (values) => {
    if (!selectedRecord) return;
    setSubmitting(true);
    try {
      const res = await apiClient.put(`/ThanhLy/${selectedRecord.id}/quyet-dinh`, {
        soQuyetDinh: values.soQuyetDinh,
        ngayQuyetDinh: values.ngayQuyetDinh.toISOString(),
        nguoiKyQuyetDinh: values.nguoiKyQuyetDinh,
        hoiDongXuLy: values.hoiDongXuLy,
        hinhThucXuLy: values.hinhThucXuLy,
        giaTriUocTinhThuHoi: values.giaTriUocTinhThuHoi,
        noiDungQuyetDinh: values.noiDungQuyetDinh,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đã ban hành Quyết định xử lý thanh lý!');
        setModalQuyetDinh(false);
        formQuyetDinh.resetFields();
        setSelectedRecord(null);
        fetchData();
        fetchStats();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Ban hành quyết định thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // BƯỚC 5: Lưu chứng từ thanh lý và Xóa sổ tài sản
  const handleHoanThanh = async (values) => {
    if (!selectedRecord) return;
    setSubmitting(true);
    try {
      const res = await apiClient.put(`/ThanhLy/${selectedRecord.id}/hoan-thanh`, {
        ngayHoanThanh: values.ngayHoanThanh.toISOString(),
        nguoiThucHien: values.nguoiThucHien,
        giaTriThucTeThuHoi: values.giaTriThucTeThuHoi,
        donViTiepNhanXuLy: values.donViTiepNhanXuLy,
        chungTuDinhKem: values.chungTuDinhKem,
        ghiChuXoaSo: values.ghiChuXoaSo,
      });
      if (res.data?.success) {
        message.success(res.data.message || 'Đã lưu chứng từ và hoàn tất xóa sổ tài sản cố định!');
        setModalHoanThanh(false);
        formHoanThanh.resetFields();
        setSelectedRecord(null);
        fetchData();
        fetchStats();
        fetchThietBi();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Hoàn tất xóa sổ thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // Hủy đề xuất (chỉ khi ở bước 0)
  const handleDelete = async (id) => {
    try {
      const res = await apiClient.delete(`/ThanhLy/${id}`);
      if (res.data?.success) {
        message.success('Đã hủy hồ sơ thanh lý và mở khóa thiết bị.');
        fetchData();
        fetchStats();
        fetchThietBi();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Không thể hủy hồ sơ.');
    }
  };

  // Xuất Excel danh sách thanh lý 5 bước
  const handleExportExcel = () => {
    if (data.length === 0) {
      message.warning('Không có dữ liệu thanh lý để xuất Excel.');
      return;
    }
    const headers = [
      'STT',
      'Số Hồ Sơ',
      'Mã Định Danh',
      'Tên Thiết Bị',
      'Khoa / Phòng',
      'Trạng Thái Quy Trình',
      'Trạng Thái Thiết Bị',
      'Khóa Sử Dụng',
      'Ngày Đề Xuất',
      'Người Đề Xuất',
      'Hình Thức Xử Lý',
      'Người Phê Duyệt',
      'Ngày Về Kho',
      'Kho Thu Hồi',
      'Số Quyết Định',
      'Giá Trị Thu Hồi (VNĐ)',
      'Đơn Vị Tiếp Nhận Xử Lý',
    ];
    const excelData = data.map((r, i) => [
      i + 1,
      r.soPhieu || `TL-${r.id.substring(0, 8)}`,
      r.maDinhDanh || '',
      r.tenThietBi || '',
      r.tenKhoa || '',
      TRANG_THAI_CONFIG[r.trangThai]?.label || 'Chờ duyệt',
      r.trangThaiThietBiText || '',
      r.khoaPhanCongSuDung ? 'BỊ KHÓA SỬ DỤNG' : 'Bình thường',
      r.ngayDeXuat ? dayjs(r.ngayDeXuat).format('DD/MM/YYYY') : '',
      r.nguoiDeXuat || '',
      r.hinhThucXuLyText || '',
      r.nguoiPheDuyet || '',
      r.ngayBanGiaoKho ? dayjs(r.ngayBanGiaoKho).format('DD/MM/YYYY') : '',
      r.khoThuHoi || '',
      r.soQuyetDinh || '',
      (r.giaTriThucTeThuHoi || r.giaTriUocTinhThuHoi || 0).toLocaleString('vi-VN'),
      r.donViTiepNhanXuLy || '',
    ]);

    exportStyledExcel({
      fileName: 'So_Theo_Doi_Thu_Hoi_Thanh_Ly_TTBYT_2026',
      sheetName: 'Thu Hồi Thanh Lý',
      title: 'SỔ THEO DÕI QUY TRÌNH THU HỒI, THANH LÝ VÀ XÓA SỔ TRANG THIẾT BỊ Y TẾ',
      subTitle: 'HỆ THỐNG QUẢN LÝ TÀI SẢN BỆNH VIỆN MEDIASSET (QUY TRÌNH 5 BƯỚC KHÉP KÍN)',
      headers,
      data: excelData,
      author: user?.hoTen || 'Phòng Vật tư TTBYT',
      columnWidths: [6, 14, 16, 32, 22, 25, 22, 18, 14, 20, 24, 20, 14, 25, 18, 20, 30],
      signatures: true,
    });
    message.success(`Đã xuất file Excel thành công cho ${data.length} hồ sơ thanh lý!`);
  };

  // In Biên bản và Quyết định A4
  const handleOpenPrint = (record, type = 'bienBanHoiDong') => {
    setSelectedRecord(record);
    setPrintType(type);
    setModalPrint(true);
  };

  const handleExecutePrint = () => {
    printHtmlElement('print-bien-ban-thanh-ly-area', {
      title: `ChungTu_ThanhLy_${selectedRecord?.maDinhDanh || 'TTBYT'}`,
      landscape: false,
    });
  };

  const handleExportBienBanPdf = async () => {
    setExportingPdf(true);
    message.loading({ content: 'Đang khởi tạo file PDF tài liệu thanh lý...', key: 'pdfThanhLy' });
    try {
      await exportElementToPdf('print-bien-ban-thanh-ly-area', `ChungTu_ThanhLy_${selectedRecord?.maDinhDanh || 'TTBYT'}`, { landscape: false });
      message.success({ content: 'Xuất file PDF thành công!', key: 'pdfThanhLy' });
    } catch {
      message.error({ content: 'Lỗi khi tạo file PDF.', key: 'pdfThanhLy' });
    } finally {
      setExportingPdf(false);
    }
  };

  // Xem chi tiết hồ sơ
  const handleOpenDetail = (record) => {
    setSelectedRecord(record);
    setModalDetail(true);
  };

  const columns = [
    {
      title: 'Hồ sơ và Thiết bị',
      key: 'thietBi',
      width: 260,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Space wrap size={4}>
            <Tag color="cyan" style={{ fontWeight: 600, margin: 0 }}>{r.soPhieu || 'HỒ SƠ'}</Tag>
            <Tag color="blue" style={{ margin: 0 }}>{r.maDinhDanh}</Tag>
          </Space>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ marginTop: 4, color: '#1f2937', display: 'block', maxWidth: 240 }}>
              {r.tenThietBi}
            </Text>
          </Tooltip>
          <Tooltip title={`Khoa: ${r.tenKhoa || '-'}`}>
            <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', maxWidth: 240 }}>Khoa: {r.tenKhoa}</Text>
          </Tooltip>
          {r.model && (
            <Tooltip title={`Model: ${r.model} ${r.soSerial ? `(SN: ${r.soSerial})` : ''}`}>
              <Text type="secondary" ellipsis style={{ fontSize: 11, display: 'block', maxWidth: 240 }}>
                Model: {r.model} {r.soSerial ? `(SN: ${r.soSerial})` : ''}
              </Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: 'Tiến độ 5 bước',
      key: 'tienDo',
      width: 200,
      render: (_, r) => {
        const cfg = TRANG_THAI_CONFIG[r.trangThai];
        return (
          <div>
            <Tag color={cfg?.color} icon={cfg?.icon} style={{ fontSize: 12, padding: '2px 8px' }}>
              {cfg?.label}
            </Tag>
            <div style={{ marginTop: 6 }}>
              {r.khoaPhanCongSuDung ? (
                <Tag color="red" icon={<LockOutlined />} style={{ fontWeight: 600 }}>
                  ĐÃ KHÓA SỬ DỤNG
                </Tag>
              ) : (
                <Tag color="green" icon={<CheckCircleOutlined />}>
                  Chưa khóa sử dụng
                </Tag>
              )}
            </div>
            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>
              {r.trangThai === 0 && `Đề xuất: ${dayjs(r.ngayDeXuat).format('DD/MM/YYYY')}`}
              {r.trangThai === 1 && `Đã duyệt: ${r.ngayPheDuyet ? dayjs(r.ngayPheDuyet).format('DD/MM/YYYY') : 'Vừa duyệt'}`}
              {r.trangThai === 2 && `Về kho: ${r.ngayBanGiaoKho ? dayjs(r.ngayBanGiaoKho).format('DD/MM/YYYY') : ''}`}
              {r.trangThai === 3 && `QĐ số: ${r.soQuyetDinh || 'Đã ban hành'}`}
              {r.trangThai === 4 && `Xóa sổ: ${r.ngayHoanThanh ? dayjs(r.ngayHoanThanh).format('DD/MM/YYYY') : 'Đã lưu chứng từ'}`}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Hình thức và Lý do',
      key: 'hinhThuc',
      width: 220,
      render: (_, r) => (
        <div>
          <Tag color={HINH_THUC_CONFIG[r.hinhThucXuLy]?.color}>
            {r.hinhThucXuLyText || HINH_THUC_CONFIG[r.hinhThucXuLy]?.label}
          </Tag>
          <div style={{ marginTop: 4 }}>
            <Tooltip title={r.lyDoThanhLy}>
              <Text ellipsis style={{ maxWidth: 200, display: 'block', fontSize: 12, color: '#4b5563' }}>
                {r.lyDoThanhLy}
              </Text>
            </Tooltip>
          </div>
          {(r.giaTriThucTeThuHoi || r.giaTriUocTinhThuHoi) && (
            <div style={{ marginTop: 4, fontSize: 12, color: '#059669', fontWeight: 600 }}>
              <DollarOutlined style={{ marginRight: 4 }} />
              Thu hồi: {(r.giaTriThucTeThuHoi || r.giaTriUocTinhThuHoi).toLocaleString('vi-VN')} đ
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Nhân sự thực hiện',
      key: 'nhanSu',
      width: 170,
      render: (_, r) => (
        <div style={{ fontSize: 12 }}>
          <div><strong>Đề xuất:</strong> {r.nguoiDeXuat || '—'}</div>
          {r.nguoiPheDuyet && <div><strong>Duyệt:</strong> {r.nguoiPheDuyet}</div>}
          {r.nguoiTiepNhanKho && <div><strong>Kho:</strong> {r.nguoiTiepNhanKho}</div>}
          {r.nguoiThucHien && <div><strong>Xóa sổ:</strong> {r.nguoiThucHien}</div>}
        </div>
      ),
    },
    {
      title: 'Thao tác chuyển bước',
      key: 'action',
      width: 220,
      fixed: 'right',
      render: (_, r) => (
        <Space wrap size={[6, 6]}>
          <Tooltip title="Xem chi tiết dòng thời gian 5 bước">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleOpenDetail(r)}
            />
          </Tooltip>

          <Tooltip title="In Biên bản / Quyết định A4">
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => handleOpenPrint(r, 'bienBanHoiDong')}
              style={{ color: '#0f4c81', borderColor: '#0f4c81' }}
            >
              In A4
            </Button>
          </Tooltip>

          {/* BƯỚC 1 -> BƯỚC 2: Phê duyệt */}
          {r.trangThai === 0 && (
            <Button
              size="small"
              type="primary"
              icon={<CheckCircleOutlined />}
              onClick={() => {
                if (!hasPermission(user?.role, 'thanhly.approve')) {
                  notifyPermissionDenied(user, 'thanhly.approve', () => setIsLoginModalOpen(true));
                  return;
                }
                setSelectedRecord(r);
                formApprove.setFieldsValue({
                  nguoiPheDuyet: user?.hoTen || 'PGS.TS. Lê Đình Hoàng (Giám đốc BV)',
                  ngayPheDuyet: dayjs(),
                  yKienPheDuyet: 'Đồng ý chủ trương thanh lý. Giao Phòng VTTBYT phối hợp khoa phòng tổ chức bàn giao tài sản về kho thu hồi tập trung để niêm phong cách ly.',
                });
                setModalApprove(true);
              }}
              style={{ backgroundColor: '#1677ff' }}
            >
              Duyệt đề xuất
            </Button>
          )}

          {/* BƯỚC 2 -> BƯỚC 3: Bàn giao về kho thu hồi và KHÓA SỬ DỤNG */}
          {r.trangThai === 1 && (
            <Button
              size="small"
              type="primary"
              icon={<InboxOutlined />}
              onClick={() => {
                if (!hasPermission(user?.role, 'thanhly.bangiaokho')) {
                  notifyPermissionDenied(user, 'thanhly.bangiaokho', () => setIsLoginModalOpen(true));
                  return;
                }
                setSelectedRecord(r);
                formBanGiaoKho.setFieldsValue({
                  ngayBanGiaoKho: dayjs(),
                  nguoiBanGiao: r.nguoiDeXuat || user?.hoTen || 'Đại diện Khoa phòng',
                  nguoiTiepNhanKho: 'ThS. Đỗ Hoàng Long (Thủ kho VTTBYT)',
                  khoThuHoi: 'Kho tài sản thu hồi cách ly tầng 1 - Khu Kỹ thuật',
                  tinhTrangKhiThuHoi: 'Đã ngắt nguồn điện, tháo dỡ phụ kiện, dán tem NIÊM PHONG CẤM PHÂN CÔNG SỬ DỤNG.',
                  bienBanBanGiaoKho: '/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf',
                });
                setModalBanGiaoKho(true);
              }}
              style={{ backgroundColor: '#fa8c16' }}
            >
              Bàn giao về kho
            </Button>
          )}

          {/* BƯỚC 3 -> BƯỚC 4: Ra quyết định xử lý */}
          {r.trangThai === 2 && (
            <Button
              size="small"
              type="primary"
              icon={<FileProtectOutlined />}
              onClick={() => {
                if (!hasPermission(user?.role, 'thanhly.quyetdinh')) {
                  notifyPermissionDenied(user, 'thanhly.quyetdinh', () => setIsLoginModalOpen(true));
                  return;
                }
                setSelectedRecord(r);
                formQuyetDinh.setFieldsValue({
                  soQuyetDinh: `QĐ-TL-${dayjs().year()}-${String(data.length + 1).padStart(3, '0')}/QĐ-BV`,
                  ngayQuyetDinh: dayjs(),
                  nguoiKyQuyetDinh: 'PGS.TS. Lê Đình Hoàng (Giám đốc Bệnh viện)',
                  hoiDongXuLy: 'Hội đồng xử lý tài sản công BV gồm Ban Giám đốc, Phòng Tài chính - Kế toán, Phòng VTTBYT, Ban Thanh tra nhân dân',
                  hinhThucXuLy: r.hinhThucXuLy,
                  giaTriUocTinhThuHoi: 15000000,
                  noiDungQuyetDinh: 'Phê duyệt phương án xử lý thanh lý thiết bị theo đúng quy trình tài sản công Nhà nước.',
                });
                setModalQuyetDinh(true);
              }}
              style={{ backgroundColor: '#722ed1' }}
            >
              Ra Quyết định
            </Button>
          )}

          {/* BƯỚC 4 -> BƯỚC 5: Lưu chứng từ và Xóa sổ tài sản */}
          {r.trangThai === 3 && (
            <Button
              size="small"
              type="primary"
              icon={<FileDoneOutlined />}
              onClick={() => {
                if (!hasPermission(user?.role, 'thanhly.hoanthanh')) {
                  notifyPermissionDenied(user, 'thanhly.hoanthanh', () => setIsLoginModalOpen(true));
                  return;
                }
                setSelectedRecord(r);
                formHoanThanh.setFieldsValue({
                  ngayHoanThanh: dayjs(),
                  nguoiThucHien: user?.hoTen || 'CN. Phạm Thanh Thảo (Kế toán tài sản)',
                  giaTriThucTeThuHoi: r.giaTriUocTinhThuHoi || 15500000,
                  donViTiepNhanXuLy: 'Công ty CP Môi trường Đô thị và Xử lý chất thải y tế URENCO',
                  chungTuDinhKem: '[{"ten":"BienBan_TieuHuy_URENCO.pdf","url":"/uploads/samples/BienBan_TieuHuy.pdf"},{"ten":"HoaDon_ThanhLy.pdf","url":"/uploads/samples/HoaDon_ThanhLy.pdf"},{"ten":"GiayNopTien_KhoBac.pdf","url":"/uploads/samples/GiayNopTien.pdf"}]',
                  ghiChuXoaSo: 'Đã nộp toàn bộ số tiền thu được vào tài khoản tạm giữ Kho bạc Nhà nước, kế toán hoàn tất ghi giảm TSCĐ trong phần mềm.',
                });
                setModalHoanThanh(true);
              }}
              style={{ backgroundColor: '#52c41a' }}
            >
              Lưu chứng từ và Xóa sổ
            </Button>
          )}

          {/* Nút hủy đề xuất (khi ở bước 0) */}
          {r.trangThai === 0 && hasPermission(user?.role, 'thanhly.delete') && (
            <Popconfirm
              title="Hủy bỏ hồ sơ đề xuất này?"
              description="Thiết bị sẽ được khôi phục về trạng thái Sẵn sàng sử dụng."
              onConfirm={() => handleDelete(r.id)}
              okText="Hủy hồ sơ"
              okButtonProps={{ danger: true }}
              cancelText="Không"
            >
              <Button size="small" danger type="text" icon={<DeleteOutlined />} />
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
          <Title level={3} style={{ margin: 0, color: '#0f4c81' }}>
            <FileProtectOutlined style={{ marginRight: 10 }} />
            Thu hồi và Thanh lý Trang thiết bị Y tế
          </Title>
          <Text type="secondary">
            Quy trình 5 bước khép kín chuẩn tài sản công và y tế: Đề xuất → Phê duyệt → Bàn giao về kho (Khóa sử dụng) → Quyết định xử lý → Lưu chứng từ và Xóa sổ
          </Text>
        </div>
        <Space wrap>
          <Button
            icon={<ExperimentOutlined />}
            onClick={handleSeedSamples}
            style={{ backgroundColor: '#0284c7', color: '#fff', borderColor: '#0284c7' }}
          >
            Nạp mẫu 5 bước kiểm thử
          </Button>
          <Button
            icon={<FileExcelOutlined />}
            onClick={handleExportExcel}
            style={{ backgroundColor: '#16a34a', color: '#fff', borderColor: '#16a34a' }}
          >
            Xuất Excel sổ theo dõi
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              if (!hasPermission(user?.role, 'thanhly.create')) {
                notifyPermissionDenied(user, 'thanhly.create', () => setIsLoginModalOpen(true));
                return;
              }
              setModalCreate(true);
            }}
            style={{ background: '#d4380d', borderColor: '#d4380d' }}
          >
            Lập đề xuất thanh lý mới
          </Button>
        </Space>
      </div>

      {/* Cảnh báo thiết bị bị khóa */}
      {stats?.dangKhoaSuDung > 0 && (
        <Alert
          message={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                <strong>CẢNH BÁO AN TOÀN TRANG THIẾT BỊ:</strong> Hiện có{' '}
                <strong>{stats.dangKhoaSuDung} thiết bị y tế</strong> thuộc diện thu hồi / chờ thanh lý đã được{' '}
                <Tag color="error" icon={<LockOutlined />}>KHÓA PHÂN CÔNG SỬ DỤNG</Tag>{' '}
                để bảo đảm an toàn điều trị lâm sàng tuyệt đối cho người bệnh.
              </span>
            </div>
          }
          type="warning"
          showIcon
          style={{ marginBottom: 20, borderRadius: 8, border: '1px solid #f59e0b', backgroundColor: '#fffbeb' }}
        />
      )}

      {/* KPI Cards cho 5 bước quy trình */}
      <Row gutter={[16, 16]}>
        {[
          { title: '1. Đề xuất chờ duyệt', value: stats?.choDuyet ?? 0, color: '#d97706', bg: '#fffbe6', icon: <ClockCircleOutlined /> },
          { title: '2. Đã duyệt (Chờ về kho)', value: stats?.daPheDuyet ?? 0, color: '#2563eb', bg: '#eff6ff', icon: <AuditOutlined /> },
          { title: '3. Đã về kho (Khóa sử dụng)', value: stats?.daBanGiaoKho ?? 0, color: '#dc2626', bg: '#fef2f2', icon: <LockOutlined /> },
          { title: '4. Đã có quyết định xử lý', value: stats?.daCoQuyetDinh ?? 0, color: '#7c3aed', bg: '#f5f3ff', icon: <FileProtectOutlined /> },
          { title: '5. Hoàn tất và Xóa sổ', value: stats?.hoanThanh ?? 0, color: '#059669', bg: '#ecfdf5', icon: <CheckCircleOutlined /> },
          { title: 'Tổng thiết bị bị khóa', value: stats?.dangKhoaSuDung ?? 0, color: '#b91c1c', bg: '#fee2e2', icon: <StopOutlined /> },
        ].map((item, idx) => (
          <Col xs={12} sm={8} lg={4} key={idx}>
            <Card
              styles={{ body: { padding: '16px 18px' } }}
              style={{ borderRadius: 10, border: 'none', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', background: item.bg, height: '100%' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 8,
                  background: item.color, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 16, flexShrink: 0
                }}>{item.icon}</div>
                <div>
                  <Text type="secondary" style={{ fontSize: 11, display: 'block', lineHeight: 1.2 }}>{item.title}</Text>
                  <div style={{ fontSize: 22, fontWeight: 700, color: item.color, lineHeight: 1.2, marginTop: 4 }}>{item.value}</div>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Sơ đồ quy trình 5 bước trực quan */}
      <Card
        style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', border: 'none' }}
        styles={{ body: { padding: '20px 28px' } }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text strong style={{ color: '#0f4c81', fontSize: 14 }}>
            <SafetyCertificateOutlined style={{ marginRight: 6 }} />
            Quy trình chuẩn 5 bước Thu hồi và Thanh lý Tài sản Y tế (Nghị định 98/2021/NĐ-CP và Luật Quản lý TS công)
          </Text>
          <Tag color="volcano" icon={<LockOutlined />}>Bước 3 tự động khóa thiết bị không cho phân công</Tag>
        </div>
        <Steps
          size="small"
          items={[
            {
              title: '1. Đề xuất thanh lý',
              description: 'Khoa phòng lập phiếu kỹ thuật',
              status: 'process',
              icon: <PlusOutlined />
            },
            {
              title: '2. Phê duyệt chủ trương',
              description: 'Ban Giám đốc ký duyệt',
              status: 'process',
              icon: <AuditOutlined />
            },
            {
              title: '3. Bàn giao về kho',
              description: 'Thu hồi về kho và KHÓA SỬ DỤNG',
              status: 'process',
              icon: <LockOutlined />
            },
            {
              title: '4. Quyết định xử lý',
              description: 'Định giá và hình thức xử lý',
              status: 'process',
              icon: <FileProtectOutlined />
            },
            {
              title: '5. Lưu chứng từ và Xóa sổ',
              description: 'Nộp ngân sách và Xóa sổ TSCĐ',
              status: 'process',
              icon: <FileDoneOutlined />
            },
          ]}
        />
      </Card>

      {/* Table Card */}
      <Card
        style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', border: 'none' }}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #f0f0f0' }}>
          <Row gutter={[12, 12]} align="middle">
            <Col flex="auto">
              <Space wrap>
                <Input.Search
                  placeholder="Tìm số hồ sơ, mã thiết bị, tên máy, người đề xuất..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onSearch={() => { setPage(1); fetchData(); }}
                  allowClear
                  style={{ width: 340 }}
                />
                <Select
                  placeholder="Lọc bước quy trình"
                  value={trangThaiFilter}
                  onChange={(v) => { setTrangThaiFilter(v); setPage(1); }}
                  allowClear
                  style={{ width: 220 }}
                >
                  <Option value={0}>1. Chờ phê duyệt đề xuất</Option>
                  <Option value={1}>2. Đã duyệt - Chờ về kho</Option>
                  <Option value={2}>3. Đã về kho (Khóa sử dụng)</Option>
                  <Option value={3}>4. Đã có quyết định xử lý</Option>
                  <Option value={4}>5. Đã lưu chứng từ và Xóa sổ</Option>
                </Select>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={() => { setSearch(''); setTrangThaiFilter(undefined); setPage(1); fetchData(); }}
                >
                  Làm mới
                </Button>
              </Space>
            </Col>
          </Row>
        </div>

        <Table
          columns={columns}
          dataSource={data}
          loading={loading}
          rowKey="id"
          pagination={{
            current: page, pageSize: PAGE_SIZE, total: totalCount,
            onChange: (p) => setPage(p),
            showTotal: (t) => `Tổng số ${t} hồ sơ thu hồi và thanh lý`,
          }}
          scroll={{ x: 'max-content' }}
          style={{ padding: '0 8px' }}
        />
      </Card>

      {/* ============================================================ */}
      {/* MODAL 1: TẠO ĐỀ XUẤT THANH LÝ */}
      {/* ============================================================ */}
      <Modal
        title={<><ExclamationCircleOutlined style={{ marginRight: 8, color: '#d4380d' }} />Lập Đề xuất Thu hồi / Thanh lý Thiết bị Y tế</>}
        open={modalCreate}
        onCancel={() => { setModalCreate(false); formCreate.resetFields(); }}
        footer={null}
        width={650}
        destroyOnClose
      >
        <div style={{ background: '#fff2e8', border: '1px solid #ffbb96', borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#d4380d', fontSize: 13 }}>
            <ExclamationCircleOutlined style={{ marginRight: 6 }} />
            Quy trình gồm 5 bước: Sau khi duyệt và bàn giao về kho, thiết bị sẽ chuyển sang <strong>Chờ thu hồi và BỊ KHÓA SỬ DỤNG</strong>.
          </Text>
          <Button size="small" type="dashed" onClick={handleFillSampleCreate}>
            Nạp mẫu nhanh
          </Button>
        </div>
        <Form form={formCreate} layout="vertical" onFinish={handleCreate}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Số hồ sơ / Mã phiếu" name="soPhieu">
                <Input placeholder="Tự sinh nếu để trống (VD: TL-2026-001)" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Ngày đề xuất" name="ngayDeXuat" rules={[{ required: true, message: 'Chọn ngày đề xuất' }]} initialValue={dayjs()}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Thiết bị cần thanh lý" name="thietBiId" rules={[{ required: true, message: 'Chọn thiết bị' }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị y tế..."
              disableItem={(t) =>
                t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy'
              }
              formatLabel={(t) => {
                const isLocked = t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                  t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy';
                return `[${t.maDinhDanh}] ${t.tenThietBi} – ${t.tenKhoaPhong || t.tenKhoa || 'Kho tổng'} (${t.trangThaiText || 'Hoạt động'})${isLocked ? ' [KHÓA]' : ''}`;
              }}
            />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Người lập đề xuất" name="nguoiDeXuat" initialValue={user?.hoTen || 'Kiều Đức Anh'}>
                <Input placeholder="Họ tên kỹ sư / cán bộ phụ trách..." prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Hình thức đề xuất xử lý" name="hinhThucXuLy" initialValue={0} rules={[{ required: true }]}>
                <Select>
                  <Option value={0}>Bán đấu giá / Thanh lý (Thu hồi kinh phí)</Option>
                  <Option value={1}>Tiêu hủy (Chất thải nguy hại / Hỏng nát)</Option>
                  <Option value={2}>Tận dụng linh kiện / Rã xác lấy phụ tùng</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Lý do thu hồi / thanh lý" name="lyDoThanhLy" rules={[{ required: true, message: 'Nhập lý do thanh lý chi tiết' }]}>
            <TextArea rows={4} placeholder="Mô tả hiện trạng kỹ thuật hư hỏng, sự cố cháy nổ bo mạch, hết niên hạn sử dụng, chi phí sửa chữa vượt mức cho phép..." maxLength={1000} showCount />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setModalCreate(false); formCreate.resetFields(); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} danger>
                Tạo đề xuất thanh lý
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 2: BƯỚC 2 - PHÊ DUYỆT ĐỀ XUẤT */}
      {/* ============================================================ */}
      <Modal
        title={<><AuditOutlined style={{ marginRight: 8, color: '#1677ff' }} />Phê duyệt Đề xuất Thu hồi / Thanh lý (Bước 2)</>}
        open={modalApprove}
        onCancel={() => { setModalApprove(false); formApprove.resetFields(); setSelectedRecord(null); }}
        footer={null}
        width={550}
        destroyOnClose
      >
        {selectedRecord && (
          <div style={{ background: '#f0f9ff', borderRadius: 8, padding: 14, marginBottom: 16, border: '1px solid #bae6fd' }}>
            <div style={{ fontWeight: 600, color: '#0369a1' }}>
              [{selectedRecord.soPhieu || 'HỒ SƠ'}] {selectedRecord.tenThietBi} ({selectedRecord.maDinhDanh})
            </div>
            <div style={{ fontSize: 12, color: '#0284c7', marginTop: 4 }}>
              Người đề xuất: {selectedRecord.nguoiDeXuat} • Ngày: {dayjs(selectedRecord.ngayDeXuat).format('DD/MM/YYYY')}
            </div>
            <div style={{ fontSize: 12, color: '#334155', marginTop: 6, fontStyle: 'italic' }}>
              Lý do: {selectedRecord.lyDoThanhLy}
            </div>
          </div>
        )}
        <Form form={formApprove} layout="vertical" onFinish={handleApprove}>
          <Row gutter={16}>
            <Col span={14}>
              <Form.Item label="Người phê duyệt (Ban Giám đốc)" name="nguoiPheDuyet" rules={[{ required: true, message: 'Nhập tên người phê duyệt' }]}>
                <Input placeholder="PGS.TS. Lê Đình Hoàng (Giám đốc BV)" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item label="Ngày phê duyệt" name="ngayPheDuyet" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Ý kiến chỉ đạo và Kết luận phê duyệt" name="yKienPheDuyet" rules={[{ required: true, message: 'Nhập ý kiến phê duyệt' }]}>
            <TextArea rows={3} placeholder="Đồng ý chủ trương thanh lý. Yêu cầu Phòng VTTBYT phối hợp các bên tiến hành thu hồi về kho tập trung niêm phong..." />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setModalApprove(false); setSelectedRecord(null); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Xác nhận Phê duyệt đề xuất
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 3: BƯỚC 3 - BÀN GIAO VỀ KHO THU HỒI (KHÓA SỬ DỤNG) */}
      {/* ============================================================ */}
      <Modal
        title={<><InboxOutlined style={{ marginRight: 8, color: '#fa8c16' }} />Biên bản Bàn giao về Kho Thu hồi và Niêm phong (Bước 3)</>}
        open={modalBanGiaoKho}
        onCancel={() => { setModalBanGiaoKho(false); formBanGiaoKho.resetFields(); setSelectedRecord(null); }}
        footer={null}
        width={620}
        destroyOnClose
      >
        <Alert
          message="LƯU Ý NGHIỆP VỤ BẮT BUỘC"
          description="Khi xác nhận tiếp nhận bàn giao về kho thu hồi, thiết bị sẽ tự động chuyển sang trạng thái 'Chờ thu hồi' và BỊ KHÓA HOÀN TOÀN việc phân công hoặc lập lịch sử dụng."
          type="error"
          showIcon
          icon={<LockOutlined />}
          style={{ marginBottom: 16 }}
        />
        {selectedRecord && (
          <div style={{ background: '#fff7ed', borderRadius: 8, padding: 12, marginBottom: 16, border: '1px solid #fed7aa' }}>
            <strong>Thiết bị:</strong> [{selectedRecord.maDinhDanh}] {selectedRecord.tenThietBi} — Khoa: {selectedRecord.tenKhoa}
          </div>
        )}
        <Form form={formBanGiaoKho} layout="vertical" onFinish={handleBanGiaoKho}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Ngày bàn giao về kho" name="ngayBanGiaoKho" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Kho thu hồi tiếp nhận" name="khoThuHoi" rules={[{ required: true, message: 'Nhập kho thu hồi' }]}>
                <Input placeholder="Kho tài sản thu hồi cách ly..." />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Người đại diện bàn giao (Khoa phòng)" name="nguoiBanGiao" rules={[{ required: true, message: 'Nhập người bàn giao' }]}>
                <Input placeholder="Họ tên người bàn giao..." prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Người tiếp nhận kho (Thủ kho VTTBYT)" name="nguoiTiepNhanKho" rules={[{ required: true, message: 'Nhập người tiếp nhận kho' }]}>
                <Input placeholder="Họ tên thủ kho..." prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Hiện trạng khi thu hồi và Số tem niêm phong" name="tinhTrangKhiThuHoi" rules={[{ required: true, message: 'Mô tả hiện trạng và số tem niêm phong' }]}>
            <TextArea rows={2} placeholder="Đã ngắt nguồn điện, dán tem NIÊM PHONG CẤM PHÂN CÔNG SỬ DỤNG số NP-..." />
          </Form.Item>
          <Form.Item label="Biên bản bàn giao đính kèm" name="bienBanBanGiaoKho">
            <Input placeholder="Tên tệp biên bản bàn giao (VD: BienBan_BanGiao_KhoThuHoi.pdf)" />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setModalBanGiaoKho(false); setSelectedRecord(null); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#fa8c16' }}>
                Xác nhận Thu hồi về kho và KHÓA sử dụng
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 4: BƯỚC 4 - BAN HÀNH QUYẾT ĐỊNH XỬ LÝ */}
      {/* ============================================================ */}
      <Modal
        title={<><FileProtectOutlined style={{ marginRight: 8, color: '#722ed1' }} />Ban hành Quyết định Xử lý Thanh lý (Bước 4)</>}
        open={modalQuyetDinh}
        onCancel={() => { setModalQuyetDinh(false); formQuyetDinh.resetFields(); setSelectedRecord(null); }}
        footer={null}
        width={650}
        destroyOnClose
      >
        {selectedRecord && (
          <div style={{ background: '#f5f3ff', borderRadius: 8, padding: 12, marginBottom: 16, border: '1px solid #ddd6fe' }}>
            <strong>Thiết bị:</strong> [{selectedRecord.maDinhDanh}] {selectedRecord.tenThietBi} — Đang tại: {selectedRecord.khoThuHoi || 'Kho thu hồi'}
          </div>
        )}
        <Form form={formQuyetDinh} layout="vertical" onFinish={handleQuyetDinh}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Số quyết định ban hành" name="soQuyetDinh" rules={[{ required: true, message: 'Nhập số quyết định' }]}>
                <Input placeholder="VD: 142/QĐ-BV-TBYT" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Ngày ký quyết định" name="ngayQuyetDinh" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Người ký quyết định" name="nguoiKyQuyetDinh" rules={[{ required: true, message: 'Nhập người ký' }]}>
                <Input placeholder="PGS.TS. Lê Đình Hoàng (Giám đốc BV)" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Hình thức xử lý chính thức" name="hinhThucXuLy" rules={[{ required: true }]}>
                <Select>
                  <Option value={0}>Bán đấu giá / Bán thanh lý tài sản</Option>
                  <Option value={1}>Tiêu hủy chất thải y tế độc hại</Option>
                  <Option value={2}>Tận dụng linh kiện / Rã xác lấy phụ tùng</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Giá trị thu hồi ước tính (VNĐ)" name="giaTriUocTinhThuHoi">
                <Input type="number" placeholder="VD: 45000000" prefix={<DollarOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Thành phần hội đồng thanh lý" name="hoiDongXuLy">
                <Input placeholder="Ban Giám đốc, P.Tài chính, P.Vật tư..." />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Nội dung quyết định" name="noiDungQuyetDinh" rules={[{ required: true, message: 'Nhập nội dung quyết định' }]}>
            <TextArea rows={3} placeholder="Phê duyệt phương án xử lý thanh lý, phân công tổ chức bán đấu giá công khai hoặc hợp đồng với đơn vị môi trường xử lý..." />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setModalQuyetDinh(false); setSelectedRecord(null); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#722ed1' }}>
                Ban hành Quyết định xử lý
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 5: BƯỚC 5 - LƯU CHỨNG TỪ và XÓA SỔ TÀI SẢN */}
      {/* ============================================================ */}
      <Modal
        title={<><FileDoneOutlined style={{ marginRight: 8, color: '#52c41a' }} />Lưu Chứng từ Thanh lý và Xóa sổ Tài sản (Bước 5)</>}
        open={modalHoanThanh}
        onCancel={() => { setModalHoanThanh(false); formHoanThanh.resetFields(); setSelectedRecord(null); }}
        footer={null}
        width={650}
        destroyOnClose
      >
        <Alert
          message="HOÀN TẤT QUY TRÌNH và XÓA SỔ KẾ TOÁN"
          description="Sau khi lưu đầy đủ chứng từ thanh lý, thiết bị sẽ chuyển sang trạng thái 'Đã thanh lý' và hoàn tất quy trình xóa sổ tài sản trong sổ kế toán viện."
          type="success"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <Form form={formHoanThanh} layout="vertical" onFinish={handleHoanThanh}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Ngày hoàn thành / nghiệm thu" name="ngayHoanThanh" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Người thực hiện xóa sổ (Kế toán)" name="nguoiThucHien" rules={[{ required: true, message: 'Nhập người thực hiện' }]}>
                <Input placeholder="CN. Phạm Thanh Thảo (Kế toán tài sản)" prefix={<UserOutlined />} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Số tiền thực tế thu hồi (VNĐ)" name="giaTriThucTeThuHoi">
                <Input type="number" placeholder="VD: 5200000" prefix={<DollarOutlined />} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Đơn vị tiếp nhận xử lý" name="donViTiepNhanXuLy">
                <Input placeholder="VD: Công ty URENCO / Nhà thầu trúng đấu giá..." />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Danh sách chứng từ đính kèm (Hóa đơn, Biên bản tiêu hủy, Giấy nộp NS)" name="chungTuDinhKem">
            <TextArea rows={2} placeholder='[{"ten":"BienBan_TieuHuy.pdf","url":"/uploads/samples/BienBan_TieuHuy.pdf"}]' />
          </Form.Item>
          <Form.Item label="Ghi chú xóa sổ tài sản cố định" name="ghiChuXoaSo" rules={[{ required: true, message: 'Nhập ghi chú xóa sổ kế toán' }]}>
            <TextArea rows={3} placeholder="Đã nộp toàn bộ số tiền vào tài khoản Kho bạc Nhà nước, kế toán ghi giảm nguyên giá tài sản trong sổ kế toán TSCĐ..." />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setModalHoanThanh(false); setSelectedRecord(null); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: '#52c41a' }}>
                Lưu chứng từ và Hoàn tất xóa sổ
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 6: XEM CHI TIẾT DÒNG THỜI GIAN 5 BƯỚC */}
      {/* ============================================================ */}
      <Modal
        title={
          <Space>
            <EyeOutlined style={{ color: '#0f4c81' }} />
            <span>Hồ sơ Chi tiết Quy trình Thu hồi và Thanh lý Thiết bị Y tế</span>
          </Space>
        }
        open={modalDetail}
        onCancel={() => { setModalDetail(false); setSelectedRecord(null); }}
        width={750}
        footer={[
          <Button key="close" onClick={() => setModalDetail(false)}>Đóng</Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={() => { setModalDetail(false); handleOpenPrint(selectedRecord, 'bienBanHoiDong'); }}
          >
            In Biên Bản / Quyết Định
          </Button>
        ]}
      >
        {selectedRecord && (
          <div>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 20 }}>
              <Descriptions.Item label="Số hồ sơ">
                <Tag color="cyan">{selectedRecord.soPhieu || 'HỒ SƠ'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái quy trình">
                <Tag color={TRANG_THAI_CONFIG[selectedRecord.trangThai]?.color}>
                  {TRANG_THAI_CONFIG[selectedRecord.trangThai]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Thiết bị y tế">
                <strong>{selectedRecord.tenThietBi}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Mã định danh">
                <code>{selectedRecord.maDinhDanh}</code>
              </Descriptions.Item>
              <Descriptions.Item label="Khoa phòng">
                {selectedRecord.tenKhoa}
              </Descriptions.Item>
              <Descriptions.Item label="Khóa phân công">
                {selectedRecord.khoaPhanCongSuDung ? (
                  <Tag color="error" icon={<LockOutlined />}>BỊ KHÓA SỬ DỤNG</Tag>
                ) : (
                  <Tag color="success">Bình thường</Tag>
                )}
              </Descriptions.Item>
            </Descriptions>

            <Divider orientation="left" style={{ fontSize: 13, color: '#0f4c81' }}>
              Dòng thời gian tiến trình 5 bước thực hiện
            </Divider>

            <Timeline
              items={[
                {
                  color: selectedRecord.trangThai >= 0 ? 'green' : 'gray',
                  children: (
                    <div>
                      <strong>BƯỚC 1: ĐỀ XUẤT THU HỒI / THANH LÝ</strong>
                      <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                        Ngày đề xuất: {dayjs(selectedRecord.ngayDeXuat).format('DD/MM/YYYY')} • Người lập: {selectedRecord.nguoiDeXuat || '—'}
                      </div>
                      <div style={{ fontSize: 12, color: '#4b5563' }}>
                        Hình thức đề xuất: <strong>{selectedRecord.hinhThucXuLyText}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280', fontStyle: 'italic', marginTop: 2 }}>
                        Lý do: {selectedRecord.lyDoThanhLy}
                      </div>
                    </div>
                  ),
                },
                {
                  color: selectedRecord.trangThai >= 1 ? 'green' : 'gray',
                  children: (
                    <div>
                      <strong>BƯỚC 2: PHÊ DUYỆT CHỦ TRƯƠNG</strong>
                      {selectedRecord.ngayPheDuyet ? (
                        <>
                          <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                            Ngày duyệt: {dayjs(selectedRecord.ngayPheDuyet).format('DD/MM/YYYY')} • Người duyệt: {selectedRecord.nguoiPheDuyet}
                          </div>
                          {selectedRecord.yKienPheDuyet && (
                            <div style={{ fontSize: 12, color: '#0284c7', marginTop: 2 }}>
                              Ý kiến: {selectedRecord.yKienPheDuyet}
                            </div>
                          )}
                        </>
                      ) : (
                        <div style={{ fontSize: 12, color: '#9ca3af' }}>Chưa phê duyệt</div>
                      )}
                    </div>
                  ),
                },
                {
                  color: selectedRecord.trangThai >= 2 ? 'red' : 'gray',
                  children: (
                    <div>
                      <strong>BƯỚC 3: BÀN GIAO VỀ KHO THU HỒI và KHÓA SỬ DỤNG</strong>
                      {selectedRecord.ngayBanGiaoKho ? (
                        <>
                          <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                            Ngày về kho: {dayjs(selectedRecord.ngayBanGiaoKho).format('DD/MM/YYYY')} • Kho: {selectedRecord.khoThuHoi}
                          </div>
                          <div style={{ fontSize: 12, color: '#4b5563' }}>
                            Bàn giao: {selectedRecord.nguoiBanGiao} ➔ Tiếp nhận: {selectedRecord.nguoiTiepNhanKho}
                          </div>
                          <div style={{ fontSize: 12, color: '#dc2626', fontWeight: 600, marginTop: 2 }}>
                            <LockOutlined style={{ marginRight: 4 }} />
                            {selectedRecord.tinhTrangKhiThuHoi || 'Đã dán tem niêm phong cấm phân công sử dụng.'}
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: 12, color: '#9ca3af' }}>Chưa bàn giao về kho</div>
                      )}
                    </div>
                  ),
                },
                {
                  color: selectedRecord.trangThai >= 3 ? 'purple' : 'gray',
                  children: (
                    <div>
                      <strong>BƯỚC 4: QUYẾT ĐỊNH XỬ LÝ THANH LÝ</strong>
                      {selectedRecord.soQuyetDinh ? (
                        <>
                          <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                            Số QĐ: <strong>{selectedRecord.soQuyetDinh}</strong> • Ngày: {dayjs(selectedRecord.ngayQuyetDinh).format('DD/MM/YYYY')}
                          </div>
                          <div style={{ fontSize: 12, color: '#4b5563' }}>
                            Người ký: {selectedRecord.nguoiKyQuyetDinh} • Hội đồng: {selectedRecord.hoiDongXuLy}
                          </div>
                          {selectedRecord.giaTriUocTinhThuHoi && (
                            <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>
                              Giá trị thu hồi ước tính: {selectedRecord.giaTriUocTinhThuHoi.toLocaleString('vi-VN')} VNĐ
                            </div>
                          )}
                          {selectedRecord.noiDungQuyetDinh && (
                            <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                              Nội dung: {selectedRecord.noiDungQuyetDinh}
                            </div>
                          )}
                        </>
                      ) : (
                        <div style={{ fontSize: 12, color: '#9ca3af' }}>Chưa ban hành quyết định xử lý</div>
                      )}
                    </div>
                  ),
                },
                {
                  color: selectedRecord.trangThai >= 4 ? 'green' : 'gray',
                  children: (
                    <div>
                      <strong>BƯỚC 5: LƯU CHỨNG TỪ và XÓA SỔ TÀI SẢN KẾ TOÁN</strong>
                      {selectedRecord.ngayHoanThanh ? (
                        <>
                          <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                            Ngày hoàn thành: {dayjs(selectedRecord.ngayHoanThanh).format('DD/MM/YYYY')} • Kế toán: {selectedRecord.nguoiThucHien}
                          </div>
                          {selectedRecord.giaTriThucTeThuHoi && (
                            <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>
                              Số tiền thực tế nộp ngân sách: {selectedRecord.giaTriThucTeThuHoi.toLocaleString('vi-VN')} VNĐ
                            </div>
                          )}
                          {selectedRecord.donViTiepNhanXuLy && (
                            <div style={{ fontSize: 12, color: '#4b5563' }}>
                              Đơn vị tiếp nhận: {selectedRecord.donViTiepNhanXuLy}
                            </div>
                          )}
                          {selectedRecord.ghiChuXoaSo && (
                            <div style={{ fontSize: 12, color: '#16a34a', marginTop: 2, fontStyle: 'italic' }}>
                              Ghi chú: {selectedRecord.ghiChuXoaSo}
                            </div>
                          )}
                        </>
                      ) : (
                        <div style={{ fontSize: 12, color: '#9ca3af' }}>Chưa hoàn tất lưu chứng từ và xóa sổ</div>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </Modal>

      {/* ============================================================ */}
      {/* MODAL 7: XEM và IN BIÊN BẢN / QUYẾT ĐỊNH A4 */}
      {/* ============================================================ */}
      <Modal
        title={
          <Space>
            <PrinterOutlined style={{ color: '#0f4c81' }} />
            <span>In Chứng từ Quy trình Thu hồi và Thanh lý Trang thiết bị Y tế</span>
          </Space>
        }
        open={modalPrint}
        onCancel={() => { setModalPrint(false); setSelectedRecord(null); }}
        width={880}
        footer={[
          <Button key="close" onClick={() => setModalPrint(false)}>Đóng</Button>,
          <Button
            key="pdf"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportBienBanPdf}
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
            In Ngay
          </Button>,
        ]}
      >
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Text strong>Chọn mẫu chứng từ cần in:</Text>
            <Select value={printType} onChange={(v) => setPrintType(v)} style={{ width: 340 }}>
              <Option value="bienBanHoiDong">1. Biên bản Họp Hội đồng Thanh lý TTBYT</Option>
              <Option value="bienBanBanGiaoKho">2. Biên bản Bàn giao và Niêm phong về Kho thu hồi</Option>
              <Option value="quyetDinhXuLy">3. Quyết định Thanh lý và Xóa sổ Tài sản</Option>
            </Select>
          </Space>
        </div>

        {selectedRecord && (
          <div
            id="print-bien-ban-thanh-ly-area"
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
                  HỘI ĐỒNG THANH LÝ TÀI SẢN
                </div>
                <div style={{ fontSize: '11px', marginTop: 4 }}>
                  Số: {selectedRecord.soPhieu || `TL-${selectedRecord.maDinhDanh}`}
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

            {/* MẪU 1: BIÊN BẢN HỌP HỘI ĐỒNG */}
            {printType === 'bienBanHoiDong' && (
              <>
                <div style={{ textAlign: 'center', margin: '20px 0 16px' }}>
                  <div style={{ fontSize: '18px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    BIÊN BẢN HỌP HỘI ĐỒNG THANH LÝ TRANG THIẾT BỊ Y TẾ
                  </div>
                  <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
                    (Căn cứ Thông tư 45/2013/TT-BTC, Thông tư 23/2023/TT-BTC và Nghị định 98/2021/NĐ-CP)
                  </div>
                </div>

                <div style={{ fontSize: '13px', marginBottom: 12 }}>
                  Hôm nay, ngày {dayjs(selectedRecord.ngayDeXuat).format('DD/MM/YYYY')}, tại Phòng họp Bệnh viện Đa khoa MediAsset, Hội đồng thanh lý tài sản đã tiến hành họp và kiểm tra thực tế hiện trạng trang thiết bị y tế:
                </div>

                <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>I. THÀNH PHẦN HỘI ĐỒNG THANH LÝ:</div>
                <ol style={{ fontSize: '13px', paddingLeft: 24, margin: '0 0 14px' }}>
                  <li><strong>PGS.TS. Lê Đình Hoàng</strong> - Giám đốc Bệnh viện (Chủ tịch Hội đồng)</li>
                  <li><strong>CN. Phạm Thanh Thảo</strong> - Kế toán trưởng (Ủy viên)</li>
                  <li><strong>ThS. Trần Quang Minh</strong> - Trưởng phòng Vật tư TTBYT (Ủy viên thường trực)</li>
                  <li><strong>{selectedRecord.nguoiDeXuat || 'Kiều Đức Anh'}</strong> - Đại diện bộ phận phụ trách sử dụng (Ủy viên)</li>
                </ol>

                <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>II. THÔNG TIN TRANG THIẾT BỊ ĐỀ NGHỊ THANH LÝ:</div>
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
                      <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Khoa / Phòng quản lý sử dụng:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px' }}>{selectedRecord.tenKhoa || 'Chưa phân bổ'}</td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Hình thức đề xuất xử lý:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold' }}>{selectedRecord.hinhThucXuLyText}</td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Tình trạng kỹ thuật và Lý do:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', fontStyle: 'italic' }}>{selectedRecord.lyDoThanhLy}</td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>III. KẾT LUẬN VÀ QUYẾT NGHỊ CỦA HỘI ĐỒNG:</div>
                <div style={{ fontSize: '13px', textAlign: 'justify', marginBottom: 16 }}>
                  Hội đồng đã kiểm tra hồ sơ kỹ thuật, số giờ vận hành và trực tiếp kiểm tra tình trạng máy móc. Xác nhận thiết bị trên đã hết khấu hao và không còn khả năng phục hồi an toàn.
                  Hội đồng nhất trí đề nghị Giám đốc Bệnh viện phê duyệt thu hồi về kho niêm phong cách ly, lập phương án thanh lý theo hình thức: <strong>{selectedRecord.hinhThucXuLyText}</strong> và thực hiện xóa sổ tài sản trong sổ kế toán theo quy định hiện hành.
                </div>
              </>
            )}

            {/* MẪU 2: BIÊN BẢN BÀN GIAO VỀ KHO THU HỒI */}
            {printType === 'bienBanBanGiaoKho' && (
              <>
                <div style={{ textAlign: 'center', margin: '20px 0 16px' }}>
                  <div style={{ fontSize: '18px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    BIÊN BẢN BÀN GIAO VÀ NIÊM PHONG THU HỒI THIẾT BỊ Y TẾ
                  </div>
                  <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
                    (Quy định thu hồi cách ly tài sản - Bắt buộc khóa phân công sử dụng lâm sàng)
                  </div>
                </div>

                <div style={{ fontSize: '13px', marginBottom: 12 }}>
                  Căn cứ Phiếu đề xuất thanh lý số <strong>{selectedRecord.soPhieu || selectedRecord.maDinhDanh}</strong> đã được phê duyệt, hôm nay ngày {selectedRecord.ngayBanGiaoKho ? dayjs(selectedRecord.ngayBanGiaoKho).format('DD/MM/YYYY') : dayjs().format('DD/MM/YYYY')}, các bên tiến hành bàn giao thiết bị về kho thu hồi:
                </div>

                <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>I. ĐẠI DIỆN CÁC BÊN:</div>
                <div style={{ fontSize: '13px', marginBottom: 10 }}>
                  <div><strong>1. Bên giao (Đơn vị quản lý sử dụng):</strong> {selectedRecord.nguoiBanGiao || selectedRecord.nguoiDeXuat} — Khoa: {selectedRecord.tenKhoa}</div>
                  <div><strong>2. Bên nhận (Phòng Vật tư - TTBYT):</strong> {selectedRecord.nguoiTiepNhanKho || 'ThS. Đỗ Hoàng Long (Thủ kho)'} — Địa điểm: {selectedRecord.khoThuHoi || 'Kho tài sản thu hồi'}</div>
                </div>

                <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: 6 }}>II. HIỆN TRẠNG TRANG THIẾT BỊ BÀN GIAO:</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', marginBottom: 16 }}>
                  <tbody>
                    <tr>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', width: '35%', background: '#fafafa', fontWeight: 'bold' }}>Tên thiết bị y tế:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold' }}>{selectedRecord.tenThietBi}</td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Mã định danh / Số Serial:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', fontFamily: 'monospace' }}>{selectedRecord.maDinhDanh} {selectedRecord.soSerial ? `(SN: ${selectedRecord.soSerial})` : ''}</td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Tình trạng niêm phong:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', color: '#b91c1c', fontWeight: 'bold' }}>
                        {selectedRecord.tinhTrangKhiThuHoi || 'Đã ngắt nguồn điện, dán tem NIÊM PHONG CẤM PHÂN CÔNG SỬ DỤNG.'}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', background: '#fafafa', fontWeight: 'bold' }}>Trạng thái hệ thống:</td>
                      <td style={{ border: '1px solid #333', padding: '6px 10px', fontWeight: 'bold', color: '#dc2626' }}>
                        KHÓA TUYỆT ĐỐI KHÔNG ĐƯỢC PHÂN CÔNG SỬ DỤNG TRONG ĐIỀU TRỊ LÂM SÀNG
                      </td>
                    </tr>
                  </tbody>
                </table>
              </>
            )}

            {/* MẪU 3: QUYẾT ĐỊNH XỬ LÝ và XÓA SỔ */}
            {printType === 'quyetDinhXuLy' && (
              <>
                <div style={{ textAlign: 'center', margin: '20px 0 16px' }}>
                  <div style={{ fontSize: '18px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    QUYẾT ĐỊNH VỀ VIỆC THANH LÝ VÀ XÓA SỔ TRANG THIẾT BỊ Y TẾ
                  </div>
                  <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
                    Số: {selectedRecord.soQuyetDinh || '142/QĐ-BV-TBYT'}
                  </div>
                </div>

                <div style={{ fontSize: '13px', textAlign: 'justify', marginBottom: 12 }}>
                  Căn cứ Luật Quản lý, sử dụng tài sản công số 15/2017/QH14; Căn cứ Biên bản họp Hội đồng thanh lý tài sản Bệnh viện Đa khoa MediAsset ngày {dayjs(selectedRecord.ngayDeXuat).format('DD/MM/YYYY')};
                  Xét đề nghị của Trưởng phòng Vật tư TTBYT và Kế toán trưởng;
                </div>

                <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', margin: '12px 0' }}>
                  QUYẾT ĐỊNH:
                </div>

                <div style={{ fontSize: '13px', marginBottom: 14 }}>
                  <p><strong>Điều 1:</strong> Phê duyệt thanh lý trang thiết bị y tế: <strong>{selectedRecord.tenThietBi}</strong> (Mã định danh: <code>{selectedRecord.maDinhDanh}</code>) thuộc đơn vị <strong>{selectedRecord.tenKhoa}</strong>.</p>
                  <p><strong>Điều 2:</strong> Hình thức xử lý: <strong>{selectedRecord.hinhThucXuLyText}</strong>. Giá trị thu hồi dự kiến: <strong>{(selectedRecord.giaTriThucTeThuHoi || selectedRecord.giaTriUocTinhThuHoi || 0).toLocaleString('vi-VN')} VNĐ</strong> nộp vào ngân sách theo quy định.</p>
                  <p><strong>Điều 3:</strong> Phòng Tài chính - Kế toán căn cứ Quyết định này và các chứng từ liên quan thực hiện thủ tục xóa sổ tài sản cố định trong sổ sách kế toán. Quyết định có hiệu lực kể từ ngày ký.</p>
                </div>
              </>
            )}

            {/* Chữ ký 4 bên */}
            <Row gutter={16} style={{ marginTop: 30, textAlign: 'center' }}>
              <Col span={6}>
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>ĐẠI DIỆN KHOA PHÒNG</div>
                <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                <div style={{ height: 60 }} />
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>{selectedRecord.nguoiBanGiao || selectedRecord.nguoiDeXuat || 'Kiều Đức Anh'}</div>
              </Col>
              <Col span={6}>
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>TRƯỞNG PHÒNG VTTBYT</div>
                <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                <div style={{ height: 60 }} />
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>ThS. Trần Quang Minh</div>
              </Col>
              <Col span={6}>
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>KẾ TOÁN TRƯỞNG</div>
                <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
                <div style={{ height: 60 }} />
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>{selectedRecord.nguoiThucHien || 'CN. Phạm Thanh Thảo'}</div>
              </Col>
              <Col span={6}>
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>CHỦ TỊCH HỘI ĐỒNG / GIÁM ĐỐC</div>
                <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, đóng dấu)</div>
                <div style={{ height: 60 }} />
                <div style={{ fontWeight: 'bold', fontSize: '12px' }}>{selectedRecord.nguoiKyQuyetDinh || selectedRecord.nguoiPheDuyet || 'PGS.TS. Lê Đình Hoàng'}</div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
}
