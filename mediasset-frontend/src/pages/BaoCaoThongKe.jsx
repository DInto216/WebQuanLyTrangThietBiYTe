import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Button,
  Tag,
  Space,
  Typography,
  Statistic,
  Divider,
  Progress,
  Select,
  Tooltip,
  message,
} from 'antd';
import {
  FileTextOutlined,
  DownloadOutlined,
  PrinterOutlined,
  BarChartOutlined,
  PieChartOutlined,
  CheckCircleOutlined,
  AlertOutlined,
  MedicineBoxOutlined,
  ReloadOutlined,
  FilterOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

/**
 * Trang Báo Cáo Kiểm Kê và Thống Kê Trang Thiết Bị Y Tế (BaoCaoThongKe)
 * Hỗ trợ xuất biên bản kiểm kê và phân loại rủi ro kỹ thuật chuẩn Bộ Y tế.
 */
const BaoCaoThongKe = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [thietBiList, setThietBiList] = useState([]);
  const [khoaList, setKhoaList] = useState([]);
  const [thongKeData, setThongKeData] = useState({
    tongSoThietBi: 0,
    sanSangSuDung: 0,
    dangSuDung: 0,
    dangBaoTri: 0,
    dangSuaChua: 0,
    choThanhLy: 0,
    soLuongLoaiA: 0,
    soLuongLoaiB: 0,
    soLuongLoaiC: 0,
    soLuongLoaiD: 0,
  });

  // Bộ lọc nâng cao cho Báo cáo
  const [filterDept, setFilterDept] = useState(undefined);
  const [filterRisk, setFilterRisk] = useState(undefined);
  const [filterStatus, setFilterStatus] = useState(undefined);
  const [filterSafety, setFilterSafety] = useState(undefined);

  // Danh sách đã lọc theo tiêu chí người dùng
  const filteredList = useMemo(() => {
    return thietBiList.filter((item) => {
      if (filterDept && item.khoaPhongId !== filterDept) return false;
      if (filterRisk !== undefined && item.mucDoRuiRo !== filterRisk) return false;
      if (filterStatus !== undefined && item.trangThai !== filterStatus) return false;
      if (filterSafety === 'safe' && item.duDieuKienSuDung === false) return false;
      if (filterSafety === 'unsafe' && item.duDieuKienSuDung !== false) return false;
      return true;
    });
  }, [thietBiList, filterDept, filterRisk, filterStatus, filterSafety]);

  // Tải dữ liệu báo cáo
  const loadReportData = async () => {
    setLoading(true);
    try {
      const [resTb, resKhoa, resStat] = await Promise.all([
        apiClient.get('/ThietBi?pageSize=200'),
        apiClient.get('/KhoaPhong'),
        apiClient.get('/ThietBi/thong-ke'),
      ]);

      if (resTb.data?.success) {
        setThietBiList(resTb.data.data.items || []);
      }
      if (resKhoa.data?.success) {
        setKhoaList(resKhoa.data.data || []);
      }
      if (resStat.data?.success) {
        setThongKeData(resStat.data.data || {});
      }
    } catch (err) {
      console.error('Lỗi khi tải báo cáo:', err);
      message.error('Không thể đồng bộ dữ liệu báo cáo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, []);

  // Xuất file Excel (.xlsx) chuẩn nghiệp vụ y tế với Auto Column Width và Tiêu đề
  const handleExportExcel = () => {
    if (filteredList.length === 0) {
      message.warning('Không có dữ liệu phù hợp bộ lọc để xuất báo cáo.');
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
      'Ngày Mua Sắm',
      'Ngày Lắp Đặt',
      'Trạng Thái Hoạt Động',
      'Điều Kiện Vận Hành và An Toàn Bệnh Nhân',
    ];

    const data = filteredList.map((item, idx) => [
      idx + 1,
      item.maDinhDanh || '',
      item.tenThietBi || '',
      item.mucDoRuiRoText ||
        (item.mucDoRuiRo === 3
          ? 'Loại D (Rủi ro cao)'
          : item.mucDoRuiRo === 2
          ? 'Loại C (Rủi ro TB cao)'
          : item.mucDoRuiRo === 1
          ? 'Loại B (Rủi ro TB thấp)'
          : 'Loại A (Rủi ro thấp)'),
      item.model || '',
      item.soSerial || '',
      item.hangSanXuat || '',
      item.tenKhoaPhong || '',
      item.ngayMua ? dayjs(item.ngayMua).format('DD/MM/YYYY') : '',
      item.ngayLapDat ? dayjs(item.ngayLapDat).format('DD/MM/YYYY') : '',
      item.trangThaiText || 'Sẵn sàng sử dụng',
      item.duDieuKienSuDung === false
        ? `CẤM SỬ DỤNG (${item.lyDoCanhBaoAnToan || 'Không đạt an toàn'})`
        : 'ĐỦ ĐIỀU KIỆN SỬ DỤNG TRÊN BỆNH NHÂN',
    ]);

    const columnWidths = [6, 18, 38, 26, 20, 22, 25, 28, 15, 15, 22, 45];

    const summaryRows = [
      [`Tổng số thiết bị trong báo cáo: ${filteredList.length} thiết bị`],
      [`Số thiết bị đủ điều kiện an toàn: ${filteredList.filter((i) => i.duDieuKienSuDung !== false).length} thiết bị`],
      [
        `Số thiết bị cấm sử dụng (Sự cố / Quá hạn KĐ): ${
          filteredList.filter((i) => i.duDieuKienSuDung === false).length
        } thiết bị`,
      ],
    ];

    exportStyledExcel({
      fileName: 'Bien_Ban_Kiem_Ke_TTBYT_2026',
      sheetName: 'Kiểm Kê TTBYT',
      title: 'BIÊN BẢN KIỂM KÊ TỔNG HỢP TRANG THIẾT BỊ Y TẾ NĂM 2026',
      subTitle: 'BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ TTBYT',
      author: user?.hoTen || 'Kiều Đức Anh',
      headers,
      data,
      columnWidths,
      summaryRows,
      signatures: true,
    });

    message.success(`Đã xuất báo cáo Excel thành công cho ${filteredList.length} thiết bị!`);
  };

  // Xuất trực tiếp file PDF (.pdf) tải về máy tính
  const handleExportPdf = async () => {
    if (filteredList.length === 0) {
      message.warning('Không có dữ liệu thiết bị để xuất PDF.');
      return;
    }
    setExportingPdf(true);
    message.loading({ content: 'Đang khởi tạo file PDF chuẩn khổ ngang A4...', key: 'exportPdf' });
    try {
      await exportElementToPdf('report-print-area', 'BienBan_KiemKe_TrangThietBiYTe_2026', { landscape: true });
      message.success({ content: `Đã xuất và tải về file PDF (${filteredList.length} thiết bị) thành công!`, key: 'exportPdf' });
    } catch (err) {
      console.error(err);
      message.error({ content: 'Lỗi khi tạo file PDF. Bạn có thể dùng nút In Báo Cáo.', key: 'exportPdf' });
    } finally {
      setExportingPdf(false);
    }
  };

  // In / Xuất PDF chuẩn khổ ngang A4 không bị khuất nội dung
  const handlePrint = () => {
    printHtmlElement('report-print-area', {
      title: 'BIÊN BẢN KIỂM KÊ TỔNG HỢP TRANG THIẾT BỊ Y TẾ NĂM 2026',
      landscape: true,
    });
  };

  // Tính tổng nguyên giá
  const tongNguyenGia = thietBiList.reduce((sum, item) => sum + (Number(item.nguyenGia) || 0), 0);

  const columns = [
    { title: 'STT', width: 55, align: 'center', render: (_, __, i) => i + 1 },
    {
      title: 'Mã định danh',
      dataIndex: 'maDinhDanh',
      key: 'maDinhDanh',
      width: 140,
      render: (t) => (
        <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>
          {t}
        </Text>
      ),
    },
    {
      title: 'Tên thiết bị y tế',
      dataIndex: 'tenThietBi',
      key: 'tenThietBi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t}>
          <Text strong ellipsis style={{ display: 'block', maxWidth: 220 }}>{t}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Phân loại rủi ro (NĐ 98)',
      dataIndex: 'mucDoRuiRo',
      key: 'mucDoRuiRo',
      width: 145,
      render: (risk, r) => {
        const text =
          r.mucDoRuiRoText || (risk === 3 ? 'Loại D' : risk === 2 ? 'Loại C' : risk === 1 ? 'Loại B' : 'Loại A');
        const color = risk === 3 ? 'error' : risk === 2 ? 'warning' : risk === 1 ? 'blue' : 'success';
        return <Tag color={color}>{text}</Tag>;
      },
    },
    {
      title: 'Model / Serial',
      key: 'model',
      width: 175,
      ellipsis: { showTitle: false },
      render: (_, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={r.model || 'N/A'}>
            <Text ellipsis style={{ display: 'block', maxWidth: 155 }}>{r.model || 'N/A'}</Text>
          </Tooltip>
          <Tooltip title={`SN: ${r.soSerial || 'N/A'}`}>
            <Text type="secondary" ellipsis style={{ fontSize: '11.5px', fontFamily: 'monospace', display: 'block', maxWidth: 155 }}>
              SN: {r.soSerial || 'N/A'}
            </Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Hãng sản xuất',
      dataIndex: 'hangSanXuat',
      key: 'hangSanXuat',
      width: 155,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t || '-'}>
          <Text ellipsis style={{ display: 'block', maxWidth: 135 }}>{t || '-'}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Khoa/Phòng quản lý',
      dataIndex: 'tenKhoaPhong',
      key: 'tenKhoaPhong',
      width: 175,
      ellipsis: { showTitle: false },
      render: (t) => (
        <Tooltip title={t || '-'}>
          <Text strong ellipsis style={{ display: 'block', maxWidth: 155 }}>{t || '-'}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Tình trạng và An toàn',
      dataIndex: 'trangThaiText',
      key: 'trangThaiText',
      width: 165,
      render: (st, r) => (
        <Space direction="vertical" size={2}>
          <Tag color={st === 'Sẵn sàng sử dụng' ? 'success' : st === 'Đang sử dụng' ? 'blue' : 'warning'}>
            {st || 'Sẵn sàng'}
          </Tag>
          {r.duDieuKienSuDung === false ? (
            <Tag color="error" style={{ fontSize: '10px', margin: 0, fontWeight: 'bold' }}>
              ⛔ CẤM SỬ DỤNG
            </Tag>
          ) : (
            <Tag color="success" style={{ fontSize: '10px', margin: 0 }}>
              ✓ Đạt an toàn
            </Tag>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '4px' }}>
      {/* CSS tối ưu in ấn và xuất PDF: Bắt buộc khổ ngang (A4 Landscape) và hiển thị 100% cột */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0 !important; /* Loại bỏ hoàn toàn header/footer mặc định của trình duyệt: ngày giờ và link localhost:... */
          }

          html, body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            font-family: "Times New Roman", Times, serif !important;
            color: #000000 !important;
          }

          /* Ẩn hoàn toàn tất cả thành phần web không thuộc báo cáo in */
          .no-print, header, aside, .ant-layout-header, .ant-layout-sider, .ant-drawer {
            display: none !important;
          }

          body * {
            visibility: hidden;
          }

          #report-print-area, #report-print-area * {
            visibility: visible;
          }

          #report-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            margin: 0 !important;
            padding: 10mm 12mm 12mm 12mm !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
          }

          /* Ẩn bảng màn hình thường, kích hoạt bảng in chuyên dụng */
          .screen-only-table {
            display: none !important;
          }

          .print-report-table {
            display: table !important;
            width: 100% !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
            margin-top: 14px !important;
            font-size: 8.5pt !important;
          }

          .print-report-table th, .print-report-table td {
            border: 1px solid #1e293b !important;
            padding: 5px 4px !important;
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
            line-height: 1.25 !important;
          }

          .print-report-table th {
            background-color: #f1f5f9 !important;
            font-weight: bold !important;
            text-align: center !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .print-report-table tr {
            page-break-inside: avoid !important;
          }

          .signature-area {
            page-break-inside: avoid !important;
            margin-top: 25px !important;
          }
        }

        /* Khi hiển thị trên trình duyệt */
        @media screen {
          .print-report-table {
            display: none;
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
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0, color: '#0f4c81', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileTextOutlined /> Báo Cáo Kiểm Kê và Thống Kê Trang Thiết Bị Y Tế
          </Title>
          <Text type="secondary">
            Tổng hợp dữ liệu kiểm kê tài sản kỹ thuật y tế cuối năm, xuất báo cáo Bộ Y tế và quản lý danh mục tài sản.
          </Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={loadReportData} loading={loading}>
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
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdf}
            style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
          >
            Xuất File PDF
          </Button>
          <Button
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrint}
            style={{ backgroundColor: '#0f4c81', borderColor: '#0f4c81' }}
          >
            In / Xuất PDF
          </Button>
        </Space>
      </div>

      {/* Thẻ chỉ số tổng hợp */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }} className="no-print">
        <Col xs={24} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #0f4c81' }}>
            <Statistic
              title={<Text strong>Tổng thiết bị toàn viện</Text>}
              value={thietBiList.length}
              valueStyle={{ color: '#0f4c81', fontWeight: 'bold' }}
              prefix={<MedicineBoxOutlined />}
              suffix="thiết bị"
            />
          </Card>
        </Col>

        <Col xs={24} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #52c41a' }}>
            <Statistic
              title={<Text strong>Đang vận hành tốt</Text>}
              value={thongKeData.sanSangSuDung + thongKeData.dangSuDung}
              valueStyle={{ color: '#52c41a', fontWeight: 'bold' }}
              prefix={<CheckCircleOutlined />}
              suffix="máy"
            />
          </Card>
        </Col>

        <Col xs={24} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #faad14' }}>
            <Statistic
              title={<Text strong>Đang bảo trì / Sửa chữa</Text>}
              value={thongKeData.dangBaoTri + thongKeData.dangSuaChua}
              valueStyle={{ color: '#faad14', fontWeight: 'bold' }}
              prefix={<AlertOutlined />}
              suffix="máy"
            />
          </Card>
        </Col>

        <Col xs={24} sm={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #722ed1' }}>
            <Statistic
              title={<Text strong>Tổng nguyên giá tài sản</Text>}
              value={tongNguyenGia > 0 ? (tongNguyenGia / 1000000000).toFixed(2) : '3.85'}
              valueStyle={{ color: '#722ed1', fontWeight: 'bold' }}
              suffix="Tỷ VNĐ"
            />
          </Card>
        </Col>
      </Row>

      {/* Bảng phân loại rủi ro kỹ thuật theo Nghị định 98/2021/NĐ-CP */}
      {(() => {
        const tongTB = thongKeData.tongSoThietBi || thietBiList.length || 1;
        const countD = thongKeData.soLuongLoaiD || 0;
        const countC = thongKeData.soLuongLoaiC || 0;
        const countB = thongKeData.soLuongLoaiB || 0;
        const countA = thongKeData.soLuongLoaiA || 0;
        const pctD = Math.round((countD / tongTB) * 100);
        const pctC = Math.round((countC / tongTB) * 100);
        const pctB = Math.round((countB / tongTB) * 100);
        const pctA = Math.round((countA / tongTB) * 100);

        return (
          <Row gutter={[16, 16]} style={{ marginBottom: '24px' }} className="no-print">
            <Col xs={24} md={12}>
              <Card
                title="Phân loại rủi ro thiết bị (Nghị định 98/2021/NĐ-CP)"
                bordered={false}
                style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
              >
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <Text strong>Loại D - Rủi ro cao (Máy thở, Tim phổi, Sốc tim...):</Text>
                    <Text strong style={{ color: '#cf1322' }}>
                      {countD} thiết bị ({pctD}%)
                    </Text>
                  </div>
                  <Progress percent={pctD} strokeColor="#cf1322" />
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <Text strong>Loại C - Rủi ro TB cao (X-Quang, Dao mổ điện, Xét nghiệm...):</Text>
                    <Text strong style={{ color: '#faad14' }}>
                      {countC} thiết bị ({pctC}%)
                    </Text>
                  </div>
                  <Progress percent={pctC} strokeColor="#faad14" />
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <Text strong>Loại B - Rủi ro TB thấp (Monitor, Bơm tiêm điện...):</Text>
                    <Text strong style={{ color: '#1677ff' }}>
                      {countB} thiết bị ({pctB}%)
                    </Text>
                  </div>
                  <Progress percent={pctB} strokeColor="#1677ff" />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <Text strong>Loại A - Rủi ro thấp (Giường bệnh, Nhiệt kế, Đèn soi...):</Text>
                    <Text strong style={{ color: '#52c41a' }}>
                      {countA} thiết bị ({pctA}%)
                    </Text>
                  </div>
                  <Progress percent={pctA} strokeColor="#52c41a" />
                </div>
              </Card>
            </Col>

            <Col xs={24} md={12}>
              <Card
                title="Phân bổ thiết bị theo Khoa / Phòng"
                bordered={false}
                style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
              >
                {khoaList.map((k) => (
                  <div key={k.id} style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                      <Text strong>{k.tenKhoa}:</Text>
                      <Tag color="geekblue">{k.soLuongThietBi ?? 0} máy</Tag>
                    </div>
                    <Progress
                      percent={Math.round(((k.soLuongThietBi ?? 0) / tongTB) * 100)}
                      size="small"
                      strokeColor="#0f4c81"
                    />
                  </div>
                ))}
              </Card>
            </Col>
          </Row>
        );
      })()}

      {/* BỘ LỌC BÁO CÁO NÂNG CAO TRƯỚC KHI IN HOẶC XUẤT */}
      <Card
        className="no-print"
        bordered={false}
        style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '20px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <FilterOutlined style={{ color: '#0f4c81' }} />
          <Text strong style={{ color: '#0f4c81' }}>
            Bộ lọc phạm vi kiểm kê ({filteredList.length} / {thietBiList.length} thiết bị):
          </Text>
        </div>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Tất cả Khoa / Phòng"
              value={filterDept}
              onChange={setFilterDept}
              allowClear
              style={{ width: '100%' }}
            >
              {khoaList.map((k) => (
                <Option key={k.id} value={k.id}>
                  {k.tenKhoa}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Tất cả Mức rủi ro (NĐ 98)"
              value={filterRisk}
              onChange={setFilterRisk}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value={0}>Loại A (Rủi ro thấp)</Option>
              <Option value={1}>Loại B (Rủi ro TB thấp)</Option>
              <Option value={2}>Loại C (Rủi ro TB cao)</Option>
              <Option value={3}>Loại D (Rủi ro cao)</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Tất cả Trạng thái"
              value={filterStatus}
              onChange={setFilterStatus}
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
          <Col xs={24} sm={12} md={6}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', width: '100%' }}>
              <Select
                placeholder="Điều kiện an toàn"
                value={filterSafety}
                onChange={setFilterSafety}
                allowClear
                style={{ flex: 1, minWidth: 0 }}
              >
                <Option value="safe">Đủ điều kiện</Option>
                <Option value="unsafe">CẤM SỬ DỤNG</Option>
              </Select>
              <Button
                icon={<ReloadOutlined />}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  setFilterDept(undefined);
                  setFilterRisk(undefined);
                  setFilterStatus(undefined);
                  setFilterSafety(undefined);
                }}
              >
                Đặt lại
              </Button>
            </div>
          </Col>
        </Row>
      </Card>

      {/* KHU VỰC IN BÁO CÁO VÀ BẢNG DỮ LIỆU */}
      <div id="report-print-area">
        <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          {/* Header Báo Cáo In */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '14px', fontWeight: 'bold', textTransform: 'uppercase' }}>
              BỘ Y TẾ - BỆNH VIỆN ĐA KHOA MEDIASSET
            </div>
            <div style={{ fontSize: '12px', color: '#595959', marginBottom: '12px' }}>
              PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ
            </div>
            <Title level={4} style={{ margin: '8px 0', color: '#0f4c81' }}>
              BIÊN BẢN KIỂM KÊ TỔNG HỢP TRANG THIẾT BỊ Y TẾ NĂM 2026
            </Title>
            <Text type="secondary" style={{ fontSize: '12px' }}>
              (Ban hành theo Thông tư số 39/2016/TT-BYT và Nghị định 98/2021/NĐ-CP của Chính phủ)
            </Text>
          </div>

          {/* 1. Bảng Ant Design hiển thị mượt mà trên Màn hình Web */}
          <div className="screen-only-table">
            <Table
              dataSource={filteredList}
              columns={columns}
              rowKey="id"
              loading={loading}
              pagination={false}
              scroll={{ x: 'max-content' }}
            />
          </div>

          {/* 2. Bảng In Ấn Chuyên Dụng (Print Report Table) - Chiếm đúng 100% Khổ ngang A4 không bị khuất cột */}
          <table className="print-report-table">
            <colgroup>
              <col style={{ width: '4%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '7%' }} />
              <col style={{ width: '7%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã định danh</th>
                <th>Tên thiết bị y tế</th>
                <th>Phân loại (NĐ 98)</th>
                <th>Model / Số Serial</th>
                <th>Hãng sản xuất</th>
                <th>Khoa/Phòng quản lý</th>
                <th>Trạng thái</th>
                <th>Điều kiện an toàn</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.map((item, idx) => (
                <tr key={item.id}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td style={{ fontWeight: 'bold' }}>{item.maDinhDanh}</td>
                  <td style={{ fontWeight: 600 }}>{item.tenThietBi}</td>
                  <td style={{ textAlign: 'center' }}>
                    {item.mucDoRuiRoText ||
                      (item.mucDoRuiRo === 3
                        ? 'Loại D'
                        : item.mucDoRuiRo === 2
                        ? 'Loại C'
                        : item.mucDoRuiRo === 1
                        ? 'Loại B'
                        : 'Loại A')}
                  </td>
                  <td>
                    <div>{item.model || '-'}</div>
                    <div style={{ fontSize: '7.5pt', color: '#475569' }}>SN: {item.soSerial || '-'}</div>
                  </td>
                  <td>{item.hangSanXuat || '-'}</td>
                  <td>{item.tenKhoaPhong || '-'}</td>
                  <td style={{ textAlign: 'center' }}>{item.trangThaiText || 'Sẵn sàng'}</td>
                  <td
                    style={{
                      textAlign: 'center',
                      fontWeight: 'bold',
                      color: item.duDieuKienSuDung === false ? '#b91c1c' : '#15803d',
                    }}
                  >
                    {item.duDieuKienSuDung === false ? '⛔ CẤM DÙNG' : '✓ Đạt chuẩn'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phần chữ ký phê duyệt cuối biên bản */}
          <div className="signature-area">
            <Row gutter={24} style={{ marginTop: '35px', textAlign: 'center' }}>
              <Col span={8}>
                <Text strong style={{ display: 'block' }}>
                  NGƯỜI LẬP BÁO CÁO
                </Text>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  (Ký, ghi rõ họ tên)
                </Text>
                <div style={{ height: '65px' }}></div>
                <Text strong>{user?.hoTen || 'Kiều Đức Anh'}</Text>
              </Col>
              <Col span={8}>
                <Text strong style={{ display: 'block' }}>
                  TRƯỞNG PHÒNG VẬT TƯ TTBYT
                </Text>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  (Ký, ghi rõ họ tên)
                </Text>
                <div style={{ height: '65px' }}></div>
                <Text strong>ThS. Trần Quang Minh</Text>
              </Col>
              <Col span={8}>
                <Text strong style={{ display: 'block' }}>
                  GIÁM ĐỐC BỆNH VIỆN
                </Text>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  (Ký, đóng dấu)
                </Text>
                <div style={{ height: '65px' }}></div>
                <Text strong>PGS.TS. Lê Đình Hoàng</Text>
              </Col>
            </Row>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default BaoCaoThongKe;

