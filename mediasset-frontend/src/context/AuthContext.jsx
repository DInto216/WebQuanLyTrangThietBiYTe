import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../services/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Khởi tạo mặc định nếu chưa có tài khoản đăng nhập: Tự động đăng nhập mẫu là Kiều Đức Anh để trải nghiệm mượt mà
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          // Cập nhật tên nếu còn lưu tên cũ
          if (parsed && (parsed.hoTen === 'KS. Nguyễn Văn Kỹ' || parsed.hoTen === 'Quản trị viên Hệ thống' || parsed.hoTen === 'TS.BS. Trần Hữu Phúc' || parsed.hoTen === 'ThS. Lê Tuyết Mai')) {
            parsed.hoTen = 'Kiều Đức Anh';
            localStorage.setItem('user', JSON.stringify(parsed));
          }
          setUser(parsed);
          setToken(storedToken);
        } catch (e) {
          console.error('Lỗi phân tích người dùng lưu trữ:', e);
        }
      } else {
        // Tự động gán người dùng mặc định đại diện để UI luôn sẵn sàng
        const defaultUser = {
          id: 'default-ky-su',
          hoTen: 'Kiều Đức Anh',
          email: 'ky.nguyen@mediasset.vn',
          role: 'KySuThietBi',
          roleName: 'Kỹ sư Thiết bị Y tế',
          tenKhoaPhong: 'Phòng Vật tư TTBYT',
          phoneNumber: '0912.345.678'
        };
        setUser(defaultUser);
        localStorage.setItem('user', JSON.stringify(defaultUser));
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await apiClient.post('/Auth/login', { email, password });
      if (response.data?.success) {
        const { token: jwtToken, user: userData } = response.data;
        setToken(jwtToken);
        setUser(userData);
        localStorage.setItem('token', jwtToken);
        localStorage.setItem('user', JSON.stringify(userData));
        return { success: true, user: userData };
      } else {
        return { success: false, message: response.data?.message || 'Đăng nhập không thành công' };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Lỗi kết nối máy chủ xác thực';
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token || !!user,
        isLoginModalOpen,
        setIsLoginModalOpen,
        login,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return context;
};
