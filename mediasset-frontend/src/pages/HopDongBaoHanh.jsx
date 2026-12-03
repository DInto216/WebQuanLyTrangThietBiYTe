import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Typography,
  Input,
  Select,
  Modal,
  Form,
  DatePicker,
  InputNumber,
  Row,
  Col,
  Tooltip,
  Badge,
  Statistic,
  Progress,
  Alert,
  Drawer,
  message,
  Descriptions,
  Divider,
} from "antd";
import {
  PlusOutlined,
  ReloadOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  SafetyCertificateOutlined,
  PhoneOutlined,
  MailOutlined,
  MedicineBoxOutlined,
  InfoCircleOutlined,
  FileExcelOutlined,
  PrinterOutlined,
  FilePdfOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import apiClient from "../services/apiClient";
import { useAuth } from "../context/AuthContext";
import { exportStyledExcel } from "../utils/excelExport";
import { exportElementToPdf, printHtmlElement } from "../utils/pdfExport";

const { Title, Text } = Typography;
const { Option } = Select;
const { Search } = Input;

const LOAI_HD = {
  0: { label: "Bảo hành thiết bị", color: "blue" },
  1: { label: "Bảo trì định kỳ", color: "geekblue" },
  2: { label: "Hợp đồng dịch vụ toàn diện", color: "purple" },
  3: { label: "Thuê thiết bị", color: "orange" },
  4: { label: "Hợp đồng sửa chữa đột xuất", color: "volcano" },
};

const TRANG_THAI_HD = {
  0: { label: "Còn hiệu lực", color: "success" },
  1: { label: "Sắp hết hạn (≤ 30 ngày)", color: "warning" },
  2: { label: "Đã hết hạn", color: "error" },
};

const formatVND = (v) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(v || 0);

const HopDongBaoHanh = () => {
  const { user } = useAuth();
  const canManage =
    user?.role === "Admin" ||
    user?.role === "KeToanTaiSan" ||
    user?.role === "KySuThietBi";

  const [contracts, setContracts] = useState([]);
  const [devicesList, setDevicesList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [stats, setStats] = useState({
    tongSoHopDong: 0,
    conHieuLuc: 0,
    sapHetHan: 0,
    daHetHan: 0,
    tongGiaTri: 0,
  });

  const [search, setSearch] = useState("");
  const [filterLoai, setFilterLoai] = useState(undefined);
  const [filterTT, setFilterTT] = useState(undefined);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [editing, setEditing] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [form] = Form.useForm();

  // Tải danh sách hợp đồng từ API
  const fetchContracts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (filterLoai !== undefined) params.loaiHopDong = filterLoai;
      if (filterTT !== undefined) params.trangThai = filterTT;

      const res = await apiClient.get("/HopDongBaoHanh", { params });
      if (res.data?.success) {
        setContracts(res.data.data);
      }
    } catch (err) {
      console.error("Lỗi khi tải hợp đồng:", err);
      message.error("Không thể tải danh sách hợp đồng từ máy chủ");
    } finally {
      setLoading(false);
    }
  }, [search, filterLoai, filterTT]);

  // Tải thống kê
  const fetchStats = useCallback(async () => {
    try {
      const res = await apiClient.get("/HopDongBaoHanh/thong-ke");
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.warn("Lỗi khi tải thống kê hợp đồng:", err);
    }
  }, []);

  // Tải danh mục thiết bị để chọn liên kết
  const fetchDevices = useCallback(async () => {
    try {
      const res = await apiClient.get("/ThietBi", { params: { pageSize: 100 } });
      if (res.data?.success) {
        setDevicesList(res.data.data.items || []);
      }
    } catch (err) {
      console.warn("Lỗi khi nạp danh sách thiết bị cho hợp đồng:", err);
    }
  }, []);

  useEffect(() => {
    fetchContracts();
    fetchStats();
    fetchDevices();
  }, [fetchContracts, fetchStats, fetchDevices]);

  // Nạp mẫu dữ liệu kiểm thử
  const handleFillSample = () => {
    const randomCode = `HD-BH-2026-${Math.floor(100 + Math.random() * 900)}`;
    const sampleDeviceCodes = devicesList.slice(0, 2).map((d) => d.maDinhDanh);

    form.setFieldsValue({
      soHopDong: randomCode,
      loaiHopDong: 2, // Hợp đồng dịch vụ toàn diện
      tenNhaCungCap: "Công ty TNHH Thiết bị Y tế GE Healthcare Việt Nam",
      sdtNCC: "024.3974.8888",
      emailNCC: "service.vietnam@gehealthcare.com",
      moTa: "Gói bảo hành vàng 24 tháng toàn diện cho hệ thống máy chụp CT Scanner và Monitor đa thông số. Bao gồm thay thế linh kiện chính hãng miễn phí và bảo trì định kỳ 04 lần/năm.",
      thietBiLienQuan: sampleDeviceCodes,
      ngayBatDau: dayjs(),
      ngayKetThuc: dayjs().add(2, "year"),
      giaTriHopDong: 180000000,
      soLanBaoTri: 8,
      ghiChu: "Cam kết kỹ sư hãng có mặt xử lý sự cố trong vòng 04 giờ từ khi nhận thông báo. Cung cấp máy mượn tương đương nếu thời gian sửa chữa vượt quá 48 giờ.",
    });
    message.info("Đã nạp dữ liệu mẫu hợp đồng dịch vụ toàn diện.");
  };

  const handleOpenCreate = () => {
    setEditing(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      ngayBatDau: dayjs(record.ngayBatDau),
      ngayKetThuc: dayjs(record.ngayKetThuc),
      thietBiLienQuan: record.thietBiLienQuan || [],
    });
    setIsModalOpen(true);
  };

  const handleOpenDetail = (record) => {
    setSelectedContract(record);
    setIsDetailOpen(true);
  };

  const handleOpenPrint = (record) => {
    setSelectedContract(record);
    setIsPrintModalOpen(true);
  };

  const handleDelete = (id) => {
    Modal.confirm({
      title: "Xác nhận xóa hợp đồng",
      content: "Bạn có chắc chắn muốn xóa hợp đồng này khỏi cơ sở dữ liệu?",
      okText: "Xóa",
      okType: "danger",
      cancelText: "Hủy",
      onOk: async () => {
        try {
          const res = await apiClient.delete(`/HopDongBaoHanh/${id}`);
          if (res.data?.success) {
            message.success("Đã xóa hợp đồng thành công");
            fetchContracts();
            fetchStats();
          }
        } catch (err) {
          message.error(err.response?.data?.message || "Không thể xóa hợp đồng");
        }
      },
    });
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setFormSubmitting(true);

      const payload = {
        soHopDong: values.soHopDong.trim(),
        tenNhaCungCap: values.tenNhaCungCap.trim(),
        sdtNCC: values.sdtNCC?.trim(),
        emailNCC: values.emailNCC?.trim(),
        loaiHopDong: values.loaiHopDong,
        moTa: values.moTa?.trim(),
        ngayBatDau: values.ngayBatDau.toISOString(),
        ngayKetThuc: values.ngayKetThuc.toISOString(),
        giaTriHopDong: values.giaTriHopDong || 0,
        soLanBaoTri: values.soLanBaoTri || 0,
        ghiChu: values.ghiChu?.trim(),
        thietBiLienQuan: values.thietBiLienQuan || [],
      };

      if (editing) {
        const res = await apiClient.put(`/HopDongBaoHanh/${editing.id}`, payload);
        if (res.data?.success) {
          message.success("Cập nhật hợp đồng thành công");
        }
      } else {
        const res = await apiClient.post("/HopDongBaoHanh", payload);
        if (res.data?.success) {
          message.success("Tạo mới hợp đồng thành công");
        }
      }

      setIsModalOpen(false);
      fetchContracts();
      fetchStats();
    } catch (err) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || "Có lỗi khi lưu hợp đồng");
    } finally {
      setFormSubmitting(false);
    }
  };

  // Xuất Excel danh sách hợp đồng
  const handleExportExcel = () => {
    if (contracts.length === 0) {
      message.warning("Không có dữ liệu hợp đồng để xuất Excel.");
      return;
    }
    const headers = [
      "STT",
      "Số Hợp Đồng",
      "Loại Hợp Đồng",
      "Nhà Cung Cấp / Đối Tác",
      "Số Điện Thoại",
      "Email Hỗ Trợ",
      "Giá Trị HĐ (VNĐ)",
      "Ngày Bắt Đầu",
      "Ngày Kết Thúc",
      "Thời Hạn Còn Lại",
      "Trạng Thái",
      "Thiết Bị Áp Dụng",
    ];

    const excelData = contracts.map((c, i) => [
      i + 1,
      c.soHopDong || "",
      LOAI_HD[c.loaiHopDong]?.label || "Hợp đồng dịch vụ",
      c.tenNhaCungCap || "",
      c.sdtNCC || "",
      c.emailNCC || "",
      Number(c.giaTriHopDong) || 0,
      c.ngayBatDau ? dayjs(c.ngayBatDau).format("DD/MM/YYYY") : "",
      c.ngayKetThuc ? dayjs(c.ngayKetThuc).format("DD/MM/YYYY") : "",
      c.soNgayConLai < 0 ? `Quá hạn ${Math.abs(c.soNgayConLai)} ngày` : `${c.soNgayConLai} ngày`,
      TRANG_THAI_HD[c.trangThai]?.label || c.trangThaiText || "Còn hiệu lực",
      (c.thietBiLienQuan || []).join(", "),
    ]);

    exportStyledExcel({
      fileName: "Danh_Sach_Hop_Dong_Bao_Hanh_2026",
      sheetName: "Hợp Đồng Bảo Hành",
      title: "DANH MỤC HỢP ĐỒNG BẢO HÀNH và BẢO TRÌ TRANG THIẾT BỊ Y TẾ",
      subTitle: "HỆ THỐNG QUẢN LÝ TÀI SẢN KỸ THUẬT BỆNH VIỆN MEDIASSET",
      headers,
      data: excelData,
      author: user?.hoTen || "Phòng Vật tư TTBYT",
      columnWidths: [6, 20, 24, 34, 16, 26, 18, 14, 14, 16, 18, 28],
      signatures: true,
    });
    message.success(`Đã xuất báo cáo Excel thành công cho ${contracts.length} hợp đồng!`);
  };

  // In / Xuất PDF Phụ lục cam kết hợp đồng
  const handleExecutePrint = () => {
    printHtmlElement("print-hop-dong-area", {
      title: `PhuLuc_HopDong_${selectedContract?.soHopDong || "TTBYT"}`,
      landscape: false,
    });
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    message.loading({ content: "Đang tạo file PDF Phụ lục hợp đồng...", key: "pdfHD" });
    try {
      await exportElementToPdf("print-hop-dong-area", `PhuLuc_HopDong_${selectedContract?.soHopDong || "TTBYT"}`, { landscape: false });
      message.success({ content: "Xuất file PDF thành công!", key: "pdfHD" });
    } catch {
      message.error({ content: "Lỗi khi tạo file PDF.", key: "pdfHD" });
    } finally {
      setExportingPdf(false);
    }
  };

  const columns = [
    {
      title: "Số hợp đồng",
      dataIndex: "soHopDong",
      width: 170,
      render: (v, r) => (
        <div>
          <Text strong style={{ color: "#0f4c81", fontFamily: "monospace", fontSize: 13 }}>
            {v}
          </Text>
          <div>
            {LOAI_HD[r.loaiHopDong] && (
              <Tag color={LOAI_HD[r.loaiHopDong].color} style={{ fontSize: 11, marginTop: 2 }}>
                {LOAI_HD[r.loaiHopDong].label}
              </Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Nhà cung cấp / Đơn vị dịch vụ",
      dataIndex: "tenNhaCungCap",
      width: 240,
      ellipsis: { showTitle: false },
      render: (v, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={v}>
            <Text strong ellipsis style={{ color: "#1e293b", display: "block", maxWidth: 220 }}>{v}</Text>
          </Tooltip>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2, display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {r.sdtNCC && (
              <span>
                <PhoneOutlined style={{ marginRight: 4 }} />
                {r.sdtNCC}
              </span>
            )}
            {r.emailNCC && (
              <Tooltip title={r.emailNCC}>
                <Text type="secondary" ellipsis style={{ fontSize: 12, maxWidth: 160 }}>
                  <MailOutlined style={{ marginRight: 4 }} />
                  {r.emailNCC}
                </Text>
              </Tooltip>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Nội dung và Thiết bị liên quan",
      dataIndex: "moTa",
      width: 260,
      ellipsis: { showTitle: false },
      render: (v, r) => (
        <div style={{ minWidth: 0 }}>
          <Tooltip title={v || "Không có mô tả"}>
            <Text ellipsis style={{ fontSize: 13, display: "block", maxWidth: 240 }}>{v || "Không có mô tả"}</Text>
          </Tooltip>
          {r.thietBiLienQuan && r.thietBiLienQuan.length > 0 && (
            <div style={{ marginTop: 4, display: "flex", flexWrap: "wrap", gap: 4 }}>
              {r.thietBiLienQuan.map((code) => (
                <Tag key={code} color="cyan" style={{ fontSize: 11, fontFamily: "monospace", margin: 0 }}>
                  <MedicineBoxOutlined style={{ marginRight: 3 }} />
                  {code}
                </Tag>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Giá trị hợp đồng",
      dataIndex: "giaTriHopDong",
      width: 150,
      render: (v) => <Text strong style={{ color: "#0f4c81" }}>{formatVND(v)}</Text>,
    },
    {
      title: "Thời hạn và Hiệu lực",
      key: "thoiHan",
      width: 175,
      render: (_, r) => {
        const total = dayjs(r.ngayKetThuc).diff(dayjs(r.ngayBatDau), "day");
        const used = dayjs().diff(dayjs(r.ngayBatDau), "day");
        const pct = Math.max(0, Math.min(100, Math.round((used / total) * 100)));
        const days = r.soNgayConLai;

        return (
          <div>
            <Text style={{ fontSize: 12, display: "block" }}>
              {dayjs(r.ngayBatDau).format("DD/MM/YYYY")} - {dayjs(r.ngayKetThuc).format("DD/MM/YYYY")}
            </Text>
            <Progress
              percent={pct}
              size="small"
              strokeColor={days < 0 ? "#ff4d4f" : days <= 30 ? "#faad14" : "#52c41a"}
              showInfo={false}
              style={{ margin: "4px 0" }}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: days < 0 ? "#ff4d4f" : days <= 30 ? "#d46b08" : "#389e0d",
              }}
            >
              {days < 0 ? `Quá hạn ${Math.abs(days)} ngày` : `Còn hiệu lực ${days} ngày`}
            </Text>
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 140,
      render: (_, r) => {
        const info = TRANG_THAI_HD[r.trangThai] || { label: r.trangThaiText, color: "default" };
        return <Badge status={info.color} text={info.label} />;
      },
    },
    {
      title: "Thao tác",
      key: "action",
      width: 150,
      fixed: "right",
      align: "center",
      render: (_, r) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleOpenDetail(r)}
            />
          </Tooltip>
          <Tooltip title="In Phụ lục Cam kết">
            <Button
              type="text"
              icon={<PrinterOutlined />}
              style={{ color: "#0f4c81" }}
              onClick={() => handleOpenPrint(r)}
            />
          </Tooltip>
          {canManage && (
            <>
              <Tooltip title="Chỉnh sửa">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => handleOpenEdit(r)}
                />
              </Tooltip>
              <Tooltip title="Xóa hợp đồng">
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => handleDelete(r.id)}
                />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Tiêu đề và Nút thêm mới */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: "#0f4c81" }}>
            <FileTextOutlined style={{ marginRight: 8 }} />
            Quản Lý Hợp Đồng và Bảo Hành Thiết Bị Y Tế
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Theo dõi hợp đồng bảo hành thiết bị, kế hoạch dịch vụ bảo trì định kỳ và cảnh báo thời hạn từ nhà cung cấp
          </Text>
        </div>
        <Space wrap>
          <Button icon={<FileExcelOutlined />} onClick={handleExportExcel} style={{ backgroundColor: "#16a34a", color: "#fff", borderColor: "#16a34a" }}>
            Xuất Excel
          </Button>
          {canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreate}
              style={{ background: "#0f4c81" }}
            >
              Thêm hợp đồng mới
            </Button>
          )}
        </Space>
      </div>

      {/* Thẻ Thống kê tổng quan */}
      <Row gutter={[16, 16]}>
        {[
          {
            title: "Tổng số hợp đồng",
            value: stats.tongSoHopDong,
            icon: <FileTextOutlined style={{ color: "#0f4c81" }} />,
          },
          {
            title: "Còn hiệu lực",
            value: stats.conHieuLuc,
            color: "#52c41a",
            icon: <CheckCircleOutlined style={{ color: "#52c41a" }} />,
          },
          {
            title: "Sắp hết hạn (≤ 30 ngày)",
            value: stats.sapHetHan,
            color: "#faad14",
            icon: <ClockCircleOutlined style={{ color: "#faad14" }} />,
          },
          {
            title: "Đã hết hạn",
            value: stats.daHetHan,
            color: "#ff4d4f",
            icon: <SafetyCertificateOutlined style={{ color: "#ff4d4f" }} />,
          },
        ].map((item, idx) => (
          <Col key={idx} xs={12} sm={6}>
            <Card
              bordered={false}
              style={{
                borderRadius: 10,
                boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                borderTop: item.color ? `3px solid ${item.color}` : "3px solid #0f4c81",
              }}
            >
              <Statistic
                title={<span style={{ fontSize: "12.5px" }}>{item.title}</span>}
                value={item.value}
                valueStyle={item.color ? { color: item.color, fontWeight: 700 } : { fontWeight: 700 }}
                prefix={item.icon}
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* Bộ lọc và Tìm kiếm */}
      <Card
        bordered={false}
        style={{ borderRadius: 10, boxShadow: "0 2px 8px rgba(0,0,0,0.06)", padding: "4px 0" }}
      >
        <Row gutter={[12, 12]} align="middle">
          <Col flex="auto">
            <Search
              placeholder="Tìm theo Số HĐ, Tên nhà cung cấp, nội dung..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onSearch={fetchContracts}
              allowClear
              style={{ maxWidth: 380 }}
            />
          </Col>
          <Col>
            <Space wrap>
              <Select
                placeholder="Loại hợp đồng"
                value={filterLoai}
                onChange={(val) => setFilterLoai(val)}
                allowClear
                style={{ width: 190 }}
              >
                {Object.entries(LOAI_HD).map(([k, v]) => (
                  <Option key={k} value={Number(k)}>
                    {v.label}
                  </Option>
                ))}
              </Select>
              <Select
                placeholder="Trạng thái hiệu lực"
                value={filterTT}
                onChange={(val) => setFilterTT(val)}
                allowClear
                style={{ width: 175 }}
              >
                {Object.entries(TRANG_THAI_HD).map(([k, v]) => (
                  <Option key={k} value={Number(k)}>
                    {v.label}
                  </Option>
                ))}
              </Select>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => {
                  setSearch("");
                  setFilterLoai(undefined);
                  setFilterTT(undefined);
                }}
              >
                Làm mới
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Bảng Hợp Đồng */}
      <Card
        bordered={false}
        style={{ borderRadius: 10, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        <Table
          columns={columns}
          dataSource={contracts}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 8,
            showTotal: (total) => `Tổng số ${total} hợp đồng`,
          }}
          scroll={{ x: "max-content" }}
        />
      </Card>

      {/* Modal Thêm / Chỉnh Sửa Hợp Đồng */}
      <Modal
        title={
          <Space>
            <FileTextOutlined style={{ color: "#0f4c81" }} />
            <span style={{ color: "#0f4c81", fontWeight: 600 }}>
              {editing ? "Cập nhật hợp đồng" : "Thêm mới hợp đồng dịch vụ / bảo hành"}
            </span>
          </Space>
        }
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        confirmLoading={formSubmitting}
        okText={editing ? "Lưu thay đổi" : "Tạo hợp đồng"}
        cancelText="Đóng"
        width={700}
        destroyOnClose
      >
        <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 8, padding: "10px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: "#0369a1", fontSize: 13 }}>
            Thiết lập điều khoản SLA dịch vụ và các trang thiết bị y tế bảo đảm.
          </Text>
          <Button size="small" type="dashed" onClick={handleFillSample}>
            Nạp mẫu kiểm thử
          </Button>
        </div>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="soHopDong"
                label="Số hợp đồng"
                rules={[{ required: true, message: "Vui lòng nhập số hợp đồng" }]}
              >
                <Input placeholder="VD: HD-BH-2026-001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="loaiHopDong"
                label="Loại hợp đồng"
                rules={[{ required: true, message: "Vui lòng chọn loại hợp đồng" }]}
                initialValue={0}
              >
                <Select placeholder="Chọn loại hợp đồng...">
                  {Object.entries(LOAI_HD).map(([k, v]) => (
                    <Option key={k} value={Number(k)}>
                      {v.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="tenNhaCungCap"
            label="Nhà cung cấp / Đơn vị thực hiện dịch vụ"
            rules={[{ required: true, message: "Vui lòng nhập tên nhà cung cấp" }]}
          >
            <Input placeholder="Tên công ty, hãng sản xuất hoặc đơn vị bảo trì..." />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="sdtNCC" label="Số điện thoại liên hệ hotline">
                <Input prefix={<PhoneOutlined />} placeholder="024.xxx.xxxx / 09xx..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="emailNCC" label="Email hỗ trợ kỹ thuật">
                <Input prefix={<MailOutlined />} placeholder="service@company.com" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="moTa"
            label="Nội dung và phạm vi thỏa thuận kỹ thuật"
            rules={[{ required: true, message: "Vui lòng nhập mô tả hợp đồng" }]}
          >
            <Input.TextArea
              rows={2}
              placeholder="Mô tả phạm vi gói bảo hành, điều khoản sửa chữa, linh kiện thay thế..."
            />
          </Form.Item>

          <Form.Item
            name="thietBiLienQuan"
            label="Trang thiết bị y tế thuộc phạm vi hợp đồng"
          >
            <Select
              mode="multiple"
              placeholder="Chọn các thiết bị y tế trong hệ thống..."
              allowClear
              style={{ width: "100%" }}
            >
              {devicesList.map((d) => (
                <Option key={d.maDinhDanh} value={d.maDinhDanh}>
                  {d.maDinhDanh} - {d.tenThietBi} ({d.model})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="ngayBatDau"
                label="Ngày bắt đầu hiệu lực"
                rules={[{ required: true, message: "Chọn ngày bắt đầu" }]}
                initialValue={dayjs()}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="ngayKetThuc"
                label="Ngày kết thúc / Hết hạn"
                rules={[{ required: true, message: "Chọn ngày kết thúc" }]}
                initialValue={dayjs().add(1, "year")}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="giaTriHopDong" label="Giá trị hợp đồng (VNĐ)">
                <InputNumber
                  style={{ width: "100%" }}
                  min={0}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                  parser={(v) => v.replace(/,/g, "")}
                  placeholder="VD: 150,000,000"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="soLanBaoTri" label="Số lần bảo trì cam kết">
                <InputNumber style={{ width: "100%" }} min={0} placeholder="VD: 4 lần / năm" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="ghiChu" label="Ghi chú và điều khoản phụ lục">
            <Input.TextArea
              rows={2}
              placeholder="Các thỏa thuận SLA phản hồi, giờ công kỹ thuật viên, linh kiện bảo hiểm..."
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Drawer Chi tiết Hợp Đồng */}
      <Drawer
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: "#0f4c81", fontSize: 18 }} />
            <span style={{ fontWeight: 700, color: "#0f4c81" }}>Chi tiết Hồ sơ Hợp đồng</span>
          </Space>
        }
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        width={560}
        extra={
          canManage && (
            <Space>
              <Button
                icon={<PrinterOutlined />}
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenPrint(selectedContract);
                }}
              >
                In Phụ Lục
              </Button>
              <Button
                type="primary"
                ghost
                onClick={() => {
                  setIsDetailOpen(false);
                  handleOpenEdit(selectedContract);
                }}
              >
                <EditOutlined /> Chỉnh sửa
              </Button>
            </Space>
          )
        }
      >
        {selectedContract && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div
              style={{
                padding: "14px 18px",
                borderRadius: 10,
                background:
                  selectedContract.trangThai === 0
                    ? "linear-gradient(135deg, #f0fdf4, #dcfce7)"
                    : selectedContract.trangThai === 1
                    ? "linear-gradient(135deg, #fffbeb, #fef3c7)"
                    : "linear-gradient(135deg, #fef2f2, #fee2e2)",
                border: `1px solid ${
                  selectedContract.trangThai === 0
                    ? "#86efac"
                    : selectedContract.trangThai === 1
                    ? "#fcd34d"
                    : "#fca5a5"
                }`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text strong style={{ fontSize: 16, fontFamily: "monospace", color: "#0f4c81" }}>
                  {selectedContract.soHopDong}
                </Text>
                <Badge
                  status={TRANG_THAI_HD[selectedContract.trangThai]?.color}
                  text={TRANG_THAI_HD[selectedContract.trangThai]?.label}
                />
              </div>
              <Tag
                color={LOAI_HD[selectedContract.loaiHopDong]?.color}
                style={{ marginTop: 8, fontSize: 12 }}
              >
                {LOAI_HD[selectedContract.loaiHopDong]?.label}
              </Tag>
            </div>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Nhà cung cấp / Đối tác">
                <Text strong>{selectedContract.tenNhaCungCap}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại liên hệ">
                <PhoneOutlined style={{ marginRight: 6, color: "#0f4c81" }} />
                {selectedContract.sdtNCC || "Chưa cập nhật"}
              </Descriptions.Item>
              <Descriptions.Item label="Email liên hệ">
                <MailOutlined style={{ marginRight: 6, color: "#0f4c81" }} />
                {selectedContract.emailNCC || "Chưa cập nhật"}
              </Descriptions.Item>
              <Descriptions.Item label="Nội dung dịch vụ">
                {selectedContract.moTa}
              </Descriptions.Item>
              <Descriptions.Item label="Giá trị hợp đồng">
                <Text strong style={{ color: "#0f4c81", fontSize: 15 }}>
                  {formatVND(selectedContract.giaTriHopDong)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Thời hạn hiệu lực">
                {dayjs(selectedContract.ngayBatDau).format("DD/MM/YYYY")} -{" "}
                {dayjs(selectedContract.ngayKetThuc).format("DD/MM/YYYY")}
                <div style={{ marginTop: 6 }}>
                  <Tag
                    color={
                      selectedContract.soNgayConLai < 0
                        ? "red"
                        : selectedContract.soNgayConLai <= 30
                        ? "orange"
                        : "green"
                    }
                  >
                    {selectedContract.soNgayConLai < 0
                      ? `Quá hạn ${Math.abs(selectedContract.soNgayConLai)} ngày`
                      : `Còn hiệu lực ${selectedContract.soNgayConLai} ngày`}
                  </Tag>
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="Số lần bảo trì cam kết">
                {selectedContract.soLanBaoTri} lần trong kỳ
              </Descriptions.Item>
              <Descriptions.Item label="Thiết bị áp dụng">
                {selectedContract.thietBiLienQuan && selectedContract.thietBiLienQuan.length > 0 ? (
                  <Space wrap orientation="horizontal">
                    {selectedContract.thietBiLienQuan.map((m) => (
                      <Tag key={m} color="blue">{m}</Tag>
                    ))}
                  </Space>
                ) : (
                  <Text type="secondary">Toàn bộ trang thiết bị của khoa/hệ thống</Text>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú và SLA">
                {selectedContract.ghiChu || "Tuân thủ SLA tiêu chuẩn của Bộ Y tế"}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Drawer>

      {/* Modal: In Phụ lục Hợp đồng / Biên bản Bảo hành A4 */}
      <Modal
        title={
          <Space>
            <PrinterOutlined style={{ color: "#0f4c81" }} />
            <span>Phụ Lục Cam Kết Bảo Hành và Dịch Vụ Kỹ Thuật</span>
          </Space>
        }
        open={isPrintModalOpen}
        onCancel={() => { setIsPrintModalOpen(false); setSelectedContract(null); }}
        width={800}
        footer={[
          <Button key="close" onClick={() => setIsPrintModalOpen(false)}>Đóng</Button>,
          <Button
            key="pdf"
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdf}
            style={{ backgroundColor: "#dc2626", color: "#fff", borderColor: "#dc2626" }}
          >
            Xuất PDF
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handleExecutePrint}
            style={{ backgroundColor: "#0f4c81", borderColor: "#0f4c81" }}
          >
            In Phụ Lục (A4)
          </Button>,
        ]}
      >
        {selectedContract && (
          <div
            id="print-hop-dong-area"
            style={{
              padding: "24px 30px",
              fontFamily: '"Times New Roman", Times, serif',
              color: "#000",
              lineHeight: 1.5,
              background: "#fff",
            }}
          >
            {/* Header Quốc hiệu */}
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={10} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "13px", fontWeight: "bold", textTransform: "uppercase" }}>
                  BỆNH VIỆN ĐA KHOA MEDIASSET
                </div>
                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                  PHÒNG VẬT TƯ TRANG THIẾT BỊ Y TẾ
                </div>
                <div style={{ fontSize: "11px", marginTop: 4 }}>
                  Số HĐ: {selectedContract.soHopDong}
                </div>
              </Col>
              <Col span={14} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "13px", fontWeight: "bold", textTransform: "uppercase" }}>
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </div>
                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                  Độc lập - Tự do - Hạnh phúc
                </div>
                <div style={{ fontSize: "11px", fontStyle: "italic", marginTop: 4 }}>
                  Hà Nội, ngày {dayjs().format("DD")} tháng {dayjs().format("MM")} năm {dayjs().format("YYYY")}
                </div>
              </Col>
            </Row>

            <Divider style={{ margin: "10px 0", borderColor: "#333" }} />

            <div style={{ textAlign: "center", margin: "16px 0 14px" }}>
              <div style={{ fontSize: "17px", fontWeight: "bold", textTransform: "uppercase" }}>
                PHỤ LỤC THỎA THUẬN CAM KẾT BẢO HÀNH và DỊCH VỤ BẢO TRÌ
              </div>
              <div style={{ fontSize: "12px", fontStyle: "italic" }}>
                (Đính kèm theo Hợp đồng số: {selectedContract.soHopDong})
              </div>
            </div>

            {/* Thông tin 2 bên */}
            <div style={{ fontSize: "13px", marginBottom: 12 }}>
              <strong>BÊN A (BÊN SỬ DỤNG DỊCH VỤ):</strong> BỆNH VIỆN ĐA KHOA MEDIASSET<br />
              Đại diện: PGS.TS. Lê Đình Hoàng - Chức vụ: Giám đốc Bệnh viện<br />
              Địa chỉ: Số 18 Giải Phóng, Đống Đa, Hà Nội
            </div>

            <div style={{ fontSize: "13px", marginBottom: 14 }}>
              <strong>BÊN B (ĐƠN VỊ CUNG CẤP DỊCH VỤ):</strong> {selectedContract.tenNhaCungCap}<br />
              Điện thoại hotline: {selectedContract.sdtNCC || "024.xxx.xxxx"} - Email kỹ thuật: {selectedContract.emailNCC || "service@partner.vn"}
            </div>

            {/* Điều khoản kỹ thuật */}
            <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: 6 }}>1. PHẠM VI DỊCH VỤ VÀ THIẾT BỊ ÁP DỤNG:</div>
            <div style={{ fontSize: "13px", textAlign: "justify", marginBottom: 10 }}>
              - <strong>Loại hợp đồng:</strong> {LOAI_HD[selectedContract.loaiHopDong]?.label || "Hợp đồng dịch vụ bảo hành"}<br />
              - <strong>Nội dung thỏa thuận:</strong> {selectedContract.moTa}<br />
              - <strong>Thiết bị thuộc phạm vi:</strong> {(selectedContract.thietBiLienQuan || []).join(", ") || "Hệ thống thiết bị liên quan tại khoa"}<br />
              - <strong>Số lần bảo trì cam kết:</strong> {selectedContract.soLanBaoTri} lần/năm theo quy trình hãng.
            </div>

            <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: 6 }}>2. THỜI HẠN VÀ GIÁ TRỊ HỢP ĐỒNG:</div>
            <div style={{ fontSize: "13px", marginBottom: 10 }}>
              - <strong>Thời hạn hiệu lực:</strong> Từ ngày {dayjs(selectedContract.ngayBatDau).format("DD/MM/YYYY")} đến ngày {dayjs(selectedContract.ngayKetThuc).format("DD/MM/YYYY")}<br />
              - <strong>Tổng giá trị hợp đồng:</strong> {formatVND(selectedContract.giaTriHopDong)} (Đã bao gồm VAT và toàn bộ chi phí vật tư tiêu hao bảo dưỡng định kỳ).
            </div>

            <div style={{ fontWeight: "bold", fontSize: "13px", marginBottom: 6 }}>3. CAM KẾT CHẤT LƯỢNG VÀ THỜI GIAN ĐÁP ỨNG (SLA):</div>
            <div style={{ fontSize: "13px", textAlign: "justify", marginBottom: 20 }}>
              {selectedContract.ghiChu || "Bên B cam kết cử kỹ sư chuyên trách có mặt tại hiện trường trong vòng 04 giờ kể từ khi Bên A thông báo sự cố kỹ thuật. Cung cấp linh kiện thay thế chính hãng mới 100% kèm chứng chỉ CO/CQ theo quy định của Bộ Y tế."}
            </div>

            {/* Chữ ký 2 bên */}
            <Row gutter={16} style={{ marginTop: 30, textAlign: "center" }}>
              <Col span={12}>
                <div style={{ fontWeight: "bold", fontSize: "12px" }}>ĐẠI DIỆN BÊN B (NHÀ CUNG CẤP)</div>
                <div style={{ fontSize: "11px", fontStyle: "italic" }}>(Ký, ghi rõ họ tên và đóng dấu)</div>
                <div style={{ height: 60 }} />
                <div style={{ fontWeight: "bold", fontSize: "12px" }}>{selectedContract.tenNhaCungCap}</div>
              </Col>
              <Col span={12}>
                <div style={{ fontWeight: "bold", fontSize: "12px" }}>ĐẠI DIỆN BÊN A (BỆNH VIỆN)</div>
                <div style={{ fontSize: "11px", fontStyle: "italic" }}>(Ký, ghi rõ họ tên và đóng dấu)</div>
                <div style={{ height: 60 }} />
                <div style={{ fontWeight: "bold", fontSize: "12px" }}>PGS.TS. Lê Đình Hoàng</div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default HopDongBaoHanh;
