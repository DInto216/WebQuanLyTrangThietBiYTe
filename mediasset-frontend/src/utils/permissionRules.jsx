import React from 'react';
import { Modal, notification, Button, Space, Tag, Typography, Alert } from 'antd';
import { LockOutlined, SwapOutlined, SafetyCertificateOutlined, InfoCircleOutlined } from '@ant-design/icons';

const { Text, Paragraph } = Typography;

/**
 * ĐỊNH NGHĨA 4 VAI TRÒ CHUẨN CỦA HỆ THỐNG MEDIASSET
 */
export const ROLE_DEFINITIONS = {
  Admin: {
    code: 'Admin',
    name: 'Quản trị viên Hệ thống',
    tagColor: 'purple',
    description: 'Toàn quyền cấu hình hệ thống, quản lý cán bộ, phân quyền và giám sát toàn viện.',
  },
  KySuThietBi: {
    code: 'KySuThietBi',
    name: 'Kỹ sư Thiết bị Y tế',
    tagColor: 'blue',
    description: 'Chuyên trách hồ sơ kỹ thuật, lập lịch bảo trì, kiểm định, luân chuyển và xử lý sự cố thiết bị.',
  },
  KeToanTaiSan: {
    code: 'KeToanTaiSan',
    name: 'Kế toán Quản lý Tài sản',
    tagColor: 'orange',
    description: 'Chuyên trách nguyên giá tài sản, trích khấu hao, hợp đồng bảo hành và thanh lý xóa sổ tài sản.',
  },
  NhanVienYTe: {
    code: 'NhanVienYTe',
    name: 'Bác sĩ / Nhân viên Y tế',
    tagColor: 'green',
    description: 'Sử dụng thiết bị tại khoa lâm sàng, báo hỏng sự cố khẩn cấp và đề xuất điều chuyển/thu hồi.',
  },
};

/**
 * MA TRẬN PHÂN QUYỀN VÀ GIẢI THÍCH LÝ DO NGHIỆP VỤ
 */
export const PERMISSION_MATRIX = {
  // ─── 1. Quản lý Trang thiết bị y tế ───
  'thietbi.view': {
    name: 'Xem danh sách thiết bị y tế',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan', 'NhanVienYTe'],
    reason: 'Tất cả cán bộ y tế đều có quyền tra cứu thông tin thiết bị phục vụ khám chữa bệnh.',
  },
  'thietbi.create': {
    name: 'Thêm mới hồ sơ thiết bị y tế',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Chỉ Kỹ sư TTBYT hoặc Quản trị viên mới có chuyên môn kỹ thuật để lập hồ sơ thiết bị y tế vào hệ thống.',
  },
  'thietbi.edit': {
    name: 'Chỉnh sửa thông số và cấu hình thiết bị',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Việc thay đổi cấu hình kỹ thuật, vị trí hoặc linh kiện phải do Kỹ sư TTBYT phụ trách.',
  },
  'thietbi.delete': {
    name: 'Xóa vĩnh viễn thiết bị',
    roles: ['Admin'],
    reason: 'Chỉ Quản trị viên tối cao mới có thẩm quyền xóa vĩnh viễn hồ sơ thiết bị khỏi cơ sở dữ liệu bệnh viện.',
  },

  // ─── 2. Quản lý Danh mục Khoa / Phòng ───
  'khoaphong.view': {
    name: 'Xem danh mục khoa phòng',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan', 'NhanVienYTe'],
    reason: 'Tất cả cán bộ có quyền xem danh sách khoa phòng và số lượng thiết bị phân bổ.',
  },
  'khoaphong.create': {
    name: 'Thêm mới khoa / phòng chức năng',
    roles: ['Admin'],
    reason: 'Chỉ Quản trị viên đại diện Ban Giám đốc mới có thẩm quyền mở mới hoặc tái cơ cấu tổ chức khoa phòng.',
  },
  'khoaphong.edit': {
    name: 'Cập nhật thông tin khoa phòng',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Yêu cầu quyền Quản trị viên hoặc Kỹ sư TTBYT để cập nhật lãnh đạo khoa, vị trí khu nhà và hotline.',
  },
  'khoaphong.delete': {
    name: 'Xóa khoa phòng',
    roles: ['Admin'],
    reason: 'Chỉ Quản trị viên mới được phép xóa khoa phòng sau khi đã điều chuyển toàn bộ thiết bị sang khoa khác.',
  },

  // ─── 3. Nhập kho và Bàn giao thiết bị ───
  'nhapkho.create': {
    name: 'Lập phiếu nhập kho thiết bị',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan'],
    reason: 'Phiếu nhập kho liên quan đến hồ sơ tài sản và giá trị, yêu cầu quyền Kỹ sư, Kế toán hoặc Quản trị viên.',
  },
  'luanchuyen.create': {
    name: 'Lập lệnh điều chuyển thiết bị nội bộ',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Chỉ Phòng Vật tư - Kỹ thuật TTBYT mới có thẩm quyền điều phối di dời thiết bị giữa các khoa.',
  },
  'luanchuyen.bangiao': {
    name: 'Bàn giao và đưa thiết bị vào sử dụng',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Yêu cầu kỹ sư kiểm tra an toàn vận hành trước khi ký biên bản bàn giao cho khoa lâm sàng.',
  },

  // ─── 4. Bảo trì, Kiểm định và Báo hỏng ───
  'baotri.create': {
    name: 'Lập lịch bảo trì và kiểm định',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Chuyên môn kỹ thuật y tế bắt buộc để lập chu kỳ và kế hoạch bảo dưỡng định kỳ.',
  },
  'baotri.execute': {
    name: 'Thực hiện và Nghiệm thu bảo dưỡng',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Chỉ Kỹ sư TTBYT hoặc đơn vị dịch vụ kỹ thuật có chứng chỉ mới được thực hiện và nghiệm thu.',
  },
  'baohong.create': {
    name: 'Tạo phiếu báo hỏng sự cố',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan', 'NhanVienYTe'],
    reason: 'Mọi cán bộ y tế (Bác sĩ, Điều dưỡng) khi phát hiện thiết bị lỗi đều có quyền báo hỏng khẩn cấp.',
  },
  'baohong.resolve': {
    name: 'Tiếp nhận và Sửa chữa sự cố thiết bị',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Việc can thiệp sửa chữa, thay thế bo mạch phụ tùng bắt buộc do Kỹ sư TTBYT thực hiện.',
  },

  // ─── 5. Tài chính, Khấu hao và Hợp đồng ───
  'khauhao.manage': {
    name: 'Quản lý tài chính và Tính khấu hao tài sản',
    roles: ['Admin', 'KeToanTaiSan'],
    reason: 'Nghiệp vụ kế toán tài sản công chuyên biệt thuộc thẩm quyền của Phòng Tài chính Kế toán.',
  },
  'hopdong.manage': {
    name: 'Quản lý hợp đồng và Bảo hành',
    roles: ['Admin', 'KeToanTaiSan', 'KySuThietBi'],
    reason: 'Yêu cầu quyền Kế toán tài sản, Kỹ sư TTBYT hoặc Ban Quản trị để theo dõi cam kết dịch vụ.',
  },

  // ─── 6. Thu hồi và Thanh lý tài sản ───
  'thanhly.create': {
    name: 'Lập đề xuất thu hồi và thanh lý',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan'],
    reason: 'Kỹ sư TTBYT, Kế toán tài sản hoặc Quản trị viên mới có quyền lập hồ sơ đề xuất thu hồi và thanh lý.',
  },
  'thanhly.approve': {
    name: 'Phê duyệt đề xuất thanh lý',
    roles: ['Admin', 'KeToanTaiSan'],
    reason: 'Chỉ Ban Giám đốc hoặc Kế toán trưởng mới có thẩm quyền phê duyệt thanh lý tài sản bệnh viện.',
  },
  'thanhly.bangiaokho': {
    name: 'Tiếp nhận bàn giao về kho thu hồi',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan'],
    reason: 'Yêu cầu quyền Kỹ sư TTBYT, Kế toán tài sản hoặc Quản trị viên để niêm phong và khóa sử dụng thiết bị.',
  },
  'thanhly.quyetdinh': {
    name: 'Ban hành quyết định xử lý thanh lý',
    roles: ['Admin', 'KeToanTaiSan'],
    reason: 'Chỉ Hội đồng thanh lý, Kế toán trưởng hoặc Quản trị viên mới được ban hành quyết định xử lý tài sản công.',
  },
  'thanhly.hoanthanh': {
    name: 'Lưu chứng từ và Hoàn tất xóa sổ tài sản',
    roles: ['Admin', 'KeToanTaiSan'],
    reason: 'Chỉ Kế toán tài sản hoặc Quản trị viên mới có thẩm quyền hạch toán giảm tài sản và xóa sổ.',
  },
  'thanhly.delete': {
    name: 'Hủy hồ sơ đề xuất thanh lý',
    roles: ['Admin', 'KySuThietBi', 'KeToanTaiSan'],
    reason: 'Chỉ cán bộ chuyên trách hoặc Quản trị viên mới được hủy đề xuất đang ở bước chờ duyệt.',
  },

  // ─── 7. Đánh giá lại tình trạng kỹ thuật và giá trị tài sản ───
  'danhgialai.kythuat': {
    name: 'Đánh giá tình trạng kỹ thuật thiết bị',
    roles: ['Admin', 'KySuThietBi'],
    reason: 'Chỉ Kỹ sư TTBYT hoặc Quản trị viên mới có thẩm quyền đánh giá chất lượng kỹ thuật và an toàn vận hành.',
  },
  'danhgialai.giatri': {
    name: 'Đánh giá lại giá trị tài chính tài sản',
    roles: ['Admin', 'KeToanTaiSan'],
    reason: 'Chỉ Kế toán Tài sản hoặc Quản trị viên mới có thẩm quyền xác định lại giá trị sổ sách và giá trị thị trường.',
  },
  'danhgialai.delete': {
    name: 'Xóa hồ sơ đánh giá lại',
    roles: ['Admin'],
    reason: 'Chỉ Quản trị viên hệ thống mới có thẩm quyền xóa lịch sử đánh giá lại.',
  },

  // ─── 8. Quản trị hệ thống và Cán bộ ───
  'nguoidung.manage': {
    name: 'Quản trị cán bộ và Phân quyền',
    roles: ['Admin'],
    reason: 'Chỉ Quản trị viên tối cao (Admin) mới có quyền tạo mới tài khoản và phân quyền sử dụng hệ thống.',
  },
};

/**
 * Hàm kiểm tra xem vai trò hiện tại có được phép thực hiện chức năng hay không
 */
export const hasPermission = (userRole, permissionKey) => {
  if (!userRole) return false;
  if (userRole === 'Admin') return true; // Admin có toàn quyền

  const perm = PERMISSION_MATRIX[permissionKey];
  if (!perm) return true; // Nếu chưa định nghĩa, mặc định mở

  return perm.roles.includes(userRole);
};

/**
 * Hiển thị Hộp thoại (Modal) hoặc Notification thông báo rõ ràng khi người dùng không có quyền
 */
export const notifyPermissionDenied = (user, permissionKey, onSwitchAccount) => {
  const perm = PERMISSION_MATRIX[permissionKey] || {
    name: 'Thao tác nghiệp vụ',
    roles: ['Admin'],
    reason: 'Tính năng này yêu cầu phân quyền quản trị hoặc chuyên môn tương ứng.',
  };

  const userRole = user?.role || 'Chưa xác định';
  const userRoleInfo = ROLE_DEFINITIONS[userRole] || { name: userRole, tagColor: 'default' };

  const allowedRoleNames = perm.roles
    .map((r) => ROLE_DEFINITIONS[r]?.name || r)
    .join(', ');

  Modal.warning({
    title: (
      <Space align="center">
        <LockOutlined style={{ color: '#ef4444', fontSize: '20px' }} />
        <span style={{ color: '#0f4c81', fontWeight: 700, fontSize: '16px' }}>
          Thông Báo Giới Hạn Phân Quyền Nghiệp Vụ
        </span>
      </Space>
    ),
    width: 540,
    centered: true,
    content: (
      <div style={{ marginTop: '14px', lineHeight: '1.6' }}>
        <Paragraph style={{ fontSize: '14px', color: '#1e293b', marginBottom: '12px' }}>
          Tài khoản của bạn không đủ thẩm quyền để thực hiện chức năng:
          <br />
          <strong style={{ color: '#0f4c81', fontSize: '15px' }}>"{perm.name}"</strong>
        </Paragraph>

        <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '12px' }}>
          <div style={{ marginBottom: '6px' }}>
            <Text type="secondary">Cán bộ đăng nhập: </Text>
            <Text strong>{user?.hoTen || 'Kiều Đức Anh'}</Text>
          </div>
          <div style={{ marginBottom: '6px' }}>
            <Text type="secondary">Vai trò hiện tại: </Text>
            <Tag color={userRoleInfo.tagColor} style={{ fontWeight: 600 }}>
              {userRoleInfo.name}
            </Tag>
          </div>
          <div>
            <Text type="secondary">Phân quyền yêu cầu: </Text>
            <strong style={{ color: '#0f4c81' }}>{allowedRoleNames}</strong>
          </div>
        </div>

        <Alert
          type="info"
          showIcon
          message="Lý do quy định nghiệp vụ y tế:"
          description={perm.reason}
          style={{ fontSize: '12.5px' }}
        />
      </div>
    ),
    okText: 'Đã hiểu',
    cancelText: 'Đổi tài khoản có quyền',
    okButtonProps: { style: { background: '#0f4c81' } },
    cancelButtonProps: {
      type: 'default',
      icon: <SwapOutlined />,
      style: { color: '#0284c7', borderColor: '#0284c7' },
    },
    onCancel: () => {
      if (typeof onSwitchAccount === 'function') {
        onSwitchAccount();
      }
    },
  });
};
