import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Row, Col, Statistic, Table, Tag, Button, Space, Typography,
  Badge, Spin, Tooltip, message
} from 'antd';
import {
  MedicineBoxOutlined,
  CheckCircleOutlined,
  ToolOutlined,
  WarningOutlined,
  DownloadOutlined,
  EyeOutlined,
  ArrowUpOutlined,
  ReloadOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  SafetyCertificateOutlined,
  FileExcelOutlined,
} from '@ant-design/icons';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title as ChartTitle,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
} from 'chart.js';
import { Pie, Bar, Doughnut } from 'react-chartjs-2';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { exportStyledExcel } from '../utils/excelExport';

const { Title, Text } = Typography;

// Đăng ký các phần tử Chart.js
ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  ChartTitle,
  ChartTooltip,
  ChartLegend
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [thietBiStats, setThietBiStats] = useState(null);
  const [baoTriStats, setBaoTriStats] = useState(null);
  const [canhBaoKiemDinh, setCanhBaoKiemDinh] = useState([]);
  const [deptDistribution, setDeptDistribution] = useState({});
  const [exporting, setExporting] = useState(false);

  // Tải dữ liệu tổng hợp từ Backend APIs
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [tbRes, btRes, kdRes, allTbRes] = await Promise.all([
        apiClient.get('/ThietBi/thong-ke').catch(() => ({ data: null })),
        apiClient.get('/BaoTriKiemDinh/thong-ke').catch(() => ({ data: null })),
        apiClient.get('/BaoTriKiemDinh/kiem-dinh', { params: { pageSize: 6 } }).catch(() => ({ data: null })),
        apiClient.get('/ThietBi', { params: { pageSize: 200 } }).catch(() => ({ data: null })),
      ]);

      if (tbRes.data?.success) setThietBiStats(tbRes.data.data);
      if (btRes.data?.success) setBaoTriStats(btRes.data.data);
      if (kdRes.data?.success) setCanhBaoKiemDinh(kdRes.data.data ?? []);

      // Tính phân bổ thiết bị theo Khoa Phòng
      const items = allTbRes.data?.data?.items ?? (Array.isArray(allTbRes.data?.data) ? allTbRes.data?.data : []);
      const dist = {};
      items.forEach((item) => {
        const k = item.tenKhoaPhong || item.tenKhoa || 'Chưa phân khoa';
        dist[k] = (dist[k] || 0) + 1;
      });
      setDeptDistribution(dist);
    } catch (err) {
      console.error('Lỗi tải dữ liệu Dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Xuất file Excel (.xlsx) báo cáo toàn bộ thiết bị chuẩn định dạng
  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await apiClient.get('/ThietBi', { params: { pageSize: 500 } });
      const items = res.data?.data?.items ?? [];
      if (!items.length) {
        message.warning('Không có dữ liệu thiết bị để xuất.');
        return;
      }

      const headers = [
        'STT',
        'Mã Định Danh',
        'Tên Thiết Bị Y Tế',
        'Phân Loại Rủi Ro',
        'Model',
        'Số Serial',
        'Hãng Sản Xuất',
        'Khoa / Phòng Quản Lý',
        'Trạng Thái Hoạt Động',
        'Ngày Lắp Đặt',
        'Nguyên Giá (VNĐ)',
      ];

      const data = items.map((t, index) => [
        index + 1,
        t.maDinhDanh || '',
        t.tenThietBi || '',
        t.mucDoRuiRoText || (t.mucDoRuiRo === 3 ? 'Loại D' : t.mucDoRuiRo === 2 ? 'Loại C' : t.mucDoRuiRo === 1 ? 'Loại B' : 'Loại A'),
        t.model || '',
        t.soSerial || '',
        t.hangSanXuat || '',
        t.tenKhoaPhong || t.tenKhoa || '',
        t.trangThaiText || '',
        t.ngayLapDat ? dayjs(t.ngayLapDat).format('DD/MM/YYYY') : '',
        t.nguyenGia ? Number(t.nguyenGia).toLocaleString('vi-VN') : '0',
      ]);

      const columnWidths = [6, 18, 36, 20, 20, 20, 24, 25, 22, 16, 20];

      exportStyledExcel({
        fileName: 'BaoCao_TongQuan_TTBYT',
        sheetName: 'Tổng Quan Thiết Bị',
        title: 'BÁO CÁO TỔNG QUAN TÀI SẢN TRANG THIẾT BỊ Y TẾ',
        subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • TRUNG TÂM QUẢN TRỊ TRANG THIẾT BỊ Y TẾ',
        headers,
        data,
        columnWidths,
        signatures: true,
      });

      message.success(`Đã xuất báo cáo Excel thành công cho ${items.length} thiết bị!`);
    } catch {
      message.error('Không thể xuất báo cáo.');
    } finally {
      setExporting(false);
    }
  };

  // Cấu hình Biểu đồ tròn trạng thái
  const dangHoatDong = (thietBiStats?.sanSangSuDung ?? 0) + (thietBiStats?.dangSuDung ?? 0);
  const dangBaoTri = (thietBiStats?.dangBaoTri ?? 0) + (thietBiStats?.dangSuaChua ?? 0);
  const choThanhLy = thietBiStats?.choThanhLy ?? 0;
  const tongSo = thietBiStats?.tongSoThietBi || (dangHoatDong + dangBaoTri + choThanhLy) || 1;

  const pieChartData = {
    labels: [
      `Hoạt động (${Math.round((dangHoatDong / tongSo) * 100)}%)`,
      `Bảo trì / Sửa (${Math.round((dangBaoTri / tongSo) * 100)}%)`,
      `Chờ thanh lý (${Math.round((choThanhLy / tongSo) * 100)}%)`,
    ],
    datasets: [
      {
        data: [dangHoatDong || 1, dangBaoTri, choThanhLy],
        backgroundColor: ['#52c41a', '#faad14', '#ff4d4f'],
        borderColor: '#ffffff',
        borderWidth: 2,
      },
    ],
  };

  const pieChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 16,
          font: { size: 12, family: 'Inter, sans-serif' },
        },
      },
      tooltip: { enabled: true },
    },
  };

  // Cấu hình Biểu đồ cột phân bổ theo Khoa Phòng
  const deptLabels = Object.keys(deptDistribution);
  const deptCounts = Object.values(deptDistribution);

  const barChartData = {
    labels: deptLabels.length ? deptLabels.map((l) => l.replace('Khoa ', '')) : ['Chẩn đoán hình ảnh', 'Cấp cứu', 'Hồi sức', 'Xét nghiệm', 'Phẫu thuật'],
    datasets: [
      {
        label: 'Số lượng thiết bị',
        data: deptCounts.length ? deptCounts : [12, 8, 15, 9, 6],
        backgroundColor: '#0f4c81',
        borderRadius: 4,
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 2 },
      },
      x: {
        ticks: { maxRotation: 25, minRotation: 0, font: { size: 11 } },
      },
    },
  };

  // Cấu hình Biểu đồ Doughnut - Phân loại Mức độ Rủi ro (Nghị định 98/2021/NĐ-CP)
  const riskA = thietBiStats?.soLuongLoaiA ?? 0;
  const riskB = thietBiStats?.soLuongLoaiB ?? 0;
  const riskC = thietBiStats?.soLuongLoaiC ?? 0;
  const riskD = thietBiStats?.soLuongLoaiD ?? 0;

  const riskDoughnutData = {
    labels: [
      `Loại A — Rủi ro thấp (${riskA})`,
      `Loại B — Rủi ro TB thấp (${riskB})`,
      `Loại C — Rủi ro TB cao (${riskC})`,
      `Loại D — Rủi ro cao (${riskD})`,
    ],
    datasets: [
      {
        data: [riskA || 0, riskB || 0, riskC || 0, riskD || 0],
        backgroundColor: ['#52c41a', '#1677ff', '#fa8c16', '#ff4d4f'],
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 8,
      },
    ],
  };

  const riskDoughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '55%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 12,
          font: { size: 11, family: 'Inter, sans-serif' },
          usePointStyle: true,
          pointStyleWidth: 10,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
            const pct = total > 0 ? Math.round((ctx.raw / total) * 100) : 0;
            return ` ${ctx.label}: ${ctx.raw} thiết bị (${pct}%)`;
          },
        },
      },
    },
  };

  // Cột cảnh báo kiểm định
  const warningColumns = [
    {
      title: 'Mã TB',
      dataIndex: 'maDinhDanh',
      width: 130,
      render: (t) => <Text strong style={{ color: '#0f4c81', fontFamily: 'monospace' }}>{t}</Text>,
    },
    {
      title: 'Thiết bị',
      dataIndex: 'tenThietBi',
      width: 260,
      ellipsis: { showTitle: false },
      render: (t, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={t}>
            <Text strong ellipsis style={{ display: 'block', maxWidth: 240 }}>{t}</Text>
          </Tooltip>
          <Tooltip title={r.tenKhoaPhong}>
            <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', maxWidth: 240 }}>{r.tenKhoaPhong}</Text>
          </Tooltip>
        </div>
      ),
    },
    {
      title: 'Hạn kiểm định',
      dataIndex: 'ngayHetHan',
      width: 130,
      render: (v) => {
        const isExpired = dayjs(v).isBefore(dayjs());
        return (
          <span style={{ color: isExpired ? '#ff4d4f' : '#faad14', fontWeight: 600 }}>
            {dayjs(v).format('DD/MM/YYYY')}
          </span>
        );
      },
    },
    {
      title: 'Tình trạng',
      key: 'status',
      width: 130,
      render: (_, r) => {
        const isExpired = dayjs(r.ngayHetHan).isBefore(dayjs());
        return isExpired ? (
          <Tag color="error">Quá hạn KĐ</Tag>
        ) : (
          <Tag color="warning">Sắp hết hạn</Tag>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 100,
      fixed: 'right',
      align: 'center',
      render: () => (
        <Button
          type="link" size="small" icon={<EyeOutlined />}
          onClick={() => navigate('/bao-tri')}
        >
          Xử lý
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Tiêu đề trang và Nút thao tác */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={4} style={{ margin: 0, color: '#0f4c81' }}>
            Bảng điều khiển và Thống kê Toàn viện
          </Title>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            Hệ thống giám sát thời gian thực về tình trạng tài sản, chu kỳ kiểm định và tỷ lệ hoạt động.
          </Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchDashboardData} loading={loading}>
            Làm mới
          </Button>
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            loading={exporting}
            onClick={handleExportExcel}
            style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
          >
            Xuất File Excel
          </Button>
        </Space>
      </div>

      {/* 4 Thẻ KPI Thống kê */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
            <Statistic
              title="Tổng số thiết bị"
              value={thietBiStats?.tongSoThietBi ?? 0}
              loading={loading}
              prefix={<MedicineBoxOutlined style={{ color: '#0f4c81' }} />}
              suffix={<Text type="success" style={{ fontSize: '12px' }}><ArrowUpOutlined /> Đầy đủ</Text>}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
            <Statistic
              title="Đang hoạt động"
              value={dangHoatDong}
              loading={loading}
              styles={{ content: { color: '#52c41a' } }}
              prefix={<CheckCircleOutlined />}
              suffix={
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  ({Math.round((dangHoatDong / tongSo) * 100)}%)
                </Text>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
            <Statistic
              title="Cần bảo trì / Sửa chữa"
              value={dangBaoTri}
              loading={loading}
              styles={{ content: { color: '#faad14' } }}
              prefix={<ToolOutlined />}
              suffix={
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  ({baoTriStats?.dangThucHien ?? 0} đang làm)
                </Text>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}>
            <Statistic
              title="Hết hạn kiểm định"
              value={baoTriStats?.kiemDinhQuaHan ?? 0}
              loading={loading}
              styles={{ content: { color: '#ff4d4f' } }}
              prefix={<WarningOutlined />}
              suffix={
                <Badge
                  count={`${baoTriStats?.kiemDinhSapHetHan ?? 0} sắp tới`}
                  style={{ backgroundColor: '#fa8c16' }}
                />
              }
            />
          </Card>
        </Col>
      </Row>

      {/* Biểu đồ Phân tích (Charts) */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card
            title="Tỷ lệ trạng thái thiết bị"
            bordered={false}
            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10, height: '100%' }}
          >
            <div style={{ height: '280px', position: 'relative' }}>
              {loading ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  <Spin />
                </div>
              ) : (
                <Pie data={pieChartData} options={pieChartOptions} />
              )}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={
              <Space>
                <SafetyCertificateOutlined style={{ color: '#eb2f96' }} />
                <span>Phân loại mức độ rủi ro (NĐ 98/2021)</span>
              </Space>
            }
            bordered={false}
            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10, height: '100%' }}
          >
            <div style={{ height: '280px', position: 'relative' }}>
              {loading ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  <Spin />
                </div>
              ) : (
                <Doughnut data={riskDoughnutData} options={riskDoughnutOptions} />
              )}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title="Phân bổ thiết bị theo Khoa / Phòng"
            bordered={false}
            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10, height: '100%' }}
          >
            <div style={{ height: '280px', position: 'relative' }}>
              {loading ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  <Spin />
                </div>
              ) : (
                <Bar data={barChartData} options={barChartOptions} />
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Bảng Thiết bị cần kiểm định gấp */}
      <Card
        title={
          <Space>
            <ClockCircleOutlined style={{ color: '#faad14' }} />
            <span>Thiết bị cần theo dõi Kiểm định và Hiệu chuẩn gấp</span>
            <Badge count={canhBaoKiemDinh.length} style={{ backgroundColor: '#ff4d4f' }} />
          </Space>
        }
        extra={
          <Button type="link" onClick={() => navigate('/bao-tri')}>
            Xem tất cả lịch bảo trì &rarr;
          </Button>
        }
        bordered={false}
        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 10 }}
      >
        <Table
          columns={warningColumns}
          dataSource={canhBaoKiemDinh}
          loading={loading}
          rowKey="id"
          pagination={false}
          size="middle"
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
};

export default Dashboard;
