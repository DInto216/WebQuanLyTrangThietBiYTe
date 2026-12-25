import React, { useState, useEffect, useCallback } from "react";
import {
  Card, Calendar, Badge, Modal, Table, Button, Space, Tag, Typography,
  Select, Row, Col, Statistic, Tooltip, List, Avatar, Form, DatePicker,
  Input, message, Tabs, Switch, Alert
} from "antd";
import {
  CalendarOutlined, PlusOutlined, ToolOutlined, CheckCircleOutlined,
  ClockCircleOutlined, ExclamationCircleOutlined, ReloadOutlined,
  EnvironmentOutlined, UserOutlined, BellOutlined,
  SafetyCertificateOutlined, WarningOutlined, FileExcelOutlined
} from "@ant-design/icons";
import dayjs from "dayjs";
import apiClient from "../services/apiClient";
import ThietBiRemoteSelect from "../components/ThietBiRemoteSelect";
import { exportStyledExcel } from "../utils/excelExport";
import { useAuth } from "../context/AuthContext";
import { hasPermission, notifyPermissionDenied } from "../utils/permissionRules";

const { Title, Text } = Typography;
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

export default function LichBaoTri() {
  const { user, setIsLoginModalOpen } = useAuth();
  const [activeTab, setActiveTab] = useState("calendar");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [inspectionDevices, setInspectionDevices] = useState([]);
  const [onlyMandatory, setOnlyMandatory] = useState(true);
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [modalDate, setModalDate] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [formInspection] = Form.useForm();

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [btRes, kdRes] = await Promise.all([
        apiClient.get("/BaoTriKiemDinh/bao-tri"),
        apiClient.get("/BaoTriKiemDinh/kiem-dinh"),
      ]);

      if (btRes.data?.success && Array.isArray(btRes.data.data)) {
        const mappedSchedules = btRes.data.data.map((m) => {
          const note = m.ghiChu || "";
          const isKD = note.toLowerCase().includes("kiểm định") || note.toLowerCase().includes("hiệu chuẩn");
          return {
            ...m,
            loai: isKD ? 1 : 0,
            ngayDuKien: dayjs(m.ngayBaoTriDuKien).format("YYYY-MM-DD"),
          };
        });
        setSchedules(mappedSchedules);
      }

      if (kdRes.data?.success && Array.isArray(kdRes.data.data)) {
        const mappedInspections = kdRes.data.data.map((k) => ({
          id: k.id,
          thietBiId: k.thietBiId,
          maDinhDanh: k.maDinhDanh,
          tenThietBi: k.tenThietBi,
          tenKhoaPhong: k.tenKhoaPhong || "Khoa sử dụng",
          loaiHinh: k.loaiHinhText || "Kiểm định kỹ thuật",
          ngayKiemDinhGanNhat: k.ngayKiemDinh,
          ngayHetHan: k.ngayHetHan,
          donViKiemDinh: k.donViKiemDinh,
          trangThaiKiemDinh: k.mucDoCanhBao || "ConHan",
          batBuocKiemDinh: Boolean(k.canKiemDinh || k.canHieuChuan),
          ketQuaText: k.ketQuaText,
        }));
        setInspectionDevices(mappedInspections);
      }
    } catch (err) {
      console.error("Lỗi tải dữ liệu lịch bảo trì:", err);
      message.error("Không thể tải dữ liệu lịch bảo trì từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Thống kê lịch
  const getListData = (date) => {
    return schedules.filter((s) => dayjs(s.ngayDuKien).isSame(date, "day"));
  };

  const todaySchedules = getListData(dayjs());
  const upcomingSchedules = schedules
    .filter((s) => dayjs(s.ngayDuKien).isAfter(dayjs(), "day") && s.trangThai !== 2 && s.trangThai !== 3)
    .sort((a, b) => dayjs(a.ngayDuKien).diff(dayjs(b.ngayDuKien)))
    .slice(0, 5);

  const stats = {
    total: schedules.length,
    today: todaySchedules.length,
    upcoming: schedules.filter((s) => {
      const diff = dayjs(s.ngayDuKien).diff(dayjs().startOf("day"), "day");
      return diff > 0 && diff <= 30 && s.trangThai !== 2 && s.trangThai !== 3;
    }).length,
    completed: schedules.filter((s) => s.trangThai === 2).length,
  };

  // Thống kê kiểm định
  const inspectionStats = {
    totalRequired: inspectionDevices.filter((d) => d.batBuocKiemDinh).length,
    valid: inspectionDevices.filter((d) => d.trangThaiKiemDinh === "ConHan").length,
    expiring: inspectionDevices.filter((d) => d.trangThaiKiemDinh === "SapHetHan").length,
    overdue: inspectionDevices.filter((d) => d.trangThaiKiemDinh === "QuaHan").length,
  };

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

  // Lưu lịch bảo trì mới vào API
  const handleSaveSchedule = async () => {
    if (!hasPermission(user?.role, "baotri.create")) {
      notifyPermissionDenied(user, "baotri.create", () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const loaiLabel = LOAI_BT[values.loai]?.label || "Bảo trì định kỳ";
      const payload = {
        thietBiId: values.thietBiId,
        ngayBaoTriDuKien: values.ngayDuKien.toISOString(),
        nguoiThucHien: values.nguoiThucHien || user?.hoTen || "Kỹ sư Thiết bị",
        trangThai: 0,
        ghiChu: values.ghiChu ? `[${loaiLabel}] ${values.ghiChu}` : `[${loaiLabel}] Bảo dưỡng định kỳ`,
      };
      const res = await apiClient.post("/BaoTriKiemDinh/bao-tri", payload);
      if (res.data?.success) {
        message.success("Đã lập lịch bảo trì thiết bị thành công!");
        setIsCreateModalOpen(false);
        form.resetFields();
        await fetchAllData();
      }
    } catch (err) {
      if (err.response) {
        message.error(err.response?.data?.message || "Không thể lập lịch bảo trì.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Lưu lịch kiểm định/hiệu chuẩn mới vào API
  const handleSaveInspection = async () => {
    if (!hasPermission(user?.role, "baotri.create")) {
      notifyPermissionDenied(user, "baotri.create", () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const values = await formInspection.validateFields();
      setSubmitting(true);
      const payload = {
        thietBiId: values.thietBiId,
        ngayBaoTriDuKien: values.ngayDuKien.toISOString(),
        nguoiThucHien: values.donViKiemDinh,
        trangThai: 0,
        ghiChu: `[${values.hinhThuc}] ${values.ghiChu || "Kiểm định định kỳ theo quy chuẩn an toàn Bộ Y tế"}`,
      };
      const res = await apiClient.post("/BaoTriKiemDinh/bao-tri", payload);
      if (res.data?.success) {
        message.success("Đã lập lịch kiểm định / hiệu chuẩn thành công!");
        setIsInspectionModalOpen(false);
        formInspection.resetFields();
        await fetchAllData();
      }
    } catch (err) {
      if (err.response) {
        message.error(err.response?.data?.message || "Không thể lập lịch kiểm định.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Cập nhật nhanh trạng thái hoàn thành từ modal xem ngày
  const handleQuickComplete = async (record) => {
    if (!hasPermission(user?.role, "baotri.execute")) {
      notifyPermissionDenied(user, "baotri.execute", () => setIsLoginModalOpen(true));
      return;
    }
    try {
      const res = await apiClient.put(`/BaoTriKiemDinh/bao-tri/${record.id}`, {
        ngayBaoTriDuKien: record.ngayBaoTriDuKien,
        nguoiThucHien: record.nguoiThucHien || user?.hoTen || "",
        trangThai: 2,
        ghiChu: record.ghiChu ? `${record.ghiChu} (Đã hoàn thành)` : "Đã hoàn thành bảo trì",
      });
      if (res.data?.success) {
        message.success(`Đã hoàn thành lịch bảo trì thiết bị ${record.maDinhDanh}`);
        await fetchAllData();
      }
    } catch (err) {
      message.error(err.response?.data?.message || "Không thể cập nhật trạng thái.");
    }
  };

  const handleExportInspectionExcel = () => {
    const exportData = filteredInspectionDevices.map((d, idx) => ({
      "STT": idx + 1,
      "Mã định danh": d.maDinhDanh,
      "Tên thiết bị y tế": d.tenThietBi,
      "Khoa / Phòng sử dụng": d.tenKhoaPhong,
      "Hình thức kiểm định / Hiệu chuẩn": d.loaiHinh,
      "Ngày kiểm định gần nhất": d.ngayKiemDinhGanNhat ? dayjs(d.ngayKiemDinhGanNhat).format("DD/MM/YYYY") : "",
      "Hạn kiểm định tiếp theo": d.ngayHetHan ? dayjs(d.ngayHetHan).format("DD/MM/YYYY") : "",
      "Đơn vị thực hiện": d.donViKiemDinh,
      "Trạng thái": d.trangThaiKiemDinh === "ConHan" ? "Còn hạn" : d.trangThaiKiemDinh === "SapHetHan" ? "Sắp hết hạn" : "Quá hạn",
    }));

    exportStyledExcel({
      title: "KẾ HOẠCH KIỂM ĐỊNH VÀ HIỆU CHUẨN THIẾT BỊ Y TẾ BỆNH VIỆN",
      subtitle: "Bệnh viện Đa khoa MediAsset • Kế hoạch kiểm định và hiệu chuẩn",
      data: exportData,
      filename: `KeHoachKiemDinh_TTBYT_${dayjs().format("YYYYMMDD")}.xlsx`,
      sheetName: "LichKiemDinh",
      creator: user?.hoTen || "Phòng Vật tư TTBYT",
    });
    message.success("Đã xuất kế hoạch kiểm định ra tệp Excel thành công!");
  };

  const filteredInspectionDevices = inspectionDevices.filter((d) => {
    if (onlyMandatory) return d.batBuocKiemDinh;
    return true;
  });

  const columnsInspection = [
    {
      title: "Mã thiết bị",
      dataIndex: "maDinhDanh",
      width: 130,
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
          <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
            <EnvironmentOutlined />
            <span>{r.tenKhoaPhong}</span>
          </div>
        </div>
      ),
    },
    {
      title: "Hình thức đo lường và kiểm định",
      dataIndex: "loaiHinh",
      width: 210,
      ellipsis: { showTitle: false },
      render: (v, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={v}>
            <Text ellipsis style={{ fontSize: 12, display: "block", maxWidth: 195 }}>{v}</Text>
          </Tooltip>
          {r.ketQuaText && <div style={{ fontSize: 11, color: "#64748b" }}>Kết quả: <strong>{r.ketQuaText}</strong></div>}
        </div>
      ),
    },
    {
      title: "Ngày gần nhất",
      dataIndex: "ngayKiemDinhGanNhat",
      width: 125,
      render: (v) => (v ? dayjs(v).format("DD/MM/YYYY") : <span style={{ color: "#8c8c8c" }}>—</span>),
    },
    {
      title: "Hạn tiếp theo",
      dataIndex: "ngayHetHan",
      width: 135,
      render: (v) => {
        if (!v) return <span style={{ color: "#8c8c8c" }}>—</span>;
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
              thietBiId: r.thietBiId,
              donViKiemDinh: r.donViKiemDinh || "Viện Trang thiết bị và Công trình Y tế",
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <Title level={4} style={{ margin: 0, color: "#0f4c81" }}>
            <CalendarOutlined style={{ marginRight: 8 }} />
            Lịch Bảo Trì và Kiểm Định / Hiệu Chuẩn Thiết Bị Y Tế
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Quản trị toàn diện lịch bảo dưỡng định kỳ và kế hoạch kiểm định / hiệu chuẩn bắt buộc theo dữ liệu thực tế từ hệ thống
          </Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={fetchAllData} loading={loading}>
            Làm mới
          </Button>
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
            Lập lịch bảo trì mới
          </Button>
        </Space>
      </div>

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
                    <Col xs={24} lg={16}>
                      <Card bordered={false} style={{ borderRadius: 8, border: "1px solid #e2e8f0" }} loading={loading}>
                        <Calendar
                          value={selectedDate}
                          cellRender={(date, info) => {
                            if (info.type === "date") return dateCellRender(date);
                            return info.originNode;
                          }}
                          onSelect={onSelect}
                          style={{ borderRadius: 8 }}
                        />
                      </Card>
                    </Col>

                    <Col xs={24} lg={8}>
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
                        {upcomingSchedules.length === 0 ? (
                          <Text type="secondary" style={{ fontSize: 13 }}>Chưa có lịch bảo trì sắp tới.</Text>
                        ) : (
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
                        )}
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
                  <SafetyCertificateOutlined style={{ color: "#0284c7" }} /> Lịch Kiểm Định và Hiệu Chuẩn Bắt Buộc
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
                    message="Quy định kiểm định an toàn và hiệu chuẩn thiết bị y tế:"
                    description="Các thiết bị y tế thuộc nhóm rủi ro cao (Loại C, Loại D) như máy X-quang, máy gây mê, máy thở, máy sốc tim, monitor theo dõi bệnh nhân bắt buộc phải được kiểm định định kỳ bởi tổ chức kiểm định được Bộ Y tế chỉ định."
                    style={{ marginBottom: 16 }}
                  />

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

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
                    <Space align="center">
                      <Switch
                        checked={onlyMandatory}
                        onChange={setOnlyMandatory}
                        checkedChildren="Bắt buộc kiểm định"
                        unCheckedChildren="Tất cả thiết bị"
                      />
                      <Text style={{ fontSize: 13, fontWeight: 500 }}>
                        {onlyMandatory ? "Đang lọc: Chỉ hiển thị thiết bị cần thực hiện kiểm định / hiệu chuẩn" : "Hiển thị toàn bộ hồ sơ kiểm định"}
                      </Text>
                    </Space>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => setIsInspectionModalOpen(true)}
                      style={{ background: "#0284c7", borderColor: "#0284c7" }}
                    >
                      Lập lịch kiểm định / hiệu chuẩn
                    </Button>
                  </div>

                  <Table
                    columns={columnsInspection}
                    dataSource={filteredInspectionDevices}
                    rowKey="id"
                    loading={loading}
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
        footer={[<Button key="close" onClick={() => setModalDate(null)}>Đóng</Button>]}
        width={760}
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
                width: 155,
                render: (v) => <Tag color={LOAI_BT[v]?.color}>{LOAI_BT[v]?.label}</Tag>,
              },
              {
                title: "Người thực hiện",
                dataIndex: "nguoiThucHien",
                width: 155,
                ellipsis: { showTitle: false },
                render: (v) => (
                  <Tooltip title={v}>
                    <Space><UserOutlined /><Text ellipsis style={{ fontSize: 13, maxWidth: 120 }}>{v || "—"}</Text></Space>
                  </Tooltip>
                ),
              },
              {
                title: "Trạng thái",
                dataIndex: "trangThai",
                width: 125,
                render: (v) => <Badge status={STATUS_MAP[v]?.color} text={STATUS_MAP[v]?.label} />,
              },
              {
                title: "Thao tác",
                key: "action",
                width: 105,
                align: "center",
                render: (_, r) =>
                  r.trangThai !== 2 && r.trangThai !== 3 ? (
                    <Button size="small" type="primary" ghost onClick={() => handleQuickComplete(r)}>
                      Hoàn thành
                    </Button>
                  ) : null,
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
        confirmLoading={submitting}
        onCancel={() => { setIsCreateModalOpen(false); form.resetFields(); }}
        okText="Tạo lịch"
        cancelText="Đóng"
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="thietBiId" label="Thiết bị y tế" rules={[{ required: true, message: "Vui lòng chọn thiết bị" }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị..."
              disableItem={(d) =>
                d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                d.trangThai === "ChoThuHoi" || d.trangThai === "ChoThanhLy" || d.trangThai === "DaThanhLy"
              }
            />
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
          <Form.Item name="nguoiThucHien" label="Kỹ sư / Đơn vị kỹ thuật phụ trách" initialValue={user?.hoTen || "Kỹ sư Thiết bị"}>
            <Input placeholder="Ví dụ: Kỹ sư Thiết bị hoặc Tên công ty kỹ thuật y tế" />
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
        confirmLoading={submitting}
        onCancel={() => { setIsInspectionModalOpen(false); formInspection.resetFields(); }}
        okText="Lập lịch kiểm định"
        cancelText="Hủy bỏ"
        destroyOnClose
      >
        <Form form={formInspection} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="thietBiId" label="Thiết bị y tế cần kiểm định" rules={[{ required: true, message: "Vui lòng chọn thiết bị" }]}>
            <ThietBiRemoteSelect
              placeholder="Tìm mã định danh hoặc tên thiết bị..."
              disableItem={(d) =>
                d.trangThai === 4 || d.trangThai === 5 || d.trangThai === 6 ||
                d.trangThai === "ChoThuHoi" || d.trangThai === "ChoThanhLy" || d.trangThai === "DaThanhLy"
              }
            />
          </Form.Item>
          <Form.Item name="hinhThuc" label="Hình thức đo lường an toàn" initialValue="Kiểm định định kỳ">
            <Select>
              <Option value="Kiểm định định kỳ">Kiểm định định kỳ hàng năm</Option>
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
