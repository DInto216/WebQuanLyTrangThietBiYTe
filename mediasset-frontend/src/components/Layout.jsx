import React, { useState, useEffect } from 'react';
import {
  Layout as AntLayout,
  Menu,
  Button,
  Badge,
  Avatar,
  Dropdown,
  Space,
  Typography,
  Tag,
  Tooltip,
  Drawer,
  Modal,
  notification,
} from 'antd';
import {
  DashboardOutlined,
  AlertOutlined,
  MedicineBoxOutlined,
  QrcodeOutlined,
  ApartmentOutlined,
  ToolOutlined,
  WarningOutlined,
  SwapOutlined,
  CalculatorOutlined,
  DeleteOutlined,
  FileTextOutlined,
  TeamOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  CheckCircleFilled,
  PhoneOutlined,
  CalendarOutlined,
  SafetyCertificateOutlined,
  FundProjectionScreenOutlined,
  ScanOutlined,
  ReconciliationOutlined,
  AuditOutlined,
  BarChartOutlined,
  ContainerOutlined,
  ScheduleOutlined,
  ExperimentOutlined,
  InboxOutlined,
  SlidersOutlined,
  GlobalOutlined,
  BookOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import QRScannerModal from './QRScannerModal';
import PermissionMatrixModal from './PermissionMatrixModal';
import { LockOutlined } from '@ant-design/icons';

const { Header, Sider, Content } = AntLayout;
const { Title, Text } = Typography;

/**
 * Layout doanh nghiệp cấp cao sử dụng Ant Design cho hệ thống MediAssetVN.
 * Cung cấp Sidebar phân cấp đa tầng (Hierarchical Submenus / Accordion) với phong cách thiết kế Luxury Medical Dark.
 */
const MainLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [alertCount, setAlertCount] = useState(2);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [isCompactHeader, setIsCompactHeader] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1120);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { user, logout, setIsLoginModalOpen } = useAuth();
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language === 'en' ? 'en' : 'vi';
  const navigate = useNavigate();
  const location = useLocation();

  // Lắng nghe thay đổi kích thước màn hình để kích hoạt chế độ Drawer co giãn trên thiết bị di động
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const mobile = w < 768;
      setIsMobile(mobile);
      setIsCompactHeader(w < 1120);
      if (!mobile) {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleMenuClick = ({ key }) => {
    navigate(key);
    if (isMobile) {
      setMobileDrawerOpen(false);
    }
  };

  // Xác định SubMenu nào đang được mở dựa trên đường dẫn hiện tại
  const getInitialOpenKeys = () => {
    const path = location.pathname;
    if (path === '/' || path === '/canh-bao') return ['sub-dashboard'];
    if (path === '/nhap-kho' || path === '/thiet-bi' || path === '/tra-cuu-qr' || path === '/khoa-phong') return ['sub-equipment'];
    if (path === '/bao-tri' || path === '/lich-bao-tri' || path === '/bao-hong' || path === '/luan-chuyen' || path === '/danh-gia-lai') return ['sub-technical'];
    if (path === '/khau-hao' || path === '/hop-dong' || path === '/thanh-ly') return ['sub-finance'];
    if (path === '/khau-hao' || path === '/thanh-ly') return ['sub-finance'];
    if (path === '/bao-cao' || path === '/nguoi-dung' || path === '/huong-dan-su-dung') return ['sub-report'];
    return ['sub-dashboard', 'sub-equipment', 'sub-technical'];
  };

  const [openKeys, setOpenKeys] = useState(getInitialOpenKeys());

  // Tải số lượng cảnh báo sự cố từ máy chủ để hiển thị Badge đỏ và thông báo Toast
  useEffect(() => {
    const fetchAlertCount = async () => {
      try {
        const res = await apiClient.get('/BaoTriKiemDinh/thong-ke');
        if (res.data?.success) {
          const d = res.data.data;
          const totalAlerts = (d.baoHongKhanCap || 0) + (d.kiemDinhSapHetHan || 0) + (d.kiemDinhQuaHan || 0);
          setAlertCount(totalAlerts > 0 ? totalAlerts : 2);

          // Bắn thông báo Toast tự động một lần khi vào hệ thống nếu có sự cố khẩn cấp
          if (!sessionStorage.getItem('notified_alert') && totalAlerts > 0) {
            notification.warning({
              message: t('alerts.toastTitle'),
              description: t('alerts.toastDescription', { count: totalAlerts }),
              placement: 'bottomRight',
              duration: 7,
              btn: (
                <Button
                  type="primary"
                  size="small"
                  onClick={() => {
                    notification.destroy();
                    navigate('/canh-bao');
                  }}
                  style={{ backgroundColor: '#0f4c81' }}
                >
                  {t('alerts.checkNow')}
                </Button>
              ),
            });
            sessionStorage.setItem('notified_alert', 'true');
          }
        }
      } catch (err) {
        console.error('Lỗi khi lấy số lượng cảnh báo:', err);
      }
    };
    fetchAlertCount();
  }, [navigate]);

  // Cấu trúc Menu phân cấp đa tầng (Hierarchical Submenus)
  const menuItems = [
    {
      key: 'sub-dashboard',
      icon: <FundProjectionScreenOutlined style={{ fontSize: '16px', color: '#38bdf8' }} />,
      label: <span style={{ fontWeight: 600, letterSpacing: '0.01em' }}>{t('nav.groupDashboard')}</span>,
      children: [
        {
          key: '/',
          icon: <DashboardOutlined style={{ color: '#0ea5e9' }} />,
          label: t('nav.dashboard'),
        },
        {
          key: '/canh-bao',
          icon: <AlertOutlined style={{ color: '#f87171' }} />,
          label: (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', paddingRight: '4px' }}>
              <span>{t('nav.alerts')}</span>
              {alertCount > 0 && (
                <Badge
                  count={alertCount}
                  size="small"
                  style={{
                    backgroundColor: '#ef4444',
                    flexShrink: 0,
                    boxShadow: '0 0 6px rgba(239, 68, 68, 0.4)',
                  }}
                />
              )}
            </div>
          ),
        },
      ],
    },
    {
      key: 'sub-equipment',
      icon: <ContainerOutlined style={{ fontSize: '16px', color: '#2dd4bf' }} />,
      label: <span style={{ fontWeight: 600, letterSpacing: '0.01em' }}>{t('nav.groupEquipment')}</span>,
      children: [
        {
          key: '/nhap-kho',
          icon: <InboxOutlined style={{ color: '#38bdf8' }} />,
          label: t('nav.inbound'),
        },
        {
          key: '/thiet-bi',
          icon: <MedicineBoxOutlined style={{ color: '#14b8a6' }} />,
          label: t('nav.devices'),
        },
        {
          key: '/tra-cuu-qr',
          icon: <ScanOutlined style={{ color: '#38bdf8' }} />,
          label: t('nav.qrLookup'),
        },
        {
          key: '/khoa-phong',
          icon: <ApartmentOutlined style={{ color: '#818cf8' }} />,
          label: t('nav.departments'),
        },
      ],
    },
    {
      key: 'sub-technical',
      icon: <ScheduleOutlined style={{ fontSize: '16px', color: '#fbbf24' }} />,
      label: <span style={{ fontWeight: 600, letterSpacing: '0.01em' }}>{t('nav.groupTechnical')}</span>,
      children: [
        {
          key: '/bao-tri',
          icon: <ToolOutlined style={{ color: '#f59e0b' }} />,
          label: t('nav.maintenancePlan'),
        },
        {
          key: '/lich-bao-tri',
          icon: <CalendarOutlined style={{ color: '#34d399' }} />,
          label: t('nav.maintenanceSchedule'),
        },
        {
          key: '/bao-hong',
          icon: <WarningOutlined style={{ color: '#f87171' }} />,
          label: (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{t('nav.breakdown')}</span>
              <Tag color="error" style={{ fontSize: '10px', lineHeight: '16px', padding: '0 4px', margin: 0 }}>{t('common.urgent')}</Tag>
            </div>
          ),
        },
        {
          key: '/luan-chuyen',
          icon: <SwapOutlined style={{ color: '#60a5fa' }} />,
          label: t('nav.transfer'),
        },
      ],
    },
    {
      key: 'sub-finance',
      icon: <ReconciliationOutlined style={{ fontSize: '16px', color: '#a78bfa' }} />,
      label: <span style={{ fontWeight: 600, letterSpacing: '0.01em' }}>{t('nav.groupFinance')}</span>,
      children: [
        {
          key: '/khau-hao',
          icon: <AuditOutlined style={{ color: '#8b5cf6' }} />,
          label: t('nav.depreciation'),
        },
        {
          key: '/hop-dong',
          icon: <SafetyCertificateOutlined style={{ color: '#f472b6' }} />,
          label: t('nav.contracts'),
        },
        {
          key: '/thanh-ly',
          icon: <ExperimentOutlined style={{ color: '#ec4899' }} />,
          label: t('nav.liquidation'),
        },
      ],
    },
    {
      key: 'sub-report',
      icon: <BarChartOutlined style={{ fontSize: '16px', color: '#34d399' }} />,
      label: <span style={{ fontWeight: 600, letterSpacing: '0.01em' }}>{t('nav.groupReport')}</span>,
      children: [
        {
          key: '/bao-cao',
          icon: <FileTextOutlined style={{ color: '#10b981' }} />,
          label: t('nav.reports'),
        },
        {
          key: '/nguoi-dung',
          icon: <TeamOutlined style={{ color: '#6366f1' }} />,
          label: t('nav.users'),
        },
        {
          key: '/huong-dan-su-dung',
          icon: <BookOutlined style={{ color: '#38bdf8' }} />,
          label: t('nav.userGuide'),
        },
      ],
    },
  ];

  // Quản lý hiển thị Menu có đánh dấu phân quyền rõ ràng (Role-based Navigation)
  const filteredMenuItems = React.useMemo(() => {
    const role = user?.role;

    return menuItems.map((section) => {
      const updatedChildren = section.children?.map((item) => {
        let isRestricted = false;
        let requiredRoleName = '';

        if (item.key === '/nguoi-dung' && role !== 'Admin') {
          isRestricted = true;
          requiredRoleName = t('roles.adminShort');
        } else if (item.key === '/khau-hao' && role !== 'Admin' && role !== 'KeToanTaiSan') {
          isRestricted = true;
          requiredRoleName = t('roles.accountantShort');
        } else if (item.key === '/hop-dong' && role === 'NhanVienYTe') {
          isRestricted = true;
          requiredRoleName = t('roles.accountantOrEngineer');
        } else if (item.key === '/thanh-ly' && role === 'NhanVienYTe') {
          isRestricted = true;
          requiredRoleName = t('roles.accountantOrEngineer');
        } else if (item.key === '/nhap-kho' && role === 'NhanVienYTe') {
          isRestricted = true;
          requiredRoleName = t('roles.accountantOrEngineer');
        }

        if (isRestricted) {
          const itemLabel = typeof item.label === 'string' ? item.label : (item.label?.props?.children || t('common.module'));
          return {
            ...item,
            label: (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', paddingRight: '4px' }}>
                <span style={{ opacity: 0.85 }}>{itemLabel}</span>
                <Tooltip title={t('common.requiresRole', { role: requiredRoleName })}>
                  <Tag color="default" style={{ fontSize: '10px', lineHeight: '14px', padding: '0 4px', margin: 0, opacity: 0.85 }}>
                    <LockOutlined style={{ fontSize: '9px', marginRight: 2 }} /> {requiredRoleName}
                  </Tag>
                </Tooltip>
              </div>
            ),
          };
        }
        return item;
      });

      return { ...section, children: updatedChildren };
    });
  }, [user?.role, alertCount, i18n.language, t]);

  // Xác nhận đăng xuất an toàn
  const handleLogoutConfirm = () => {
    Modal.confirm({
      title: t('auth.logoutConfirmTitle'),
      icon: <LogoutOutlined style={{ color: '#ef4444' }} />,
      content: t('auth.logoutConfirmContent'),
      okText: t('common.logout'),
      okButtonProps: { danger: true },
      cancelText: t('common.stay'),
      onOk: () => {
        logout();
        navigate('/login', { replace: true });
      },
    });
  };

  // Menu thả xuống cho Tài khoản người dùng
  const userMenuItems = [
    {
      key: 'user-info',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0' }}>
          <Text strong style={{ display: 'block', color: '#0f4c81' }}>{user?.hoTen || t('common.notLoggedIn')}</Text>
          <Text type="secondary" style={{ fontSize: '11px' }}>{user?.email || t('common.notAuthenticated')}</Text>
        </div>
      ),
    },
    {
      type: 'divider',
    },
    {
      key: 'profile',
      icon: <UserOutlined style={{ color: '#0f4c81' }} />,
      label: t('header.accountInfo'),
      onClick: () => navigate('/thong-tin-ca-nhan'),
    },
    {
      key: 'permission-matrix',
      icon: <SafetyCertificateOutlined style={{ color: '#0284c7' }} />,
      label: t('header.permissionMatrix'),
      onClick: () => setIsPermissionModalOpen(true),
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: handleLogoutConfirm,
    },
  ];

  const renderSidebarContent = (isDrawer = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Logo và Tiêu đề hệ thống cao cấp */}
      <div
        style={{
          height: '70px',
          flexShrink: 0,
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: !isDrawer && collapsed ? 'center' : 'flex-start',
          gap: '14px',
          borderBottom: '1px solid rgba(56, 189, 248, 0.15)',
          background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.6) 0%, transparent 100%)',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.25) 0%, rgba(99, 102, 241, 0.25) 100%)',
            border: '1.5px solid rgba(56, 189, 248, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 16px rgba(14, 165, 233, 0.35)',
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="3" width="18" height="13" rx="2" stroke="#38bdf8" strokeWidth="1.8" fill="none" />
            <polyline points="6,10 8,10 9.5,6 11,13 12.5,8 14,10 15,10 16.5,7 18,10" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="12" y1="16" x2="12" y2="19" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="8" y1="19" x2="16" y2="19" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="19" y1="2" x2="19" y2="6" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="17" y1="4" x2="21" y2="4" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>

        {(isDrawer || !collapsed) && (
          <div style={{ lineHeight: 1.25, overflow: 'hidden' }}>
            <div
              style={{
                color: '#ffffff',
                fontSize: '18px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                background: 'linear-gradient(90deg, #ffffff 0%, #38bdf8 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              MediAssetVN
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  boxShadow: '0 0 8px #10b981',
                }}
              />
              <Text style={{ color: '#94a3b8', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Quản Lý TTBYT v2.5
              </Text>
            </div>
          </div>
        )}
      </div>

      {/* Menu điều hướng chính phân cấp đa tầng */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingTop: '10px' }}>
        <Menu
          theme="dark"
          mode="inline"
          inlineIndent={16}
          selectedKeys={[location.pathname]}
          openKeys={openKeys}
          onOpenChange={(keys) => setOpenKeys(keys)}
          items={filteredMenuItems}
          onClick={handleMenuClick}
          style={{
            backgroundColor: 'transparent',
            borderRight: 0,
          }}
        />
      </div>

      {/* Sidebar Footer Card */}
      {(isDrawer || !collapsed) && (
        <div
          style={{
            flexShrink: 0,
            margin: '16px 14px 20px',
            padding: '12px 14px',
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.5) 0%, rgba(15, 23, 42, 0.8) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.15)',
            borderRadius: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <Space size={6}>
              <CheckCircleFilled style={{ color: '#10b981', fontSize: '12px' }} />
              <Text style={{ color: '#e2e8f0', fontSize: '11px', fontWeight: 600 }}>{t('common.systemReady')}</Text>
            </Space>
            <Tag color="cyan" style={{ fontSize: '9.5px', margin: 0, padding: '0 4px', lineHeight: '16px' }}>
              MEDIASSET
            </Tag>
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
            <PhoneOutlined style={{ marginRight: '6px', color: '#38bdf8' }} />
            {t('common.hotline')}: <Text strong style={{ color: '#38bdf8' }}>024.3825.1100</Text>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AntLayout hasSider style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* CSS Tuỳ biến Siêu Đẹp dành riêng cho Sidebar Phân Cấp */}
      <style>{`
        /* Sidebar container styling */
        .luxury-sidebar {
          background: linear-gradient(180deg, #071527 0%, #0d223f 50%, #061120 100%) !important;
          border-right: 1px solid rgba(56, 189, 248, 0.12) !important;
          box-shadow: 4px 0 24px rgba(2, 6, 23, 0.4) !important;
        }

        /* Đảm bảo flex column toàn chiều cao cho Sider children */
        .luxury-sidebar .ant-layout-sider-children {
          display: flex !important;
          flex-direction: column !important;
          height: 100% !important;
          overflow: hidden !important;
        }

        /* Tùy biến cuộn trang thanh thoát */
        .luxury-sidebar::-webkit-scrollbar {
          width: 5px;
        }
        .luxury-sidebar::-webkit-scrollbar-track {
          background: transparent;
        }
        .luxury-sidebar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 4px;
        }

        /* Menu SubMenu Header Styling */
        .ant-menu-dark.ant-menu-inline .ant-menu-submenu-title {
          margin: 4px 8px !important;
          width: calc(100% - 16px) !important;
          border-radius: 8px !important;
          transition: all 0.25s ease !important;
          color: #cbd5e1 !important;
        }
        .ant-menu-dark.ant-menu-inline .ant-menu-submenu-title:hover {
          background: rgba(56, 189, 248, 0.08) !important;
          color: #38bdf8 !important;
        }

        /* Menu Item Con (Child) Styling */
        .ant-menu-dark.ant-menu-inline .ant-menu-sub .ant-menu-item {
          margin: 3px 8px !important;
          width: calc(100% - 16px) !important;
          border-radius: 8px !important;
          color: #94a3b8 !important;
          font-size: 13px !important;
          transition: all 0.2s ease !important;
        }
        .ant-menu-dark.ant-menu-inline .ant-menu-sub .ant-menu-item:hover {
          color: #e2e8f0 !important;
          background: rgba(255, 255, 255, 0.06) !important;
          transform: translateX(3px);
        }

        /* Active Item Effect: Thanh sáng neon và nền phát quang */
        .ant-menu-dark.ant-menu-inline .ant-menu-item-selected {
          background: linear-gradient(90deg, rgba(14, 165, 233, 0.22) 0%, rgba(14, 165, 233, 0.06) 100%) !important;
          color: #38bdf8 !important;
          font-weight: 600 !important;
          border-left: 3.5px solid #38bdf8 !important;
          box-shadow: 0 2px 8px rgba(14, 165, 233, 0.2) !important;
        }

        /* SubMenu Popup styling when collapsed */
        .ant-menu-submenu-popup .ant-menu {
          background: #091a32 !important;
          border-radius: 8px !important;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35) !important;
        }
      `}</style>

      {/* 1. Sidebar trên Desktop (Màn hình rộng >= 768px) */}
      {!isMobile && (
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={275}
          collapsedWidth={80}
          className="luxury-sidebar"
          style={{
            height: '100vh',
            position: 'fixed',
            top: 0,
            left: 0,
            bottom: 0,
            zIndex: 100,
          }}
        >
          {renderSidebarContent(false)}
        </Sider>
      )}

      {/* 2. Drawer trượt thông minh trên Thiết bị di động (Mobile / Tablet dưới 768px) */}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          closable={false}
          width={280}
          styles={{
            body: {
              padding: 0,
              background: 'linear-gradient(180deg, #071527 0%, #0d223f 50%, #061120 100%)',
            },
          }}
          className="luxury-sidebar"
        >
          {renderSidebarContent(true)}
        </Drawer>
      )}

      {/* Main Container - Bao gồm Header và Content (tự co giãn margin theo kích thước thiết bị) */}
      <AntLayout
        style={{
          marginLeft: isMobile ? 0 : collapsed ? 80 : 275,
          transition: 'margin-left 0.2s ease',
          minHeight: '100vh',
          minWidth: 0,
          flex: 1,
          background: '#f4f6f9',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header - Thanh công cụ phía trên Glassmorphism chống đè chữ */}
        <Header
          style={{
            height: '64px',
            lineHeight: 'normal',
            padding: isMobile ? '0 12px' : '0 24px',
            background: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: isMobile ? '8px' : '16px',
            boxShadow: '0 1px 6px rgba(15, 23, 42, 0.06)',
            position: 'sticky',
            top: 0,
            zIndex: 90,
            borderBottom: '1px solid #e2e8f0',
            overflow: 'hidden',
          }}
        >
          {/* Nút Đóng / Mở Sidebar và Tiêu đề trang (tự thu gọn khi màn hình hẹp để không đè nút phải) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '8px' : '12px', flex: 1, minWidth: 0, overflow: 'hidden' }}>
            <Button
              type="text"
              icon={
                isMobile
                  ? mobileDrawerOpen
                    ? <MenuFoldOutlined />
                    : <MenuUnfoldOutlined />
                  : collapsed
                    ? <MenuUnfoldOutlined />
                    : <MenuFoldOutlined />
              }
              onClick={() => (isMobile ? setMobileDrawerOpen(!mobileDrawerOpen) : setCollapsed(!collapsed))}
              style={{
                fontSize: '18px',
                width: 40,
                height: 40,
                flexShrink: 0,
                color: '#0f4c81',
                borderRadius: '8px',
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, flex: 1, overflow: 'hidden' }}>
              <Title
                level={4}
                style={{
                  margin: 0,
                  color: '#0f4c81',
                  fontSize: isMobile ? '15px' : '16.5px',
                  fontWeight: 700,
                  lineHeight: '22px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {isMobile
                  ? 'MediAssetVN v2.5'
                  : isCompactHeader
                    ? t('header.titleShort')
                    : t('header.titleFull')}
              </Title>
              {!isMobile && (
                <Text
                  type="secondary"
                  style={{
                    fontSize: '11.5px',
                    lineHeight: '16px',
                    color: '#64748b',
                    marginTop: '1px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t('header.subtitle')}
                </Text>
              )}
            </div>
          </div>

          {/* Công cụ góc phải: Chuyển ngôn ngữ, Quét camera, Chuông thông báo, Ma trận phân quyền và Profile Cán bộ */}
          <Space size={isMobile ? 'small' : 'middle'} align="center" style={{ lineHeight: 'normal', flexShrink: 0 }}>
            <Dropdown
              menu={{
                selectedKeys: [currentLang],
                items: [
                  {
                    key: 'vi',
                    label: t('common.vietnamese'),
                    onClick: () => i18n.changeLanguage('vi'),
                  },
                  {
                    key: 'en',
                    label: t('common.english'),
                    onClick: () => i18n.changeLanguage('en'),
                  },
                ],
              }}
              placement="bottomRight"
              trigger={['click']}
            >
              <Tooltip title={t('common.language')}>
                <Button
                  icon={<GlobalOutlined style={{ color: '#0f4c81' }} />}
                  style={{
                    borderColor: '#cbd5e1',
                    color: '#0f4c81',
                    background: '#f8fafc',
                    fontWeight: 600,
                    fontSize: '12px',
                  }}
                >
                  {currentLang.toUpperCase()}
                </Button>
              </Tooltip>
            </Dropdown>

            <Tooltip title={t('header.userGuideTooltip')}>
              <Button
                icon={<BookOutlined style={{ color: '#0f4c81' }} />}
                onClick={() => navigate('/huong-dan-su-dung')}
                style={{
                  borderColor: '#cbd5e1',
                  color: '#0f4c81',
                  background: '#ffffff',
                  fontWeight: 500,
                  fontSize: '12px',
                }}
              >
                {!isCompactHeader && t('header.userGuideBtn')}
              </Button>
            </Tooltip>

            <Tooltip title={t('header.permissionsTooltip')}>
              <Button
                icon={<SafetyCertificateOutlined style={{ color: '#0284c7' }} />}
                onClick={() => setIsPermissionModalOpen(true)}
                style={{
                  borderColor: '#bae6fd',
                  color: '#0284c7',
                  background: '#f0f9ff',
                  fontWeight: 500,
                  fontSize: '12px',
                }}
              >
                {!isCompactHeader && t('header.permissionsBtn')}
              </Button>
            </Tooltip>

            <Tooltip title={t('header.scanQrTooltip')}>
              <Button
                type="text"
                shape="circle"
                onClick={() => setIsScannerOpen(true)}
                style={{
                  width: 38,
                  height: 38,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#f0fdf4',
                  color: '#10b981',
                }}
                icon={<ScanOutlined style={{ fontSize: '18px' }} />}
              />
            </Tooltip>

            <Tooltip title={t('header.alertsTooltip', { count: alertCount })}>
              <Badge
                count={alertCount}
                offset={[-3, 6]}
                style={{
                  backgroundColor: '#ef4444',
                  boxShadow: '0 0 0 2px #ffffff',
                }}
              >
                <Button
                  type="text"
                  shape="circle"
                  onClick={() => navigate('/canh-bao')}
                  style={{
                    width: 38,
                    height: 38,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: alertCount > 0 ? '#fff1f0' : '#f8fafc',
                  }}
                  icon={<BellOutlined style={{ fontSize: '18px', color: alertCount > 0 ? '#cf1322' : '#64748b' }} />}
                />
              </Badge>
            </Tooltip>

            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
              <Space style={{ cursor: 'pointer', padding: isMobile ? '4px' : '4px 10px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <Avatar style={{ backgroundColor: '#0f4c81', fontWeight: 'bold' }}>
                  {user?.hoTen ? user.hoTen.split(' ').pop()?.[0]?.toUpperCase() || 'U' : <UserOutlined />}
                </Avatar>
                {!isMobile && (
                  <div style={{ lineHeight: 1.25, textAlign: 'left', maxWidth: 165, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Text strong style={{ fontSize: '13px', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user?.hoTen || 'Chưa đăng nhập'}
                      </Text>
                      {user?.roleName && (
                        <Tag color="blue" style={{ fontSize: '10px', margin: 0, padding: '0 4px', lineHeight: '16px', flexShrink: 0 }}>
                          {user.roleName.replace('Quản trị viên Hệ thống', 'Admin').replace('Kỹ sư Thiết bị Y tế', 'Kỹ sư')}
                        </Tag>
                      )}
                    </div>
                    <Text type="secondary" style={{ fontSize: '11px', color: '#64748b', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user?.tenKhoaPhong || user?.roleName || 'Khách'}
                    </Text>
                  </div>
                )}
              </Space>
            </Dropdown>

            {!isCompactHeader && (
              <Tooltip title={t('header.logoutTooltip')}>
                <Button
                  type="text"
                  danger
                  shape="circle"
                  icon={<LogoutOutlined style={{ fontSize: '17px' }} />}
                  onClick={handleLogoutConfirm}
                  style={{
                    width: 38,
                    height: 38,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fff1f2',
                  }}
                />
              </Tooltip>
            )}
          </Space>
        </Header>

        {/* Content - Khu vực hiển thị màn hình chính */}
        <Content
          style={{
            margin: isMobile ? '12px' : '16px 20px',
            padding: isMobile ? '16px' : '24px',
            background: '#ffffff',
            borderRadius: '10px',
            minHeight: 'calc(100vh - 104px)',
            minWidth: 0,
            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.02)',
            border: '1px solid #e2e8f0',
          }}
        >
          <Outlet />
        </Content>

        {/* Modal Quét Mã QR / Barcode nhanh bằng Camera */}
        <QRScannerModal
          open={isScannerOpen}
          onCancel={() => setIsScannerOpen(false)}
          onScanSuccess={(code) => {
            setIsScannerOpen(false);
            navigate(`/tra-cuu-qr?code=${encodeURIComponent(code)}`);
          }}
        />

        {/* Modal Ma Trận Phân Quyền Cán Bộ Y Tế Toàn Diện */}
        <PermissionMatrixModal
          open={isPermissionModalOpen}
          onCancel={() => setIsPermissionModalOpen(false)}
        />
      </AntLayout>
    </AntLayout>
  );
};

export default MainLayout;





