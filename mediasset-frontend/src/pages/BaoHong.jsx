import React, { useState, useEffect, useMemo } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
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
  Popconfirm,
  Tooltip,
  Descriptions,
  Divider,
  InputNumber,
  Badge,
} from 'antd';
import {
  WarningOutlined,
  PlusOutlined,
  AlertOutlined,
  ToolOutlined,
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
  PaperClipOutlined,
  DollarOutlined,
  BuildOutlined,
  MedicineBoxOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';
import { hasPermission, notifyPermissionDenied } from '../utils/permissionRules.jsx';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

/**
 * Trang Quản lý Báo Hỏng và Sửa Chữa Thiết Bị Y Tế (MediAssetVN)
 * Đáp ứng đầy đủ: Số phiếu báo hỏng, mức độ ưu tiên, đơn vị sửa chữa,
 * thời gian ngừng hoạt động, linh kiện thay thế, chi phí và nghiệm thu kỹ thuật.
 */
export default function BaoHong() {
  const { user, setIsLoginModalOpen } = useAuth();
  const canResolve = hasPermission(user?.role, 'baohong.resolve');
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [danhSachBaoHong, setDanhSachBaoHong] = useState([]);
  const [danhSachThietBi, setDanhSachThietBi] = useState([]);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNghiemThuModalOpen, setIsNghiemThuModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedPhieu, setSelectedPhieu] = useState(null);

  // Filters state
  const [selectedMucDo, setSelectedMucDo] = useState(null);
  const [filterTrangThai, setFilterTrangThai] = useState(null); // null=all, 'cho'=chờ xử lý, 'da'=đã nghiệm thu
  const [searchText, setSearchText] = useState('');

  // Forms
  const [form] = Form.useForm();
  const [nghiemThuForm] = Form.useForm();

  // ─── Tải danh sách phiếu báo hỏng ───
  const loadBaoHong = async () => {
    setLoading(true);
    try {
      let url = '/BaoTriKiemDinh/bao-hong';
      if (selectedMucDo !== null && selectedMucDo !== undefined) {
        url += `?mucDo=${selectedMucDo}`;
      }
      const res = await apiClient.get(url);
      if (res.data?.success) {
        setDanhSachBaoHong(res.data.data || []);
      }
    } catch (err) {
      console.error('Lỗi khi tải phiếu báo hỏng:', err);
      message.error('Không thể tải danh sách phiếu báo hỏng và sửa chữa.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Tải 1 vài thiết bị mẫu phục vụ nút Nạp dữ liệu mẫu ───
  useEffect(() => {
    const loadSampleThietBi = async () => {
      try {
        const res = await apiClient.get('/ThietBi', { params: { pageSize: 5 } });
        if (res.data?.success) {
          setDanhSachThietBi(res.data.data.items || res.data.data || []);
        }
      } catch (err) {
        console.error('Lỗi khi tải thiết bị:', err);
      }
    };
    loadSampleThietBi();
  }, []);

  useEffect(() => {
    loadBaoHong();
  }, [selectedMucDo]);

  // ─── Nạp dữ liệu mẫu kiểm thử 1-click ───
  const handleLoadSample = () => {
    if (danhSachThietBi.length === 0) {
      message.warning('Chưa có thiết bị y tế trong hệ thống.');
      return;
    }
    const tb = danhSachThietBi[0];
    const nextNum = danhSachBaoHong.length + 1;
    form.setFieldsValue({
      soPhieu: `PBH-2026-${String(nextNum).padStart(3, '0')}`,
      thietBiId: tb.id,
      nguoiBao: user?.hoTen || 'ĐD. Nguyễn Thị Thu Hà (Khoa Hồi sức)',
      mucDoUuTien: 3, // Khẩn cấp
      donViSuaChua: 'Trung tâm Kỹ thuật Y tế Dräger Vietnam',
      thoiGianNgungHoatDong: 18,
      chiPhi: 14500000,
      linhKienThayThe: '01 Cảm biến đo áp lực khí thở; 01 Van xả áp lực an toàn Solenoid',
      moTaLoi: 'Máy báo lỗi cảm biến sensor flow (E-402), không thể duy trì áp lực dương liên tục cho bệnh nhân thở máy.',
    });
    message.success('Đã nạp thông tin phiếu báo hỏng mẫu!');
  };

  // ─── Tạo phiếu báo hỏng và yêu cầu sửa chữa ───
  const handleCreate = async (values) => {
    try {
      const payload = {
        soPhieu: values.soPhieu?.trim(),
        thietBiId: values.thietBiId,
        ngayBao: new Date().toISOString(),
        nguoiBao: values.nguoiBao.trim(),
        moTaLoi: values.moTaLoi.trim(),
        mucDoUuTien: Number(values.mucDoUuTien),
        donViSuaChua: values.donViSuaChua?.trim(),
        thoiGianNgungHoatDong: values.thoiGianNgungHoatDong ? Number(values.thoiGianNgungHoatDong) : 0,
        linhKienThayThe: values.linhKienThayThe?.trim(),
        chiPhi: values.chiPhi ? Number(values.chiPhi) : 0,
        bienBanDinhKem: '/uploads/samples/BienBan_SuaChua_NghiemThu.pdf',
      };

      const res = await apiClient.post('/BaoTriKiemDinh/bao-hong', payload);
      if (res.data?.success) {
        message.success(res.data.message || 'Lập phiếu báo hỏng thành công! Trạng thái máy đã chuyển sang "Đang sửa chữa".');
        setIsModalOpen(false);
        form.resetFields();
        loadBaoHong();
      }
    } catch (err) {
      message.error('Lỗi khi gửi phiếu báo hỏng: ' + (err.response?.data?.message || err.message));
    }
  };

  // ─── Nghiệm thu hoàn thành sửa chữa ───
  const handleNghiemThu = async (values) => {
    if (!selectedPhieu) return;
    try {
      const payload = {
        nguoiXuLy: values.nguoiXuLy.trim(),
        ketQuaXuLy: values.ketQuaXuLy.trim(),
        donViSuaChua: values.donViSuaChua?.trim(),
        linhKienThayThe: values.linhKienThayThe?.trim(),
        chiPhi: values.chiPhi ? Number(values.chiPhi) : 0,
        nguoiNghiemThu: values.nguoiNghiemThu?.trim() || values.nguoiXuLy.trim(),
        ngayNghiemThu: new Date().toISOString(),
        danhGiaNghiemThu: values.danhGiaNghiemThu?.trim() || 'Thiết bị đã kiểm tra an toàn điện y tế và hiệu chuẩn thông số, đủ điều kiện đưa vào vận hành lâm sàng.',
        bienBanDinhKem: '/uploads/samples/BienBan_SuaChua_NghiemThu.pdf',
      };
      const res = await apiClient.post(`/BaoTriKiemDinh/bao-hong/${selectedPhieu.id}/nghiem-thu`, payload);
      if (res.data?.success) {
        message.success(res.data.message || 'Nghiệm thu sửa chữa thành công! Thiết bị đã được mở khóa an toàn.');
        setIsNghiemThuModalOpen(false);
        nghiemThuForm.resetFields();
        setSelectedPhieu(null);
        loadBaoHong();
      }
    } catch (err) {
      message.error('Lỗi nghiệm thu: ' + (err.response?.data?.message || err.message));
    }
  };

  // ─── Xóa phiếu ───
  const handleDelete = async (id) => {
    try {
      const res = await apiClient.delete(`/BaoTriKiemDinh/bao-hong/${id}`);
      if (res.data?.success) {
        message.success('Đã xóa phiếu báo hỏng.');
        loadBaoHong();
      }
    } catch (err) {
      message.error('Lỗi khi xóa phiếu: ' + err.message);
    }
  };

  // ─── Xuất file Excel toàn bộ Sổ Theo Dõi Sửa Chữa ───
  const handleExportExcel = () => {
    if (danhSachBaoHong.length === 0) {
      message.warning('Không có dữ liệu sửa chữa để xuất Excel.');
      return;
    }

    const headers = [
      'STT',
      'Số Phiếu',
      'Mã Định Danh',
      'Tên Thiết Bị Y Tế',
      'Khoa / Phòng Quản Lý',
      'Mức Độ Ưu Tiên',
      'Đơn Vị Sửa Chữa',
      'Ngừng Hoạt Động (Giờ)',
      'Linh Kiện Thay Thế',
      'Chi Phí Sửa Chữa (VNĐ)',
      'Trạng Thái',
      'Người Báo Hỏng',
      'Ngày Báo',
      'Người Nghiệm Thu',
      'Đánh Giá Nghiệm Thu',
    ];

    const data = filteredData.map((item, idx) => [
      idx + 1,
      item.soPhieu || `PBH-2026-${String(idx + 1).padStart(3, '0')}`,
      item.maDinhDanh || '',
      item.tenThietBi || '',
      item.tenKhoaPhong || '',
      item.mucDoUuTienText || 'Trung bình',
      item.donViSuaChua || 'Nội bộ',
      item.thoiGianNgungHoatDong || 0,
      item.linhKienThayThe || 'Không thay thế',
      item.chiPhi ? Number(item.chiPhi).toLocaleString('vi-VN') : '0',
      item.daXuLy ? 'Đã nghiệm thu xong' : 'Đang sửa chữa',
      item.nguoiBao || '',
      item.ngayBao ? dayjs(item.ngayBao).format('DD/MM/YYYY') : '',
      item.nguoiNghiemThu || item.nguoiXuLy || '',
      item.danhGiaNghiemThu || item.ketQuaXuLy || '',
    ]);

    const columnWidths = [6, 16, 16, 34, 26, 18, 32, 18, 38, 22, 20, 22, 14, 24, 40];

    exportStyledExcel({
      fileName: 'SoTheoDoi_BaoHong_SuaChua_TTBYT_2026',
      sheetName: 'Sửa Chữa và Báo Hỏng',
      title: 'SỔ THEO DÕI BÁO HỎNG VÀ SỬA CHỮA TRANG THIẾT BỊ Y TẾ',
      subTitle: 'BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
      author: user?.hoTen || 'Kiều Đức Anh',
      headers,
      data,
      columnWidths,
      signatures: true,
    });

    message.success(`Đã xuất ${filteredData.length} phiếu sửa chữa ra file Excel thành công!`);
  };

  // ─── In biên bản nghiệm thu sửa chữa A4 ───
  const handlePrintBienBan = () => {
    printHtmlElement('print-bien-ban-sua-chua-area', {
      title: `BienBan_SuaChua_${selectedPhieu?.soPhieu || selectedPhieu?.maDinhDanh || 'TTBYT'}`,
      landscape: false,
    });
  };

  // ─── Xuất file PDF biên bản nghiệm thu sửa chữa ───
  const handleExportPdf = async () => {
    if (!selectedPhieu) return;
    setExportingPdf(true);
    message.loading({ content: 'Đang tạo file PDF biên bản sửa chữa...', key: 'exportPdfSC' });
    try {
      await exportElementToPdf(
        'print-bien-ban-sua-chua-area',
        `BienBan_SuaChua_${selectedPhieu.soPhieu || selectedPhieu.maDinhDanh}`,
        { landscape: false }
      );
      message.success({ content: 'Đã xuất và tải file PDF thành công!', key: 'exportPdfSC' });
    } catch {
      message.error({ content: 'Không thể xuất file PDF.', key: 'exportPdfSC' });
    } finally {
      setExportingPdf(false);
    }
  };

  // ─── Mở modal chi tiết ───
  const openDetail = (record) => {
    setSelectedPhieu(record);
    setIsDetailModalOpen(true);
  };

  // ─── Mở modal nghiệm thu ───
  const openNghiemThu = (record) => {
    setSelectedPhieu(record);
    nghiemThuForm.setFieldsValue({
      donViSuaChua: record.donViSuaChua || 'Phòng Kỹ thuật và Vật tư - Bệnh viện MediAsset (Nội bộ)',
      nguoiXuLy: user?.hoTen || 'Kiều Đức Anh (Kỹ sư TTBYT)',
      nguoiNghiemThu: 'ThS.BS. Trưởng khoa lâm sàng',
      linhKienThayThe: record.linhKienThayThe || 'Đã thay mới linh kiện tiêu chuẩn theo khuyến cáo nhà sản xuất',
      chiPhi: record.chiPhi || 5000000,
      ketQuaXuLy: 'Đã hoàn thành sửa chữa, hiệu chuẩn các thông số kỹ thuật, chạy thử nghiệm tải an toàn 2 giờ liên tục.',
      danhGiaNghiemThu: 'Thiết bị hoạt động ổn định, đạt tiêu chuẩn an toàn điện y tế theo NĐ 98/2021, đủ điều kiện đưa vào điều trị bệnh nhân.',
    });
    setIsNghiemThuModalOpen(true);
  };

  // ─── Mở modal in biên bản A4 ───
  const openPrintModal = (record) => {
    setSelectedPhieu(record);
    setIsPrintModalOpen(true);
  };

  // ─── Dữ liệu đã lọc ───
  const filteredData = useMemo(() => {
    return danhSachBaoHong.filter((item) => {
      if (filterTrangThai === 'cho' && item.daXuLy) return false;
      if (filterTrangThai === 'da' && !item.daXuLy) return false;
      if (searchText) {
        const s = searchText.toLowerCase();
        const matchCode = (item.maDinhDanh || '').toLowerCase().includes(s);
        const matchName = (item.tenThietBi || '').toLowerCase().includes(s);
        const matchPhieu = (item.soPhieu || '').toLowerCase().includes(s);
        const matchDonVi = (item.donViSuaChua || '').toLowerCase().includes(s);
        if (!matchCode && !matchName && !matchPhieu && !matchDonVi) return false;
      }
      return true;
    });
  }, [danhSachBaoHong, filterTrangThai, searchText]);

  // ─── Thống kê tổng hợp ───
  const soLuongKhanCap = danhSachBaoHong.filter((x) => x.mucDoUuTienText === 'Khẩn cấp').length;
  const soLuongChoXuLy = danhSachBaoHong.filter((x) => !x.daXuLy).length;
  const soLuongDaXuLy = danhSachBaoHong.filter((x) => x.daXuLy).length;
  const tongChiPhi = danhSachBaoHong.reduce((sum, x) => sum + (Number(x.chiPhi) || 0), 0);
  const tongGioNgung = danhSachBaoHong.reduce((sum, x) => sum + (Number(x.thoiGianNgungHoatDong) || 0), 0);

  // ─── Cột Bảng Quản Lý Sửa Chữa ───
  const columns = [
    {
      title: 'STT',
      key: 'stt',
      width: 55,
      align: 'center',
      render: (_, __, i) => i + 1,
    },
    {
      title: 'Số phiếu',
      dataIndex: 'soPhieu',
      key: 'soPhieu',
      width: 135,
      render: (v, r, idx) => (
        <Tag color="cyan" style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
          {v || `PBH-2026-${String(idx + 1).padStart(3, '0')}`}
        </Tag>
      ),
    },
    {
      title: 'Thiết bị y tế gặp sự cố',
      key: 'thietBi',
      width: 265,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Space size={4} wrap>
            <Tag color="blue" style={{ fontWeight: 600, margin: 0 }}>{r.maDinhDanh}</Tag>
            {r.model && <Tag color="default" style={{ margin: 0 }}>Model: {r.model}</Tag>}
          </Space>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ color: '#0f4c81', marginTop: 4, display: 'block', maxWidth: 245 }}>
              {r.tenThietBi}
            </Text>
          </Tooltip>
          <Tooltip title={`Khoa: ${r.tenKhoaPhong}${r.soSerial ? ` • SN: ${r.soSerial}` : ''}`}>
            <Text ellipsis style={{ fontSize: '11px', color: '#64748b', display: 'block', maxWidth: 245 }}>
              Khoa: <strong>{r.tenKhoaPhong}</strong> {r.soSerial ? `• SN: ${r.soSerial}` : ''}
            </Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Mức độ ưu tiên',
      dataIndex: 'mucDoUuTien',
      key: 'mucDoUuTien',
      width: 130,
      render: (_, r) => {
        if (r.mucDoUuTienText === 'Khẩn cấp') {
          return <Tag color="error" icon={<AlertOutlined />}>Khẩn cấp</Tag>;
        }
        if (r.mucDoUuTienText === 'Cao') {
          return <Tag color="warning">Ưu tiên cao</Tag>;
        }
        if (r.mucDoUuTienText === 'Trung bình') {
          return <Tag color="blue">Trung bình</Tag>;
        }
        return <Tag color="default">Thấp</Tag>;
      },
    },
    {
      title: 'Đơn vị sửa chữa',
      dataIndex: 'donViSuaChua',
      key: 'donViSuaChua',
      width: 210,
      ellipsis: { showTitle: false },
      render: (v) => (
        <Tooltip title={v || 'Phòng VT-TTBYT (Nội bộ)'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, maxWidth: 190 }}>
            <BuildOutlined style={{ color: '#0f4c81', flexShrink: 0 }} />
            <Text ellipsis style={{ fontSize: '12px' }}>{v || 'Phòng VT-TTBYT (Nội bộ)'}</Text>
          </div>
        </Tooltip>
      ),
    },
    {
      title: 'Ngừng máy',
      dataIndex: 'thoiGianNgungHoatDong',
      key: 'thoiGianNgungHoatDong',
      width: 105,
      align: 'center',
      render: (hours) => (
        <Tag color="orange" icon={<ClockCircleOutlined />}>
          {hours || 0} giờ
        </Tag>
      ),
    },
    {
      title: 'Chi phí sửa chữa',
      dataIndex: 'chiPhi',
      key: 'chiPhi',
      width: 145,
      align: 'right',
      render: (v) => (
        <span style={{ fontWeight: 'bold', color: '#0f4c81' }}>
          {v ? `${Number(v).toLocaleString('vi-VN')} đ` : '—'}
        </span>
      ),
    },
    {
      title: 'Trạng thái và Nghiệm thu',
      key: 'trangThaiXuLy',
      width: 175,
      render: (_, r) => {
        if (r.daXuLy) {
          return (
            <Tooltip title={`Nghiệm thu: ${r.nguoiNghiemThu || r.nguoiXuLy || '-'} • Ngày: ${r.ngayNghiemThu ? dayjs(r.ngayNghiemThu).format('DD/MM/YYYY') : '-'}`}>
              <Tag icon={<CheckCircleOutlined />} color="success">
                Đã nghiệm thu xong
              </Tag>
            </Tooltip>
          );
        }
        return (
          <Tag icon={<ExclamationCircleOutlined />} color="warning">
            Đang sửa chữa
          </Tag>
        );
      },
    },
    {
      title: 'Biên bản và Thao tác',
      key: 'action',
      width: 225,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size={4} wrap>
          <Button
            size="small"
            type="primary"
            ghost
            icon={<PrinterOutlined />}
            onClick={() => openPrintModal(record)}
            style={{ fontSize: '11.5px' }}
          >
            Biên bản A4
          </Button>

          {!record.daXuLy ? (
            <Button
              type="primary"
              size="small"
              icon={<SafetyCertificateOutlined />}
              style={{ background: '#16a34a', borderColor: '#16a34a', fontSize: '11.5px' }}
              onClick={() => {
                if (!canResolve) {
                  notifyPermissionDenied(user, 'baohong.resolve', () => setIsLoginModalOpen(true));
                  return;
                }
                openNghiemThu(record);
              }}
            >
              Nghiệm thu
            </Button>
          ) : (
            <Button
              size="small"
              icon={<FileSearchOutlined />}
              onClick={() => openDetail(record)}
              style={{ fontSize: '11.5px' }}
            >
              Chi tiết
            </Button>
          )}

          {canResolve && (
            <Popconfirm
              title="Xác nhận xóa phiếu sửa chữa này?"
              description="Hành động này sẽ xóa vĩnh viễn phiếu khỏi sổ theo dõi."
              onConfirm={() => handleDelete(record.id)}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button type="text" danger icon={<DeleteOutlined />} size="small" />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ─── Header Tiêu Đề Nghiệp Vụ ─── */}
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
          <Title level={3} style={{ margin: 0, color: '#cf1322', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <WarningOutlined /> Quản Lý Báo Hỏng và Sửa Chữa Thiết Bị Y Tế
          </Title>
          <Text type="secondary">
            Nghiệp vụ sửa chữa: Quản lý phiếu báo hỏng, mức độ ưu tiên, đơn vị sửa chữa, thời gian ngừng hoạt động, linh kiện thay thế, nghiệm thu và chi phí.
          </Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={loadBaoHong} loading={loading}>
            Làm mới
          </Button>
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            onClick={handleExportExcel}
            style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
          >
            Xuất File Excel
          </Button>
          <Button
            type="primary"
            danger
            icon={<PlusOutlined />}
            onClick={() => {
              form.resetFields();
              const nextNum = danhSachBaoHong.length + 1;
              form.setFieldsValue({
                soPhieu: `PBH-2026-${String(nextNum).padStart(3, '0')}`,
                mucDoUuTien: 2,
                thoiGianNgungHoatDong: 12,
                nguoiBao: user?.hoTen || 'Kiều Đức Anh',
                donViSuaChua: 'Phòng Kỹ thuật và Vật tư - Bệnh viện MediAsset (Nội bộ)',
              });
              setIsModalOpen(true);
            }}
          >
            + Lập Phiếu Báo Hỏng và Sửa Chữa
          </Button>
        </Space>
      </div>

      {/* ─── Thẻ Chỉ Số Tổng Hợp (KPIs) ─── */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8} xl={{ flex: '1 1 0%' }}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #cf1322', height: '100%' }}>
            <Statistic
              title={<Text strong style={{ color: '#cf1322' }}>Sự cố khẩn cấp</Text>}
              value={soLuongKhanCap}
              valueStyle={{ color: '#cf1322', fontWeight: 'bold' }}
              prefix={<AlertOutlined />}
              suffix="phiếu"
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8} xl={{ flex: '1 1 0%' }}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #faad14', height: '100%' }}>
            <Statistic
              title={<Text strong style={{ color: '#d48806' }}>Đang chờ sửa chữa</Text>}
              value={soLuongChoXuLy}
              valueStyle={{ color: '#d48806', fontWeight: 'bold' }}
              prefix={<ExclamationCircleOutlined />}
              suffix="phiếu"
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={8} xl={{ flex: '1 1 0%' }}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #16a34a', height: '100%' }}>
            <Statistic
              title={<Text strong style={{ color: '#16a34a' }}>Đã nghiệm thu xong</Text>}
              value={soLuongDaXuLy}
              valueStyle={{ color: '#16a34a', fontWeight: 'bold' }}
              prefix={<CheckCircleOutlined />}
              suffix="phiếu"
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={12} xl={{ flex: '1 1 0%' }}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #0f4c81', height: '100%' }}>
            <Statistic
              title={<Text strong style={{ color: '#0f4c81' }}>Tổng chi phí sửa chữa</Text>}
              value={(tongChiPhi / 1000000).toFixed(1)}
              valueStyle={{ color: '#0f4c81', fontWeight: 'bold' }}
              prefix={<DollarOutlined />}
              suffix="Tr. VNĐ"
            />
          </Card>
        </Col>

        <Col xs={24} sm={24} md={12} xl={{ flex: '1 1 0%' }}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #722ed1', height: '100%' }}>
            <Statistic
              title={<Text strong style={{ color: '#722ed1' }}>Thời gian dừng máy</Text>}
              value={tongGioNgung}
              valueStyle={{ color: '#722ed1', fontWeight: 'bold' }}
              prefix={<ClockCircleOutlined />}
              suffix="giờ"
            />
          </Card>
        </Col>
      </Row>

      {/* ─── Bảng Danh Sách Phiếu Sửa Chữa ─── */}
      <Card
        title={
          <Space>
            <ToolOutlined style={{ color: '#cf1322' }} />
            <span>Sổ Theo Dõi Báo Hỏng và Sửa Chữa Thiết Bị Y Tế ({filteredData.length})</span>
          </Space>
        }
        extra={
          <Space wrap>
            <Input.Search
              placeholder="Tìm theo Mã máy, Tên máy, Số phiếu, Đơn vị..."
              allowClear
              style={{ width: 260 }}
              onSearch={(val) => setSearchText(val)}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <Select
              placeholder="Trạng thái xử lý"
              allowClear
              style={{ width: 160 }}
              value={filterTrangThai}
              onChange={(val) => setFilterTrangThai(val)}
              options={[
                { value: 'cho', label: '⏳ Đang sửa chữa' },
                { value: 'da', label: '✅ Đã nghiệm thu' },
              ]}
            />
            <Select
              placeholder="Mức độ ưu tiên"
              allowClear
              style={{ width: 160 }}
              value={selectedMucDo}
              onChange={(val) => setSelectedMucDo(val)}
              options={[
                { value: 3, label: '🚨 Khẩn cấp' },
                { value: 2, label: '⚠️ Ưu tiên cao' },
                { value: 1, label: 'ℹ️ Trung bình' },
                { value: 0, label: '🔹 Thấp' },
              ]}
            />
          </Space>
        }
        bordered={false}
        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
      >
        <Table
          dataSource={filteredData}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 8, showTotal: (t) => `Tổng số ${t} phiếu sửa chữa` }}
          locale={{ emptyText: 'Chưa có phiếu báo hỏng hoặc sửa chữa nào.' }}
          scroll={{ x: 'max-content' }}
        />
      </Card>

      {/* ─── MODAL 1: LẬP PHIẾU BÁO HỎNG và SỬA CHỮA MỚI ─── */}
      <Modal
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginRight: 24 }}>
            <Space>
              <AlertOutlined style={{ color: '#cf1322' }} />
              <span style={{ fontWeight: 600, color: '#cf1322' }}>
                Lập Phiếu Báo Hỏng và Yêu Cầu Sửa Chữa Thiết Bị Y Tế
              </span>
            </Space>
            <Button size="small" type="dashed" onClick={handleLoadSample}>
              + Nạp mẫu kiểm thử
            </Button>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnClose
        width={680}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
          initialValues={{ mucDoUuTien: 2, thoiGianNgungHoatDong: 12 }}
          style={{ marginTop: 12 }}
        >
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="soPhieu"
                label="Số phiếu báo hỏng"
                rules={[{ required: true, message: 'Nhập số phiếu báo hỏng' }]}
              >
                <Input placeholder="Vd: PBH-2026-001" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="mucDoUuTien"
                label="Mức độ ưu tiên khắc phục"
                rules={[{ required: true }]}
              >
                <Select
                  options={[
                    { value: 3, label: '🚨 Khẩn cấp (ảnh hưởng trực tiếp tính mạng bệnh nhân)' },
                    { value: 2, label: '⚠️ Cao (ảnh hưởng quá trình điều trị/chẩn đoán)' },
                    { value: 1, label: 'ℹ️ Trung bình (thiết bị phụ trợ hoặc có máy dự phòng)' },
                    { value: 0, label: '🔹 Thấp' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="thietBiId"
            label="Thiết bị gặp sự cố cần sửa chữa"
            rules={[{ required: true, message: 'Vui lòng chọn thiết bị gặp sự cố' }]}
            tooltip="Hệ thống sẽ tự động cập nhật trạng thái máy sang 'Đang sửa chữa' và khóa cảnh báo an toàn lâm sàng"
          >
            <ThietBiRemoteSelect
              placeholder="Tìm theo mã định danh hoặc tên thiết bị..."
              disableItem={(t) =>
                t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy'
              }
              formatLabel={(t) => {
                const isLocked = t.trangThai === 4 || t.trangThai === 5 || t.trangThai === 6 ||
                  t.trangThai === 'ChoThuHoi' || t.trangThai === 'ChoThanhLy' || t.trangThai === 'DaThanhLy';
                return `[${t.maDinhDanh}] ${t.tenThietBi} - ${t.tenKhoaPhong || 'Kho tổng'}${isLocked ? ' [ĐÃ THU HỒI / THANH LÝ - KHÓA]' : ''}`;
              }}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="nguoiBao"
                label="Họ tên người phát hiện và báo hỏng"
                rules={[{ required: true, message: 'Vui lòng nhập họ tên người báo' }]}
              >
                <Input placeholder="Vd: ĐD. Nguyễn Thị Thu Hà" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="donViSuaChua"
                label="Đơn vị tiếp nhận sửa chữa"
                rules={[{ required: true, message: 'Chọn hoặc nhập đơn vị sửa chữa' }]}
              >
                <Input placeholder="Vd: Phòng VT-TTBYT nội bộ hoặc Hãng cung cấp" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="thoiGianNgungHoatDong"
                label="Thời gian thiết bị đã ngừng hoạt động (giờ)"
                rules={[{ required: true, message: 'Nhập số giờ ngừng máy' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} placeholder="Vd: 24" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="chiPhi"
                label="Chi phí sửa chữa dự kiến (VNĐ)"
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  step={500000}
                  formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(val) => val.replace(/,/g, '')}
                  placeholder="Vd: 15,000,000"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="linhKienThayThe"
            label="Linh kiện / Phụ tùng kỹ thuật dự kiến thay thế"
          >
            <Input placeholder="Vd: Cảm biến oxy O2 Sensor Oxydig, Màng van thở ra, Bo mạch nguồn..." />
          </Form.Item>

          <Form.Item
            name="moTaLoi"
            label="Mô tả hiện tượng sự cố, hỏng hóc chi tiết"
            rules={[{ required: true, message: 'Vui lòng mô tả chi tiết lỗi!' }]}
          >
            <TextArea
              rows={3}
              placeholder="Vd: Thiết bị đột ngột phát tín hiệu cảnh báo Alarm Sensor Failure (E-402), không thể kích hoạt chế độ thở..."
            />
          </Form.Item>

          <div style={{ textAlign: 'right', marginTop: '16px' }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>Hủy bỏ</Button>
              <Button type="primary" danger htmlType="submit">
                Xác Nhận Lập Phiếu và Khóa Máy Sửa Chữa
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* ─── MODAL 2: NGHIỆM THU HOÀN THÀNH SỬA CHỮA ─── */}
      <Modal
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: '#16a34a', fontSize: '18px' }} />
            <span style={{ fontWeight: 600, color: '#16a34a' }}>
              Nghiệm Thu Sửa Chữa và Bàn Giao Thiết Bị Vào Vận Hành
            </span>
          </Space>
        }
        open={isNghiemThuModalOpen}
        onCancel={() => {
          setIsNghiemThuModalOpen(false);
          nghiemThuForm.resetFields();
          setSelectedPhieu(null);
        }}
        footer={null}
        destroyOnClose
        width={680}
      >
        {selectedPhieu && (
          <>
            <Card size="small" style={{ marginBottom: 16, background: '#f0fdf4', borderColor: '#bbf7d0' }}>
              <Descriptions column={2} size="small">
                <Descriptions.Item label="Số phiếu">
                  <strong>{selectedPhieu.soPhieu || 'PBH-2026'}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Thiết bị">
                  <strong style={{ color: '#0f4c81' }}>{selectedPhieu.maDinhDanh}</strong> — {selectedPhieu.tenThietBi}
                </Descriptions.Item>
                <Descriptions.Item label="Khoa quản lý">{selectedPhieu.tenKhoaPhong}</Descriptions.Item>
                <Descriptions.Item label="Thời gian dừng máy">
                  <Tag color="orange">{selectedPhieu.thoiGianNgungHoatDong || 0} giờ</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Mô tả sự cố" span={2}>
                  <Text type="danger">{selectedPhieu.moTaLoi}</Text>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Form form={nghiemThuForm} layout="vertical" onFinish={handleNghiemThu}>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="donViSuaChua"
                    label="Đơn vị thực hiện sửa chữa thực tế"
                    rules={[{ required: true, message: 'Nhập đơn vị sửa chữa' }]}
                  >
                    <Input placeholder="Vd: Phòng Kỹ thuật và Vật tư hoặc Tên Hãng" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="chiPhi"
                    label="Chi phí sửa chữa thực tế (VNĐ)"
                    rules={[{ required: true, message: 'Nhập chi phí sửa chữa' }]}
                  >
                    <InputNumber
                      style={{ width: '100%' }}
                      min={0}
                      step={500000}
                      formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={(val) => val.replace(/,/g, '')}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="nguoiXuLy"
                    label="Kỹ sư / Chuyên viên kỹ thuật thực hiện"
                    rules={[{ required: true, message: 'Nhập họ tên kỹ sư sửa chữa' }]}
                  >
                    <Input placeholder="Vd: Kiều Đức Anh (Phòng VT-TTBYT)" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="nguoiNghiemThu"
                    label="Đại diện nghiệm thu tiếp nhận (Khoa lâm sàng)"
                    rules={[{ required: true, message: 'Nhập người nghiệm thu' }]}
                  >
                    <Input placeholder="Vd: ThS.BS. Hoàng Mạnh Hùng (Trưởng khoa)" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="linhKienThayThe"
                label="Linh kiện, phụ tùng và vật tư đã thay mới"
                rules={[{ required: true, message: 'Vui lòng liệt kê linh kiện đã thay thế' }]}
              >
                <Input placeholder="Vd: 01 Cảm biến oxy O2 Sensor Oxydig; 01 Màng van thở ra Expiratory Valve Unit" />
              </Form.Item>

              <Form.Item
                name="ketQuaXuLy"
                label="Phương án khắc phục và kết quả kỹ thuật"
                rules={[{ required: true, message: 'Vui lòng mô tả kết quả xử lý' }]}
              >
                <TextArea
                  rows={2}
                  placeholder="Vd: Đã thay thế cảm biến mới, vệ sinh cụm van xả, hiệu chuẩn thông số áp suất và nồng độ FiO2 đạt chuẩn."
                />
              </Form.Item>

              <Form.Item
                name="danhGiaNghiemThu"
                label="Đánh giá an toàn và Kết luận đưa vào vận hành"
                rules={[{ required: true, message: 'Nhập đánh giá an toàn nghiệm thu' }]}
              >
                <TextArea
                  rows={2}
                  placeholder="Vd: Thiết bị chạy thử nghiệm tải an toàn 2h liên tục đạt yêu cầu, kiểm tra an toàn điện y tế đạt chuẩn NĐ 98/2021, đủ điều kiện đưa vào sử dụng lâm sàng."
                />
              </Form.Item>

              <div style={{ textAlign: 'right', marginTop: '16px' }}>
                <Space>
                  <Button
                    onClick={() => {
                      setIsNghiemThuModalOpen(false);
                      nghiemThuForm.resetFields();
                      setSelectedPhieu(null);
                    }}
                  >
                    Hủy bỏ
                  </Button>
                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<CheckCircleOutlined />}
                    style={{ background: '#16a34a', borderColor: '#16a34a' }}
                  >
                    Xác Nhận Nghiệm Thu và Đưa Vào Sử Dụng
                  </Button>
                </Space>
              </div>
            </Form>
          </>
        )}
      </Modal>

      {/* ─── MODAL 3: XEM VÀ IN BIÊN BẢN SỬA CHỮA - NGHIỆM THU (KHỔ A4) và XUẤT PDF ─── */}
      <Modal
        open={isPrintModalOpen}
        onCancel={() => {
          setIsPrintModalOpen(false);
          setSelectedPhieu(null);
        }}
        width={850}
        footer={[
          <Button key="close" onClick={() => setIsPrintModalOpen(false)}>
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
            Xuất File PDF
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrintBienBan}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In Biên Bản
          </Button>,
        ]}
      >
        {selectedPhieu && (
          <div id="print-bien-ban-sua-chua-area" style={{ padding: '10px 16px', color: '#1e293b', background: '#fff' }}>
            {/* Header Quốc hiệu và Đơn vị */}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f4c81', paddingBottom: 10, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '11pt', fontWeight: 'bold', color: '#0f4c81' }}>
                  BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET
                </div>
                <div style={{ fontSize: '10pt', fontWeight: 600 }}>PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ</div>
                <div style={{ fontSize: '9pt', color: '#64748b' }}>Hệ thống quản lý: MediAssetVN</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11pt', fontWeight: 'bold' }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>Độc lập - Tự do - Hạnh phúc</div>
                <div style={{ fontSize: '9pt', color: '#64748b' }}>
                  Hà Nội, ngày {dayjs(selectedPhieu.ngayNghiemThu || selectedPhieu.ngayBao).format('DD')} tháng {dayjs(selectedPhieu.ngayNghiemThu || selectedPhieu.ngayBao).format('MM')} năm {dayjs(selectedPhieu.ngayNghiemThu || selectedPhieu.ngayBao).format('YYYY')}
                </div>
              </div>
            </div>

            {/* Tên biên bản */}
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: '15pt', fontWeight: 'bold', color: '#0f4c81', margin: '4px 0', textTransform: 'uppercase' }}>
                BIÊN BẢN NGHIỆM THU SỬA CHỮA VÀ BÀN GIAO THIẾT BỊ Y TẾ
              </h2>
              <div style={{ fontSize: '11pt', fontWeight: 'bold', color: '#334155' }}>
                Số phiếu: {selectedPhieu.soPhieu || 'PBH-2026-001'}
              </div>
              <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b', marginTop: 4 }}>
                (Căn cứ Thông tư 39/2016/TT-BYT và Nghị định 98/2021/NĐ-CP của Chính phủ về quản lý trang thiết bị y tế)
              </div>
            </div>

            {/* I. THÀNH PHẦN THAM GIA */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                I. ĐẠI DIỆN CÁC BÊN THAM GIA NGHIỆM THU
              </div>
              <Row gutter={24}>
                <Col span={12}>
                  <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 'bold', color: '#0284c7', marginBottom: 4 }}>1. BÊN SỬA CHỮA (Đơn vị kỹ thuật):</div>
                    <div style={{ fontSize: '10pt' }}>• Đơn vị: <strong>{selectedPhieu.donViSuaChua || 'Phòng VT-TTBYT'}</strong></div>
                    <div style={{ fontSize: '9.5pt' }}>• Kỹ sư thực hiện: <strong>{selectedPhieu.nguoiXuLy || selectedPhieu.nguoiBao}</strong></div>
                    <div style={{ fontSize: '9pt', color: '#64748b' }}>• Trách nhiệm: Sửa chữa, thay thế linh kiện, chạy thử an toàn</div>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 'bold', color: '#16a34a', marginBottom: 4 }}>2. BÊN NGHIỆM THU (Đơn vị sử dụng tài sản):</div>
                    <div style={{ fontSize: '10pt' }}>• Khoa / Phòng: <strong>{selectedPhieu.tenKhoaPhong}</strong></div>
                    <div style={{ fontSize: '9.5pt' }}>• Đại diện nghiệm thu: <strong>{selectedPhieu.nguoiNghiemThu || selectedPhieu.nguoiXuLy || 'Trưởng khoa'}</strong></div>
                    <div style={{ fontSize: '9pt', color: '#64748b' }}>• Trách nhiệm: Kiểm tra vận hành thực tế và tiếp nhận sử dụng</div>
                  </div>
                </Col>
              </Row>
            </div>

            {/* II. THÔNG SỐ THIẾT BỊ SỬA CHỮA */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                II. THÔNG SỐ KỸ THUẬT TRANG THIẾT BỊ Y TẾ
              </div>
              <Descriptions bordered size="small" column={2}>
                <Descriptions.Item label="Mã định danh">
                  <strong style={{ color: '#0f4c81' }}>{selectedPhieu.maDinhDanh}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Tên thiết bị y tế">
                  <strong>{selectedPhieu.tenThietBi}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Model máy">{selectedPhieu.model || 'Tiêu chuẩn'}</Descriptions.Item>
                <Descriptions.Item label="Số Serial (SN)">
                  <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{selectedPhieu.soSerial || '—'}</span>
                </Descriptions.Item>
                <Descriptions.Item label="Hãng sản xuất">{selectedPhieu.hangSanXuat || 'Chính hãng'}</Descriptions.Item>
                <Descriptions.Item label="Khoa phòng quản lý"><strong>{selectedPhieu.tenKhoaPhong}</strong></Descriptions.Item>
                <Descriptions.Item label="Mức độ ưu tiên sửa chữa">
                  <Tag color={selectedPhieu.mucDoUuTienText === 'Khẩn cấp' ? 'error' : 'warning'}>
                    {selectedPhieu.mucDoUuTienText || 'Ưu tiên'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Thời gian ngừng máy">
                  <strong>{selectedPhieu.thoiGianNgungHoatDong || 0} giờ</strong> (downtime)
                </Descriptions.Item>
              </Descriptions>
            </div>

            {/* III. NỘI DUNG SỬA CHỮA và LINH KIỆN THAY THẾ */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '10.5pt', fontWeight: 'bold', color: '#0f4c81', borderBottom: '1px solid #cbd5e1', paddingBottom: 4, marginBottom: 8 }}>
                III. NỘI DUNG SỬA CHỮA VÀ LINH KIỆN PHỤ TÙNG THAY THẾ
              </div>
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="Hiện tượng hỏng hóc ban đầu">
                  <Text type="danger">{selectedPhieu.moTaLoi}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Đơn vị thực hiện sửa chữa">
                  <strong>{selectedPhieu.donViSuaChua || 'Phòng Kỹ thuật và Vật tư (Nội bộ)'}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Linh kiện / Phụ tùng thay thế">
                  <Text strong style={{ color: '#0f4c81' }}>
                    {selectedPhieu.linhKienThayThe || 'Đã sửa chữa phục hồi bo mạch, không phát sinh thay mới linh kiện'}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Tổng chi phí sửa chữa">
                  <span style={{ fontSize: '11pt', fontWeight: 'bold', color: '#cf1322' }}>
                    {selectedPhieu.chiPhi ? `${Number(selectedPhieu.chiPhi).toLocaleString('vi-VN')} VNĐ` : 'Miễn phí trong hạn bảo hành'}
                  </span>
                </Descriptions.Item>
                <Descriptions.Item label="Phương án khắc phục kỹ thuật">
                  {selectedPhieu.ketQuaXuLy || 'Đã kiểm tra thay thế linh kiện lỗi, hiệu chuẩn thông số vận hành và kiểm tra an toàn điện đạt chuẩn.'}
                </Descriptions.Item>
              </Descriptions>
            </div>

            {/* IV. KẾT LUẬN và ĐÁNH GIÁ NGHIỆM THU */}
            <div style={{ marginBottom: 24, background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #cbd5e1' }}>
              <div style={{ fontWeight: 'bold', marginBottom: 4 }}>IV. ĐÁNH GIÁ AN TOÀN VÀ KẾT LUẬN NGHIỆM THU:</div>
              <div style={{ fontSize: '9.5pt', lineHeight: 1.6 }}>
                {selectedPhieu.danhGiaNghiemThu ||
                  'Thiết bị đã được kiểm tra an toàn điện y tế theo Nghị định 98/2021/NĐ-CP, hoàn tất chạy thử nghiệm tải 2 giờ liên tục đạt thông số nhà sản xuất. Hai bên thống nhất nghiệm thu và bàn giao đưa thiết bị vào sử dụng phục vụ người bệnh.'}
              </div>
              <div style={{ marginTop: 8, fontSize: '9pt', color: '#16a34a', fontWeight: 'bold' }}>
                ✓ Thiết bị đủ điều kiện vận hành an toàn lâm sàng.
              </div>
            </div>

            {/* V. CHỮ KÝ PHÊ DUYỆT 3 BÊN */}
            <div style={{ marginTop: 20 }}>
              <Row gutter={16} style={{ textAlign: 'center' }}>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>ĐƠN VỊ SỬA CHỮA</div>
                  <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b' }}>(Ký và ghi rõ họ tên)</div>
                  <div style={{ height: 60 }}></div>
                  <div style={{ fontWeight: 'bold' }}>{selectedPhieu.nguoiXuLy || selectedPhieu.nguoiBao}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>ĐẠI DIỆN KHOA PHÒNG</div>
                  <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b' }}>(Ký và ghi rõ họ tên)</div>
                  <div style={{ height: 60 }}></div>
                  <div style={{ fontWeight: 'bold' }}>{selectedPhieu.nguoiNghiemThu || 'Trưởng khoa'}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>TRƯỞNG PHÒNG VT-TTBYT</div>
                  <div style={{ fontSize: '9pt', fontStyle: 'italic', color: '#64748b' }}>(Ký tên, đóng dấu)</div>
                  <div style={{ height: 60 }}></div>
                  <div style={{ fontWeight: 'bold' }}>ThS. Trần Quang Minh</div>
                </Col>
              </Row>
            </div>
          </div>
        )}
      </Modal>

      {/* ─── MODAL 4: XEM CHI TIẾT PHIẾU BÁO HỎNG và SỬA CHỮA ─── */}
      <Modal
        title={
          <Space>
            <FileSearchOutlined style={{ color: '#0f4c81' }} />
            <span style={{ fontWeight: 600 }}>Chi Tiết Hồ Sơ Báo Hỏng và Sửa Chữa</span>
          </Space>
        }
        open={isDetailModalOpen}
        onCancel={() => {
          setIsDetailModalOpen(false);
          setSelectedPhieu(null);
        }}
        footer={[
          <Button key="close" onClick={() => setIsDetailModalOpen(false)}>
            Đóng
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={() => {
              setIsDetailModalOpen(false);
              setIsPrintModalOpen(true);
            }}
            style={{ backgroundColor: '#0f4c81' }}
          >
            In Biên Bản
          </Button>,
        ]}
        width={680}
      >
        {selectedPhieu && (
          <Descriptions bordered column={1} size="small" style={{ marginTop: 8 }}>
            <Descriptions.Item label="Số phiếu báo hỏng">
              <Tag color="cyan" style={{ fontWeight: 'bold' }}>{selectedPhieu.soPhieu || 'PBH-2026'}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Thiết bị gặp sự cố">
              <Text strong style={{ color: '#0f4c81' }}>{selectedPhieu.maDinhDanh} — {selectedPhieu.tenThietBi}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Khoa phòng">{selectedPhieu.tenKhoaPhong}</Descriptions.Item>
            <Descriptions.Item label="Người báo hỏng / Ngày báo">
              {selectedPhieu.nguoiBao} ({selectedPhieu.ngayBao ? dayjs(selectedPhieu.ngayBao).format('DD/MM/YYYY HH:mm') : '-'})
            </Descriptions.Item>
            <Descriptions.Item label="Mức độ ưu tiên">
              <Tag color={selectedPhieu.mucDoUuTienText === 'Khẩn cấp' ? 'error' : 'warning'}>
                {selectedPhieu.mucDoUuTienText}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Thời gian ngừng máy (downtime)">
              <Tag color="orange">{selectedPhieu.thoiGianNgungHoatDong || 0} giờ</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Đơn vị sửa chữa">
              <strong>{selectedPhieu.donViSuaChua || 'Nội bộ'}</strong>
            </Descriptions.Item>
            <Descriptions.Item label="Linh kiện thay thế">
              {selectedPhieu.linhKienThayThe || 'Không thay thế'}
            </Descriptions.Item>
            <Descriptions.Item label="Chi phí sửa chữa">
              <strong style={{ color: '#cf1322' }}>
                {selectedPhieu.chiPhi ? `${Number(selectedPhieu.chiPhi).toLocaleString('vi-VN')} VNĐ` : '0 VNĐ'}
              </strong>
            </Descriptions.Item>
            <Descriptions.Item label="Hiện tượng sự cố">
              <Text type="danger">{selectedPhieu.moTaLoi}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái xử lý">
              {selectedPhieu.daXuLy ? (
                <Tag color="success" icon={<CheckCircleOutlined />}>Đã sửa xong và Nghiệm thu</Tag>
              ) : (
                <Tag color="warning" icon={<ExclamationCircleOutlined />}>Đang sửa chữa</Tag>
              )}
            </Descriptions.Item>
            {selectedPhieu.daXuLy && (
              <>
                <Descriptions.Item label="Kỹ sư sửa chữa">{selectedPhieu.nguoiXuLy || '-'}</Descriptions.Item>
                <Descriptions.Item label="Người nghiệm thu">{selectedPhieu.nguoiNghiemThu || '-'}</Descriptions.Item>
                <Descriptions.Item label="Ngày nghiệm thu">
                  {selectedPhieu.ngayNghiemThu ? dayjs(selectedPhieu.ngayNghiemThu).format('DD/MM/YYYY HH:mm') : '-'}
                </Descriptions.Item>
                <Descriptions.Item label="Kết quả xử lý">{selectedPhieu.ketQuaXuLy || '-'}</Descriptions.Item>
                <Descriptions.Item label="Đánh giá nghiệm thu">{selectedPhieu.danhGiaNghiemThu || '-'}</Descriptions.Item>
              </>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
