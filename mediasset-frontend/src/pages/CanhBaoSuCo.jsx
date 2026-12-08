import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Button,
  Tabs,
  Badge,
  Space,
  Typography,
  message,
  Modal,
  Alert,
  Tooltip,
  Input,
  Select,
  Form,
  InputNumber,
  Descriptions,
  Divider,
  Popconfirm,
  Checkbox,
} from 'antd';
import {
  AlertOutlined,
  ClockCircleOutlined,
  ToolOutlined,
  CheckCircleOutlined,
  ReloadOutlined,
  ExclamationCircleOutlined,
  ArrowRightOutlined,
  SearchOutlined,
  FileExcelOutlined,
  PhoneOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  PlusOutlined,
  EyeOutlined,
  ThunderboltOutlined,
  ScheduleOutlined,
  HourglassOutlined,
  WarningOutlined,
  InfoCircleOutlined,
  FileProtectOutlined,
  DollarOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const formatVND = (v) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v || 0);

/**
 * TRUNG TÂM CẢNH BÁO THIẾT BỊ HỎNG, QUÁ HẠN BẢO TRÌ và SẮP HẾT BẢO HÀNH (MediAssetVN)
 * Đáp ứng đầy đủ 3 nội dung trọng tâm:
 * (1) Cảnh báo thiết bị hỏng: Mức độ ưu tiên (Khẩn cấp/Cao), thời gian ngừng hoạt động (downtime),
 *     linh kiện thay thế, đơn vị sửa chữa, tiếp nhận sửa chữa ngay.
 * (2) Cảnh báo quá hạn bảo trì: Lọc các ca bảo trì trễ hạn, tính chính xác số ngày quá hạn,
 *     kỹ sư phụ trách, cho phép tiếp nhận/hoàn thành bảo dưỡng.
 * (3) Cảnh báo sắp hết bảo hành: Theo dõi hợp đồng bảo hành thiết bị y tế trong vòng <= 30 ngày
 *     hoặc đã quá hạn, thông tin nhà cung cấp, hotline, thiết bị áp dụng, nút tái ký/gia hạn.
 * (4) Cảnh báo quá hạn kiểm định và hiệu chuẩn theo quy chuẩn an toàn Bộ Y tế.
 */
export default function CanhBaoSuCo() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [isEmailAlertOpen, setIsEmailAlertOpen] = useState(false);
  const [formEmailAlert] = Form.useForm();
  const [activeTab, setActiveTab] = useState('1');

  // Dữ liệu từ API
  const [stats, setStats] = useState({
    tongPhieuBaoHong: 0,
    baoHongKhanCap: 0,
    baoHongChoXuLy: 0,
    baoHongDaXuLy: 0,
    tongLichBaoTri: 0,
    baoTriDangThucHien: 0,
    baoTriHoanThanh: 0,
    baoTriQuaHan: 0,
    tongHopDongBaoHanh: 0,
    hopDongSapHetHan: 0,
    hopDongDaHetHan: 0,
    tongLichKiemDinh: 0,
    kiemDinhSapHetHan: 0,
    kiemDinhQuaHan: 0,
  });

  const [danhSachBaoHong, setDanhSachBaoHong] = useState([]);
  const [danhSachBaoTri, setDanhSachBaoTri] = useState([]);
  const [danhSachHopDong, setDanhSachHopDong] = useState([]);
  const [danhSachKiemDinh, setDanhSachKiemDinh] = useState([]);
  const [danhSachKhoaPhong, setDanhSachKhoaPhong] = useState([]);
  const [danhSachThietBi, setDanhSachThietBi] = useState([]);

  // Bộ lọc
  const [searchText, setSearchText] = useState('');
  const [filterKhoaPhong, setFilterKhoaPhong] = useState(undefined);
  const [filterMucDo, setFilterMucDo] = useState(undefined);

  // Modals state
  const [selectedBaoHong, setSelectedBaoHong] = useState(null);
  const [isDetailBaoHongOpen, setIsDetailBaoHongOpen] = useState(false);
  const [selectedHopDong, setSelectedHopDong] = useState(null);
  const [isDetailHopDongOpen, setIsDetailHopDongOpen] = useState(false);
  const [isCreateBaoHongOpen, setIsCreateBaoHongOpen] = useState(false);
  const [formBaoHong] = Form.useForm();

  // ─── Tải toàn bộ dữ liệu cảnh báo từ Backend ───
  const loadAlertData = async () => {
    setLoading(true);
    try {
      // 1. Thống kê tổng hợp
      const resStats = await apiClient.get('/BaoTriKiemDinh/thong-ke');
      if (resStats.data?.success) {
        setStats((prev) => ({ ...prev, ...resStats.data.data }));
      }

      // 2. Danh sách báo hỏng
      const resBaoHong = await apiClient.get('/BaoTriKiemDinh/bao-hong');
      if (resBaoHong.data?.success) {
        setDanhSachBaoHong(resBaoHong.data.data || []);
      }

      // 3. Danh sách bảo trì
      const resBaoTri = await apiClient.get('/BaoTriKiemDinh/bao-tri');
      if (resBaoTri.data?.success) {
        setDanhSachBaoTri(resBaoTri.data.data || []);
      }

      // 4. Danh sách hợp đồng bảo hành
      const resHopDong = await apiClient.get('/HopDongBaoHanh');
      if (resHopDong.data?.success) {
        setDanhSachHopDong(resHopDong.data.data || []);
      }

      // 5. Danh sách kiểm định và hiệu chuẩn
      const resKiemDinh = await apiClient.get('/BaoTriKiemDinh/kiem-dinh');
      if (resKiemDinh.data?.success) {
        setDanhSachKiemDinh(resKiemDinh.data.data || []);
      }

      // 6. Danh mục khoa phòng
      const resKhoa = await apiClient.get('/KhoaPhong');
      if (resKhoa.data?.success) {
        setDanhSachKhoaPhong(resKhoa.data.data || []);
      }

      // 7. Danh mục thiết bị
      const resTB = await apiClient.get('/ThietBi?pageSize=200');
      if (resTB.data?.success) {
        setDanhSachThietBi(resTB.data.data.items || resTB.data.data || []);
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu cảnh báo:', err);
      message.error('Không thể đồng bộ toàn diện dữ liệu cảnh báo từ máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlertData();
  }, []);

  // ─── Nạp dữ liệu mẫu cảnh báo 1-Click Demo ───
  const handleSeedAlertSamples = async () => {
    setSeeding(true);
    try {
      const res = await apiClient.post('/BaoTriKiemDinh/canh-bao/nap-mau');
      if (res.data?.success) {
        message.success(res.data.message || 'Đã nạp thành công bộ dữ liệu cảnh báo đa phân hệ!');
        await loadAlertData();
      }
    } catch (err) {
      console.error('Lỗi nạp mẫu cảnh báo:', err);
      message.error('Không thể nạp dữ liệu mẫu cảnh báo.');
    } finally {
      setSeeding(false);
    }
  };

  // ─── Xử lý nghiệp vụ: Tiếp nhận sửa chữa ngay ───
  const handleTiepNhanSuaChua = async (record) => {
    Modal.confirm({
      title: 'Tiếp nhận xử lý sự cố thiết bị khẩn cấp',
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      content: (
        <div>
          <Paragraph>
            Xác nhận điều phối kỹ sư tiếp nhận xử lý sự cố cho thiết bị:
          </Paragraph>
          <div style={{ background: '#f5f5f5', padding: '10px', borderRadius: '6px' }}>
            <div><strong>Mã định danh:</strong> {record.maDinhDanh}</div>
            <div><strong>Tên thiết bị:</strong> {record.tenThietBi}</div>
            <div><strong>Khoa phòng:</strong> {record.tenKhoaPhong}</div>
            <div><strong>Mức độ:</strong> <Tag color="error">{record.mucDoUuTienText}</Tag></div>
            <div><strong>Hiện tượng lỗi:</strong> <Text type="danger">{record.moTaLoi}</Text></div>
            <div><strong>Downtime hiện tại:</strong> {record.thoiGianNgungHoatDong || 0} giờ</div>
          </div>
        </div>
      ),
      okText: 'Xác nhận tiếp nhận',
      cancelText: 'Hủy bỏ',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          // Cập nhật trạng thái phiếu hoặc chuyển sang giao diện chi tiết xử lý
          message.success(`Đã tiếp nhận yêu cầu sửa chữa phiếu ${record.soPhieu || record.maDinhDanh}! Đang điều hướng sang Sổ Báo hỏng.`);
          navigate('/bao-hong');
        } catch {
          message.error('Không thể cập nhật trạng thái tiếp nhận.');
        }
      },
    });
  };

  // ─── Xử lý nghiệp vụ: Hoàn thành bảo trì nhanh ───
  const handleNhanBaoTriNhanh = async (record, isHoanThanh = false) => {
    try {
      const newStatus = isHoanThanh ? 2 : 1; // 1: DangThucHien, 2: HoanThanh
      const res = await apiClient.put(`/BaoTriKiemDinh/bao-tri/${record.id}`, {
        thietBiId: record.thietBiId,
        ngayBaoTriDuKien: record.ngayBaoTriDuKien,
        nguoiThucHien: user?.hoTen || 'KS. Kỹ thuật viên MediAsset',
        trangThai: newStatus,
        ghiChu: record.ghiChu ? `${record.ghiChu} (Đã can thiệp xử lý cảnh báo quá hạn)` : 'Đã xử lý cảnh báo trễ hạn bảo trì định kỳ.',
      });
      if (res.data?.success) {
        message.success(isHoanThanh ? 'Đã hoàn thành bảo trì định kỳ và đưa thiết bị về trạng thái sẵn sàng sử dụng!' : 'Đã bắt đầu thực hiện ca bảo trì!');
        loadAlertData();
      }
    } catch {
      message.error('Không thể cập nhật trạng thái bảo trì.');
    }
  };

  // ─── Tạo phiếu báo hỏng mới nhanh ───
  const handleCreateBaoHong = async (values) => {
    try {
      const payload = {
        soPhieu: values.soPhieu?.trim(),
        thietBiId: values.thietBiId,
        ngayBao: new Date().toISOString(),
        nguoiBao: values.nguoiBao?.trim() || user?.hoTen || 'Cán bộ y tế',
        moTaLoi: values.moTaLoi.trim(),
        mucDoUuTien: values.mucDoUuTien,
        donViSuaChua: values.donViSuaChua?.trim(),
        thoiGianNgungHoatDong: values.thoiGianNgungHoatDong || 0,
        linhKienThayThe: values.linhKienThayThe?.trim(),
        chiPhi: values.chiPhi || 0,
      };
      const res = await apiClient.post('/BaoTriKiemDinh/bao-hong', payload);
      if (res.data?.success) {
        message.success('Đã tạo thành công phiếu báo hỏng sự cố mới!');
        setIsCreateBaoHongOpen(false);
        formBaoHong.resetFields();
        loadAlertData();
      }
    } catch (err) {
      console.error(err);
      message.error('Không thể tạo phiếu báo hỏng.');
    }
  };

  // ─── Danh sách Thiết bị hỏng cần xử lý (Lọc chưa xử lý) ───
  const danhSachHienThiBaoHong = useMemo(() => {
    return danhSachBaoHong.filter((item) => {
      // Chỉ lấy phiếu chưa xử lý (daXuLy === false)
      if (item.daXuLy) return false;

      // Tìm kiếm
      if (searchText) {
        const kw = searchText.toLowerCase();
        const match =
          (item.maDinhDanh && item.maDinhDanh.toLowerCase().includes(kw)) ||
          (item.tenThietBi && item.tenThietBi.toLowerCase().includes(kw)) ||
          (item.soPhieu && item.soPhieu.toLowerCase().includes(kw)) ||
          (item.tenKhoaPhong && item.tenKhoaPhong.toLowerCase().includes(kw)) ||
          (item.moTaLoi && item.moTaLoi.toLowerCase().includes(kw));
        if (!match) return false;
      }

      // Lọc khoa phòng
      if (filterKhoaPhong && item.tenKhoaPhong !== filterKhoaPhong) {
        return false;
      }

      // Lọc mức độ ưu tiên
      if (filterMucDo !== undefined && item.mucDoUuTien !== filterMucDo) {
        return false;
      }

      return true;
    });
  }, [danhSachBaoHong, searchText, filterKhoaPhong, filterMucDo]);

  // ─── Danh sách Bảo trì Quá Hạn và Sắp Đến Hạn ───
  const danhSachHienThiBaoTri = useMemo(() => {
    const now = dayjs().startOf('day');
    return danhSachBaoTri
      .map((item) => {
        const duKien = dayjs(item.ngayBaoTriDuKien).startOf('day');
        const diffDays = duKien.diff(now, 'day'); // < 0 là quá hạn
        const isQuaHan = diffDays < 0 && item.trangThai !== 2;
        return {
          ...item,
          diffDays,
          isQuaHan,
          soNgayQuaHan: isQuaHan ? Math.abs(diffDays) : 0,
        };
      })
      .filter((item) => {
        // Chỉ lấy các ca chưa hoàn thành (trangThai !== 2) và (quá hạn hoặc sắp đến hạn trong vòng 7 ngày)
        if (item.trangThai === 2) return false;

        // Tìm kiếm
        if (searchText) {
          const kw = searchText.toLowerCase();
          const match =
            (item.maDinhDanh && item.maDinhDanh.toLowerCase().includes(kw)) ||
            (item.tenThietBi && item.tenThietBi.toLowerCase().includes(kw)) ||
            (item.tenKhoaPhong && item.tenKhoaPhong.toLowerCase().includes(kw)) ||
            (item.nguoiThucHien && item.nguoiThucHien.toLowerCase().includes(kw));
          if (!match) return false;
        }

        // Lọc khoa phòng
        if (filterKhoaPhong && item.tenKhoaPhong !== filterKhoaPhong) {
          return false;
        }

        return true;
      })
      .sort((a, b) => a.diffDays - b.diffDays); // Quá hạn nhiều nhất lên đầu
  }, [danhSachBaoTri, searchText, filterKhoaPhong]);

  // Các ca bảo trì thực sự quá hạn
  const danhSachBaoTriQuaHan = useMemo(() => {
    return danhSachHienThiBaoTri.filter((x) => x.isQuaHan);
  }, [danhSachHienThiBaoTri]);

  // ─── Danh sách Hợp đồng Bảo hành Sắp hết hạn hoặc Đã hết hạn ───
  const danhSachHienThiHopDong = useMemo(() => {
    const now = dayjs().startOf('day');
    return danhSachHopDong
      .map((item) => {
        const end = dayjs(item.ngayKetThuc).startOf('day');
        const diffDays = end.diff(now, 'day');
        let statusTag = 'valid';
        if (diffDays < 0) statusTag = 'expired';
        else if (diffDays <= 30) statusTag = 'expiring';
        return {
          ...item,
          diffDays,
          statusTag,
        };
      })
      .filter((item) => {
        // Lọc các hợp đồng sắp hết hạn (<= 30 ngày) hoặc đã hết hạn
        const isExpiringOrExpired = item.statusTag === 'expiring' || item.statusTag === 'expired';
        if (!isExpiringOrExpired) return false;

        // Tìm kiếm
        if (searchText) {
          const kw = searchText.toLowerCase();
          const match =
            (item.soHopDong && item.soHopDong.toLowerCase().includes(kw)) ||
            (item.tenNhaCungCap && item.tenNhaCungCap.toLowerCase().includes(kw)) ||
            (item.thietBiLienQuan &&
              Array.isArray(item.thietBiLienQuan) &&
              item.thietBiLienQuan.some((tb) => tb.toLowerCase().includes(kw))) ||
            (item.moTa && item.moTa.toLowerCase().includes(kw));
          if (!match) return false;
        }

        return true;
      })
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [danhSachHopDong, searchText]);

  // ─── Danh sách Kiểm định và Hiệu chuẩn Cảnh báo ───
  const danhSachHienThiKiemDinh = useMemo(() => {
    return danhSachKiemDinh.filter((item) => {
      const isAlert =
        item.mucDoCanhBao === 'QuaHan' ||
        item.mucDoCanhBao === 'SapHetHan' ||
        item.soNgayConLai <= 30;
      if (!isAlert) return false;

      if (searchText) {
        const kw = searchText.toLowerCase();
        const match =
          (item.maDinhDanh && item.maDinhDanh.toLowerCase().includes(kw)) ||
          (item.tenThietBi && item.tenThietBi.toLowerCase().includes(kw)) ||
          (item.tenKhoaPhong && item.tenKhoaPhong.toLowerCase().includes(kw)) ||
          (item.donViKiemDinh && item.donViKiemDinh.toLowerCase().includes(kw));
        if (!match) return false;
      }
      return true;
    });
  }, [danhSachKiemDinh, searchText]);

  // ─── Xuất file Excel Báo cáo Tổng hợp Cảnh báo và Rủi ro ───
  const handleExportExcel = () => {
    try {
      const headers = [
        'STT',
        'Phân Loại Cảnh Báo',
        'Mã Định Danh',
        'Tên Thiết Bị Y Tế',
        'Khoa Phòng',
        'Mức Độ Rủi Ro / Trạng Thái',
        'Thời Gian Cảnh Báo / Quá Hạn',
        'Đơn Vị Phụ Trách / Nhà Cung Cấp',
        'Mô Tả Sự Cố / Hạng Mục Cần Xử Lý',
        'Chi Phí Dự Kiến (VNĐ)',
      ];

      const exportRows = [];
      let stt = 1;

      // 1. Nhóm Thiết bị hỏng
      danhSachHienThiBaoHong.forEach((item) => {
        exportRows.push([
          stt++,
          '🚨 THIẾT BỊ HỎNG CHỜ SỬA',
          item.maDinhDanh,
          item.tenThietBi,
          item.tenKhoaPhong,
          item.mucDoUuTienText,
          `Downtime: ${item.thoiGianNgungHoatDong || 0} giờ`,
          item.donViSuaChua || 'Nội bộ',
          item.moTaLoi,
          item.chiPhi || 0,
        ]);
      });

      // 2. Nhóm Quá hạn bảo trì
      danhSachHienThiBaoTri.forEach((item) => {
        exportRows.push([
          stt++,
          item.isQuaHan ? '⏰ QUÁ HẠN BẢO TRÌ' : '📅 BẢO TRÌ ĐẾN HẠN',
          item.maDinhDanh,
          item.tenThietBi,
          item.tenKhoaPhong,
          item.isQuaHan ? `Quá hạn ${item.soNgayQuaHan} ngày` : `Còn ${item.diffDays} ngày`,
          dayjs(item.ngayBaoTriDuKien).format('DD/MM/YYYY'),
          item.nguoiThucHien || 'Chưa phân công',
          item.ghiChu || 'Bảo dưỡng định kỳ',
          0,
        ]);
      });

      // 3. Nhóm Hợp đồng bảo hành
      danhSachHienThiHopDong.forEach((item) => {
        exportRows.push([
          stt++,
          item.statusTag === 'expired' ? '🛡️ ĐÃ HẾT HẠN BẢO HÀNH' : '🛡️ SẮP HẾT HẠN BẢO HÀNH',
          item.soHopDong,
          Array.isArray(item.thietBiLienQuan) ? item.thietBiLienQuan.join(', ') : item.thietBiLienQuan || 'Nhiều thiết bị',
          'Toàn viện',
          item.statusTag === 'expired' ? `Đã hết hạn ${Math.abs(item.diffDays)} ngày` : `Còn ${item.diffDays} ngày`,
          `Hết hạn: ${dayjs(item.ngayKetThuc).format('DD/MM/YYYY')}`,
          `${item.tenNhaCungCap} (${item.sdtNCC || 'N/A'})`,
          item.moTa || 'Gói bảo hành kỹ thuật',
          item.giaTriHopDong || 0,
        ]);
      });

      // 4. Nhóm Kiểm định và Hiệu chuẩn
      danhSachHienThiKiemDinh.forEach((item) => {
        exportRows.push([
          stt++,
          item.mucDoCanhBao === 'QuaHan' ? '🔬 QUÁ HẠN KIỂM ĐỊNH' : '🔬 SẮP HẾT HẠN KIỂM ĐỊNH',
          item.maDinhDanh,
          item.tenThietBi,
          item.tenKhoaPhong,
          item.loaiHinhText || 'Kiểm định',
          item.soNgayConLai < 0 ? `Quá hạn ${Math.abs(item.soNgayConLai)} ngày` : `Còn ${item.soNgayConLai} ngày`,
          item.donViKiemDinh,
          item.noiDungKetLuan || item.quychuanApDung || 'Đo kiểm an toàn',
          item.chiPhi || 0,
        ]);
      });

      exportStyledExcel({
        fileName: `BaoCao_CanhBao_RuiRo_YTe_${dayjs().format('YYYYMMDD')}`,
        sheetName: 'TongHopCanhBao',
        title: 'BÁO CÁO TỔNG HỢP CẢNH BÁO THIẾT BỊ HỎNG, BẢO TRÌ và BẢO HÀNH',
        subTitle: 'HỆ THỐNG GIÁM SÁT RỦI RO KỸ THUẬT LÂM SÀNG • BỆNH VIỆN MEDIASSETVN',
        author: user?.hoTen || 'Kiều Đức Anh',
        headers,
        data: exportRows,
        columnWidths: [6, 26, 16, 28, 20, 20, 22, 28, 38, 18],
        summaryRows: [
          ['TỔNG SỐ CẢNH BÁO RỦI RO ĐANG THEO DÕI:', `${exportRows.length} mục cảnh báo kỹ thuật`],
          ['SỰ CỐ THIẾT BỊ HỎNG CHỜ SỬA CHỮA:', `${danhSachHienThiBaoHong.length} ca`],
          ['LỊCH BẢO TRÌ QUÁ HẠN / ĐẾN HẠN:', `${danhSachHienThiBaoTri.length} ca`],
          ['HỢP ĐỒNG BẢO HÀNH SẮP HẾT HẠN / ĐÃ HẾT HẠN:', `${danhSachHienThiHopDong.length} hợp đồng`],
        ],
      });
      message.success('Đã xuất báo cáo cảnh báo rủi ro Excel thành công!');
    } catch (err) {
      console.error('Lỗi xuất Excel:', err);
      message.error('Không thể xuất file Excel báo cáo.');
    }
  };

  // ════════════════════════════════════════════════════════════════
  // ĐỊNH NGHĨA CỘT BẢNG TAB 1: THIẾT BỊ HỎNG
  // ════════════════════════════════════════════════════════════════
  const columnsBaoHong = [
    {
      title: 'Số phiếu và Mã TB',
      key: 'maDinhDanh',
      width: 165,
      render: (_, r) => (
        <div>
          <Text strong style={{ color: '#0f4c81', fontSize: '13px', fontFamily: 'monospace' }}>{r.maDinhDanh}</Text>
          <div style={{ fontSize: '11px', color: '#8c8c8c', marginTop: 2 }}>
            <Tag color="geekblue" style={{ fontSize: '11px', lineHeight: '18px', padding: '0 4px', margin: 0 }}>
              {r.soPhieu || 'PBH-MỚI'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: 'Tên thiết bị y tế',
      key: 'tenThietBi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ color: '#262626', display: 'block', maxWidth: 220 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <Tooltip title={`${r.model ? `Model: ${r.model} | ` : ''}${r.hangSanXuat ? `Hãng: ${r.hangSanXuat}` : ''}`}>
            <Text ellipsis style={{ fontSize: '12px', color: '#595959', display: 'block', maxWidth: 220 }}>
              {r.model && <span>Model: {r.model} | </span>}
              {r.hangSanXuat && <span>Hãng: {r.hangSanXuat}</span>}
            </Text>
          </Tooltip>
          <div style={{ fontSize: '11px', color: '#8c8c8c' }}>
            Khoa: <Text strong style={{ color: '#0958d9' }}>{r.tenKhoaPhong}</Text>
          </div>
        </div>
      ),
    },
    {
      title: 'Mức độ ưu tiên',
      key: 'mucDoUuTien',
      width: 130,
      render: (_, r) => {
        if (r.mucDoUuTien === 3 || r.mucDoUuTienText === 'Khẩn cấp') {
          return (
            <Tag color="error" icon={<AlertOutlined />} style={{ fontWeight: 'bold' }}>
              Khẩn cấp
            </Tag>
          );
        }
        if (r.mucDoUuTien === 2 || r.mucDoUuTienText === 'Cao') {
          return <Tag color="warning" icon={<WarningOutlined />} style={{ fontWeight: 600 }}>Ưu tiên cao</Tag>;
        }
        if (r.mucDoUuTien === 1 || r.mucDoUuTienText === 'Trung bình') {
          return <Tag color="blue">Trung bình</Tag>;
        }
        return <Tag color="default">Thấp</Tag>;
      },
    },
    {
      title: 'Downtime (Gián đoạn)',
      key: 'thoiGianNgungHoatDong',
      width: 135,
      render: (_, r) => {
        const hours = r.thoiGianNgungHoatDong || 0;
        return (
          <Tooltip title="Thời gian thiết bị đã ngừng hoạt động tính đến thời điểm báo hỏng">
            <Tag color={hours >= 24 ? 'volcano' : hours >= 8 ? 'orange' : 'gold'} icon={<HourglassOutlined />}>
              {hours >= 24 ? `${Math.floor(hours / 24)} ngày ${hours % 24}h` : `${hours} giờ`}
            </Tag>
          </Tooltip>
        );
      },
    },
    {
      title: 'Mô tả hiện tượng hỏng hóc',
      dataIndex: 'moTaLoi',
      key: 'moTaLoi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (text) => (
        <Tooltip title={text}>
          <Text ellipsis style={{ margin: 0, color: '#cf1322', fontWeight: 500, display: 'block', maxWidth: 220 }}>
            {text}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: 'Đơn vị và Linh kiện dự kiến',
      key: 'donViSuaChua',
      width: 210,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ fontSize: '12px', minWidth: 0 }}>
          <Tooltip title={r.donViSuaChua || 'Đang xác định'}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 190 }}>{r.donViSuaChua || 'Đang xác định'}</Text>
          </Tooltip>
          {r.linhKienThayThe && (
            <Tooltip title={r.linhKienThayThe}>
              <Text ellipsis style={{ color: '#8c8c8c', display: 'block', maxWidth: 190, fontSize: '11.5px' }}>
                <ToolOutlined style={{ marginRight: 4 }} />{r.linhKienThayThe}
              </Text>
            </Tooltip>
          )}
          {r.chiPhi > 0 && (
            <div style={{ color: '#d48806', fontWeight: 500 }}>
              Dự toán: {formatVND(r.chiPhi)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Người báo và Ngày',
      key: 'nguoiBao',
      width: 155,
      render: (_, r) => (
        <div style={{ fontSize: '12px' }}>
          <Tooltip title={r.nguoiBao}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 135 }}>{r.nguoiBao}</Text>
          </Tooltip>
          <Text type="secondary">
            {r.ngayBao ? dayjs(r.ngayBao).format('DD/MM/YYYY HH:mm') : '-'}
          </Text>
        </div>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 155,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space direction="vertical" size="small">
          <Button
            type="primary"
            danger={record.mucDoUuTien === 3 || record.mucDoUuTienText === 'Khẩn cấp'}
            size="small"
            icon={<ToolOutlined />}
            onClick={() => handleTiepNhanSuaChua(record)}
          >
            Tiếp nhận sửa
          </Button>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => {
              setSelectedBaoHong(record);
              setIsDetailBaoHongOpen(true);
            }}
          >
            Chi tiết sự cố
          </Button>
        </Space>
      ),
    },
  ];

  // ════════════════════════════════════════════════════════════════
  // ĐỊNH NGHĨA CỘT BẢNG TAB 2: QUÁ HẠN BẢO TRÌ ĐỊNH KỲ
  // ════════════════════════════════════════════════════════════════
  const columnsBaoTri = [
    {
      title: 'Mã và Tên thiết bị',
      key: 'thietBi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{r.maDinhDanh}</Text>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 220 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <Tooltip title={r.tenKhoaPhong}>
            <Text ellipsis style={{ fontSize: '12px', color: '#8c8c8c', display: 'block', maxWidth: 220 }}>Khoa: {r.tenKhoaPhong}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Ngày bảo trì dự kiến',
      dataIndex: 'ngayBaoTriDuKien',
      key: 'ngayBaoTriDuKien',
      width: 150,
      render: (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '-'),
    },
    {
      title: 'Tình trạng tiến độ',
      key: 'tinhTrang',
      width: 180,
      render: (_, r) => {
        if (r.isQuaHan) {
          return (
            <div>
              <Tag color="error" icon={<ExclamationCircleOutlined />} style={{ fontWeight: 'bold' }}>
                QUÁ HẠN {r.soNgayQuaHan} NGÀY
              </Tag>
              {r.soNgayQuaHan >= 14 && (
                <div style={{ fontSize: '11px', color: '#cf1322', marginTop: '2px' }}>
                  Trễ hạn nghiêm trọng!
                </div>
              )}
            </div>
          );
        }
        if (r.diffDays === 0) {
          return <Tag color="warning" icon={<ClockCircleOutlined />}>Hôm nay đến hạn</Tag>;
        }
        return <Tag color="blue" icon={<ScheduleOutlined />}>Còn {r.diffDays} ngày</Tag>;
      },
    },
    {
      title: 'Kỹ sư phụ trách',
      dataIndex: 'nguoiThucHien',
      key: 'nguoiThucHien',
      width: 165,
      ellipsis: { showTitle: false },
      render: (t) =>
        t ? (
          <Tooltip title={t}>
            <Text ellipsis style={{ display: 'block', maxWidth: 145 }}>{t}</Text>
          </Tooltip>
        ) : (
          <Text type="secondary">Chưa phân công</Text>
        ),
    },
    {
      title: 'Nội dung bảo dưỡng và Ghi chú',
      dataIndex: 'ghiChu',
      key: 'ghiChu',
      width: 240,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t || 'Bảo dưỡng định kỳ theo quy trình kỹ thuật'}>
          <Text ellipsis style={{ display: 'block', maxWidth: 220 }}>
            {t || 'Bảo dưỡng định kỳ theo quy trình kỹ thuật'}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThaiText',
      key: 'trangThaiText',
      width: 130,
      render: (st, r) => (
        <Tag color={r.trangThai === 1 ? 'processing' : 'default'}>
          {st || 'Lên lịch'}
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 205,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          {record.trangThai !== 1 && (
            <Button
              type="primary"
              size="small"
              icon={<ThunderboltOutlined />}
              onClick={() => handleNhanBaoTriNhanh(record, false)}
            >
              Tiến hành
            </Button>
          )}
          <Button
            type="primary"
            style={{ backgroundColor: '#52c41a' }}
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={() => handleNhanBaoTriNhanh(record, true)}
          >
            Hoàn thành
          </Button>
        </Space>
      ),
    },
  ];

  // ════════════════════════════════════════════════════════════════
  // ĐỊNH NGHĨA CỘT BẢNG TAB 3: SẮP HẾT HẠN BẢO HÀNH
  // ════════════════════════════════════════════════════════════════
  const columnsHopDong = [
    {
      title: 'Số hợp đồng và Gói',
      key: 'soHopDong',
      width: 175,
      render: (_, r) => (
        <div>
          <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{r.soHopDong}</Text>
          <div>
            <Tag color="purple" style={{ fontSize: '11px', marginTop: '2px' }}>
              {r.loaiHopDongText || 'Bảo hành thiết bị'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: 'Nhà cung cấp / Đại diện hãng',
      key: 'tenNhaCungCap',
      width: 240,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.tenNhaCungCap}>
            <Text strong ellipsis style={{ color: '#262626', display: 'block', maxWidth: 220 }}>{r.tenNhaCungCap}</Text>
          </Tooltip>
          <div style={{ fontSize: '12px', marginTop: '2px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {r.sdtNCC && (
              <a href={`tel:${r.sdtNCC}`}>
                <PhoneOutlined /> {r.sdtNCC}
              </a>
            )}
            {r.emailNCC && (
              <a href={`mailto:${r.emailNCC}`}>
                <MailOutlined /> {r.emailNCC}
              </a>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Thiết bị áp dụng bảo hành',
      key: 'thietBiLienQuan',
      width: 220,
      render: (_, r) => {
        const list = Array.isArray(r.thietBiLienQuan) ? r.thietBiLienQuan : [];
        if (list.length === 0) return <Text type="secondary">Toàn bộ lô máy</Text>;
        return (
          <Space wrap size={[4, 4]}>
            {list.slice(0, 3).map((tb, idx) => (
              <Tag key={idx} color="cyan">{tb}</Tag>
            ))}
            {list.length > 3 && <Tag>+{list.length - 3} thiết bị</Tag>}
          </Space>
        );
      },
    },
    {
      title: 'Thời hạn hợp đồng',
      key: 'thoiHan',
      width: 170,
      render: (_, r) => (
        <div style={{ fontSize: '12px' }}>
          <div>Từ: {r.ngayBatDau ? dayjs(r.ngayBatDau).format('DD/MM/YYYY') : '-'}</div>
          <div>Đến: <Text strong style={{ color: '#cf1322' }}>{r.ngayKetThuc ? dayjs(r.ngayKetThuc).format('DD/MM/YYYY') : '-'}</Text></div>
        </div>
      ),
    },
    {
      title: 'Thời gian còn lại',
      key: 'thoiGianConLai',
      width: 175,
      render: (_, r) => {
        if (r.statusTag === 'expired') {
          return (
            <div>
              <Tag color="error" icon={<ExclamationCircleOutlined />} style={{ fontWeight: 'bold' }}>
                ĐÃ HẾT HẠN {Math.abs(r.diffDays)} NGÀY
              </Tag>
              <div style={{ fontSize: '11px', color: '#cf1322', marginTop: '2px' }}>
                Cần tái ký hợp đồng mới
              </div>
            </div>
          );
        }
        if (r.diffDays <= 15) {
          return (
            <div>
              <Tag color="volcano" icon={<ClockCircleOutlined />} style={{ fontWeight: 'bold' }}>
                Còn {r.diffDays} ngày (Cấp bách)
              </Tag>
              <div style={{ fontSize: '11px', color: '#d4380d' }}>
                Lập tờ trình gia hạn ngay
              </div>
            </div>
          );
        }
        return (
          <Tag color="warning" icon={<ClockCircleOutlined />}>
            Còn {r.diffDays} ngày
          </Tag>
        );
      },
    },
    {
      title: 'Giá trị gói',
      dataIndex: 'giaTriHopDong',
      key: 'giaTriHopDong',
      width: 135,
      render: (v) => <Text strong style={{ color: '#0958d9' }}>{formatVND(v)}</Text>,
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 165,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space direction="vertical" size="small">
          {record.sdtNCC && (
            <Button
              type="primary"
              size="small"
              icon={<PhoneOutlined />}
              href={`tel:${record.sdtNCC}`}
            >
              Gọi hotline NCC
            </Button>
          )}
          <Button
            size="small"
            icon={<FileProtectOutlined />}
            onClick={() => {
              setSelectedHopDong(record);
              setIsDetailHopDongOpen(true);
            }}
          >
            Chi tiết hợp đồng
          </Button>
        </Space>
      ),
    },
  ];

  // ════════════════════════════════════════════════════════════════
  // ĐỊNH NGHĨA CỘT BẢNG TAB 4: KIỂM ĐỊNH VÀ HIỆU CHUẨN QUÁ HẠN
  // ════════════════════════════════════════════════════════════════
  const columnsKiemDinh = [
    {
      title: 'Mã định danh',
      dataIndex: 'maDinhDanh',
      key: 'maDinhDanh',
      width: 145,
      render: (text) => <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{text}</Text>,
    },
    {
      title: 'Tên thiết bị y tế',
      key: 'tenThietBi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.tenThietBi}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 220 }}>{r.tenThietBi}</Text>
          </Tooltip>
          <div style={{ fontSize: '12px', color: '#8c8c8c' }}>Khoa: {r.tenKhoaPhong}</div>
          <div style={{ fontSize: '11px', color: '#595959' }}>Số GCN: {r.soGiayChungNhan || 'Chưa cấp tem'}</div>
        </div>
      ),
    },
    {
      title: 'Loại hình',
      key: 'loaiHinhText',
      width: 160,
      render: (_, r) => (
        <Tag color={r.loaiHinh === 1 ? 'purple' : 'blue'}>
          {r.loaiHinhText || 'Kiểm định an toàn'}
        </Tag>
      ),
    },
    {
      title: 'Đơn vị đo kiểm',
      dataIndex: 'donViKiemDinh',
      key: 'donViKiemDinh',
      width: 220,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t}>
          <Text ellipsis style={{ display: 'block', maxWidth: 200 }}>{t}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Hạn kiểm định',
      dataIndex: 'ngayHetHan',
      key: 'ngayHetHan',
      width: 130,
      render: (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '-'),
    },
    {
      title: 'Thời hạn còn lại',
      key: 'soNgayConLai',
      width: 165,
      render: (_, r) => {
        if (r.soNgayConLai < 0) {
          return (
            <Tag color="error" icon={<ExclamationCircleOutlined />} style={{ fontWeight: 'bold' }}>
              Quá hạn {Math.abs(r.soNgayConLai)} ngày
            </Tag>
          );
        }
        if (r.soNgayConLai <= 30) {
          return <Tag color="warning" icon={<ClockCircleOutlined />}>Còn {r.soNgayConLai} ngày</Tag>;
        }
        return <Tag color="success">Còn {r.soNgayConLai} ngày</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 165,
      fixed: 'right',
      align: 'center',
      render: () => (
        <Button
          type="link"
          size="small"
          icon={<ArrowRightOutlined />}
          onClick={() => navigate('/bao-tri')}
        >
          Đặt lịch kiểm định
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ─── Header Tiêu Đề và Nút Thao Tác ─── */}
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
            <AlertOutlined /> TRUNG TÂM CẢNH BÁO THIẾT BỊ HỎNG, QUÁ HẠN BẢO TRÌ và SẮP HẾT BẢO HÀNH
          </Title>
          <Text type="secondary">
            Hệ thống giám sát rủi ro kỹ thuật lâm sàng y tế, cảnh báo gián đoạn vận hành, quá hạn bảo dưỡng và theo dõi thời hạn hợp đồng bảo hành thiết bị.
          </Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={loadAlertData} loading={loading}>
            Làm mới
          </Button>
          <Button
            type="dashed"
            icon={<ThunderboltOutlined style={{ color: '#fa8c16' }} />}
            onClick={handleSeedAlertSamples}
            loading={seeding}
          >
            Nạp Mẫu Cảnh Báo 1-Click
          </Button>
          <Button
            style={{ backgroundColor: '#389e0d', color: '#fff', borderColor: '#389e0d' }}
            icon={<FileExcelOutlined />}
            onClick={handleExportExcel}
          >
            Xuất Báo Cáo Excel
          </Button>
          {(user?.role === 'Admin' || user?.role === 'KySuThietBi' || user?.role === 'KeToanTaiSan') && (
            <Button
              type="primary"
              icon={<MailOutlined />}
              onClick={() => {
                const defaultEmail = user?.email && !user.email.endsWith('@mediasset.vn') ? user.email : '';
                formEmailAlert.setFieldsValue({
                  recipientEmail: defaultEmail,
                  includeBaoHong: true,
                  includeBaoTri: true,
                  includeKiemDinh: true,
                  includeHopDong: true,
                });
                setIsEmailAlertOpen(true);
              }}
              style={{ backgroundColor: '#0284c7', borderColor: '#0284c7' }}
            >
              Gửi Cảnh Báo Email
            </Button>
          )}
          <Button
            type="primary"
            danger
            icon={<PlusOutlined />}
            onClick={() => setIsCreateBaoHongOpen(true)}
          >
            + Lập Phiếu Báo Hỏng
          </Button>
        </Space>
      </div>

      {/* ─── Banner Cảnh Báo Khẩn Cấp Nếu Có Sự Cố ─── */}
      {stats.baoHongKhanCap > 0 && (
        <Alert
          message={
            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>
              CÓ {stats.baoHongKhanCap} SỰ CỐ THIẾT BỊ KHẨN CẤP ĐANG GIÁN ĐOẠN ĐIỀU TRỊ CHỜ XỬ LÝ!
            </span>
          }
          description="Thiết bị y tế tại các buồng Cấp cứu, Hồi sức tích cực, Gây mê phẫu thuật gặp sự cố gián đoạn vận hành. Kỹ sư phân hệ trang thiết bị cần khẩn trương tiếp nhận và phối hợp hãng sửa chữa trong vòng 2 giờ."
          type="error"
          showIcon
          style={{ marginBottom: '20px', borderLeft: '6px solid #cf1322', boxShadow: '0 2px 8px rgba(207,19,34,0.15)' }}
        />
      )}

      {/* ─── 4 Thẻ KPI Cảnh Báo Trọng Tâm ─── */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        {/* Thẻ 1: Thiết bị hỏng */}
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            hoverable
            onClick={() => setActiveTab('1')}
            style={{
              background: 'linear-gradient(135deg, #fff1f0 0%, #ffffff 100%)',
              borderLeft: '5px solid #ff4d4f',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text strong style={{ color: '#cf1322' }}><AlertOutlined /> Thiết Bị Hỏng Chờ Sửa</Text>}
              value={danhSachHienThiBaoHong.length}
              valueStyle={{ color: '#cf1322', fontWeight: 'bold', fontSize: '28px' }}
              suffix="ca"
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#8c8c8c' }}>
              Gồm <Text strong style={{ color: '#cf1322' }}>{danhSachHienThiBaoHong.filter((x) => x.mucDoUuTien === 3 || x.mucDoUuTienText === 'Khẩn cấp').length} ca Khẩn cấp</Text>, {danhSachHienThiBaoHong.filter((x) => x.mucDoUuTien === 2 || x.mucDoUuTienText === 'Cao').length} ca Ưu tiên cao
            </div>
          </Card>
        </Col>

        {/* Thẻ 2: Quá hạn bảo trì */}
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            hoverable
            onClick={() => setActiveTab('2')}
            style={{
              background: 'linear-gradient(135deg, #fffbe6 0%, #ffffff 100%)',
              borderLeft: '5px solid #faad14',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text strong style={{ color: '#d48806' }}><ClockCircleOutlined /> Quá Hạn Bảo Trì Định Kỳ</Text>}
              value={danhSachBaoTriQuaHan.length}
              valueStyle={{ color: '#d48806', fontWeight: 'bold', fontSize: '28px' }}
              suffix="ca"
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#8c8c8c' }}>
              Trễ hạn nghiêm trọng: <Text strong style={{ color: '#cf1322' }}>{danhSachBaoTriQuaHan.filter((x) => x.soNgayQuaHan >= 14).length} ca (&gt; 14 ngày)</Text>
            </div>
          </Card>
        </Col>

        {/* Thẻ 3: Sắp hết hạn bảo hành */}
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            hoverable
            onClick={() => setActiveTab('3')}
            style={{
              background: 'linear-gradient(135deg, #fff7e6 0%, #ffffff 100%)',
              borderLeft: '5px solid #fa8c16',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text strong style={{ color: '#d46b08' }}><FileProtectOutlined /> Hạn Bảo Hành Đến Hạn</Text>}
              value={danhSachHienThiHopDong.length}
              valueStyle={{ color: '#d46b08', fontWeight: 'bold', fontSize: '28px' }}
              suffix="gói"
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#8c8c8c' }}>
              {danhSachHienThiHopDong.filter((x) => x.statusTag === 'expiring').length} gói sắp hết hạn (≤ 30 ngày), {danhSachHienThiHopDong.filter((x) => x.statusTag === 'expired').length} gói đã hết hạn
            </div>
          </Card>
        </Col>

        {/* Thẻ 4: Kiểm định và Hiệu chuẩn */}
        <Col xs={24} sm={12} lg={6}>
          <Card
            bordered={false}
            hoverable
            onClick={() => setActiveTab('4')}
            style={{
              background: 'linear-gradient(135deg, #e6f4ff 0%, #ffffff 100%)',
              borderLeft: '5px solid #1677ff',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              cursor: 'pointer',
            }}
          >
            <Statistic
              title={<Text strong style={{ color: '#0958d9' }}><SafetyCertificateOutlined /> Hạn Kiểm Định và Hiệu Chuẩn</Text>}
              value={danhSachHienThiKiemDinh.length}
              valueStyle={{ color: '#0958d9', fontWeight: 'bold', fontSize: '28px' }}
              suffix="thiết bị"
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#8c8c8c' }}>
              Theo Thông tư 39/2016/TT-BYT và QCVN Quốc gia
            </div>
          </Card>
        </Col>
      </Row>

      {/* ─── Thanh Lọc và Tìm Kiếm ─── */}
      <Card bordered={false} style={{ marginBottom: '16px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} sm={10} md={10}>
            <Input
              placeholder="Tìm theo Mã TB, Tên thiết bị, Khoa phòng, Hãng sản xuất..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} sm={7} md={7}>
            <Select
              placeholder="Lọc theo Khoa phòng"
              style={{ width: '100%' }}
              value={filterKhoaPhong}
              onChange={setFilterKhoaPhong}
              allowClear
            >
              {danhSachKhoaPhong.map((k) => (
                <Option key={k.id} value={k.tenKhoa}>
                  {k.tenKhoa}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={12} sm={7} md={7}>
            <Select
              placeholder="Lọc theo Mức độ ưu tiên"
              style={{ width: '100%' }}
              value={filterMucDo}
              onChange={setFilterMucDo}
              allowClear
            >
              <Option value={3}>🚨 Khẩn cấp</Option>
              <Option value={2}>⚠️ Ưu tiên cao</Option>
              <Option value={1}>ℹ️ Trung bình</Option>
              <Option value={0}>Thấp</Option>
            </Select>
          </Col>
        </Row>
      </Card>

      {/* ─── 4 Tabs Cảnh Báo Chi Tiết ─── */}
      <Card bordered={false} style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.08)', borderRadius: '8px' }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: '1',
              label: (
                <span>
                  <AlertOutlined style={{ color: '#ff4d4f' }} /> Thiết Bị Hỏng Chờ Sửa{' '}
                  <Badge count={danhSachHienThiBaoHong.length} overflowCount={99} style={{ backgroundColor: '#ff4d4f' }} />
                </span>
              ),
              children: (
                <div>
                  <Alert
                    message="Quy trình xử lý sự cố thiết bị hỏng:"
                    description="Các phiếu báo hỏng tại đây đang ở trạng thái chưa hoàn thành sửa chữa. Kỹ sư tiếp nhận phân công xử lý, ghi nhận thời gian ngừng hoạt động (downtime), thay thế linh kiện phụ tùng và thực hiện nghiệm thu an toàn trước khi bàn giao lại cho khoa lâm sàng."
                    type="warning"
                    showIcon
                    style={{ marginBottom: '16px' }}
                  />
                  <Table
                    dataSource={danhSachHienThiBaoHong}
                    columns={columnsBaoHong}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'Hiện không có thiết bị nào đang báo hỏng chưa xử lý.' }}
                  />
                </div>
              ),
            },
            {
              key: '2',
              label: (
                <span>
                  <ClockCircleOutlined style={{ color: '#faad14' }} /> Quá Hạn Bảo Trì Định Kỳ{' '}
                  <Badge count={danhSachBaoTriQuaHan.length} overflowCount={99} style={{ backgroundColor: '#faad14' }} />
                </span>
              ),
              children: (
                <div>
                  <Alert
                    message="Cảnh báo quá hạn bảo trì định kỳ thiết bị y tế:"
                    description="Các ca bảo dưỡng định kỳ có ngày dự kiến trước ngày hôm nay nhưng chưa được kỹ sư hoàn thành. Thiết bị quá hạn bảo dưỡng kéo dài có nguy cơ cao xảy ra lỗi đột xuất trong ca mổ hoặc điều trị."
                    type="info"
                    showIcon
                    style={{ marginBottom: '16px' }}
                  />
                  <Table
                    dataSource={danhSachHienThiBaoTri}
                    columns={columnsBaoTri}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'Tất cả các lịch bảo trì định kỳ đều đúng tiến độ.' }}
                  />
                </div>
              ),
            },
            {
              key: '3',
              label: (
                <span>
                  <FileProtectOutlined style={{ color: '#fa8c16' }} /> Hạn Hợp Đồng Bảo Hành{' '}
                  <Badge count={danhSachHienThiHopDong.length} overflowCount={99} style={{ backgroundColor: '#fa8c16' }} />
                </span>
              ),
              children: (
                <div>
                  <Alert
                    message="Quản lý thời hạn bảo hành và cam kết dịch vụ kỹ thuật:"
                    description="Danh sách hợp đồng bảo hành chính hãng và dịch vụ kỹ thuật sắp hết hạn trong vòng 30 ngày hoặc đã hết hạn. Bộ phận Vật tư - Trang thiết bị y tế cần kịp thời trình duyệt gia hạn hoặc liên hệ hotline nhà cung cấp để tránh gián đoạn hỗ trợ phụ tùng."
                    type="warning"
                    showIcon
                    style={{ marginBottom: '16px' }}
                  />
                  <Table
                    dataSource={danhSachHienThiHopDong}
                    columns={columnsHopDong}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'Không có hợp đồng bảo hành nào sắp hết hạn hoặc quá hạn.' }}
                  />
                </div>
              ),
            },
            {
              key: '4',
              label: (
                <span>
                  <SafetyCertificateOutlined style={{ color: '#1677ff' }} /> Hạn Kiểm Định và Hiệu Chuẩn{' '}
                  <Badge count={danhSachHienThiKiemDinh.length} overflowCount={99} style={{ backgroundColor: '#1677ff' }} />
                </span>
              ),
              children: (
                <div>
                  <Alert
                    message="Theo Thông tư 39/2016/TT-BYT và Nghị định 98/2021/NĐ-CP:"
                    description="Các trang thiết bị y tế loại B, C, D (máy X-quang, máy thở, máy sốc tim, dao mổ điện, monitor) bắt buộc phải kiểm định và hiệu chuẩn định kỳ. Thiết bị hết hạn kiểm định sẽ kích hoạt cơ chế khóa an toàn và không được phép sử dụng trên bệnh nhân."
                    type="error"
                    showIcon
                    style={{ marginBottom: '16px' }}
                  />
                  <Table
                    dataSource={danhSachHienThiKiemDinh}
                    columns={columnsKiemDinh}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 6 }}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'Tất cả các chứng nhận kiểm định và hiệu chuẩn đều còn hạn.' }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* ════════════════════════════════════════════════════════════════
          MODAL 1: CHI TIẾT SỰ CỐ BÁO HỎNG
      ════════════════════════════════════════════════════════════════ */}
      <Modal
        title={
          <span style={{ color: '#cf1322', fontSize: '16px' }}>
            <AlertOutlined /> Chi Tiết Sự Cố Báo Hỏng Thiết Bị Y Tế
          </span>
        }
        open={isDetailBaoHongOpen}
        onCancel={() => setIsDetailBaoHongOpen(false)}
        width={720}
        footer={[
          <Button key="close" onClick={() => setIsDetailBaoHongOpen(false)}>
            Đóng
          </Button>,
          <Button
            key="action"
            type="primary"
            danger
            icon={<ToolOutlined />}
            onClick={() => {
              setIsDetailBaoHongOpen(false);
              navigate('/bao-hong');
            }}
          >
            Mở Sổ Báo Hỏng và Sửa Chữa
          </Button>,
        ]}
      >
        {selectedBaoHong && (
          <Descriptions bordered column={2} size="small" style={{ marginTop: '12px' }}>
            <Descriptions.Item label="Số phiếu báo">{selectedBaoHong.soPhieu || 'Chưa cấp số'}</Descriptions.Item>
            <Descriptions.Item label="Mức độ ưu tiên">
              <Tag color={selectedBaoHong.mucDoUuTien === 3 ? 'error' : selectedBaoHong.mucDoUuTien === 2 ? 'warning' : 'blue'}>
                {selectedBaoHong.mucDoUuTienText}
              </Tag>
            </Descriptions.Item>

            <Descriptions.Item label="Mã định danh">{selectedBaoHong.maDinhDanh}</Descriptions.Item>
            <Descriptions.Item label="Tên thiết bị">{selectedBaoHong.tenThietBi}</Descriptions.Item>

            <Descriptions.Item label="Model / Serial">
              {selectedBaoHong.model || '-'} / {selectedBaoHong.soSerial || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Khoa phòng">{selectedBaoHong.tenKhoaPhong}</Descriptions.Item>

            <Descriptions.Item label="Thời gian ngừng (Downtime)">
              <Tag color="volcano">{selectedBaoHong.thoiGianNgungHoatDong || 0} giờ</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Đơn vị sửa chữa">{selectedBaoHong.donViSuaChua || 'Nội bộ'}</Descriptions.Item>

            <Descriptions.Item label="Linh kiện thay thế" span={2}>
              {selectedBaoHong.linhKienThayThe || 'Chưa ghi nhận'}
            </Descriptions.Item>

            <Descriptions.Item label="Hiện tượng hư hỏng" span={2}>
              <Text type="danger" strong>{selectedBaoHong.moTaLoi}</Text>
            </Descriptions.Item>

            <Descriptions.Item label="Chi phí dự toán">
              <Text strong style={{ color: '#0958d9' }}>{formatVND(selectedBaoHong.chiPhi)}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Người và Ngày báo">
              {selectedBaoHong.nguoiBao} ({dayjs(selectedBaoHong.ngayBao).format('DD/MM/YYYY HH:mm')})
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* ════════════════════════════════════════════════════════════════
          MODAL 2: CHI TIẾT HỢP ĐỒNG BẢO HÀNH
      ════════════════════════════════════════════════════════════════ */}
      <Modal
        title={
          <span style={{ color: '#fa8c16', fontSize: '16px' }}>
            <FileProtectOutlined /> Chi Tiết Hợp Đồng Bảo Hành và Dịch Vụ
          </span>
        }
        open={isDetailHopDongOpen}
        onCancel={() => setIsDetailHopDongOpen(false)}
        width={720}
        footer={[
          <Button key="close" onClick={() => setIsDetailHopDongOpen(false)}>
            Đóng
          </Button>,
          selectedHopDong?.sdtNCC && (
            <Button
              key="call"
              type="primary"
              icon={<PhoneOutlined />}
              href={`tel:${selectedHopDong.sdtNCC}`}
            >
              Gọi Hotline NCC ({selectedHopDong.sdtNCC})
            </Button>
          ),
          <Button
            key="navigate"
            type="default"
            icon={<ArrowRightOutlined />}
            onClick={() => {
              setIsDetailHopDongOpen(false);
              navigate('/hop-dong');
            }}
          >
            Quản Lý Hợp Đồng
          </Button>,
        ]}
      >
        {selectedHopDong && (
          <Descriptions bordered column={2} size="small" style={{ marginTop: '12px' }}>
            <Descriptions.Item label="Số hợp đồng">{selectedHopDong.soHopDong}</Descriptions.Item>
            <Descriptions.Item label="Loại hợp đồng">
              <Tag color="purple">{selectedHopDong.loaiHopDongText}</Tag>
            </Descriptions.Item>

            <Descriptions.Item label="Nhà cung cấp / Hãng" span={2}>
              <Text strong>{selectedHopDong.tenNhaCungCap}</Text>
            </Descriptions.Item>

            <Descriptions.Item label="Hotline hỗ trợ">
              <a href={`tel:${selectedHopDong.sdtNCC}`}><PhoneOutlined /> {selectedHopDong.sdtNCC || 'N/A'}</a>
            </Descriptions.Item>
            <Descriptions.Item label="Email liên hệ">
              <a href={`mailto:${selectedHopDong.emailNCC}`}><MailOutlined /> {selectedHopDong.emailNCC || 'N/A'}</a>
            </Descriptions.Item>

            <Descriptions.Item label="Thời hạn bảo hành" span={2}>
              {dayjs(selectedHopDong.ngayBatDau).format('DD/MM/YYYY')} ➔{' '}
              <Text strong style={{ color: '#cf1322' }}>
                {dayjs(selectedHopDong.ngayKetThuc).format('DD/MM/YYYY')}
              </Text>{' '}
              ({selectedHopDong.statusTag === 'expired' ? (
                <Tag color="error">Đã hết hạn {Math.abs(selectedHopDong.diffDays)} ngày</Tag>
              ) : (
                <Tag color="warning">Còn {selectedHopDong.diffDays} ngày</Tag>
              )})
            </Descriptions.Item>

            <Descriptions.Item label="Giá trị hợp đồng">
              <Text strong style={{ color: '#0958d9' }}>{formatVND(selectedHopDong.giaTriHopDong)}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Số lần bảo trì cam kết">
              {selectedHopDong.soLanBaoTri || 0} lần / năm
            </Descriptions.Item>

            <Descriptions.Item label="Thiết bị áp dụng" span={2}>
              {Array.isArray(selectedHopDong.thietBiLienQuan) && selectedHopDong.thietBiLienQuan.length > 0 ? (
                <Space wrap>
                  {selectedHopDong.thietBiLienQuan.map((tb, idx) => (
                    <Tag key={idx} color="cyan">{tb}</Tag>
                  ))}
                </Space>
              ) : (
                <Text type="secondary">Áp dụng toàn bộ hệ thống</Text>
              )}
            </Descriptions.Item>

            <Descriptions.Item label="Ghi chú điều khoản" span={2}>
              {selectedHopDong.ghiChu || selectedHopDong.moTa || 'Không có ghi chú thêm'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* ════════════════════════════════════════════════════════════════
          MODAL 3: LẬP PHIẾU BÁO HỎNG NHANH
      ════════════════════════════════════════════════════════════════ */}
      <Modal
        title={
          <span style={{ color: '#cf1322', fontSize: '16px' }}>
            <PlusOutlined /> Lập Phiếu Báo Hỏng và Yêu Cầu Sửa Chữa Sự Cố
          </span>
        }
        open={isCreateBaoHongOpen}
        onCancel={() => {
          setIsCreateBaoHongOpen(false);
          formBaoHong.resetFields();
        }}
        onOk={() => formBaoHong.submit()}
        okText="Tạo phiếu báo hỏng"
        okButtonProps={{ danger: true }}
        width={680}
      >
        <Form
          form={formBaoHong}
          layout="vertical"
          onFinish={handleCreateBaoHong}
          initialValues={{
            mucDoUuTien: 3,
            thoiGianNgungHoatDong: 4,
            nguoiBao: user?.hoTen || 'ĐD. Trưởng kíp trực',
          }}
          style={{ marginTop: '16px' }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="thietBiId"
                label="Thiết bị y tế gặp sự cố"
                rules={[{ required: true, message: 'Vui lòng chọn thiết bị' }]}
              >
                <Select
                  showSearch
                  placeholder="Chọn thiết bị..."
                  filterOption={(input, option) =>
                    (option?.children ?? '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {danhSachThietBi.map((tb) => {
                    const isLocked = tb.trangThai === 4 || tb.trangThai === 5 || tb.trangThai === 6 ||
                      tb.trangThai === 'ChoThuHoi' || tb.trangThai === 'ChoThanhLy' || tb.trangThai === 'DaThanhLy';
                    return (
                      <Option key={tb.id} value={tb.id} disabled={isLocked}>
                        {tb.maDinhDanh} - {tb.tenThietBi}{isLocked ? ' [ĐÃ THU HỒI / THANH LÝ - KHÓA]' : ''}
                      </Option>
                    );
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="soPhieu" label="Số phiếu báo hỏng (Tùy chọn)">
                <Input placeholder="Tự động phát sinh nếu để trống" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="mucDoUuTien"
                label="Mức độ khẩn cấp"
                rules={[{ required: true, message: 'Vui lòng chọn mức độ' }]}
              >
                <Select>
                  <Option value={3}>🚨 Khẩn cấp (Xử lý trong 2h)</Option>
                  <Option value={2}>⚠️ Ưu tiên cao (Trong ngày)</Option>
                  <Option value={1}>ℹ️ Trung bình (Trong 48h)</Option>
                  <Option value={0}>Thấp</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="thoiGianNgungHoatDong"
                label="Thời gian ngừng hoạt động (giờ)"
              >
                <InputNumber min={0} max={1000} style={{ width: '100%' }} placeholder="Số giờ gián đoạn" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="moTaLoi"
            label="Mô tả hiện tượng hỏng hóc và Triệu chứng kỹ thuật"
            rules={[{ required: true, message: 'Vui lòng mô tả sự cố hư hỏng' }]}
          >
            <TextArea
              rows={3}
              placeholder="VD: Máy báo lỗi cảm biến sensor flow (E-402), không thể duy trì áp lực dương PEEP cho bệnh nhân thở máy..."
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="donViSuaChua" label="Đơn vị sửa chữa dự kiến">
                <Input placeholder="Tên hãng hoặc Trung tâm kỹ thuật..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="chiPhi" label="Dự toán chi phí sửa chữa (VNĐ)">
                <InputNumber
                  min={0}
                  step={500000}
                  style={{ width: '100%' }}
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                  placeholder="0"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="linhKienThayThe" label="Linh kiện phụ tùng cần thay thế dự kiến">
            <Input placeholder="VD: 01 Cảm biến đo oxy, 01 Màng thở ra Solenoid..." />
          </Form.Item>

          <Form.Item name="nguoiBao" label="Người báo sự cố" rules={[{ required: true }]}>
            <Input placeholder="Họ tên cán bộ y tế phát hiện sự cố" />
          </Form.Item>
        </Form>
      </Modal>

      {/* ─── Modal Gửi Báo Cáo Cảnh Báo Qua Email ─── */}
      <Modal
        title={
          <Space>
            <MailOutlined style={{ color: '#0284c7' }} />
            <span>Gửi Cảnh Báo Thiết Bị Y Tế Qua Email</span>
          </Space>
        }
        open={isEmailAlertOpen}
        onCancel={() => setIsEmailAlertOpen(false)}
        okText="Gửi Email Ngay"
        cancelText="Đóng"
        confirmLoading={sendingEmail}
        onOk={async () => {
          try {
            const values = await formEmailAlert.validateFields();
            setSendingEmail(true);
            const res = await apiClient.post('/BaoTriKiemDinh/canh-bao/gui-email', {
              recipientEmail: values.recipientEmail?.trim() || null,
              includeBaoHong: values.includeBaoHong !== false,
              includeBaoTri: values.includeBaoTri !== false,
              includeKiemDinh: values.includeKiemDinh !== false,
              includeHopDong: values.includeHopDong !== false,
            });
            if (res.data?.success) {
              message.success(res.data.message || 'Đã gửi email cảnh báo thành công!');
              setIsEmailAlertOpen(false);
            }
          } catch (err) {
            if (err?.response?.data?.message) {
              message.error(err.response.data.message);
            }
          } finally {
            setSendingEmail(false);
          }
        }}
        destroyOnClose
      >
        <Alert
          type="info"
          showIcon
          message="Thông báo tự động qua Gmail SMTP"
          description="Ngoài thao tác gửi tổng hợp ngay tại đây, hệ thống cũng tự động gửi email khi phát sinh phiếu báo hỏng Khẩn cấp hoặc Cao và gửi tổng hợp định kỳ."
          style={{ marginBottom: 16, borderRadius: 8 }}
        />
        <Form form={formEmailAlert} layout="vertical">
          <Form.Item
            name="recipientEmail"
            label="Email / Gmail nhận cảnh báo (Để trống để gửi mặc định cho Quản trị viên và Kỹ sư)"
            rules={[
              {
                validator: (_, val) => {
                  if (!val || !val.trim()) return Promise.resolve();
                  const emails = val.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
                  const invalid = emails.some((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
                  return invalid ? Promise.reject(new Error('Định dạng Email không hợp lệ')) : Promise.resolve();
                },
              },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="Ví dụ: kieuducanhvts29@gmail.com" />
          </Form.Item>
          <Form.Item label="Nội dung cảnh báo đính kèm:" style={{ marginBottom: 0 }}>
            <Space direction="vertical">
              <Form.Item name="includeBaoHong" valuePropName="checked" noStyle>
                <Checkbox>Sự cố hỏng hóc đang chờ xử lý ({stats.baoHongChoXuLy})</Checkbox>
              </Form.Item>
              <Form.Item name="includeBaoTri" valuePropName="checked" noStyle>
                <Checkbox>Lịch bảo trì quá hạn hoặc sắp đến hạn ({stats.baoTriQuaHan})</Checkbox>
              </Form.Item>
              <Form.Item name="includeKiemDinh" valuePropName="checked" noStyle>
                <Checkbox>Hồ sơ kiểm định quá hạn hoặc sắp hết hạn ({stats.kiemDinhQuaHan + stats.kiemDinhSapHetHan})</Checkbox>
              </Form.Item>
              <Form.Item name="includeHopDong" valuePropName="checked" noStyle>
                <Checkbox>Hợp đồng bảo hành sắp hết hoặc đã hết hạn ({stats.hopDongSapHetHan + stats.hopDongDaHetHan})</Checkbox>
              </Form.Item>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
