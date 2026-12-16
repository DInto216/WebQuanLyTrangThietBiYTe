import React, { useState } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Upload,
  Space,
  Tag,
  Typography,
  message,
  Popconfirm,
  Modal,
  Input,
  Select,
} from 'antd';
import {
  FileTextOutlined,
  FilePdfOutlined,
  DownloadOutlined,
  EyeOutlined,
  PlusOutlined,
  DeleteOutlined,
  AuditOutlined,
  BookOutlined,
  SafetyCertificateOutlined,
  UploadOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

export const CATEGORIES = [
  {
    key: 'HoaDon',
    label: 'Hóa đơn tài chính / Hóa đơn GTGT',
    shortTitle: 'Hóa đơn',
    desc: 'Hóa đơn mua bán, chứng từ thanh toán gói thầu',
    icon: <FileTextOutlined style={{ fontSize: '20px', color: '#0284c7' }} />,
    color: '#0284c7',
    bgColor: '#f0f9ff',
    borderColor: '#bae6fd',
    sampleName: 'HoaDon_GTGT_004821.pdf',
    sampleSize: '1.2 MB',
  },
  {
    key: 'BienBanBanGiao',
    label: 'Biên bản bàn giao và nghiệm thu kỹ thuật',
    shortTitle: 'Biên bản bàn giao',
    desc: 'Biên bản bàn giao thiết bị, nghiệm thu lắp đặt đưa vào sử dụng',
    icon: <AuditOutlined style={{ fontSize: '20px', color: '#16a34a' }} />,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    sampleName: 'BienBan_BanGiao_NghiemThu.pdf',
    sampleSize: '2.4 MB',
  },
  {
    key: 'HuongDanSuDung',
    label: 'Hướng dẫn sử dụng và Quy trình vận hành',
    shortTitle: 'Hướng dẫn sử dụng',
    desc: 'User manual tiếng Việt, tài liệu hướng dẫn an toàn người bệnh',
    icon: <BookOutlined style={{ fontSize: '20px', color: '#d97706' }} />,
    color: '#d97706',
    bgColor: '#fffbeb',
    borderColor: '#fde68a',
    sampleName: 'HDSD_QuyTrinh_VanHanh.pdf',
    sampleSize: '4.8 MB',
  },
  {
    key: 'HoSoBaoHanh',
    label: 'Hồ sơ bảo hành / Hợp đồng cam kết dịch vụ',
    shortTitle: 'Hồ sơ bảo hành',
    desc: 'Phiếu bảo hành chính hãng, hợp đồng bảo hành 12 - 24 tháng',
    icon: <SafetyCertificateOutlined style={{ fontSize: '20px', color: '#7c3aed' }} />,
    color: '#7c3aed',
    bgColor: '#faf5ff',
    borderColor: '#e9d5ff',
    sampleName: 'ChungNhan_BaoHanh_ChinhHang.pdf',
    sampleSize: '950 KB',
  },
];

/**
 * Phân tích chuỗi HoSoDinhKem từ backend (hỗ trợ cả JSON string và text cũ)
 */
export const parseAttachments = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return [];
      }
    } else {
      // Legacy text string
      return [
        {
          id: 'legacy-1',
          loaiTaiLieu: 'BienBanBanGiao',
          tenTaiLieu: trimmed,
          fileName: 'ChungTu_LuuTru.pdf',
          fileUrl: '/uploads/samples/BienBan_BanGiao_NghiemThu.pdf',
          fileSize: '512 KB',
          ngayDinhKem: dayjs().format('DD/MM/YYYY'),
        },
      ];
    }
  }
  return [];
};

/**
 * Component Quản lý và Hiển thị Hồ sơ đính kèm (Nghiệp vụ Nhập tài sản)
 */
export const HoSoDinhKemManager = ({
  value,
  onChange,
  readOnly = false,
  deviceInfo = {},
}) => {
  const attachments = parseAttachments(value);
  const [uploadingCategory, setUploadingCategory] = useState(null);

  // Lọc danh sách theo từng loại
  const getDocsByCategory = (catKey) => {
    return attachments.filter((doc) => doc.loaiTaiLieu === catKey);
  };

  // Cập nhật danh sách tài liệu mới
  const updateList = (newList) => {
    if (onChange) {
      onChange(JSON.stringify(newList));
    }
  };

  // Xóa tài liệu
  const handleRemove = (docId) => {
    const nextList = attachments.filter((d) => d.id !== docId);
    updateList(nextList);
    message.success('Đã gỡ bỏ tài liệu đính kèm.');
  };

  // Xử lý tải lên tệp thực tế
  const handleCustomUpload = async (file, catKey) => {
    setUploadingCategory(catKey);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('loaiTaiLieu', catKey);
    const catConfig = CATEGORIES.find((c) => c.key === catKey);
    formData.append(
      'tenTaiLieu',
      `${catConfig?.shortTitle || 'Tài liệu'} - ${file.name}`
    );

    try {
      const response = await fetch('http://localhost:5010/api/Upload', {
        method: 'POST',
        body: formData,
      });
      const resData = await response.json();
      if (resData.success && resData.data) {
        const newDoc = resData.data;
        updateList([...attachments, newDoc]);
        message.success(`Đã đính kèm tệp: ${file.name}`);
      } else {
        message.error(resData.message || 'Tải tệp lên thất bại.');
      }
    } catch {
      message.error('Không thể kết nối đến máy chủ để tải tệp lên.');
    } finally {
      setUploadingCategory(null);
    }
  };

  const openFile = (url) => {
    const fullUrl = url.startsWith('http') ? url : `http://localhost:5010${url}`;
    window.open(fullUrl, '_blank');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {!readOnly && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <Text strong style={{ fontSize: '13px', color: '#1e293b' }}>
              Quy chuẩn nhập tài sản: Đính kèm đủ 4 nhóm hồ sơ và tài liệu kỹ thuật
            </Text>
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              Hóa đơn mua sắm, Biên bản bàn giao, Hướng dẫn sử dụng (User Manual) và Hồ sơ bảo hành
            </div>
          </div>
        </div>
      )}

      <Row gutter={[12, 12]}>
        {CATEGORIES.map((cat) => {
          const docs = getDocsByCategory(cat.key);
          const hasDocs = docs.length > 0;

          return (
            <Col xs={24} md={12} key={cat.key}>
              <Card
                size="small"
                style={{
                  height: '100%',
                  background: cat.bgColor,
                  borderColor: cat.borderColor,
                  borderRadius: '8px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                }}
                styles={{ body: { padding: '12px' } }}
              >
                {/* Header khối danh mục hồ sơ */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Space align="start" size="middle">
                    <div style={{ marginTop: '2px' }}>{cat.icon}</div>
                    <div>
                      <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '13px' }}>
                        {cat.label}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        {cat.desc}
                      </div>
                    </div>
                  </Space>
                  <Tag color={hasDocs ? 'green' : 'default'} style={{ margin: 0, fontSize: '11px' }}>
                    {hasDocs ? `${docs.length} tệp` : 'Chưa có'}
                  </Tag>
                </div>

                {/* Danh sách tệp đính kèm */}
                {hasDocs ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '8px 0' }}>
                    {docs.map((doc) => (
                      <div
                        key={doc.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: '#fff',
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <Space style={{ overflow: 'hidden', flex: 1, marginRight: '8px' }}>
                          <FilePdfOutlined style={{ color: '#ef4444', fontSize: '16px' }} />
                          <div style={{ overflow: 'hidden' }}>
                            <div
                              style={{
                                fontSize: '12px',
                                fontWeight: 500,
                                color: '#1e293b',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={doc.tenTaiLieu || doc.fileName}
                            >
                              {doc.tenTaiLieu || doc.fileName}
                            </div>
                            <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                              {doc.fileName} • {doc.fileSize || 'Tệp'} • {doc.ngayDinhKem || ''}
                            </div>
                          </div>
                        </Space>

                        <Space size="small">
                          <Button
                            type="link"
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => openFile(doc.fileUrl)}
                            style={{ padding: '0 4px', fontSize: '12px' }}
                          >
                            Xem
                          </Button>
                          {!readOnly && (
                            <Popconfirm
                              title="Gỡ bỏ tài liệu này?"
                              onConfirm={() => handleRemove(doc.id)}
                              okText="Gỡ bỏ"
                              cancelText="Hủy"
                            >
                              <Button
                                type="text"
                                danger
                                size="small"
                                icon={<DeleteOutlined />}
                                style={{ padding: '0 4px' }}
                              />
                            </Popconfirm>
                          )}
                        </Space>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: '10px',
                      background: 'rgba(255,255,255,0.6)',
                      borderRadius: '6px',
                      textAlign: 'center',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontStyle: 'italic',
                      margin: '8px 0',
                    }}
                  >
                    Chưa đính kèm {cat.shortTitle.toLowerCase()} cho thiết bị này.
                  </div>
                )}

                {/* Các nút thao tác (chỉ hiện khi cho phép sửa) */}
                {!readOnly && (
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                    <Upload
                      showUploadList={false}
                      beforeUpload={(file) => {
                        handleCustomUpload(file, cat.key);
                        return false; // ngăn antd auto upload
                      }}
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.xlsx"
                    >
                      <Button
                        size="small"
                        icon={<UploadOutlined />}
                        loading={uploadingCategory === cat.key}
                        style={{ fontSize: '11px' }}
                      >
                        Tải tệp lên
                      </Button>
                    </Upload>
                  </div>
                )}
              </Card>
            </Col>
          );
        })}
      </Row>
    </div>
  );
};
