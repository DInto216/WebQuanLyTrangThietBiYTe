import React, { useState, useEffect, useCallback } from 'react';
import ThietBiRemoteSelect from '../components/ThietBiRemoteSelect';
import {
  Table, Card, Row, Col, Statistic, Input, Select, Button, Modal,
  Form, DatePicker, Space, Tag, Typography, message, Tooltip,
  Progress, InputNumber, Tabs, Divider
} from 'antd';
import {
  DollarOutlined, SearchOutlined, PlusOutlined, CalculatorOutlined,
  CheckCircleOutlined, ClockCircleOutlined, BarChartOutlined,
  ReloadOutlined, InfoCircleOutlined, FileExcelOutlined,
  PrinterOutlined, FilePdfOutlined
} from '@ant-design/icons';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title as ChartTitle,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
  Filler,
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import dayjs from 'dayjs';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { exportStyledExcel } from '../utils/excelExport';
import { exportElementToPdf, printHtmlElement } from '../utils/pdfExport';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ChartTitle,
  ChartTooltip,
  ChartLegend,
  Filler
);

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const formatVND = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val ?? 0);

export default function KhauHaoTaiSan() {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  // Filters
  const [search, setSearch] = useState('');
  const [trangThai, setTrangThai] = useState(undefined);
  const [khoaPhongs, setKhoaPhongs] = useState([]);
  const [khoaPhongId, setKhoaPhongId] = useState(undefined);

  // Modals
  const [modalCreate, setModalCreate] = useState(false);
  const [modalCalc, setModalCalc] = useState(false);
  const [modalPrint, setModalPrint] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [thietBiList, setThietBiList] = useState([]);
  const [calcResult, setCalcResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [expandedRecord, setExpandedRecord] = useState(null);

  const [formCreate] = Form.useForm();
  const [formCalc] = Form.useForm();
  const watchedNguyenGia = Form.useWatch('nguyenGia', formCreate);
  const watchedSoThang = Form.useWatch('thoiGianKhauHaoThang', formCreate);
  const estimatedMonthlyDep =
    watchedNguyenGia > 0 && watchedSoThang > 0
      ? Math.round(watchedNguyenGia / watchedSoThang)
      : 0;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, pageSize };
      if (search) params.search = search;
      if (trangThai !== undefined) params.trangThai = trangThai;
      if (khoaPhongId) params.khoaPhongId = khoaPhongId;

      const res = await apiClient.get('/ThongTinKhauHao', { params });
      if (res.data?.success) {
        setData(res.data.data);
        setTotalCount(res.data.totalCount);
        if (res.data.data && res.data.data.length > 0 && !expandedRecord) {
          setExpandedRecord(res.data.data[0]);
        }
      }
    } catch {
      message.error('Không thể tải danh sách khấu hao.');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, trangThai, khoaPhongId, expandedRecord]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await apiClient.get('/ThongTinKhauHao/thong-ke');
      if (res.data?.success) setStats(res.data.data);
    } catch {}
  }, []);

  const fetchKhoaPhongs = useCallback(async () => {
    try {
      const res = await apiClient.get('/KhoaPhong');
      if (res.data?.success) setKhoaPhongs(res.data.data ?? []);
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
    fetchKhoaPhongs();
    fetchThietBi();
  }, [fetchData, fetchStats, fetchKhoaPhongs, fetchThietBi]);

  const handleSearch = () => { setPage(1); fetchData(); };

  // Nạp mẫu dữ liệu kiểm thử
  const handleFillSample = () => {
    if (thietBiList.length > 0) {
      formCreate.setFieldsValue({
        thietBiId: thietBiList[0].id,
        nguyenGia: 480000000, // 480 triệu
        thoiGianKhauHaoThang: 60, // 5 năm
        thoiDiemBatDau: dayjs().subtract(6, 'month'),
      });
      message.info('Đã điền mẫu dữ liệu thiết lập khấu hao.');
    } else {
      message.warning('Chưa có danh mục thiết bị để nạp mẫu.');
    }
  };

  const handleFillSampleCalc = () => {
    formCalc.setFieldsValue({
      nguyenGia: 650000000,
      soThangKhauHao: 84, // 7 năm
    });
    message.info('Đã nạp mẫu tính khấu hao nhanh.');
  };

  const handleCreate = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        thietBiId: values.thietBiId,
        nguyenGia: values.nguyenGia,
        thoiGianKhauHaoThang: values.thoiGianKhauHaoThang,
        thoiDiemBatDau: values.thoiDiemBatDau.toISOString(),
      };
      const res = await apiClient.post('/ThongTinKhauHao', payload);
      if (res.data?.success) {
        message.success('Đã tạo thông tin khấu hao thành công!');
        setModalCreate(false);
        formCreate.resetFields();
        fetchData();
        fetchStats();
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Tạo thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCalc = async (values) => {
    setSubmitting(true);
    try {
      const res = await apiClient.post('/KhauHao/tinh-toan', {
        nguyenGia: values.nguyenGia,
        soThangKhauHao: values.soThangKhauHao,
      });
      if (res.data?.success) {
        setCalcResult(res.data.data);
      }
    } catch (err) {
      message.error(err.response?.data?.message ?? 'Tính toán thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  // Xuất Excel bảng trích khấu hao
  const handleExportExcel = () => {
    if (data.length === 0) {
      message.warning('Không có dữ liệu khấu hao để xuất Excel.');
      return;
    }
    const headers = [
      'STT',
      'Mã Định Danh',
      'Tên Thiết Bị',
      'Khoa / Phòng Quản Lý',
      'Nguyên Giá (VNĐ)',
      'Thời Gian KH (Tháng)',
      'KH Hàng Tháng (VNĐ)',
      'Đã KH Lũy Kế (VNĐ)',
      'Giá Trị Còn Lại (VNĐ)',
      'Tỷ Lệ Hao Mòn (%)',
      'Trạng Thái Khấu Hao',
    ];

    const excelData = data.map((r, i) => {
      const pct = r.nguyenGia > 0
        ? Math.min(Math.round((r.giaTriDaKhauHaoLuyKe / r.nguyenGia) * 100), 100)
        : 0;
      return [
        i + 1,
        r.maDinhDanh || '',
        r.tenThietBi || '',
        r.tenKhoa || '',
        Number(r.nguyenGia) || 0,
        r.thoiGianKhauHaoThang || 0,
        Number(r.khauHaoHangThang) || 0,
        Number(r.giaTriDaKhauHaoLuyKe) || 0,
        Number(r.giaTriConLai) || 0,
        `${pct}%`,
        r.trangThaiText || (r.trangThai === 0 ? 'Đang khấu hao' : 'Đã hết khấu hao'),
      ];
    });

    const summaryRows = [
      [`Tổng số tài sản tính khấu hao: ${data.length} thiết bị`],
      [`Tổng nguyên giá: ${formatVND(stats?.tongNguyenGia || 0)}`],
      [`Tổng giá trị còn lại hiện tại: ${formatVND(stats?.tongGiaTriConLai || 0)}`],
    ];

    exportStyledExcel({
      fileName: 'Bang_Trich_Khau_Hao_TTBYT_2026',
      sheetName: 'Bảng Khấu Hao',
      title: 'BẢNG TỔNG HỢP TRÍCH KHẤU HAO TÀI SẢN CỐ ĐỊNH TRANG THIẾT BỊ Y TẾ',
      subTitle: 'BỆNH VIỆN ĐA KHOA MEDIASSET • BÁO CÁO KHẤU HAO TÀI SẢN',
      headers,
      data: excelData,
      author: user?.hoTen || 'Phòng Tài chính Kế toán',
      columnWidths: [6, 16, 32, 22, 18, 14, 18, 18, 18, 14, 18],
      summaryRows,
      signatures: true,
    });
    message.success(`Đã xuất báo cáo khấu hao Excel cho ${data.length} thiết bị!`);
  };

  // In / Xuất PDF Bảng Khấu hao A4
  const handleOpenPrint = () => {
    setModalPrint(true);
  };

  const handleExecutePrint = () => {
    printHtmlElement('print-bang-khau-hao-area', {
      title: 'Bang_Tong_Hop_Khau_Hao_TTBYT_2026',
      landscape: true,
    });
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    message.loading({ content: 'Đang khởi tạo file PDF Bảng trích khấu hao...', key: 'pdfKH' });
    try {
      await exportElementToPdf('print-bang-khau-hao-area', 'Bang_Tong_Hop_Khau_Hao_TTBYT_2026', { landscape: true });
      message.success({ content: 'Xuất file PDF thành công!', key: 'pdfKH' });
    } catch {
      message.error({ content: 'Lỗi khi tạo file PDF.', key: 'pdfKH' });
    } finally {
      setExportingPdf(false);
    }
  };

  // 1. Cấu hình Biểu đồ Doughnut Chart.js: Cơ cấu tài sản và Tỷ lệ hao mòn
  const daKhauHaoTong = stats?.tongNguyenGia && stats?.tongGiaTriConLai
    ? Math.max(stats.tongNguyenGia - stats.tongGiaTriConLai, 0)
    : 0;
  const conLaiTong = stats?.tongGiaTriConLai ?? 0;
  const tongNG = stats?.tongNguyenGia || 1;

  const structureChartData = {
    labels: [
      `Hao mòn lũy kế (${Math.round((daKhauHaoTong / tongNG) * 100)}%)`,
      `Giá trị còn lại (${Math.round((conLaiTong / tongNG) * 100)}%)`,
    ],
    datasets: [
      {
        data: [daKhauHaoTong || 1, conLaiTong],
        backgroundColor: ['#ff4d4f', '#52c41a'],
        borderColor: '#ffffff',
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  };

  const structureChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '60%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { font: { size: 11, family: 'Inter, sans-serif' }, padding: 12 },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${formatVND(ctx.raw)}`,
        },
      },
    },
  };

  // 2. Cấu hình Biểu đồ Line Chart.js: Tiến trình hao mòn theo thời gian
  const buildLineChartData = (record) => {
    if (!record) return { labels: [], datasets: [] };
    const monthly = record.khauHaoHangThang || 0;
    const labels = [];
    const depData = [];
    const remainData = [];

    const totalMonths = record.thoiGianKhauHaoThang || 60;
    const step = Math.max(1, Math.floor(totalMonths / 8));
    for (let month = 0; month <= totalMonths; month += step) {
      const cumuDep = Math.min(monthly * month, record.nguyenGia);
      const remaining = Math.max(record.nguyenGia - cumuDep, 0);
      labels.push(`Tháng ${month}`);
      depData.push(Math.round(cumuDep));
      remainData.push(Math.round(remaining));
    }

    return {
      labels,
      datasets: [
        {
          label: 'Hao mòn lũy kế (VNĐ)',
          data: depData,
          borderColor: '#ff4d4f',
          backgroundColor: 'rgba(255, 77, 79, 0.15)',
          fill: true,
          tension: 0.3,
          pointRadius: 3,
        },
        {
          label: 'Giá trị còn lại (VNĐ)',
          data: remainData,
          borderColor: '#52c41a',
          backgroundColor: 'rgba(82, 196, 26, 0.15)',
          fill: true,
          tension: 0.3,
          pointRadius: 3,
        },
      ],
    };
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${formatVND(ctx.raw)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (v) => `${(v / 1e6).toFixed(0)} tr`,
          font: { size: 10 },
        },
      },
      x: {
        ticks: { font: { size: 10 } },
      },
    },
  };

  const columns = [
    {
      title: 'Mã TB',
      dataIndex: 'maDinhDanh',
      width: 120,
      render: (v) => <Tag color="blue" style={{ fontFamily: 'monospace', fontWeight: 600 }}>{v}</Tag>,
    },
    {
      title: 'Tên thiết bị',
      dataIndex: 'tenThietBi',
      width: 240,
      ellipsis: { showTitle: false },
      render: (v) => (
        <Tooltip title={v}>
          <Text strong ellipsis style={{ display: 'block', maxWidth: 220 }}>{v}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Khoa phòng',
      dataIndex: 'tenKhoa',
      width: 170,
      ellipsis: { showTitle: false },
      render: (v) => (
        <Tooltip title={v}>
          <Tag color="geekblue" style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block' }}>{v}</Tag>
        </Tooltip>
      ),
    },
    {
      title: 'Nguyên giá',
      dataIndex: 'nguyenGia',
      width: 145,
      align: 'right',
      render: (v) => <Text style={{ color: '#0f4c81', fontWeight: 600 }}>{formatVND(v)}</Text>,
    },
    {
      title: 'KH/tháng',
      dataIndex: 'khauHaoHangThang',
      width: 135,
      align: 'right',
      render: (v) => formatVND(v),
    },
    {
      title: 'Giá trị còn lại',
      dataIndex: 'giaTriConLai',
      width: 145,
      align: 'right',
      render: (v) => <Text style={{ color: '#52c41a', fontWeight: 600 }}>{formatVND(v)}</Text>,
    },
    {
      title: 'Tiến độ KH',
      key: 'progress',
      width: 160,
      render: (_, r) => {
        const pct = r.nguyenGia > 0
          ? Math.min(Math.round((r.giaTriDaKhauHaoLuyKe / r.nguyenGia) * 100), 100)
          : 0;
        return (
          <Tooltip title={`${r.soThangDaKhauHao}/${r.thoiGianKhauHaoThang} tháng`}>
            <Progress
              percent={pct}
              size="small"
              strokeColor={pct >= 100 ? '#ff4d4f' : '#0f4c81'}
              status={pct >= 100 ? 'exception' : 'normal'}
            />
          </Tooltip>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThaiText',
      width: 135,
      fixed: 'right',
      render: (v, r) => (
        <Tag color={r.trangThai === 0 ? 'processing' : 'default'}>{v}</Tag>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0f4c81' }}>
            <DollarOutlined style={{ marginRight: 10 }} />
            Khấu hao Tài sản Thiết bị Y tế
          </Title>
          <Text type="secondary">Quản lý trích khấu hao đường thẳng, theo dõi tỷ lệ hao mòn tài sản theo chuẩn Bộ Tài chính</Text>
        </div>
        <Space wrap>
          <Button icon={<FileExcelOutlined />} onClick={handleExportExcel} style={{ backgroundColor: '#16a34a', color: '#fff', borderColor: '#16a34a' }}>
            Xuất Excel
          </Button>
          <Button icon={<PrinterOutlined />} onClick={handleOpenPrint} style={{ backgroundColor: '#0f4c81', color: '#fff', borderColor: '#0f4c81' }}>
            In Bảng Khấu Hao
          </Button>
          <Button icon={<CalculatorOutlined />} onClick={() => setModalCalc(true)}>
            Tính nhanh KH
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setModalCreate(true)}
            style={{ background: '#0f4c81' }}
          >
            Thêm KH mới
          </Button>
        </Space>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]}>
        {[
          {
            title: 'Tổng tài sản tính KH',
            value: stats?.tongTaiSan ?? 0,
            icon: <BarChartOutlined />,
            color: '#0f4c81',
            bg: '#e6f0ff',
          },
          {
            title: 'Đang khấu hao',
            value: stats?.dangKhauHao ?? 0,
            icon: <ClockCircleOutlined />,
            color: '#1677ff',
            bg: '#e6f7ff',
          },
          {
            title: 'Đã hết khấu hao',
            value: stats?.daHetKhauHao ?? 0,
            icon: <CheckCircleOutlined />,
            color: '#52c41a',
            bg: '#f6ffed',
          },
          {
            title: 'Tổng nguyên giá tài sản',
            value: formatVND(stats?.tongNguyenGia ?? 0),
            icon: <DollarOutlined />,
            color: '#722ed1',
            bg: '#f9f0ff',
            isText: true,
          },
          {
            title: 'Tổng giá trị còn lại',
            value: formatVND(stats?.tongGiaTriConLai ?? 0),
            icon: <DollarOutlined />,
            color: '#52c41a',
            bg: '#f6ffed',
            isText: true,
          },
        ].map((item, idx) => (
          <Col xs={24} sm={12} lg={idx < 3 ? 8 : 12} key={idx}>
            <Card
              styles={{ body: { padding: '20px 24px' } }}
              style={{
                borderRadius: 12,
                border: 'none',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                background: item.bg,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 48, height: 48, borderRadius: 12,
                    background: item.color, display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 20, flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div style={{ minWidth: 0 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>{item.title}</Text>
                  <div style={{ fontSize: item.isText ? 16 : 28, fontWeight: 700, color: item.color, lineHeight: 1.2 }}>
                    {item.value}
                  </div>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Charts Row - Trực quan hóa bằng Chart.js */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card
            title="Cơ cấu giá trị và Tỷ lệ hao mòn toàn viện"
            style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: 'none' }}
            styles={{ body: { height: 260, position: 'relative' } }}
          >
            <div style={{ height: '220px', position: 'relative' }}>
              <Doughnut data={structureChartData} options={structureChartOptions} />
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card
            title={expandedRecord ? `Tiến trình hao mòn tài sản: [${expandedRecord.maDinhDanh}] ${expandedRecord.tenThietBi}` : 'Chọn một thiết bị trong bảng để xem tiến trình hao mòn theo thời gian'}
            style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: 'none' }}
            styles={{ body: { height: 260, position: 'relative' } }}
          >
            {expandedRecord ? (
              <div style={{ height: '220px', position: 'relative' }}>
                <Line data={buildLineChartData(expandedRecord)} options={lineChartOptions} />
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '220px' }}>
                <Text type="secondary"><InfoCircleOutlined style={{ marginRight: 6 }} />Nhấn vào một hàng thiết bị trong bảng bên dưới để xem đường cong khấu hao chi tiết</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Table Card */}
      <Card
        style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: 'none' }}
        styles={{ body: { padding: 0 } }}
      >
        {/* Toolbar */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #f0f0f0' }}>
          <Row gutter={[12, 12]} align="middle">
            <Col flex="auto">
              <Space wrap>
                <Input.Search
                  placeholder="Tìm mã thiết bị, tên thiết bị..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onSearch={handleSearch}
                  style={{ width: 280 }}
                  allowClear
                />
                <Select
                  placeholder="Trạng thái KH"
                  value={trangThai}
                  onChange={(v) => { setTrangThai(v); setPage(1); }}
                  allowClear
                  style={{ width: 160 }}
                >
                  <Option value={0}>Đang khấu hao</Option>
                  <Option value={1}>Đã hết KH</Option>
                </Select>
                <Select
                  placeholder="Khoa phòng"
                  value={khoaPhongId}
                  onChange={(v) => { setKhoaPhongId(v); setPage(1); }}
                  allowClear
                  style={{ width: 200 }}
                  showSearch
                  optionFilterProp="children"
                >
                  {khoaPhongs.map((k) => (
                    <Option key={k.id} value={k.id}>{k.tenKhoa}</Option>
                  ))}
                </Select>
                <Button icon={<ReloadOutlined />} onClick={() => { setSearch(''); setTrangThai(undefined); setKhoaPhongId(undefined); setPage(1); fetchData(); }}>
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
          onRow={(record) => ({
            onClick: () => setExpandedRecord(record),
            style: {
              cursor: 'pointer',
              background: expandedRecord?.id === record.id ? '#e6f0ff' : undefined,
            },
          })}
          pagination={{
            current: page,
            pageSize,
            total: totalCount,
            onChange: (p) => setPage(p),
            showTotal: (total) => `Tổng ${total} tài sản`,
            showSizeChanger: false,
          }}
          scroll={{ x: 'max-content' }}
          style={{ padding: '0 8px' }}
        />
      </Card>

      {/* Modal: Thêm thông tin KH */}
      <Modal
        title={<><DollarOutlined style={{ marginRight: 8, color: '#0f4c81' }} />Thêm Thông tin Khấu hao</>}
        open={modalCreate}
        onCancel={() => { setModalCreate(false); formCreate.resetFields(); }}
        footer={null}
        width={560}
        destroyOnClose
      >
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#0369a1', fontSize: 13 }}>
            Áp dụng phương pháp khấu hao đường thẳng theo quy chuẩn kế toán tài sản.
          </Text>
          <Button size="small" type="dashed" onClick={handleFillSample}>
            Nạp mẫu kiểm thử
          </Button>
        </div>
        <Form form={formCreate} layout="vertical" onFinish={handleCreate}>
          <Form.Item label="Thiết bị" name="thietBiId" rules={[{ required: true, message: 'Vui lòng chọn thiết bị' }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị..."
              onSelectDevice={(dev) => {
                if (!dev) return;
                const start = dev.ngayLapDat || dev.ngayMua;
                if (start) {
                  formCreate.setFieldsValue({ thoiDiemBatDau: dayjs(start) });
                }
              }}
              disableItem={(t) => t.trangThai === 6 || t.trangThai === 'DaThanhLy'}
              formatLabel={(t) => {
                const isLiquidated = t.trangThai === 6 || t.trangThai === 'DaThanhLy';
                return isLiquidated
                  ? `[${t.maDinhDanh}] ${t.tenThietBi} - [ĐÃ THANH LÝ - ĐÓNG SỔ]`
                  : `[${t.maDinhDanh}] ${t.tenThietBi}`;
              }}
            />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Nguyên giá (VNĐ)"
                name="nguyenGia"
                rules={[
                  { required: true, message: 'Nhập nguyên giá' },
                  {
                    validator: (_, val) =>
                      val > 0 ? Promise.resolve() : Promise.reject(new Error('Nguyên giá phải lớn hơn 0.')),
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v.replace(/,/g, '')}
                  placeholder="Ví dụ: 150,000,000"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Thời gian KH (tháng)" name="thoiGianKhauHaoThang" rules={[{ required: true, message: 'Nhập số tháng' }]}>
                <InputNumber style={{ width: '100%' }} min={1} max={1200} placeholder="VD: 60 (5 năm)" />
              </Form.Item>
            </Col>
          </Row>
          <div style={{ marginBottom: 14, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Chọn nhanh kỳ hạn:</Text>
            {[36, 48, 60, 84, 120].map((m) => (
              <Tag
                key={m}
                color={watchedSoThang === m ? 'blue' : 'default'}
                style={{ cursor: 'pointer', margin: 0 }}
                onClick={() => formCreate.setFieldsValue({ thoiGianKhauHaoThang: m })}
              >
                {m} tháng ({m / 12} năm)
              </Tag>
            ))}
          </div>
          {estimatedMonthlyDep > 0 && (
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 6, padding: '8px 12px', marginBottom: 14, fontSize: 12.5 }}>
              Mức trích khấu hao dự kiến: <strong style={{ color: '#0f4c81' }}>{estimatedMonthlyDep.toLocaleString('vi-VN')} VNĐ/tháng</strong>
            </div>
          )}
          <Form.Item label="Thời điểm bắt đầu tính KH" name="thoiDiemBatDau" rules={[{ required: true, message: 'Chọn ngày bắt đầu' }]} initialValue={dayjs()}>
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setModalCreate(false); formCreate.resetFields(); }}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting} style={{ background: '#0f4c81' }}>
                Tạo thông tin KH
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Modal: Máy tính khấu hao nhanh */}
      <Modal
        title={<><CalculatorOutlined style={{ marginRight: 8, color: '#0f4c81' }} />Máy tính Khấu hao Nhanh</>}
        open={modalCalc}
        onCancel={() => { setModalCalc(false); formCalc.resetFields(); setCalcResult(null); }}
        footer={null}
        width={480}
        destroyOnClose
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <Button size="small" type="dashed" onClick={handleFillSampleCalc}>
            Nạp mẫu nhanh
          </Button>
        </div>
        <Form form={formCalc} layout="vertical" onFinish={handleCalc}>
          <Form.Item label="Nguyên giá (VNĐ)" name="nguyenGia" rules={[{ required: true, message: 'Nhập nguyên giá' }]}>
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(v) => v.replace(/,/g, '')}
              placeholder="Nhập nguyên giá..."
            />
          </Form.Item>
          <Form.Item label="Số tháng khấu hao" name="soThangKhauHao" rules={[{ required: true, message: 'Nhập số tháng' }]}>
            <InputNumber style={{ width: '100%' }} min={1} max={1200} placeholder="VD: 60 = 5 năm" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block style={{ background: '#0f4c81', marginBottom: 16 }}>
            Tính khấu hao
          </Button>
        </Form>
        {calcResult && (
          <div style={{ background: '#f0f6ff', borderRadius: 10, padding: 20, border: '1px solid #b3d4ff' }}>
            <Row gutter={[0, 12]}>
              <Col span={24}>
                <Text type="secondary">Nguyên giá thiết bị</Text>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#0f4c81' }}>{formatVND(calcResult.nguyenGia)}</div>
              </Col>
              <Col span={24}>
                <Text type="secondary">Thời gian khấu hao quy định</Text>
                <div style={{ fontWeight: 600 }}>{calcResult.soThangKhauHao} tháng ({(calcResult.soThangKhauHao / 12).toFixed(1)} năm)</div>
              </Col>
              <Col span={24} style={{ background: '#0f4c81', borderRadius: 8, padding: '12px 16px' }}>
                <Text style={{ color: 'rgba(255,255,255,0.7)', display: 'block', fontSize: 12 }}>Số tiền trích khấu hao hàng tháng</Text>
                <div style={{ color: '#fff', fontWeight: 700, fontSize: 22 }}>{formatVND(calcResult.soTienKhauHaoHangThang)}</div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>

      {/* Modal: Xem và In Bảng Khấu hao A4 Khổ ngang */}
      <Modal
        title={
          <Space>
            <PrinterOutlined style={{ color: '#0f4c81' }} />
            <span>Bảng Tổng Hợp Trích Khấu Hao Tài Sản Trang Thiết Bị Y Tế</span>
          </Space>
        }
        open={modalPrint}
        onCancel={() => setModalPrint(false)}
        width={960}
        footer={[
          <Button key="close" onClick={() => setModalPrint(false)}>Đóng</Button>,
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
            In Khổ Ngang
          </Button>,
        ]}
      >
        <div
          id="print-bang-khau-hao-area"
          style={{
            padding: '20px 24px',
            fontFamily: '"Times New Roman", Times, serif',
            color: '#000',
            lineHeight: 1.4,
            background: '#fff',
          }}
        >
          {/* Header */}
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={10} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                BỆNH VIỆN ĐA KHOA MEDIASSET
              </div>
              <div style={{ fontSize: '12px', fontWeight: 'bold' }}>
                PHÒNG TÀI CHÍNH KẾ TOÁN
              </div>
              <div style={{ fontSize: '11px', marginTop: 4 }}>
                Mẫu số: B01-TSCĐ/KH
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

          <Divider style={{ margin: '8px 0', borderColor: '#333' }} />

          <div style={{ textAlign: 'center', margin: '14px 0 16px' }}>
            <div style={{ fontSize: '17px', fontWeight: 'bold', textTransform: 'uppercase' }}>
              BẢNG TỔNG HỢP TRÍCH KHẤU HAO TÀI SẢN CỐ ĐỊNH TRANG THIẾT BỊ Y TẾ
            </div>
            <div style={{ fontSize: '12px', fontStyle: 'italic' }}>
              (Báo cáo theo dõi trích khấu hao tài sản cố định bệnh viện)
            </div>
          </div>

          {/* Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: 16 }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ border: '1px solid #333', padding: '6px 4px', textAlign: 'center', width: '4%' }}>STT</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '12%' }}>Mã định danh</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '22%' }}>Tên thiết bị y tế</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '14%' }}>Khoa phòng</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '13%' }}>Nguyên giá (VNĐ)</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '11%' }}>KH hàng tháng</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '12%' }}>Đã KH lũy kế</th>
                <th style={{ border: '1px solid #333', padding: '6px 6px', textAlign: 'center', width: '12%' }}>Giá trị còn lại</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, idx) => (
                <tr key={item.id}>
                  <td style={{ border: '1px solid #333', padding: '5px 4px', textAlign: 'center' }}>{idx + 1}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px', fontWeight: 'bold', fontFamily: 'monospace' }}>{item.maDinhDanh}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px', fontWeight: 600 }}>{item.tenThietBi}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px' }}>{item.tenKhoa || '-'}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px', textAlign: 'right' }}>{formatVND(item.nguyenGia)}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px', textAlign: 'right' }}>{formatVND(item.khauHaoHangThang)}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px', textAlign: 'right' }}>{formatVND(item.giaTriDaKhauHaoLuyKe)}</td>
                  <td style={{ border: '1px solid #333', padding: '5px 6px', textAlign: 'right', fontWeight: 'bold' }}>{formatVND(item.giaTriConLai)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Tổng cộng */}
          <div style={{ fontSize: '12px', marginBottom: 20 }}>
            <div><strong>Tổng số thiết bị trong kỳ:</strong> {data.length} thiết bị</div>
            <div><strong>Tổng nguyên giá danh mục:</strong> {formatVND(stats?.tongNguyenGia || 0)}</div>
            <div><strong>Tổng giá trị còn lại được ghi nhận:</strong> {formatVND(stats?.tongGiaTriConLai || 0)}</div>
          </div>

          {/* Chữ ký */}
          <Row gutter={16} style={{ marginTop: 24, textAlign: 'center' }}>
            <Col span={8}>
              <div style={{ fontWeight: 'bold', fontSize: '12px' }}>NGƯỜI LẬP BIỂU</div>
              <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
              <div style={{ height: 55 }} />
              <div style={{ fontWeight: 'bold', fontSize: '12px' }}>{user?.hoTen || 'Kiều Đức Anh'}</div>
            </Col>
            <Col span={8}>
              <div style={{ fontWeight: 'bold', fontSize: '12px' }}>KẾ TOÁN TRƯỞNG</div>
              <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div>
              <div style={{ height: 55 }} />
              <div style={{ fontWeight: 'bold', fontSize: '12px' }}>CN. Phạm Thanh Thảo</div>
            </Col>
            <Col span={8}>
              <div style={{ fontWeight: 'bold', fontSize: '12px' }}>GIÁM ĐỐC BỆNH VIỆN</div>
              <div style={{ fontSize: '11px', fontStyle: 'italic' }}>(Ký, đóng dấu)</div>
              <div style={{ height: 55 }} />
              <div style={{ fontWeight: 'bold', fontSize: '12px' }}>PGS.TS. Lê Đình Hoàng</div>
            </Col>
          </Row>
        </div>
      </Modal>
    </div>
  );
}
