import React, { useState, useEffect } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
import {
  Card,
  Row,
  Col,
  Input,
  Button,
  QRCode,
  Tag,
  Descriptions,
  Space,
  Typography,
  Select,
  message,
  Divider,
  Alert,
  Segmented,
  Tooltip,
} from 'antd';
import {
  QrcodeOutlined,
  SearchOutlined,
  PrinterOutlined,
  MedicineBoxOutlined,
  CheckCircleOutlined,
  ToolOutlined,
  StopOutlined,
  SafetyCertificateOutlined,
  AlertOutlined,
  CameraOutlined,
  LinkOutlined,
  FileTextOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useSearchParams, useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { printHtmlElement } from '../utils/pdfExport';
import QRScannerModal from '../components/QRScannerModal';

const { Title, Text, Paragraph } = Typography;

/**
 * Trang Định Danh và Tra Cứu Mã QR Thiết Bị Y Tế (TraCuuQR)
 * Khi quét mã bằng Camera điện thoại hoặc máy quét mã vạch:
 * Hiển thị Hộ chiếu số (Digital Asset Passport) đầy đủ, gọn gàng, rõ nghĩa tiếng Việt.
 */
const TraCuuQR = () => {
  const [loading, setLoading] = useState(false);
  const [danhSachThietBi, setDanhSachThietBi] = useState([]);
  const [selectedThietBiId, setSelectedThietBiId] = useState(null);
  const [selectedThietBi, setSelectedThietBi] = useState(null);
  const [searchCode, setSearchCode] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [qrFormat, setQrFormat] = useState('url'); // 'url' hoặc 'text'

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Tải thiết bị mặc định hoặc theo tham số ?code=... phía máy chủ
  useEffect(() => {
    const loadInitialThietBi = async () => {
      setLoading(true);
      try {
        const codeFromUrl = searchParams.get('code') || searchParams.get('id');
        if (codeFromUrl) {
          const kw = codeFromUrl.trim();
          const res = await apiClient.get('/ThietBi', { params: { keyword: kw, pageSize: 10 } });
          const list = res.data?.success ? (res.data.data.items || []) : [];
          const lowerKw = kw.toLowerCase();
          const found = list.find(
            (x) =>
              (x.maDinhDanh && x.maDinhDanh.toLowerCase() === lowerKw) ||
              (x.soSerial && x.soSerial.toLowerCase() === lowerKw) ||
              x.id === codeFromUrl
          ) || list[0];
          if (found) {
            setSelectedThietBiId(found.id);
            setSelectedThietBi(found);
            setSearchCode(found.maDinhDanh);
            return;
          }
        }

        const resFirst = await apiClient.get('/ThietBi', { params: { pageSize: 1 } });
        const firstList = resFirst.data?.success ? (resFirst.data.data.items || []) : [];
        if (firstList.length > 0) {
          setSelectedThietBiId(firstList[0].id);
          setSelectedThietBi(firstList[0]);
        }
      } catch (err) {
        console.error('Lỗi khi tải thiết bị:', err);
      } finally {
        setLoading(false);
      }
    };
    loadInitialThietBi();
  }, [searchParams]);

  // Chọn thiết bị từ dropdown tìm kiếm máy chủ
  const handleSelectThietBi = async (id, deviceObj = null) => {
    setSelectedThietBiId(id);
    if (!id) {
      setSelectedThietBi(null);
      return;
    }
    if (deviceObj) {
      setSelectedThietBi(deviceObj);
      return;
    }
    try {
      const res = await apiClient.get(`/ThietBi/${id}`);
      if (res.data?.success) setSelectedThietBi(res.data.data);
    } catch {
      setSelectedThietBi(null);
    }
  };

  // Tra cứu theo mã nhập tay (tìm kiếm phía máy chủ)
  const handleSearchByCode = async () => {
    if (!searchCode.trim()) {
      message.warning('Vui lòng nhập mã định danh hoặc số serial thiết bị.');
      return;
    }
    try {
      const res = await apiClient.get('/ThietBi', { params: { keyword: searchCode.trim(), pageSize: 10 } });
      const list = res.data?.success ? (res.data.data.items || []) : [];
      const kw = searchCode.trim().toLowerCase();
      const found = list.find(
        (x) =>
          (x.maDinhDanh && x.maDinhDanh.toLowerCase() === kw) ||
          (x.soSerial && x.soSerial.toLowerCase() === kw) ||
          (x.tenThietBi && x.tenThietBi.toLowerCase().includes(kw))
      ) || list[0];

      if (found) {
        setSelectedThietBiId(found.id);
        setSelectedThietBi(found);
        message.success(`Đã tìm thấy thiết bị: ${found.tenThietBi}`);
      } else {
        message.error(`Không tìm thấy thiết bị nào khớp với mã "${searchCode}".`);
      }
    } catch {
      message.error('Lỗi khi tra cứu thiết bị từ máy chủ.');
    }
  };

  // Nhận kết quả từ Camera Scanner (tìm kiếm phía máy chủ)
  const handleScanSuccess = async (scannedCode) => {
    setIsScannerOpen(false);
    setSearchCode(scannedCode);
    try {
      const res = await apiClient.get('/ThietBi', { params: { keyword: scannedCode.trim(), pageSize: 10 } });
      const list = res.data?.success ? (res.data.data.items || []) : [];
      const kw = scannedCode.trim().toLowerCase();
      const found = list.find(
        (x) =>
          (x.maDinhDanh && x.maDinhDanh.toLowerCase() === kw) ||
          (x.soSerial && x.soSerial.toLowerCase() === kw) ||
          x.id === scannedCode
      ) || list[0];

      if (found) {
        setSelectedThietBiId(found.id);
        setSelectedThietBi(found);
        message.success(`Đã nhận diện thiết bị: ${found.tenThietBi}`);
      } else {
        message.warning(`Đã quét mã "${scannedCode}", nhưng chưa có trong cơ sở dữ liệu.`);
      }
    } catch {
      message.error('Lỗi khi tra cứu thiết bị từ mã QR.');
    }
  };

  // In tem nhãn
  const handlePrint = () => {
    printHtmlElement('print-area', {
      title: `TemNhan_${selectedThietBi?.maDinhDanh || 'TTBYT'}`,
      landscape: false,
    });
  };

  // Nội dung mã hóa trong QR Code (Đảm bảo RÕ NGHĨA tiếng Việt, không con số bí ẩn)
  const getQRValue = (tb) => {
    if (!tb) return '';
    if (qrFormat === 'url') {
      // Dạng Link Web: Quét bằng điện thoại sẽ mở trực tiếp trang Hộ chiếu số
      return `${window.location.origin}/tra-cuu-qr?code=${encodeURIComponent(tb.maDinhDanh || '')}`;
    }

    // Dạng Văn bản Tiếng Việt rõ nghĩa (Quét bằng máy quét mã vạch hoặc camera offline)
    const tinhTrang = tb.duDieuKienSuDung === false
      ? `CẤM SỬ DỤNG (${tb.lyDoCanhBaoAnToan || 'Đang bảo trì/KĐ'})`
      : 'ĐỦ ĐIỀU KIỆN VẬN HÀNH';
    const hanKD = tb.ngayHetHanKiemDinh
      ? new Date(tb.ngayHetHanKiemDinh).toLocaleDateString('vi-VN')
      : 'Theo định kỳ';

    return (
      `BỆNH VIỆN ĐA KHOA MEDIASSET\n` +
      `Thiết bị: ${tb.tenThietBi}\n` +
      `Mã định danh: ${tb.maDinhDanh}\n` +
      `Model: ${tb.model || 'N/A'} | SN: ${tb.soSerial || 'N/A'}\n` +
      `Khoa phòng: ${tb.tenKhoaPhong || 'Kho tổng'}\n` +
      `Phân loại rủi ro: ${tb.mucDoRuiRoText || 'Loại B'}\n` +
      `Trạng thái an toàn: ${tinhTrang}\n` +
      `Hạn kiểm định: ${hanKD}\n` +
      `Hotline kỹ thuật: 024.3825.1100`
    );
  };

  // Trạng thái màu sắc
  const getStatusTag = (trangThai) => {
    switch (trangThai) {
      case 'Sẵn sàng sử dụng':
      case 0:
        return <Tag color="success">Sẵn sàng sử dụng</Tag>;
      case 'Đang sử dụng':
      case 1:
        return <Tag color="processing">Đang sử dụng</Tag>;
      case 'Đang bảo trì':
      case 2:
        return <Tag color="warning">Đang bảo trì kỹ thuật</Tag>;
      case 'Đang sửa chữa':
      case 3:
        return <Tag color="error">Đang sửa chữa sự cố</Tag>;
      case 'Chờ thu hồi':
      case 'ChoThuHoi':
      case 4:
        return <Tag color="magenta">Chờ thu hồi</Tag>;
      case 'Chờ thanh lý':
      case 'ChoThanhLy':
      case 5:
        return <Tag color="purple">Chờ thanh lý</Tag>;
      case 'Đã thanh lý':
      case 'DaThanhLy':
      case 6:
        return <Tag color="default">Đã thanh lý</Tag>;
      default:
        return <Tag color="default">{trangThai || 'Không xác định'}</Tag>;
    }
  };

  // Phân loại mức độ rủi ro theo Nghị định 98/2021/NĐ-CP
  const getRiskTag = (risk) => {
    switch (risk) {
      case 0:
      case 'LoaiA':
        return <Tag color="success">Loại A (Rủi ro thấp)</Tag>;
      case 1:
      case 'LoaiB':
        return <Tag color="blue">Loại B (Rủi ro TB thấp)</Tag>;
      case 2:
      case 'LoaiC':
        return <Tag color="orange">Loại C (Rủi ro TB cao)</Tag>;
      case 3:
      case 'LoaiD':
        return <Tag color="error">Loại D (Rủi ro cao - Bắt buộc KĐ nghiêm ngặt)</Tag>;
      default:
        return <Tag color="blue">Loại B</Tag>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* CSS dành riêng cho chế độ In Ấn (Print Media) */}
      <style>{`
        @media print {
          @page {
            margin: 0 !important;
          }
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 10px;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Header trang */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <QrcodeOutlined /> Định Danh và Tra Cứu Mã QR Thiết Bị Y Tế
          </Title>
          <Text type="secondary">
            Quét mã vạch / QR để hiển thị Hộ chiếu số (Digital Asset Passport) rõ ràng, đầy đủ thông số kỹ thuật và cảnh báo an toàn.
          </Text>
        </div>
        <Space>
          <Button
            type="primary"
            icon={<CameraOutlined />}
            onClick={() => setIsScannerOpen(true)}
            style={{ backgroundColor: '#10b981', borderColor: '#10b981' }}
          >
            Quét Mã Bằng Camera
          </Button>
          <Button
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrint}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In Tem Nhãn Thiết Bị
          </Button>
        </Space>
      </div>

      <Row gutter={[20, 20]} className="no-print">
        {/* Cột trái: Bộ lọc và Tra cứu */}
        <Col xs={24} md={10} lg={8}>
          <Card
            title={
              <Space>
                <SearchOutlined style={{ color: '#0f4c81' }} />
                <span>Tra cứu thiết bị</span>
              </Space>
            }
            bordered={false}
            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div>
                <Text strong style={{ display: 'block', marginBottom: '6px' }}>
                  Tra cứu bằng mã định danh / Serial:
                </Text>
                <Input.Search
                  placeholder="Nhập mã vd: TB-2026-001..."
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  onSearch={handleSearchByCode}
                  enterButton={<SearchOutlined />}
                  allowClear
                />
              </div>

              <Button
                block
                icon={<CameraOutlined />}
                onClick={() => setIsScannerOpen(true)}
                style={{ borderColor: '#10b981', color: '#10b981' }}
              >
                Mở Camera Quét Trực Tiếp
              </Button>

              <Divider style={{ margin: '12px 0' }}>hoặc chọn từ danh mục</Divider>

              <div>
                <Text strong style={{ display: 'block', marginBottom: '6px' }}>
                  Chọn thiết bị trong viện:
                </Text>
                <ThietBiRemoteSelect
                  style={{ width: '100%' }}
                  placeholder="Tìm và chọn thiết bị y tế..."
                  value={selectedThietBiId}
                  onChange={(id, opt) => handleSelectThietBi(id, opt?.device)}
                  formatLabel={(t) => `${t.maDinhDanh} - ${t.tenThietBi} (${t.tenKhoaPhong || 'Kho tổng'})`}
                />
              </div>

              <Divider style={{ margin: '12px 0' }}>Định dạng mã QR</Divider>

              <div>
                <Text style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
                  Định dạng dữ liệu khi quét:
                </Text>
                <Segmented
                  block
                  value={qrFormat}
                  onChange={(v) => setQrFormat(v)}
                  options={[
                    {
                      label: (
                        <Space size={4}>
                          <LinkOutlined />
                          <span>Link Web</span>
                        </Space>
                      ),
                      value: 'url',
                    },
                    {
                      label: (
                        <Space size={4}>
                          <FileTextOutlined />
                          <span>Văn bản rõ nghĩa</span>
                        </Space>
                      ),
                      value: 'text',
                    },
                  ]}
                />
                <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                  {qrFormat === 'url'
                    ? 'Quét bằng Camera điện thoại sẽ mở trực tiếp trang Web chi tiết của máy.'
                    : 'Quét bằng Camera/Máy quét vạch sẽ hiện ngay văn bản tiếng Việt rõ ràng, không có mã bí ẩn.'}
                </Text>
              </div>
            </Space>
          </Card>
        </Col>

        {/* Cột phải: Hồ sơ Kỹ thuật số (Digital Asset Passport) */}
        <Col xs={24} md={14} lg={16}>
          {selectedThietBi ? (
            <Card
              title={
                <Space>
                  <MedicineBoxOutlined style={{ color: '#0f4c81' }} />
                  <span>Hồ Sơ Kỹ Thuật Số (Digital Asset Passport)</span>
                </Space>
              }
              bordered={false}
              style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
            >
              {/* Banner Cảnh báo An toàn Lâm sàng */}
              {selectedThietBi.duDieuKienSuDung === false ? (
                <Alert
                  message="CẢNH BÁO AN TOÀN: THIẾT BỊ KHÔNG ĐỦ ĐIỀU KIỆN SỬ DỤNG TRÊN BỆNH NHÂN!"
                  description={
                    <div>
                      <div><strong>Lý do chi tiết:</strong> {selectedThietBi.lyDoCanhBaoAnToan || 'Thiết bị đang bảo dưỡng, sửa chữa sự cố hoặc đã quá hạn kiểm định.'}</div>
                      <div style={{ marginTop: '4px', fontSize: '12px', color: '#cf1322' }}>
                        ⛔ Theo quy định của Bộ Y Tế và Nghị định 98/2021/NĐ-CP: Nghiêm cấm đưa thiết bị vào quy trình điều trị cho đến khi hoàn thành nghiệm thu kỹ thuật.
                      </div>
                    </div>
                  }
                  type="error"
                  showIcon
                  icon={<StopOutlined style={{ fontSize: '24px' }} />}
                  style={{ marginBottom: '20px', border: '1.5px solid #ff7875' }}
                />
              ) : (
                <Alert
                  message="ĐỦ ĐIỀU KIỆN VẬN HÀNH TRÊN BỆNH NHÂN"
                  description="Thiết bị đạt chuẩn kỹ thuật y tế, hồ sơ kiểm định an toàn hợp lệ, sẵn sàng phục vụ điều trị."
                  type="success"
                  showIcon
                  icon={<SafetyCertificateOutlined style={{ fontSize: '24px' }} />}
                  style={{ marginBottom: '20px' }}
                />
              )}

              <Row gutter={[24, 24]} align="middle">
                {/* Khung Mã QR */}
                <Col xs={24} sm={8} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      padding: '16px',
                      background: '#fff',
                      borderRadius: '12px',
                      border: '1px solid #e8e8e8',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      display: 'inline-block',
                    }}
                  >
                    <QRCode
                      value={getQRValue(selectedThietBi)}
                      size={160}
                      bordered={false}
                      color="#0f4c81"
                    />
                    <div style={{ marginTop: '8px' }}>
                      <Text strong style={{ fontSize: '13px', color: '#0f4c81' }}>
                        {selectedThietBi.maDinhDanh}
                      </Text>
                      <div style={{ fontSize: '11px', color: '#8c8c8c' }}>
                        {qrFormat === 'url' ? 'Quét để mở Web di động' : 'Quét để đọc thông tin'}
                      </div>
                    </div>
                  </div>
                </Col>

                {/* Thông tin chi tiết rõ ràng từng mục */}
                <Col xs={24} sm={16}>
                  <Descriptions column={{ xs: 1, md: 2 }} bordered size="small">
                    <Descriptions.Item label="Tên thiết bị y tế" span={2}>
                      <Text strong style={{ fontSize: '15px', color: '#0f4c81' }}>
                        {selectedThietBi.tenThietBi}
                      </Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Mã định danh">
                      <Tag color="blue" style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                        {selectedThietBi.maDinhDanh}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="Số Serial">
                      <Text code>{selectedThietBi.soSerial || 'Chưa cập nhật'}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Model">
                      {selectedThietBi.model || 'Tiêu chuẩn'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Hãng / Nước SX">
                      {selectedThietBi.hangSanXuat || 'Đang cập nhật'} ({selectedThietBi.nuocSanXuat || 'N/A'})
                    </Descriptions.Item>
                    <Descriptions.Item label="Khoa phòng quản lý">
                      <Text strong>{selectedThietBi.tenKhoaPhong || 'Kho tổng'}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Trạng thái kỹ thuật">
                      {getStatusTag(selectedThietBi.trangThaiText || selectedThietBi.trangThai)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Phân loại rủi ro (NĐ 98)" span={2}>
                      {getRiskTag(selectedThietBi.mucDoRuiRo)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Hạn kiểm định an toàn" span={2}>
                      {selectedThietBi.ngayHetHanKiemDinh ? (
                        <Space>
                          <ClockCircleOutlined style={{ color: selectedThietBi.kiemDinhQuaHan ? '#ff4d4f' : '#52c41a' }} />
                          <Text style={{ fontWeight: 600, color: selectedThietBi.kiemDinhQuaHan ? '#ff4d4f' : '#52c41a' }}>
                            {new Date(selectedThietBi.ngayHetHanKiemDinh).toLocaleDateString('vi-VN')}
                          </Text>
                          {selectedThietBi.kiemDinhQuaHan ? (
                            <Tag color="error">Đã quá hạn</Tag>
                          ) : (
                            <Tag color="success">Còn hạn an toàn</Tag>
                          )}
                        </Space>
                      ) : (
                        <Text type="secondary">Theo chu kỳ hàng năm</Text>
                      )}
                    </Descriptions.Item>
                    <Descriptions.Item label="Năm sản xuất">
                      {selectedThietBi.namSanXuat || '2024'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Nguyên giá tài sản">
                      {selectedThietBi.nguyenGia
                        ? `${Number(selectedThietBi.nguyenGia).toLocaleString('vi-VN')} VNĐ`
                        : 'Chưa có thông tin'}
                    </Descriptions.Item>
                  </Descriptions>

                  {/* Nút thao tác nhanh xử lý tại giường bệnh */}
                  <div style={{ marginTop: '16px' }}>
                    <Space wrap>
                      <Button
                        danger
                        icon={<AlertOutlined />}
                        onClick={() => navigate('/bao-hong')}
                      >
                        Báo Hỏng Sự Cố
                      </Button>
                      <Button
                        icon={<ToolOutlined />}
                        onClick={() => navigate('/bao-tri')}
                      >
                        Xem Lịch Kỹ Thuật
                      </Button>
                    </Space>
                  </div>
                </Col>
              </Row>
            </Card>
          ) : (
            <Card>Không có dữ liệu thiết bị.</Card>
          )}
        </Col>
      </Row>

      {/* KHU VỰC IN TEM NHÃN (HIỂN THỊ TRÊN MÀN HÌNH VÀ KHI BẤM IN) */}
      <div id="print-area" style={{ marginTop: '8px' }}>
        <Divider orientation="left" className="no-print">
          <Text strong style={{ color: '#0f4c81' }}>
            <PrinterOutlined /> Mẫu Tem Nhãn Dán Thiết Bị Y Tế Chuẩn (Khổ Tiêu Chuẩn 80mm x 50mm)
          </Text>
        </Divider>

        {selectedThietBi && (
          <div
            style={{
              maxWidth: '420px',
              width: '100%',
              border: '2px solid #0f4c81',
              borderRadius: '8px',
              padding: '14px',
              background: '#ffffff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              margin: '0 auto',
            }}
          >
            {/* Header Tem Nhãn */}
            <div
              style={{
                borderBottom: '2px solid #0f4c81',
                paddingBottom: '8px',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#0f4c81', textTransform: 'uppercase' }}>
                  BỆNH VIỆN ĐA KHOA MEDIASSET
                </div>
                <div style={{ fontSize: '9px', color: '#595959' }}>PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ</div>
              </div>
              <Tag
                color={selectedThietBi.duDieuKienSuDung === false ? "error" : "geekblue"}
                style={{ fontSize: '10px', margin: 0, fontWeight: 'bold' }}
              >
                {selectedThietBi.duDieuKienSuDung === false ? "TẠM KHÓA AN TOÀN" : "TEM TÀI SẢN"}
              </Tag>
            </div>

            {/* Nội dung tem */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <QRCode
                value={getQRValue(selectedThietBi)}
                size={95}
                bordered={true}
                color="#001529"
              />
              <div style={{ flex: 1, fontSize: '11px', lineHeight: '1.4' }}>
                <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#0f4c81', marginBottom: '4px' }}>
                  {selectedThietBi.tenThietBi}
                </div>
                <div>
                  <strong>Mã định danh:</strong> {selectedThietBi.maDinhDanh}
                </div>
                <div>
                  <strong>Phân loại rủi ro:</strong>{' '}
                  <span style={{ fontWeight: 'bold', color: selectedThietBi.mucDoRuiRo === 3 ? '#cf1322' : selectedThietBi.mucDoRuiRo === 2 ? '#d46b08' : '#0958d9' }}>
                    {selectedThietBi.mucDoRuiRoText || (selectedThietBi.mucDoRuiRo === 3 ? 'Loại D (Rủi ro cao)' : selectedThietBi.mucDoRuiRo === 2 ? 'Loại C (Rủi ro TB cao)' : selectedThietBi.mucDoRuiRo === 0 ? 'Loại A' : 'Loại B')}
                  </span>
                </div>
                <div>
                  <strong>Model/SN:</strong> {selectedThietBi.model || 'N/A'} - {selectedThietBi.soSerial || 'N/A'}
                </div>
                <div>
                  <strong>Khoa phòng:</strong> {selectedThietBi.tenKhoaPhong || 'Khoa Cấp cứu'}
                </div>
                <div>
                  <strong>Hạn kiểm định:</strong>{' '}
                  {selectedThietBi.ngayHetHanKiemDinh ? new Date(selectedThietBi.ngayHetHanKiemDinh).toLocaleDateString('vi-VN') : 'Định kỳ hàng năm'}
                </div>
                <div style={{ marginTop: '4px', fontSize: '9px', color: '#8c8c8c' }}>
                  Hotline hỗ trợ kỹ thuật: 024.3825.1100
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Quét Mã Bằng Camera */}
      <QRScannerModal
        open={isScannerOpen}
        onCancel={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />
    </div>
  );
};

export default TraCuuQR;
