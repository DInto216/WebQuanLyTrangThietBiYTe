import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import viVN from 'antd/locale/vi_VN';
import enUS from 'antd/locale/en_US';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginModal from './components/LoginModal';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import QuanLyThietBi from './pages/QuanLyThietBi';
import BaoTriKiemDinh from './pages/BaoTriKiemDinh';
import KhauHaoTaiSan from './pages/KhauHaoTaiSan';
import LuanChuyen from './pages/LuanChuyen';
import ThanhLy from './pages/ThanhLy';
import CanhBaoSuCo from './pages/CanhBaoSuCo';
import TraCuuQR from './pages/TraCuuQR';
import KhoaPhong from './pages/KhoaPhong';
import BaoHong from './pages/BaoHong';
import BaoCaoThongKe from './pages/BaoCaoThongKe';
import QuanLyNguoiDung from './pages/QuanLyNguoiDung';
import HoSoCaNhan from './pages/HoSoCaNhan';
import HuongDanSuDung from './pages/HuongDanSuDung';
import HopDongBaoHanh from './pages/HopDongBaoHanh';
import LichBaoTri from './pages/LichBaoTri';
import NhapKho from './pages/NhapKho';
import DanhGiaLai from './pages/DanhGiaLai';

const RequireAuth = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirectTo = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from: redirectTo }} replace />;
  }

  return <Layout key={user?.id || 'auth'} />;
};

function App() {
  const { i18n } = useTranslation();
  const antdLocale = i18n.language === 'en' ? enUS : viVN;

  return (
    <ConfigProvider
      locale={antdLocale}
      getPopupContainer={() => document.body}
      theme={{
        token: {
          colorPrimary: '#0f4c81',
          borderRadius: 6,
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        },
      }}
    >
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RequireAuth />}>
              <Route index element={<Dashboard />} />
              <Route path="canh-bao" element={<CanhBaoSuCo />} />
              <Route
                path="nhap-kho"
                element={
                  <ProtectedRoute
                    allowedRoles={['Admin', 'KeToanTaiSan', 'KySuThietBi']}
                    pageTitle="Phiếu Nhập kho thiết bị y tế"
                    restrictionReason="Quy trình nhập kho tài sản y tế yêu cầu vai trò Kỹ sư TTBYT, Kế toán tài sản hoặc Quản trị viên tiếp nhận và lập hồ sơ tài sản ban đầu."
                  >
                    <NhapKho />
                  </ProtectedRoute>
                }
              />
              <Route path="thiet-bi" element={<QuanLyThietBi />} />
              <Route path="tra-cuu-qr" element={<TraCuuQR />} />
              <Route path="khoa-phong" element={<KhoaPhong />} />
              <Route path="bao-tri" element={<BaoTriKiemDinh />} />
              <Route path="lich-bao-tri" element={<LichBaoTri />} />
              <Route path="bao-hong" element={<BaoHong />} />
              <Route path="danh-gia-lai" element={<DanhGiaLai />} />
              <Route
                path="hop-dong"
                element={
                  <ProtectedRoute
                    allowedRoles={['Admin', 'KeToanTaiSan', 'KySuThietBi']}
                    pageTitle="Quản lý Hợp đồng và Bảo hành"
                    restrictionReason="Phân hệ này dành cho Kế toán tài sản, Kỹ sư TTBYT và Quản trị viên để giám sát điều khoản bảo hành của nhà cung cấp."
                  >
                    <HopDongBaoHanh />
                  </ProtectedRoute>
                }
              />
              <Route path="hop-dong-bao-hanh" element={<Navigate to="/hop-dong" replace />} />
              <Route path="luan-chuyen" element={<LuanChuyen />} />
              <Route
                path="khau-hao"
                element={
                  <ProtectedRoute
                    allowedRoles={['Admin', 'KeToanTaiSan']}
                    pageTitle="Tài chính và Tính khấu hao tài sản"
                    restrictionReason="Phân hệ trích khấu hao tài sản công chỉ dành riêng cho Phòng Tài chính Kế toán và Quản trị viên."
                  >
                    <KhauHaoTaiSan />
                  </ProtectedRoute>
                }
              />
              <Route
                path="thanh-ly"
                element={
                  <ProtectedRoute
                    allowedRoles={['Admin', 'KeToanTaiSan', 'KySuThietBi']}
                    pageTitle="Thu hồi và Thanh lý tài sản y tế"
                    restrictionReason="Quy trình 5 bước thu hồi, quyết định xử lý và xóa sổ tài sản y tế yêu cầu vai trò Kỹ sư TTBYT, Kế toán hoặc Quản trị viên."
                  >
                    <ThanhLy />
                  </ProtectedRoute>
                }
              />
              <Route path="bao-cao" element={<BaoCaoThongKe />} />
              <Route path="thong-tin-ca-nhan" element={<HoSoCaNhan />} />
              <Route path="huong-dan-su-dung" element={<HuongDanSuDung />} />
              <Route
                path="nguoi-dung"
                element={
                  <ProtectedRoute
                    allowedRoles={['Admin']}
                    pageTitle="Quản trị cán bộ và Phân quyền hệ thống"
                    restrictionReason="Chức năng quản lý tài khoản và phân quyền cán bộ toàn viện chỉ dành riêng cho Quản trị viên tối cao (Admin)."
                  >
                    <QuanLyNguoiDung />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Routes>
        </BrowserRouter>
        <LoginModal />
      </AuthProvider>
    </ConfigProvider>
  );
}

export default App;
