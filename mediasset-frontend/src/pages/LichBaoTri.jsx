import React, { useState, useEffect } from "react";
import {
  Card, Calendar, Badge, Modal, Table, Button, Space, Tag, Typography,
  Select, Row, Col, Statistic, Tooltip, List, Avatar, Divider, Form, DatePicker,
  Input, message, Tabs, Switch, Alert, Popconfirm
} from "antd";
import {
  CalendarOutlined, PlusOutlined, ToolOutlined, CheckCircleOutlined,
  ClockCircleOutlined, ExclamationCircleOutlined, ReloadOutlined,
  EnvironmentOutlined, UserOutlined, FileTextOutlined, BellOutlined,
  SafetyCertificateOutlined, AuditOutlined, WarningOutlined, FileExcelOutlined,
  ThunderboltOutlined
} from "@ant-design/icons";
import dayjs from "dayjs";
import apiClient from "../services/apiClient";
import { exportStyledExcel } from "../utils/excelExport";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const LOAI_BT = {
  0: { label: "Bảo trì định kỳ", color: "blue" },
  1: { label: "Kiểm định và Hiệu chuẩn", color: "purple" },
  2: { label: "Sửa chữa đột xuất", color: "red" },
  3: { label: "Kiểm tra an toàn", color: "green" },
};

const STATUS_MAP = {
  0: { label: "Lên lịch", color: "default" },
  1: { label: "Đang thực hiện", color: "processing" },
  2: { label: "Hoàn thành", color: "success" },
  3: { label: "Đã hủy", color: "error" },
};

// Dữ liệu mẫu lịch bảo trì và kiểm định
const INITIAL_SCHEDULES = [
  { id: 1, thietBiId: 1, maDinhDanh: "TB-0001", tenThietBi: "Máy chụp cắt lớp vi tính CT-Scanner 128 dãy", tenKhoaPhong: "Khoa Chẩn đoán hình ảnh", loai: 0, ngayDuKien: dayjs().format("YYYY-MM-DD"), nguoiThucHien: "KS. Kiều Đức Anh", ghiChu: "Kiểm tra cảm biến nhiệt độ bóng phát tia", trangThai: 0 },
  { id: 2, thietBiId: 2, maDinhDanh: "TB-0002", tenThietBi: "Máy X-quang kỹ thuật số DR 500", tenKhoaPhong: "Khoa Ngoại tổng hợp", loai: 1, ngayDuKien: dayjs().add(1, "day").format("YYYY-MM-DD"), nguoiThucHien: "KS. Trần Thị Bình", ghiChu: "Kiểm định an toàn liều lượng bức xạ an toàn theo Thông tư 05/2022/TT-BYT", trangThai: 0 },
  { id: 3, thietBiId: 3, maDinhDanh: "TB-0003", tenThietBi: "Máy thận nhân tạo chu kỳ", tenKhoaPhong: "Khoa Thận nhân tạo", loai: 0, ngayDuKien: dayjs().add(2, "day").format("YYYY-MM-DD"), nguoiThucHien: "KS. Lê Văn Cường", ghiChu: "Bảo dưỡng hệ thống lọc máu và van áp lực", trangThai: 1 },
  { id: 4, thietBiId: 4, maDinhDanh: "TB-0004", tenThietBi: "Máy cộng hưởng từ MRI 3.0 Tesla", tenKhoaPhong: "Khoa Chẩn đoán hình ảnh", loai: 3, ngayDuKien: dayjs().add(5, "day").format("YYYY-MM-DD"), nguoiThucHien: "GE Healthcare Service", ghiChu: "Kiểm tra từ trường nam châm siêu dẫn", trangThai: 0 },
  { id: 5, thietBiId: 5, maDinhDanh: "TB-0005", tenThietBi: "Máy siêu âm Doppler màu 4D", tenKhoaPhong: "Khoa Tim mạch can thiệp", loai: 0, ngayDuKien: dayjs().subtract(3, "day").format("YYYY-MM-DD"), nguoiThucHien: "KS. Kiều Đức Anh", ghiChu: "Bảo trì định kỳ cấp 2 khối biến áp", trangThai: 2 },
  { id: 6, thietBiId: 6, maDinhDanh: "TB-0006", tenThietBi: "Hệ thống nội soi tiêu hóa Video HD", tenKhoaPhong: "Khoa Nội tiêu hóa", loai: 2, ngayDuKien: dayjs().subtract(1, "day").format("YYYY-MM-DD"), nguoiThucHien: "KS. Kiều Đức Anh", ghiChu: "Thay thế dây cáp sợi quang dẫn sáng", trangThai: 2 },
  { id: 7, thietBiId: 7, maDinhDanh: "TB-0007", tenThietBi: "Máy gây mê kèm thở đa năng", tenKhoaPhong: "Khoa Gây mê hồi sức", loai: 1, ngayDuKien: dayjs().add(7, "day").format("YYYY-MM-DD"), nguoiThucHien: "Viện Trang thiết bị và Công trình Y tế", ghiChu: "Kiểm định định kỳ hàng năm theo quy chuẩn an toàn Bộ Y tế", trangThai: 0 },
  { id: 8, thietBiId: 8, maDinhDanh: "TB-0008", tenThietBi: "Máy theo dõi bệnh nhân đa thông số (Monitor ICU)", tenKhoaPhong: "Khoa Hồi sức tích cực (ICU)", loai: 1, ngayDuKien: dayjs().add(10, "day").format("YYYY-MM-DD"), nguoiThucHien: "Trung tâm Kỹ thuật Tiêu chuẩn Đo lường", ghiChu: "Hiệu chuẩn các kênh đo SpO2, NIBP, ECG", trangThai: 0 },
];

// Danh mục thiết bị thuộc diện bắt buộc kiểm định / hiệu chuẩn (Nghị định 98/2021/NĐ-CP và Thông tư 05/2022/TT-BYT)
const INITIAL_INSPECTION_DEVICES = [
  {
    id: 101,
    maDinhDanh: "TB-0001",
    tenThietBi: "Máy chụp cắt lớp vi tính CT-Scanner 128 dãy",
    tenKhoaPhong: "Khoa Chẩn đoán hình ảnh",
    mucDoRuiRo: "Loại D",
    loaiHinh: "Kiểm định an toàn bức xạ và cơ điện",
    chuKyThang: 12,
    ngayKiemDinhGanNhat: dayjs().subtract(11, "month").format("YYYY-MM-DD"),
    ngayHetHan: dayjs().add(1, "month").format("YYYY-MM-DD"),
    donViKiemDinh: "Viện Trang thiết bị và Công trình Y tế (Bộ Y tế)",
    trangThaiKiemDinh: "SapHetHan", // SapHetHan, ConHan, QuaHan
    batBuocKiemDinh: true,
  },
  {
    id: 102,
    maDinhDanh: "TB-0002",
    tenThietBi: "Máy X-quang kỹ thuật số DR 500",
    tenKhoaPhong: "Khoa Ngoại tổng hợp",
    mucDoRuiRo: "Loại C",
    loaiHinh: "Kiểm định an toàn bức xạ ion hóa",
    chuKyThang: 12,
    ngayKiemDinhGanNhat: dayjs().subtract(12, "month").subtract(5, "day").format("YYYY-MM-DD"),
    ngayHetHan: dayjs().subtract(5, "day").format("YYYY-MM-DD"),
    donViKiemDinh: "Trung tâm Đo lường Phóng xạ và Hạt nhân",
    trangThaiKiemDinh: "QuaHan",
    batBuocKiemDinh: true,
  },
  {
    id: 103,
    maDinhDanh: "TB-0004",
    tenThietBi: "Máy cộng hưởng từ MRI 3.0 Tesla",
    tenKhoaPhong: "Khoa Chẩn đoán hình ảnh",
    mucDoRuiRo: "Loại D",
    loaiHinh: "Kiểm định an toàn từ trường và kỹ thuật",
    chuKyThang: 12,
    ngayKiemDinhGanNhat: dayjs().subtract(6, "month").format("YYYY-MM-DD"),
    ngayHetHan: dayjs().add(6, "month").format("YYYY-MM-DD"),
    donViKiemDinh: "Viện Trang thiết bị và Công trình Y tế",
    trangThaiKiemDinh: "ConHan",
    batBuocKiemDinh: true,
  },
  {
    id: 104,
    maDinhDanh: "TB-0007",
    tenThietBi: "Máy gây mê kèm thở đa năng",
    tenKhoaPhong: "Khoa Gây mê hồi sức",
    mucDoRuiRo: "Loại D",
    loaiHinh: "Kiểm định an toàn áp lực khí và nồng độ khí mê",
    chuKyThang: 12,
    ngayKiemDinhGanNhat: dayjs().subtract(11, "month").subtract(20, "day").format("YYYY-MM-DD"),
    ngayHetHan: dayjs().add(10, "day").format("YYYY-MM-DD"),
    donViKiemDinh: "Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1",
    trangThaiKiemDinh: "SapHetHan",
    batBuocKiemDinh: true,
  },
  {
    id: 105,
    maDinhDanh: "TB-0008",
    tenThietBi: "Máy theo dõi bệnh nhân đa thông số (Monitor ICU)",
    tenKhoaPhong: "Khoa Hồi sức tích cực (ICU)",
    mucDoRuiRo: "Loại C",
    loaiHinh: "Hiệu chuẩn chuẩn đo lường điện sinh lý (ECG, SpO2, NIBP)",
    chuKyThang: 12,
    ngayKiemDinhGanNhat: dayjs().subtract(4, "month").format("YYYY-MM-DD"),
    ngayHetHan: dayjs().add(8, "month").format("YYYY-MM-DD"),
    donViKiemDinh: "Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1",
    trangThaiKiemDinh: "ConHan",
    batBuocKiemDinh: true,
  },
  {
    id: 106,
    maDinhDanh: "TB-0009",
    tenThietBi: "Máy sốc tim hai pha có tạo nhịp ngoài",
    tenKhoaPhong: "Khoa Cấp cứu",
    mucDoRuiRo: "Loại D",
    loaiHinh: "Kiểm định mức năng lượng phóng và an toàn sốc tim",
    chuKyThang: 6,
    ngayKiemDinhGanNhat: dayjs().subtract(7, "month").format("YYYY-MM-DD"),
    ngayHetHan: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
    donViKiemDinh: "Viện Trang thiết bị và Công trình Y tế",
    trangThaiKiemDinh: "QuaHan",
    batBuocKiemDinh: true,
  },
  {
    id: 107,
    maDinhDanh: "TB-0012",
    tenThietBi: "Băng ca cứu thương inox cấp cứu",
    tenKhoaPhong: "Khoa Cấp cứu",
    mucDoRuiRo: "Loại A",
    loaiHinh: "Không thuộc danh mục bắt buộc kiểm định",
    chuKyThang: 0,
    ngayKiemDinhGanNhat: "Không áp dụng",
    ngayHetHan: "Không áp dụng",
    donViKiemDinh: "Nội bộ bệnh viện",
    trangThaiKiemDinh: "KhongApDung",
    batBuocKiemDinh: false,
  },
];

export default function LichBaoTri() {
  const [activeTab, setActiveTab] = useState("calendar");
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [inspectionDevices, setInspectionDevices] = useState(INITIAL_INSPECTION_DEVICES);
  const [onlyMandatory, setOnlyMandatory] = useState(true);
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [modalDate, setModalDate] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [formInspection] = Form.useForm();

  // Thống kê lịch
  const getListData = (date) => {
    return schedules.filter((s) => dayjs(s.ngayDuKien).isSame(date, "day"));
  };

  const todaySchedules = getListData(dayjs());
  const upcomingSchedules = schedules
    .filter((s) => dayjs(s.ngayDuKien).isAfter(dayjs(), "day") && s.trangThai !== 3)
    .sort((a, b) => dayjs(a.ngayDuKien).diff(dayjs(b.ngayDuKien)))
    .slice(0, 5);

  const stats = {
    total: schedules.length,
    today: todaySchedules.length,
    upcoming: schedules.filter((s) => dayjs(s.ngayDuKien).isAfter(dayjs(), "day")).length,
    completed: schedules.filter((s) => s.trangThai === 2).length,
  };

  // Thống kê kiểm định
  const inspectionStats = {
    totalRequired: inspectionDevices.filter((d) => d.batBuocKiemDinh).length,
    valid: inspectionDevices.filter((d) => d.trangThaiKiemDinh === "ConHan").length,
    expiring: inspectionDevices.filter((d) => d.trangThaiKiemDinh === "SapHetHan").length,
    overdue: inspectionDevices.filter((d) => d.trangThaiKiemDinh === "QuaHan").length,
  };

  // Render cell trong Calendar
  const dateCellRender = (value) => {
    const listData = getListData(value);
    return (
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {listData.slice(0, 3).map((item) => {
          const loaiInfo = LOAI_BT[item.loai] || { color: "default" };
          const statusInfo = STATUS_MAP[item.trangThai] || {};
          return (
            <li key={item.id} style={{ marginBottom: 2 }}>
              <Badge
                status={statusInfo.color}
                text={
                  <span style={{ fontSize: 11 }}>
                    <Tag color={loaiInfo.color} style={{ fontSize: 10, padding: "0 3px", marginRight: 2 }}>
                      {loaiInfo.label?.slice(0, 2)}
                    </Tag>
                    {item.tenThietBi?.slice(0, 14)}...
                  </span>
                }
              />
            </li>
          );
        })}
        {listData.length > 3 && (
          <li style={{ fontSize: 11, color: "#0f4c81" }}>+{listData.length - 3} lịch khác</li>
        )}
      </ul>
    );
  };

  const onSelect = (date) => {
    setSelectedDate(date);
    const listData = getListData(date);
    if (listData.length > 0) {
      setModalDate(date);
    }
  };

  // Lưu lịch bảo trì mới
  const handleSaveSchedule = async () => {
    try {
      const values = await form.validateFields();
      const newSchedule = {
        id: Math.max(...schedules.map((s) => s.id), 0) + 1,
        ...values,
        ngayDuKien: values.ngayDuKien.format("YYYY-MM-DD"),
        trangThai: 0,
        tenThietBi: values.tenThietBi || "Thiết bị y tế",
        tenKhoaPhong: values.tenKhoaPhong || "Khoa Lâm sàng",
      };
      setSchedules((prev) => [...prev, newSchedule]);
      message.success("Đã lập lịch bảo trì thiết bị thành công!");
      setIsCreateModalOpen(false);
      form.resetFields();
    } catch (_) { }
  };

  // Lưu lịch kiểm định/hiệu chuẩn mới
  const handleSaveInspection = async () => {
    try {
      const values = await formInspection.validateFields();
      const targetDevice = inspectionDevices.find((d) => d.id === values.deviceId);
      const newInspectionSchedule = {
        id: Math.max(...schedules.map((s) => s.id), 0) + 1,
        thietBiId: values.deviceId,
        maDinhDanh: targetDevice?.maDinhDanh || "TB-NEW",
        tenThietBi: targetDevice?.tenThietBi || "Thiết bị kiểm định",
        tenKhoaPhong: targetDevice?.tenKhoaPhong || "Khoa sử dụng",
        loai: 1, // Kiểm định và hiệu chuẩn
        ngayDuKien: values.ngayDuKien.format("YYYY-MM-DD"),
        nguoiThucHien: values.donViKiemDinh,
        ghiChu: `${values.hinhThuc}: ${values.ghiChu || "Kiểm định định kỳ theo quy chuẩn an toàn Bộ Y tế"}`,
        trangThai: 0,
      };

      setSchedules((prev) => [...prev, newInspectionSchedule]);
      message.success("Đã lập lịch kiểm định / hiệu chuẩn thành công!");
      setIsInspectionModalOpen(false);
      formInspection.resetFields();
    } catch (_) {}
  };

  // Xuất kế hoạch kiểm định ra Excel
  const handleExportInspectionExcel = () => {
    const exportData = filteredInspectionDevices.map((d, idx) => ({
      "STT": idx + 1,
      "Mã định danh": d.maDinhDanh,
      "Tên thiết bị y tế": d.tenThietBi,
      "Khoa / Phòng sử dụng": d.tenKhoaPhong,
      "Cấp độ rủi ro": d.mucDoRuiRo,
      "Hình thức kiểm định / Hiệu chuẩn": d.loaiHinh,
      "Chu kỳ (Tháng)": d.chuKyThang,
      "Ngày kiểm định gần nhất": d.ngayKiemDinhGanNhat,
      "Hạn kiểm định tiếp theo": d.ngayHetHan,
      "Đơn vị thực hiện": d.donViKiemDinh,
      "Trạng thái": d.trangThaiKiemDinh === "ConHan" ? "Còn hạn" : d.trangThaiKiemDinh === "SapHetHan" ? "Sắp hết hạn" : d.trangThaiKiemDinh === "QuaHan" ? "Quá hạn" : "Không áp dụng",
    }));

    exportStyledExcel({
      title: "KẾ HOẠCH KIỂM ĐỊNH và HIỆU CHUẨN THIẾT BỊ Y TẾ BỆNH VIỆN",
      subtitle: "Theo Nghị định số 98/2021/NĐ-CP và Thông tư số 05/2022/TT-BYT",
      data: exportData,
      filename: `KeHoachKiemDinh_TTBYT_${dayjs().format("YYYYMMDD")}.xlsx`,
      sheetName: "LichKiemDinh",
      creator: "Kiều Đức Anh - Phòng Vật tư TTBYT",
    });
    message.success("Đã xuất kế hoạch kiểm định ra tệp Excel thành công!");
  };

  // Dữ liệu bảng kiểm định lọc
  const filteredInspectionDevices = inspectionDevices.filter((d) => {
    if (onlyMandatory) return d.batBuocKiemDinh;
    return true;
  });

  const columnsInspection = [
    {
      title: "Mã thiết bị",
      dataIndex: "maDinhDanh",
      width: 120,
      render: (v) => <Tag color="blue" style={{ fontFamily: "monospace", fontWeight: 600 }}>{v}</Tag>,
    },
    {
      title: "Tên thiết bị y tế",
      dataIndex: "tenThietBi",
      width: 260,
      ellipsis: { showTitle: false },
      render: (v, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={v}>
            <Text strong ellipsis style={{ color: "#0f4c81", display: "block", maxWidth: 240 }}>{v}</Text>
          </Tooltip>
          <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <EnvironmentOutlined />
            <span>{r.tenKhoaPhong} • Mức rủi ro:</span>
            <Tag color={r.mucDoRuiRo === "Loại D" ? "red" : r.mucDoRuiRo === "Loại C" ? "orange" : "cyan"} style={{ fontSize: 11, padding: "0 4px", margin: 0 }}>{r.mucDoRuiRo}</Tag>
          </div>
        </div>
      ),
    },
    {
      title: "Hình thức đo lường và kiểm định",
      dataIndex: "loaiHinh",
      width: 250,
      ellipsis: { showTitle: false },
      render: (v, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={v}>
            <Text ellipsis style={{ fontSize: 12, display: "block", maxWidth: 230 }}>{v}</Text>
          </Tooltip>
          <div style={{ fontSize: 11, color: "#8c8c8c" }}>
            Chu kỳ bắt buộc: <strong>{r.chuKyThang > 0 ? `${r.chuKyThang} tháng` : "Không bắt buộc"}</strong>
          </div>
        </div>
      ),
    },
    {
      title: "Ngày gần nhất",
      dataIndex: "ngayKiemDinhGanNhat",
      width: 125,
      render: (v) => (v && v !== "Không áp dụng" ? dayjs(v).format("DD/MM/YYYY") : <span style={{ color: "#8c8c8c" }}>{v}</span>),
    },
    {
      title: "Hạn tiếp theo",
      dataIndex: "ngayHetHan",
      width: 135,
      render: (v, r) => {
        if (!v || v === "Không áp dụng") return <span style={{ color: "#8c8c8c" }}>{v}</span>;
        const d = dayjs(v);
        const isPast = d.isBefore(dayjs(), "day");
        const isNear = d.diff(dayjs(), "day") <= 30 && !isPast;
        return (
          <div>
            <Text strong style={{ color: isPast ? "#ff4d4f" : isNear ? "#fa8c16" : "#52c41a" }}>
              {d.format("DD/MM/YYYY")}
            </Text>
            {isPast && <div style={{ fontSize: 11, color: "#ff4d4f" }}>Quá hạn {dayjs().diff(d, "day")} ngày</div>}
            {isNear && <div style={{ fontSize: 11, color: "#fa8c16" }}>Còn {d.diff(dayjs(), "day")} ngày</div>}
          </div>
        );
      },
    },
    {
      title: "Đơn vị thực hiện",
      dataIndex: "donViKiemDinh",
      width: 220,
      ellipsis: { showTitle: false },
      render: (v) => (
        <Tooltip title={v}>
          <Text ellipsis style={{ fontSize: 12, display: "block", maxWidth: 200 }}>{v}</Text>
        </Tooltip>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "trangThaiKiemDinh",
      width: 155,
      render: (v) => {
        if (v === "ConHan") return <Tag color="success" icon={<CheckCircleOutlined />}>Đạt - Còn hạn</Tag>;
        if (v === "SapHetHan") return <Tag color="warning" icon={<ClockCircleOutlined />}>Sắp đến hạn</Tag>;
        if (v === "QuaHan") return <Tag color="error" icon={<WarningOutlined />}>Quá hạn kiểm định</Tag>;
        return <Tag color="default">Không áp dụng</Tag>;
      },
    },
    {
      title: "Thao tác",
      key: "action",
      width: 120,
      fixed: "right",
      align: "center",
      render: (_, r) => (
        <Button
          size="small"
          type="primary"
          ghost
          icon={<PlusOutlined />}
          onClick={() => {
            formInspection.setFieldsValue({
              deviceId: r.id,
              donViKiemDinh: r.donViKiemDinh !== "Nội bộ bệnh viện" ? r.donViKiemDinh : "Viện Trang thiết bị và Công trình Y tế",
              hinhThuc: "Kiểm định định kỳ",
              ngayDuKien: dayjs().add(7, "day"),
            });
            setIsInspectionModalOpen(true);
          }}
        >
          Đặt lịch
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Tiêu đề trang */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <Title level={4} style={{ margin: 0, color: "#0f4c81" }}>
            <CalendarOutlined style={{ marginRight: 8 }} />
            Lịch Bảo Trì và Kiểm Định / Hiệu Chuẩn Thiết Bị Y Tế
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Quản trị toàn diện lịch bảo dưỡng định kỳ và kế hoạch kiểm định / hiệu chuẩn bắt buộc theo quy chuẩn Bộ Y tế
          </Text>
        </div>
        <Space>
          <Button
            icon={<FileExcelOutlined />}
            onClick={handleExportInspectionExcel}
            style={{ color: "#1e7e34", borderColor: "#1e7e34" }}
          >
            Xuất kế hoạch Excel
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsCreateModalOpen(true)}
            style={{ background: "#0f4c81", borderColor: "#0f4c81" }}
          >
            + Lập lịch bảo trì mới
          </Button>
        </Space>
      </div>

      {/* Phân hệ Tabs chính */}
      <Card bordered={false} style={{ borderRadius: 10, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: "calendar",
              label: (
                <span>
                  <CalendarOutlined /> Lịch Bảo Trì và Kiểm Định Toàn Viện
                </span>
              ),
              children: (
                <div>
                  {/* KPI thống kê lịch */}
                  <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
                    {[
                      { title: "Tổng số lịch bảo dưỡng", value: stats.total, icon: <CalendarOutlined style={{ color: "#0f4c81" }} /> },
                      { title: "Hôm nay cần thực hiện", value: stats.today, color: "#1677ff", icon: <ClockCircleOutlined /> },
                      { title: "Sắp tới (30 ngày)", value: stats.upcoming, color: "#faad14", icon: <ExclamationCircleOutlined /> },
                      { title: "Đã hoàn thành", value: stats.completed, color: "#52c41a", icon: <CheckCircleOutlined /> },
                    ].map((item, idx) => (
                      <Col key={idx} xs={12} sm={6}>
                        <Card bordered={false} style={{ borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                          <Statistic title={item.title} value={item.value} valueStyle={item.color ? { color: item.color } : {}} prefix={item.icon} />
                        </Card>
                      </Col>
                    ))}
                  </Row>

                  <Row gutter={[20, 20]}>
                    {/* Calendar chính */}
                    <Col xs={24} lg={16}>
                      <Card bordered={false} style={{ borderRadius: 8, border: "1px solid #e2e8f0" }}>
                        <Calendar
                          cellRender={(date, info) => {
                            if (info.type === "date") return dateCellRender(date);
                            return info.originNode;
                          }}
                          onSelect={onSelect}
                          style={{ borderRadius: 8 }}
                        />
                      </Card>
                    </Col>

                    {/* Bảng theo dõi bên phải */}
                    <Col xs={24} lg={8}>
                      {/* Lịch hôm nay */}
                      <Card
                        title={
                          <Space>
                            <BellOutlined style={{ color: "#0f4c81" }} />
                            <span>Lịch hôm nay</span>
                            <Badge count={todaySchedules.length} style={{ backgroundColor: "#0f4c81" }} />
                          </Space>
                        }
                        bordered={false}
                        style={{ borderRadius: 8, border: "1px solid #e2e8f0", marginBottom: 20 }}
                        styles={{ body: { padding: "8px 16px 16px" } }}
                      >
                        {todaySchedules.length === 0 ? (
                          <Text type="secondary" style={{ fontSize: 13 }}>Không có lịch bảo dưỡng nào cần thực hiện hôm nay</Text>
                        ) : (
                          <List
                            dataSource={todaySchedules}
                            renderItem={(item) => (
                              <List.Item style={{ padding: "8px 0" }}>
                                <List.Item.Meta
                                  avatar={
                                    <Avatar
                                      style={{ backgroundColor: item.trangThai === 1 ? "#1677ff" : "#e2e8f0", color: item.trangThai === 1 ? "#fff" : "#64748b" }}
                                      icon={<ToolOutlined />}
                                      size="small"
                                    />
                                  }
                                  title={<Text strong style={{ fontSize: 13 }}>{item.tenThietBi}</Text>}
                                  description={
                                    <div>
                                      <Tag color={LOAI_BT[item.loai]?.color} style={{ fontSize: 11 }}>{LOAI_BT[item.loai]?.label}</Tag>
                                      <Badge status={STATUS_MAP[item.trangThai]?.color} text={STATUS_MAP[item.trangThai]?.label} />
                                    </div>
                                  }
                                />
                              </List.Item>
                            )}
                          />
                        )}
                      </Card>

                      {/* 5 Lịch sắp tới */}
                      <Card
                        title={
                          <Space>
                            <ClockCircleOutlined style={{ color: "#faad14" }} />
                            <span>5 Lịch sắp tới</span>
                          </Space>
                        }
                        bordered={false}
                        style={{ borderRadius: 8, border: "1px solid #e2e8f0" }}
                        styles={{ body: { padding: "8px 16px 16px" } }}
                      >
                        <List
                          dataSource={upcomingSchedules}
                          renderItem={(item) => (
                            <List.Item style={{ padding: "8px 0" }}>
                              <List.Item.Meta
                                avatar={
                                  <Avatar
                                    style={{ backgroundColor: "#eff6ff", color: "#0f4c81", fontWeight: "bold", fontSize: 12 }}
                                    size="small"
                                  >
                                    {dayjs(item.ngayDuKien).format("DD")}
                                  </Avatar>
                                }
                                title={<Text strong style={{ fontSize: 13 }}>{item.tenThietBi}</Text>}
                                description={
                                  <div>
                                    <Text type="secondary" style={{ fontSize: 11 }}>{dayjs(item.ngayDuKien).format("DD/MM/YYYY")}</Text>
                                    <Tag color={LOAI_BT[item.loai]?.color} style={{ fontSize: 11, marginLeft: 6 }}>{LOAI_BT[item.loai]?.label}</Tag>
                                  </div>
                                }
                              />
                            </List.Item>
                          )}
                        />
                      </Card>
                    </Col>
                  </Row>
                </div>
              ),
            },
            {
              key: "inspection",
              label: (
                <span>
                  <SafetyCertificateOutlined style={{ color: "#0284c7" }} /> Lịch Kiểm Định và Hiệu Chuẩn Bắt Buộc (NĐ 98/2021)
                  {inspectionStats.overdue > 0 && (
                    <Badge count={inspectionStats.overdue} overflowCount={99} style={{ backgroundColor: "#ff4d4f", marginLeft: 6 }} />
                  )}
                </span>
              ),
              children: (
                <div>
                  <Alert
                    type="info"
                    showIcon
                    message="Quy định kiểm định an toàn và hiệu chuẩn thiết bị y tế (Nghị định 98/2021/NĐ-CP và Thông tư 05/2022/TT-BYT):"
                    description="Các thiết bị y tế thuộc nhóm rủi ro cao (Loại C, Loại D) như máy X-quang, máy gây mê, máy thở, máy sốc tim, monitor theo dõi bệnh nhân bắt buộc phải được kiểm định định kỳ bởi tổ chức kiểm định được Bộ Y tế chỉ định trước khi đưa vào vận hành và theo chu kỳ hàng năm."
                    style={{ marginBottom: 16 }}
                  />

                  {/* 4 Thẻ KPI Kiểm định */}
                  <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={12} sm={6}>
                      <Card bordered={false} style={{ borderRadius: 8, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                        <Statistic
                          title="Thiết bị bắt buộc kiểm định"
                          value={inspectionStats.totalRequired}
                          prefix={<SafetyCertificateOutlined style={{ color: "#0f4c81" }} />}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Card bordered={false} style={{ borderRadius: 8, background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
                        <Statistic
                          title="Còn hạn kiểm định (Đạt)"
                          value={inspectionStats.valid}
                          valueStyle={{ color: "#16a34a" }}
                          prefix={<CheckCircleOutlined />}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Card bordered={false} style={{ borderRadius: 8, background: "#fffbeb", border: "1px solid #fef08a" }}>
                        <Statistic
                          title="Sắp đến hạn (Trong 30 ngày)"
                          value={inspectionStats.expiring}
                          valueStyle={{ color: "#d97706" }}
                          prefix={<ClockCircleOutlined />}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Card bordered={false} style={{ borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca" }}>
                        <Statistic
                          title="Quá hạn kiểm định (Tạm dừng)"
                          value={inspectionStats.overdue}
                          valueStyle={{ color: "#dc2626" }}
                          prefix={<WarningOutlined />}
                        />
                      </Card>
                    </Col>
                  </Row>

                  {/* Thanh điều khiển bộ lọc */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
                    <Space align="center">
                      <Switch
                        checked={onlyMandatory}
                        onChange={setOnlyMandatory}
                        checkedChildren="Bắt buộc kiểm định"
                        unCheckedChildren="Tất cả thiết bị"
                      />
                      <Text style={{ fontSize: 13, fontWeight: 500 }}>
                        {onlyMandatory ? "Đang lọc: Chỉ hiển thị thiết bị cần thực hiện kiểm định / hiệu chuẩn" : "Hiển thị toàn bộ danh mục tài sản"}
                      </Text>
                    </Space>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => setIsInspectionModalOpen(true)}
                      style={{ background: "#0284c7", borderColor: "#0284c7" }}
                    >
                      + Lập lịch kiểm định / hiệu chuẩn
                    </Button>
                  </div>

                  {/* Bảng danh sách thiết bị kiểm định */}
                  <Table
                    columns={columnsInspection}
                    dataSource={filteredInspectionDevices}
                    rowKey="id"
                    pagination={{ pageSize: 8 }}
                    bordered
                    size="middle"
                    scroll={{ x: "max-content" }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Modal xem lịch theo ngày */}
      <Modal
        title={
          <Space>
            <CalendarOutlined style={{ color: "#0f4c81" }} />
            <span style={{ color: "#0f4c81", fontWeight: 600 }}>
              Lịch bảo trì ngày {modalDate?.format("DD/MM/YYYY")}
            </span>
          </Space>
        }
        open={!!modalDate}
        onCancel={() => setModalDate(null)}
        footer={[
          <Button key="close" onClick={() => setModalDate(null)}>Đóng</Button>
        ]}
        width={680}
      >
        {modalDate && (
          <Table
            columns={[
              {
                title: "Thiết bị y tế",
                dataIndex: "tenThietBi",
                width: 210,
                ellipsis: { showTitle: false },
                render: (v, r) => (
                  <div style={{ minWidth: 0 }}>
                    <Tooltip title={v}>
                      <Text strong ellipsis style={{ display: "block", maxWidth: 190 }}>{v}</Text>
                    </Tooltip>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      <EnvironmentOutlined style={{ marginRight: 4 }} />{r.tenKhoaPhong}
                    </div>
                  </div>
                ),
              },
              {
                title: "Loại hình",
                dataIndex: "loai",
                width: 160,
                render: (v) => <Tag color={LOAI_BT[v]?.color}>{LOAI_BT[v]?.label}</Tag>,
              },
              {
                title: "Người thực hiện",
                dataIndex: "nguoiThucHien",
                width: 170,
                ellipsis: { showTitle: false },
                render: (v) => (
                  <Tooltip title={v}>
                    <Space><UserOutlined /><Text ellipsis style={{ fontSize: 13, maxWidth: 130 }}>{v}</Text></Space>
                  </Tooltip>
                ),
              },
              {
                title: "Trạng thái",
                dataIndex: "trangThai",
                width: 130,
                render: (v) => <Badge status={STATUS_MAP[v]?.color} text={STATUS_MAP[v]?.label} />,
              },
            ]}
            dataSource={getListData(modalDate)}
            rowKey="id"
            pagination={false}
            size="small"
            scroll={{ x: "max-content" }}
          />
        )}
      </Modal>

      {/* Modal 1: Tạo lịch bảo trì định kỳ mới */}
      <Modal
        title={
          <Space>
            <PlusOutlined style={{ color: "#0f4c81" }} />
            <span style={{ color: "#0f4c81", fontWeight: 600 }}>Lập Lịch Bảo Trì Thiết Bị Mới</span>
          </Space>
        }
        open={isCreateModalOpen}
        onOk={handleSaveSchedule}
        onCancel={() => { setIsCreateModalOpen(false); form.resetFields(); }}
        okText="Tạo lịch"
        cancelText="Đóng"
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="tenThietBi" label="Tên thiết bị y tế" rules={[{ required: true, message: "Vui lòng nhập tên thiết bị" }]}>
            <Input placeholder="Ví dụ: Máy xét nghiệm sinh hóa tự động" />
          </Form.Item>
          <Form.Item name="tenKhoaPhong" label="Khoa / Phòng sử dụng" rules={[{ required: true, message: "Vui lòng nhập khoa phòng" }]}>
            <Input placeholder="Ví dụ: Khoa Xét nghiệm trung tâm" />
          </Form.Item>
          <Form.Item name="loai" label="Loại hình bảo dưỡng" rules={[{ required: true, message: "Vui lòng chọn loại hình" }]} initialValue={0}>
            <Select placeholder="Chọn loại hình bảo dưỡng...">
              {Object.entries(LOAI_BT).map(([k, v]) => (
                <Option key={k} value={Number(k)}>{v.label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="ngayDuKien" label="Ngày dự kiến thực hiện" rules={[{ required: true, message: "Vui lòng chọn ngày" }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} placeholder="Chọn ngày..." />
          </Form.Item>
          <Form.Item name="nguoiThucHien" label="Kỹ sư / Đơn vị kỹ thuật phụ trách" initialValue="KS. Kiều Đức Anh">
            <Input placeholder="Ví dụ: KS. Kiều Đức Anh hoặc Tên công ty kỹ thuật y tế" />
          </Form.Item>
          <Form.Item name="ghiChu" label="Nội dung bảo dưỡng / Yêu cầu kỹ thuật">
            <Input.TextArea rows={3} placeholder="Mô tả nội dung: kiểm tra cảm biến quang học, hiệu chỉnh thông số điện áp, bảo dưỡng khối nguồn..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal 2: Đặt lịch kiểm định / hiệu chuẩn cho thiết bị */}
      <Modal
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: "#0284c7" }} />
            <span style={{ color: "#0284c7", fontWeight: 600 }}>Đặt Lịch Kiểm Định và Hiệu Chuẩn Đo Lường</span>
          </Space>
        }
        open={isInspectionModalOpen}
        onOk={handleSaveInspection}
        onCancel={() => { setIsInspectionModalOpen(false); formInspection.resetFields(); }}
        okText="Lập lịch kiểm định"
        cancelText="Hủy bỏ"
        destroyOnClose
      >
        <Form form={formInspection} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="deviceId" label="Thiết bị y tế cần kiểm định" rules={[{ required: true, message: "Vui lòng chọn thiết bị" }]}>
            <Select placeholder="Chọn thiết bị y tế cần kiểm định...">
              {inspectionDevices.map((d) => (
                <Option key={d.id} value={d.id}>
                  [{d.maDinhDanh}] {d.tenThietBi} - {d.tenKhoaPhong} ({d.mucDoRuiRo})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="hinhThuc" label="Hình thức đo lường an toàn" initialValue="Kiểm định định kỳ">
            <Select>
              <Option value="Kiểm định định kỳ">Kiểm định định kỳ hàng năm (Nghị định 98)</Option>
              <Option value="Hiệu chuẩn đo lường">Hiệu chuẩn chuẩn đo lường (ĐLVN)</Option>
              <Option value="Kiểm định ban đầu">Kiểm định ban đầu trước khi đưa vào vận hành</Option>
              <Option value="Kiểm định sau sửa chữa">Kiểm định kỹ thuật sau đại tu / sửa chữa lớn</Option>
            </Select>
          </Form.Item>
          <Form.Item name="donViKiemDinh" label="Tổ chức / Đơn vị kiểm định chỉ định" rules={[{ required: true, message: "Nhập đơn vị kiểm định" }]} initialValue="Viện Trang thiết bị và Công trình Y tế (Bộ Y tế)">
            <Input placeholder="Ví dụ: Viện Trang thiết bị và Công trình Y tế, TT Kỹ thuật Đo lường 1" />
          </Form.Item>
          <Form.Item name="ngayDuKien" label="Ngày kiểm định dự kiến" rules={[{ required: true, message: "Chọn ngày kiểm định" }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} placeholder="Chọn ngày dự kiến..." />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú và Hồ sơ kỹ thuật kèm theo">
            <Input.TextArea rows={3} placeholder="Ghi chú: Chuẩn bị biên bản kiểm định lần trước, giấy chứng nhận an toàn bức xạ..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
