import React from 'react';
import {
  Card,
  Typography,
  Space,
  Button,
  Row,
  Col,
  Steps,
  Table,
  Tag,
  Alert,
  Collapse,
  Tabs,
  Descriptions,
  Divider,
} from 'antd';
import {
  BookOutlined,
  FilePdfOutlined,
  DownloadOutlined,
  LoginOutlined,
  MedicineBoxOutlined,
  QrcodeOutlined,
  ToolOutlined,
  AlertOutlined,
  AuditOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  DollarOutlined,
  DeleteOutlined,
  QuestionCircleOutlined,
  CheckCircleOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Text, Paragraph } = Typography;

const PDF_GUIDE_URL = '/HuongDanSuDung_MediAssetVN.pdf';

const DETAILED_PERMISSION_ROWS = [
  { key: '1', feature: 'Xem danh sách thiết bị, tra cứu QR, lịch sử bảo trì', admin: 'Toàn viện', engineer: 'Toàn viện', accountant: 'Toàn viện', staff: 'Đúng khoa mình' },
  { key: '2', feature: 'Thêm mới và chỉnh sửa hồ sơ thiết bị y tế', admin: 'Có', engineer: 'Có', accountant: 'Không', staff: 'Không' },
  { key: '3', feature: 'Xóa thiết bị (chuyển Đã thanh lý nếu có lịch sử)', admin: 'Có', engineer: 'Không', accountant: 'Không', staff: 'Không' },
  { key: '4', feature: 'Lập phiếu Nhập kho thiết bị mới', admin: 'Có', engineer: 'Có', accountant: 'Có', staff: 'Không' },
  { key: '5', feature: 'Tạo, sửa, xóa danh mục Khoa / Phòng', admin: 'Tạo, Sửa, Xóa', engineer: 'Chỉ Sửa', accountant: 'Không', staff: 'Không' },
  { key: '6', feature: 'Bàn giao đưa vào sử dụng và Điều chuyển nội bộ', admin: 'Có', engineer: 'Có', accountant: 'Không', staff: 'Không' },
  { key: '7', feature: 'Lập lịch Bảo trì, Kiểm định, Hiệu chuẩn và Nghiệm thu', admin: 'Có', engineer: 'Có', accountant: 'Không', staff: 'Không' },
  { key: '8', feature: 'Lập phiếu Báo hỏng sự cố', admin: 'Toàn viện', engineer: 'Toàn viện', accountant: 'Toàn viện', staff: 'Đúng khoa mình' },
  { key: '9', feature: 'Nghiệm thu sửa chữa và mở khóa thiết bị', admin: 'Có', engineer: 'Có', accountant: 'Không', staff: 'Không' },
  { key: '10', feature: 'Gửi Email tổng hợp từ Trung tâm Cảnh báo', admin: 'Có', engineer: 'Có', accountant: 'Có', staff: 'Không' },
  { key: '11', feature: 'Quản lý Hợp đồng bảo hành dịch vụ', admin: 'Có', engineer: 'Có', accountant: 'Có', staff: 'Không' },
  { key: '12', feature: 'Thiết lập và trích Khấu hao tài sản', admin: 'Có', engineer: 'Không', accountant: 'Có', staff: 'Không' },
  { key: '13', feature: 'Đánh giá lại Kỹ thuật / Giá trị tài chính', admin: 'Cả hai', engineer: 'Kỹ thuật', accountant: 'Giá trị', staff: 'Không' },
  { key: '14', feature: 'Quy trình Thu hồi và Thanh lý 5 bước', admin: 'Toàn bộ 5 bước', engineer: 'Đề xuất, Bàn giao kho', accountant: 'Duyệt, QĐ, Hoàn tất', staff: 'Không' },
  { key: '15', feature: 'Quản trị tài khoản cán bộ và phân quyền', admin: 'Có', engineer: 'Không', accountant: 'Không', staff: 'Không' },
];

const FAQ_ROWS = [
  {
    key: 'faq1',
    issue: 'Không thấy nút Thêm / Sửa / Xóa hoặc bị thông báo giới hạn quyền',
    cause: 'Chức năng đang chọn nằm ngoài phạm vi vai trò của tài khoản hiện tại.',
    fix: 'Bấm nút "Phân Quyền Cán Bộ" trên thanh tiêu đề để kiểm tra vai trò nào được phép thao tác chức năng đó.',
  },
  {
    key: 'faq2',
    issue: 'Không chọn được thiết bị trong danh sách (bị làm mờ)',
    cause: 'Thiết bị đang ở trạng thái khóa: Chờ thu hồi, Chờ thanh lý hoặc Đã thanh lý.',
    fix: 'Gõ mã định danh hoặc tên thiết bị vào ô tìm kiếm để chọn thiết bị khác đang hoạt động bình thường.',
  },
  {
    key: 'faq3',
    issue: 'Hệ thống báo lỗi khi lưu phiếu Điều chuyển hoặc Kiểm định',
    cause: 'Khoa phòng đích trùng với khoa hiện tại của thiết bị, hoặc Ngày hết hạn nhỏ hơn hoặc bằng Ngày thực hiện.',
    fix: 'Chọn đúng Khoa phòng đích khác khoa hiện tại và đảm bảo Ngày hết hạn kiểm định sau Ngày thực hiện.',
  },
  {
    key: 'faq4',
    issue: 'Thiết bị bị cảnh báo ĐỎ "Không đủ điều kiện sử dụng"',
    cause: 'Thiết bị đang sửa chữa/bảo trì, có phiếu báo hỏng chưa nghiệm thu, chưa kiểm định bắt buộc hoặc đã quá hạn kiểm định.',
    fix: 'Hoàn tất nghiệm thu sửa chữa hoặc cập nhật kết quả kiểm định Đạt để hệ thống tự động mở khóa an toàn.',
  },
  {
    key: 'faq5',
    issue: 'Không nhận được Email khôi phục mật khẩu hoặc Email cảnh báo',
    cause: 'Địa chỉ Email nhập chưa chính xác hoặc thư rơi vào mục Thư rác (Spam).',
    fix: 'Kiểm tra đúng Email công tác/Gmail đã đăng ký trong Hồ sơ cá nhân và kiểm tra thêm hộp thư Spam.',
  },
];

const renderAccessTag = (val) => {
  if (val === 'Không') return <Tag color="default">{val}</Tag>;
  if (val === 'Toàn viện' || val === 'Có' || val === 'Cả hai' || val === 'Toàn bộ 5 bước') {
    return <Tag color="green">{val}</Tag>;
  }
  return <Tag color="blue">{val}</Tag>;
};

const HuongDanSuDung = () => {
  const navigate = useNavigate();

  const handleOpenPdf = () => {
    window.open(PDF_GUIDE_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Banner đầu trang */}
      <Card
        bordered={false}
        style={{
          borderRadius: 12,
          background: 'linear-gradient(135deg, #0f4c81 0%, #0284c7 100%)',
          color: '#ffffff',
        }}
      >
        <Row gutter={[16, 16]} align="middle" justify="space-between">
          <Col xs={24} md={16}>
            <Space align="center" size={10} style={{ marginBottom: 6 }}>
              <BookOutlined style={{ fontSize: 26, color: '#bae6fd' }} />
              <Title level={3} style={{ color: '#ffffff', margin: 0 }}>
                Hướng Dẫn Sử Dụng Chi Tiết Hệ Thống MediAssetVN
              </Title>
            </Space>
            <Paragraph style={{ color: '#e0f2fe', margin: 0, fontSize: 13.5 }}>
              Tài liệu hướng dẫn thao tác chi tiết từng màn hình, quy tắc tự động điền, cảnh báo an toàn, phân quyền và xử lý sự cố dành cho toàn bộ cán bộ bệnh viện.
            </Paragraph>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Space wrap>
              <Button
                size="large"
                icon={<FilePdfOutlined />}
                onClick={handleOpenPdf}
                style={{ fontWeight: 600 }}
              >
                Xem file PDF chi tiết
              </Button>
              <Button
                type="primary"
                size="large"
                icon={<DownloadOutlined />}
                href={PDF_GUIDE_URL}
                download="HuongDanSuDung_MediAssetVN.pdf"
                style={{ background: '#071527', borderColor: '#071527', fontWeight: 600 }}
              >
                Tải về PDF
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Quy trình 4 bước nhanh */}
      <Card
        title={
          <Space>
            <CheckCircleOutlined style={{ color: '#16a34a' }} />
            <span>Tổng quan 4 bước vận hành hằng ngày</span>
          </Space>
        }
        bordered={false}
        style={{ borderRadius: 12 }}
      >
        <Steps
          responsive
          current={-1}
          items={[
            {
              title: '1. Đăng nhập hệ thống',
              description: 'Truy cập /login bằng Email và Mật khẩu được cấp; hệ thống tự động gia hạn phiên khi đang làm việc.',
            },
            {
              title: '2. Tra cứu và Quét QR',
              description: 'Tìm thiết bị theo từ khóa hoặc quét tem QR bằng camera để kiểm tra điều kiện an toàn lâm sàng.',
            },
            {
              title: '3. Thực hiện nghiệp vụ',
              description: 'Chọn thiết bị; hệ thống tự điền thông tin xác thực, gợi ý giá trị sẵn có và tự tính các chỉ số.',
            },
            {
              title: '4. Giám sát và Cảnh báo',
              description: 'Theo dõi Trung tâm Cảnh báo, nhận Email tự động khi có sự cố khẩn cấp hoặc hạn kiểm định.',
            },
          ]}
        />
      </Card>

      {/* Tabs chi tiết từng nhóm chức năng */}
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Tabs
          defaultActiveKey="auth"
          items={[
            {
              key: 'auth',
              label: (
                <Space size={6}>
                  <LoginOutlined />
                  <span>1. Tài khoản và Giao diện</span>
                </Space>
              ),
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <Descriptions bordered size="small" column={1}>
                    <Descriptions.Item label="Đăng nhập hệ thống">
                      Khi chưa đăng nhập, mọi truy cập tự động chuyển về trang <strong>Đăng nhập</strong>. Nhập Email công tác và Mật khẩu, có thể chọn <em>Ghi nhớ email</em>. Nếu nhập sai mật khẩu 5 lần liên tiếp, tài khoản tạm khóa 15 phút.
                    </Descriptions.Item>
                    <Descriptions.Item label="Quên mật khẩu qua Email">
                      Tại trang Đăng nhập, bấm <strong>Quên mật khẩu?</strong>, nhập Email đã đăng ký để nhận mã xác thực 6 chữ số qua Email (có hiệu lực 10 phút), sau đó nhập mã và đặt mật khẩu mới (tối thiểu 8 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt).
                    </Descriptions.Item>
                    <Descriptions.Item label="Hồ sơ cá nhân">
                      Bấm vào tên tài khoản ở góc trên bên phải, chọn <strong>Thông tin tài khoản</strong> để xem toàn bộ quyền hạn được cấp, tự cập nhật <em>Họ tên, Email/Gmail, Số điện thoại</em> hoặc <em>Đổi mật khẩu</em>.
                    </Descriptions.Item>
                    <Descriptions.Item label="Đổi ngôn ngữ (VI / EN)">
                      Bấm nút <strong>VI / EN</strong> trên thanh tiêu đề để chuyển đổi nhanh giao diện giữa Tiếng Việt và Tiếng Anh.
                    </Descriptions.Item>
                    <Descriptions.Item label="Thanh công cụ nhanh">
                      Thanh trên cùng gồm: nút <strong>Hướng dẫn</strong>, nút <strong>Phân Quyền Cán Bộ</strong>, biểu tượng <strong>Quét mã QR bằng Camera</strong>, <strong>Chuông Cảnh báo</strong> và menu tài khoản kèm nút <strong>Đăng xuất</strong> an toàn.
                    </Descriptions.Item>
                  </Descriptions>
                </div>
              ),
            },
            {
              key: 'equipment',
              label: (
                <Space size={6}>
                  <MedicineBoxOutlined />
                  <span>2. Nhập kho, Thiết bị và QR</span>
                </Space>
              ),
              children: (
                <Collapse
                  defaultActiveKey={['nk', 'tb', 'qr', 'kp']}
                  items={[
                    {
                      key: 'nk',
                      label: <Text strong>Phiếu Nhập Kho Thiết Bị</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li>Bấm <strong>Lập phiếu nhập kho</strong>, nhập Số phiếu, Ngày nhập, Nguồn nhập, Số hợp đồng, Nhà cung cấp, Người giao, Người nhận và Khoa phòng tiếp nhận.</li>
                            <li>Thêm danh sách thiết bị thuộc lô nhập kèm số lượng, đơn giá; hệ thống tự động cộng dồn <strong>Tổng giá trị lô nhập</strong>.</li>
                            <li>Hỗ trợ xem chi tiết và in Biên bản nhập kho chuẩn khổ giấy.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/nhap-kho')} style={{ paddingLeft: 0 }}>
                            Đi tới Phiếu Nhập Kho Thiết Bị →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'tb',
                      label: <Text strong>Hồ sơ Thiết bị Y tế và 4 nhóm Tài liệu đính kèm</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li><strong>Tìm kiếm và Lọc:</strong> Tìm theo mã định danh, tên thiết bị, số serial, model, hãng sản xuất; lọc theo Khoa/Phòng, Trạng thái hoạt động và Mức độ rủi ro (Loại A, B, C, D).</li>
                            <li><strong>Cấu hình Kiểm định / Hiệu chuẩn:</strong> Bật cờ <em>Bắt buộc Kiểm định</em> hoặc <em>Bắt buộc Hiệu chuẩn</em> kèm chu kỳ (tháng) và quy chuẩn áp dụng để hệ thống tự động điền khi lập lịch sau này.</li>
                            <li><strong>Xem chi tiết vòng đời:</strong> Theo dõi đầy đủ lịch sử bàn giao, điều chuyển, bảo trì, kiểm định, báo hỏng, khấu hao và đánh giá lại trên một màn hình.</li>
                            <li><strong>Quản lý 4 nhóm Tài liệu đính kèm:</strong> <em>Hóa đơn GTGT</em>, <em>Biên bản bàn giao</em>, <em>Hướng dẫn sử dụng</em> và <em>Hồ sơ bảo hành</em>. Tải tệp lên tối đa 25 MB (PDF, ảnh, Word, Excel) và bấm <strong>Xem</strong> để mở trực tiếp tệp PDF.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/thiet-bi')} style={{ paddingLeft: 0 }}>
                            Đi tới Hồ sơ Thiết bị Y tế →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'qr',
                      label: <Text strong>Định danh, Quét Camera và In Tem QR</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li>Tìm thiết bị trong ô chọn thông minh (tải 20 thiết bị mỗi trang theo từ khóa, cuộn để tải thêm), nhập mã thủ công hoặc bấm <strong>Quét bằng Camera</strong>.</li>
                            <li>Xem ngay trạng thái an toàn lâm sàng của thiết bị sau khi quét mã.</li>
                            <li>Chọn định dạng mã QR (đường dẫn tra cứu nhanh hoặc thông tin văn bản) và bấm <strong>In tem nhãn</strong> để dán lên máy.</li>
                          </ul>
                          <Button type="link" size="small" icon={<QrcodeOutlined />} onClick={() => navigate('/tra-cuu-qr')} style={{ paddingLeft: 0 }}>
                            Đi tới Định danh và In Tem QR →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'kp',
                      label: <Text strong>Danh mục Khoa / Phòng</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li>Quản lý Mã khoa, Tên khoa, Trưởng khoa, Vị trí khu nhà và Ghi chú.</li>
                            <li>Thông tin <em>Vị trí</em> và <em>Trưởng khoa</em> được dùng để tự động điền khi lập phiếu bàn giao thiết bị cho khoa đó.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/khoa-phong')} style={{ paddingLeft: 0 }}>
                            Đi tới Danh mục Khoa / Phòng →
                          </Button>
                        </Space>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'operations',
              label: (
                <Space size={6}>
                  <ToolOutlined />
                  <span>3. Vận hành, Bảo trì và Sự cố</span>
                </Space>
              ),
              children: (
                <Collapse
                  defaultActiveKey={['lc', 'bt', 'bh', 'cb']}
                  items={[
                    {
                      key: 'lc',
                      label: <Space><SwapOutlined style={{ color: '#3b82f6' }} /><Text strong>Bàn giao và Điều chuyển nội bộ</Text></Space>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li><strong>Bàn giao đưa vào sử dụng:</strong> Chọn thiết bị cần bàn giao; hệ thống tự động điền Khoa tiếp nhận, Vị trí lắp đặt, Người nhận (Trưởng khoa) và Người bàn giao (theo cán bộ đang đăng nhập).</li>
                            <li><strong>Điều chuyển nội bộ:</strong> Chọn thiết bị cần chuyển; hệ thống khóa chọn trùng Khoa hiện tại trong ô <em>Khoa/Phòng đích</em> và kiểm tra hợp lệ trước khi lưu.</li>
                            <li>Hỗ trợ in Biên bản bàn giao / Biên bản điều chuyển và xem tệp PDF đính kèm.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/luan-chuyen')} style={{ paddingLeft: 0 }}>
                            Đi tới Bàn giao và Điều chuyển →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'bt',
                      label: <Space><ToolOutlined style={{ color: '#f59e0b' }} /><Text strong>Kế hoạch Bảo trì, Lịch Bảo trì và Kiểm định / Hiệu chuẩn</Text></Space>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li><strong>Lịch bảo trì:</strong> Chọn kỹ sư hoặc đơn vị thực hiện từ danh sách gợi ý sẵn có; cập nhật tiến độ (Lên lịch, Đang thực hiện, Hoàn thành, Đã hủy).</li>
                            <li><strong>Kiểm định và Hiệu chuẩn:</strong> Khi chọn thiết bị đã cấu hình bắt buộc, hệ thống tự động điền Hình thức thực hiện, Quy chuẩn áp dụng và tự tính <strong>Ngày hết hạn hiệu lực</strong> theo chu kỳ tháng.</li>
                            <li>Chọn Đơn vị kiểm định từ danh sách gợi ý; kiểm tra bắt buộc <em>Ngày hết hạn phải sau Ngày thực hiện</em>. Nếu kết quả <strong>Không đạt</strong>, thiết bị tự động bị khóa an toàn.</li>
                          </ul>
                          <Space>
                            <Button type="link" size="small" onClick={() => navigate('/bao-tri')} style={{ paddingLeft: 0 }}>
                              Đi tới Kế hoạch Bảo trì và KĐ →
                            </Button>
                            <Button type="link" size="small" onClick={() => navigate('/lich-bao-tri')}>
                              Đi tới Lịch bảo trì và Kiểm định →
                            </Button>
                          </Space>
                        </Space>
                      ),
                    },
                    {
                      key: 'bh',
                      label: <Space><WarningOutlined style={{ color: '#ef4444' }} /><Text strong>Báo hỏng sự cố và Nghiệm thu sửa chữa</Text></Space>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li><strong>Lập phiếu báo hỏng:</strong> Trường <em>Người phát hiện và báo hỏng</em> tự động lấy theo họ tên cán bộ đang đăng nhập (khóa sửa với Nhân viên Y tế). Thiết bị báo hỏng sẽ chuyển sang trạng thái <em>Đang sửa chữa</em> và khóa sử dụng lâm sàng.</li>
                            <li><strong>Cảnh báo tức thời:</strong> Nếu chọn mức độ <strong>Khẩn cấp</strong> hoặc <strong>Cao</strong>, hệ thống tự động gửi Email cảnh báo ngay lập tức cho bộ phận kỹ thuật.</li>
                            <li><strong>Nghiệm thu mở khóa:</strong> Sau khi sửa chữa xong, nhập đơn vị sửa chữa, linh kiện thay thế, chi phí và kết luận nghiệm thu để mở khóa lại thiết bị.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/bao-hong')} style={{ paddingLeft: 0 }}>
                            Đi tới Báo hỏng và Sửa chữa →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'cb',
                      label: <Space><AlertOutlined style={{ color: '#dc2626' }} /><Text strong>Trung tâm Cảnh báo và Gửi Email tổng hợp</Text></Space>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li>Theo dõi 4 nhóm cảnh báo: Sự cố chờ xử lý, Lịch bảo trì quá hạn/sắp tới, Kiểm định quá hạn/sắp hết hạn, Hợp đồng sắp hết/đã hết hạn.</li>
                            <li>Bấm nút <strong>Gửi Cảnh Báo Email</strong> (dành cho Quản trị viên, Kỹ sư, Kế toán), nhập Email nhận và tích chọn các nhóm cảnh báo cần gửi báo cáo tổng hợp.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/canh-bao')} style={{ paddingLeft: 0 }}>
                            Đi tới Trung tâm Cảnh báo →
                          </Button>
                        </Space>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'finance',
              label: (
                <Space size={6}>
                  <DollarOutlined />
                  <span>4. Tài chính, Thanh lý và Báo cáo</span>
                </Space>
              ),
              children: (
                <Collapse
                  defaultActiveKey={['kh', 'hd', 'dg', 'tl', 'bc']}
                  items={[
                    {
                      key: 'kh',
                      label: <Text strong>Tài chính và Khấu hao tài sản</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li>Chọn thiết bị (tự điền ngày bắt đầu khấu hao từ ngày lắp đặt hoặc ngày mua), nhập Nguyên giá (&gt; 0) và chọn nhanh kỳ hạn (36, 48, 60, 84, 120 tháng).</li>
                            <li>Hệ thống tự động tính và hiển thị <strong>Mức trích khấu hao dự kiến (VNĐ/tháng)</strong>, theo dõi từng kỳ <code>MM/yyyy</code>, hỗ trợ Máy tính khấu hao nhanh và xuất Excel/PDF.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/khau-hao')} style={{ paddingLeft: 0 }}>
                            Đi tới Tài chính và Khấu hao →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'hd',
                      label: <Text strong>Hợp đồng và Bảo hành</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li>Quản lý hợp đồng bảo hành, bảo trì toàn diện, nhà cung cấp, giá trị và ngày hết hạn; chọn nhiều thiết bị liên quan bằng ô tìm kiếm máy chủ.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/hop-dong')} style={{ paddingLeft: 0 }}>
                            Đi tới Hợp đồng và Bảo hành →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'dg',
                      label: <Text strong>Đánh giá lại Kỹ thuật và Giá trị tài sản</Text>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li><strong>Đánh giá kỹ thuật:</strong> Kéo thanh tỷ lệ chất lượng (%) để hệ thống tự động tính và khóa phân cấp chất lượng (Cấp 1 đến Cấp 4), chọn mẫu kết luận kỹ thuật từ danh sách gợi ý và kiểm tra 3 tiêu chí an toàn.</li>
                            <li><strong>Đánh giá lại giá trị tài sản:</strong> Khi chọn thiết bị đã có sổ khấu hao, hệ thống tự động lấy và khóa <em>Giá trị cũ trên sổ sách</em>, tự tính <em>Chênh lệch giá trị</em> và luôn giữ nguyên kế hoạch khấu hao gốc.</li>
                          </ul>
                          <Button type="link" size="small" onClick={() => navigate('/danh-gia-lai')} style={{ paddingLeft: 0 }}>
                            Đi tới Đánh giá lại →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'tl',
                      label: <Space><DeleteOutlined style={{ color: '#ec4899' }} /><Text strong>Quy trình Thu hồi và Thanh lý 5 bước</Text></Space>,
                      children: (
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                            <li><strong>Bước 1 - Đề xuất thanh lý:</strong> Kỹ sư hoặc Kế toán lập đề xuất (người đề xuất tự điền theo cán bộ đăng nhập).</li>
                            <li><strong>Bước 2 - Phê duyệt đề xuất:</strong> Quản trị viên hoặc Kế toán duyệt hoặc từ chối.</li>
                            <li><strong>Bước 3 - Bàn giao kho thu hồi:</strong> Thiết bị chuyển sang <em>Chờ thu hồi</em> và bị khóa hoàn toàn trên mọi phân hệ vận hành.</li>
                            <li><strong>Bước 4 - Ra quyết định xử lý:</strong> Ghi nhận số quyết định, hội đồng xử lý và giá trị ước tính thu hồi.</li>
                            <li><strong>Bước 5 - Hoàn tất xóa sổ:</strong> Lưu chứng từ, giá trị thu hồi thực tế; thiết bị chuyển sang <em>Đã thanh lý</em> (khóa vĩnh viễn).</li>
                          </ol>
                          <Button type="link" size="small" onClick={() => navigate('/thanh-ly')} style={{ paddingLeft: 0 }}>
                            Đi tới Thu hồi và Thanh lý →
                          </Button>
                        </Space>
                      ),
                    },
                    {
                      key: 'bc',
                      label: <Text strong>Báo cáo Kiểm kê và Quản trị Cán bộ</Text>,
                      children: (
                        <Space wrap>
                          <Button type="link" size="small" onClick={() => navigate('/bao-cao')} style={{ paddingLeft: 0 }}>
                            Đi tới Báo cáo Kiểm kê →
                          </Button>
                          <Button type="link" size="small" onClick={() => navigate('/nguoi-dung')}>
                            Đi tới Cán bộ và Phân quyền (Admin) →
                          </Button>
                        </Space>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'permissions',
              label: (
                <Space size={6}>
                  <SafetyCertificateOutlined />
                  <span>5. Bảng Phân quyền chi tiết</span>
                </Space>
              ),
              children: (
                <Table
                  dataSource={DETAILED_PERMISSION_ROWS}
                  pagination={false}
                  size="small"
                  scroll={{ x: 760 }}
                  columns={[
                    { title: 'Chức năng nghiệp vụ', dataIndex: 'feature', key: 'feature', width: 280 },
                    { title: 'Quản trị viên', dataIndex: 'admin', key: 'admin', align: 'center', render: renderAccessTag },
                    { title: 'Kỹ sư TBYT', dataIndex: 'engineer', key: 'engineer', align: 'center', render: renderAccessTag },
                    { title: 'Kế toán TS', dataIndex: 'accountant', key: 'accountant', align: 'center', render: renderAccessTag },
                    { title: 'Nhân viên Y tế', dataIndex: 'staff', key: 'staff', align: 'center', render: renderAccessTag },
                  ]}
                />
              ),
            },
            {
              key: 'faq',
              label: (
                <Space size={6}>
                  <QuestionCircleOutlined />
                  <span>6. Khóa an toàn và Xử lý lỗi</span>
                </Space>
              ),
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <Alert
                    type="warning"
                    showIcon
                    message="7 trường hợp thiết bị bị gắn cảnh báo KHÔNG ĐỦ ĐIỀU KIỆN SỬ DỤNG LÂM SÀNG"
                    description="Hệ thống tự động khóa an toàn khi thiết bị: (1) Đang sửa chữa; (2) Đang bảo trì; (3) Đang Chờ thu hồi / Chờ thanh lý / Đã thanh lý; (4) Có phiếu báo hỏng chưa xử lý; (5) Thuộc diện bắt buộc kiểm định nhưng chưa có hồ sơ; (6) Quá hạn kiểm định định kỳ; (7) Kết quả kiểm định gần nhất Không đạt."
                    style={{ borderRadius: 8 }}
                  />
                  <Table
                    dataSource={FAQ_ROWS}
                    pagination={false}
                    size="small"
                    columns={[
                      { title: 'Tình huống gặp phải', dataIndex: 'issue', key: 'issue', width: '28%', render: (t) => <Text strong>{t}</Text> },
                      { title: 'Nguyên nhân', dataIndex: 'cause', key: 'cause', width: '32%' },
                      { title: 'Cách xử lý', dataIndex: 'fix', key: 'fix', width: '40%' },
                    ]}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Alert
        type="info"
        showIcon
        icon={<PhoneOutlined />}
        message="Hỗ trợ kỹ thuật và Hướng dẫn vận hành"
        description="Nếu cần hỗ trợ trong quá trình sử dụng hoặc xử lý sự cố thiết bị y tế, vui lòng liên hệ Phòng Vật tư - Trang thiết bị Y tế qua Hotline: 024.3825.1100."
        style={{ borderRadius: 10 }}
      />
    </div>
  );
};

export default HuongDanSuDung;
