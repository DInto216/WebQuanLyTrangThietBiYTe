import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import apiClient from '../services/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      if (!savedToken || !savedUser) return null;
      return JSON.parse(savedUser);
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const clearAuthStorage = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    sessionStorage.removeItem('notified_alert');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const initAuth = () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          setToken(storedToken);
        } catch (e) {
          console.error('Lỗi phân tích người dùng lưu trữ:', e);
          clearAuthStorage();
        }
      } else {
        clearAuthStorage();
      }
      setLoading(false);
    };

    const handleUnauthorized = () => {
      clearAuthStorage();
      setIsLoginModalOpen(false);
    };

    const handleTokenRefreshed = (event) => {
      const detail = event?.detail;
      if (detail?.token) {
        setToken(detail.token);
      }
      if (detail?.user) {
        setUser(detail.user);
      }
    };

    window.addEventListener('mediasset:unauthorized', handleUnauthorized);
    window.addEventListener('mediasset:token-refreshed', handleTokenRefreshed);
    initAuth();

    return () => {
      window.removeEventListener('mediasset:unauthorized', handleUnauthorized);
      window.removeEventListener('mediasset:token-refreshed', handleTokenRefreshed);
    };
  }, [clearAuthStorage]);

  const login = async (email, password) => {
    try {
      const response = await apiClient.post('/Auth/login', { email, password });
      if (response.data?.success && response.data?.token) {
        const { token: jwtToken, refreshToken: newRefreshToken, user: userData } = response.data;
        setToken(jwtToken);
        setUser(userData);
        localStorage.setItem('token', jwtToken);
        if (newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken);
        }
        localStorage.setItem('user', JSON.stringify(userData));
        sessionStorage.removeItem('notified_alert');
        message.success({
          content: `Xin chào ${userData.hoTen} (${userData.roleName})`,
          key: 'auth-login-ok',
        });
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
    const currentRefreshToken = localStorage.getItem('refreshToken');
    if (currentRefreshToken) {
      apiClient.post('/Auth/logout', { refreshToken: currentRefreshToken }).catch(() => {});
    }
    clearAuthStorage();
    setIsLoginModalOpen(false);
    message.success({
      content: 'Bạn đã đăng xuất an toàn khỏi hệ thống.',
      key: 'auth-logout-ok',
    });
  };

  const updateUserProfile = useCallback((updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoginModalOpen,
        setIsLoginModalOpen,
        login,
        logout,
        updateUserProfile,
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
