import axios from 'axios';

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
  (error) => {
    // Xử lý khi có lỗi trong quá trình chuẩn bị gửi yêu cầu
    return Promise.reject(error);
  }
);

// Cấu hình Response Interceptor: Tự động bắt và xử lý tập trung kết quả phản hồi từ Server
apiClient.interceptors.response.use(
  (response) => {
    // Trả về kết quả thành công cho phía caller
    return response;
  },
  (error) => {
    if (error.response) {
      const { status } = error.response;

      // Xử lý khi Token hết hạn hoặc truy cập không hợp lệ
      if (status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      } else if (status === 403) {
        console.error('Bạn không có đủ quyền hạn để thực hiện thao tác này.');
      } else if (status === 500) {
        console.error('Đã xảy ra lỗi máy chủ nội bộ. Vui lòng kiểm tra và thử lại sau.');
      }
    } else if (error.request) {
      console.error('Không thể kết nối tới máy chủ Back-end. Vui lòng kiểm tra lại mạng và server API.');
    }

    return Promise.reject(error);
  }
);

export default apiClient;
