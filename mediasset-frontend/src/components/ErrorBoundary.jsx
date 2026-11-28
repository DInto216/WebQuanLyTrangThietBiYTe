import React from 'react';
import { Result, Button, Typography, Space } from 'antd';
import { ReloadOutlined, HomeOutlined } from '@ant-design/icons';

const { Paragraph, Text } = Typography;

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Lỗi giao diện MediAsset:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f1f5f9',
            padding: '24px',
          }}
        >
          <div
            style={{
              maxWidth: 600,
              width: '100%',
              background: '#ffffff',
              borderRadius: '12px',
              padding: '32px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
              border: '1px solid #e2e8f0',
            }}
          >
            <Result
              status="warning"
              title="Hệ thống ghi nhận sự cố tải trang"
              subTitle="Giao diện gặp sự cố tạm thời trong quá trình cập nhật hoặc phân giải dữ liệu. Vui lòng tải lại trang hoặc khôi phục về trạng thái ban đầu."
              extra={
                <Space size="middle">
                  <Button
                    type="primary"
                    icon={<ReloadOutlined />}
                    onClick={this.handleReload}
                    style={{ background: '#0f4c81' }}
                  >
                    Tải lại trang (F5)
                  </Button>
                  <Button icon={<HomeOutlined />} onClick={this.handleReset}>
                    Khôi phục về Trang chủ
                  </Button>
                </Space>
              }
            >
              {process.env.NODE_ENV !== 'production' && this.state.error && (
                <div
                  style={{
                    marginTop: '16px',
                    textAlign: 'left',
                    background: '#f8fafc',
                    padding: '12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    maxHeight: 180,
                    overflowY: 'auto',
                  }}
                >
                  <Text strong type="danger" style={{ fontSize: '12px' }}>
                    Chi tiết kỹ thuật:
                  </Text>
                  <Paragraph
                    code
                    style={{
                      fontSize: '11px',
                      whiteSpace: 'pre-wrap',
                      marginTop: '6px',
                      marginBottom: 0,
                    }}
                  >
                    {this.state.error?.toString()}
                  </Paragraph>
                </div>
              )}
            </Result>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
