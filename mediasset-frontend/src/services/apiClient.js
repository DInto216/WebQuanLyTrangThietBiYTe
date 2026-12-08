import axios from 'axios';
import { message } from 'antd';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5010/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // Thời gian chờ tối đa 30 giây
});

// Cấu hình Request Interceptor: Tự động đính kèm Token JWT vào Header mỗi yêu cầu HTTP
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Hàng đợi Single-flight khi làm mới Access Token nhằm tránh gọi /Auth/refresh trùng lặp
let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (resolve, reject) => {
  refreshSubscribers.push({ resolve, reject });
};

const notifyRefreshSubscribers = (error, newToken = null) => {
  refreshSubscribers.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(newToken);
  });
  refreshSubscribers = [];
};

const shouldSkipRefresh = (url = '') => {
  const normalized = String(url).toLowerCase();
  return (
    normalized.includes('/auth/login') ||
    normalized.includes('/auth/refresh') ||
    normalized.includes('/auth/logout') ||
    normalized.includes('/auth/forgot-password') ||
    normalized.includes('/auth/reset-password')
  );
};

// Cấu hình Response Interceptor: Tự động Refresh Token khi 401 và thông báo lỗi HTTP chuẩn
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const originalRequest = error.config || {};
      const serverMsg = data?.message || data?.Message || data?.title;

      if (status === 400) {
        message.error({
          content: serverMsg || 'Dữ liệu nhập hoặc quy tắc nghiệp vụ không hợp lệ. Vui lòng kiểm tra lại.',
          key: 'api-err-400',
          duration: 4,
        });
      } else if (status === 401) {
        const storedRefreshToken = localStorage.getItem('refreshToken');
        if (storedRefreshToken && !originalRequest._retry && !shouldSkipRefresh(originalRequest.url)) {
          originalRequest._retry = true;

          if (isRefreshing) {
            return new Promise((resolve, reject) => {
              subscribeTokenRefresh(
                (newToken) => {
                  originalRequest.headers = originalRequest.headers || {};
                  originalRequest.headers.Authorization = `Bearer ${newToken}`;
                  resolve(apiClient(originalRequest));
                },
                (refreshErr) => reject(refreshErr)
              );
            });
          }

          isRefreshing = true;
          try {
            const refreshRes = await axios.post(
              `${API_BASE_URL}/Auth/refresh`,
              { refreshToken: storedRefreshToken },
              { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
            );

            if (refreshRes.data?.success && refreshRes.data?.token) {
              const { token: newToken, refreshToken: newRefreshToken, user: refreshedUser } = refreshRes.data;
              localStorage.setItem('token', newToken);
              if (newRefreshToken) {
                localStorage.setItem('refreshToken', newRefreshToken);
              }
              if (refreshedUser) {
                localStorage.setItem('user', JSON.stringify(refreshedUser));
              }
              window.dispatchEvent(new CustomEvent('mediasset:token-refreshed', { detail: refreshRes.data }));
              notifyRefreshSubscribers(null, newToken);

              originalRequest.headers = originalRequest.headers || {};
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return apiClient(originalRequest);
            }
          } catch (refreshErr) {
            notifyRefreshSubscribers(refreshErr, null);
          } finally {
            isRefreshing = false;
          }
        }

        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.dispatchEvent(new CustomEvent('mediasset:unauthorized'));
        message.warning({
          content: serverMsg || 'Phiên đăng nhập đã hết hạn hoặc chưa xác thực. Vui lòng đăng nhập lại.',
          key: 'api-err-401',
          duration: 4,
        });
      } else if (status === 403) {
        message.error({
          content: serverMsg || 'Bạn không có đủ quyền hạn hoặc không thuộc phạm vi khoa phòng được phép thao tác.',
          key: 'api-err-403',
          duration: 4,
        });
      } else if (status >= 500) {
        message.error({
          content: serverMsg || 'Đã xảy ra lỗi máy chủ nội bộ. Vui lòng kiểm tra và thử lại sau.',
          key: 'api-err-500',
          duration: 4,
        });
      }
    } else if (error.request) {
      message.error({
        content: 'Không thể kết nối tới máy chủ Back-end. Vui lòng kiểm tra lại mạng và dịch vụ API.',
        key: 'api-err-network',
        duration: 4,
      });
    }

    return Promise.reject(error);
  }
);

export default apiClient;
