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

// Cấu hình Response Interceptor: Tập trung bắt lỗi 400, 401, 403, 500 và thông báo tiếng Việt rõ ràng bằng Ant Design
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const serverMsg = data?.message || data?.Message || data?.title;

      if (status === 400) {
        message.error({
          content: serverMsg || 'Dữ liệu nhập hoặc quy tắc nghiệp vụ không hợp lệ. Vui lòng kiểm tra lại.',
          key: 'api-err-400',
          duration: 4,
        });
      } else if (status === 401) {
        localStorage.removeItem('token');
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
