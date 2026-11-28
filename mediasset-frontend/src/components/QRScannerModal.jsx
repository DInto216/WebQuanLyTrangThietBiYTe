import React, { useEffect, useRef, useState } from 'react';
import { Modal, Button, Space, Typography, Alert, message, Select } from 'antd';
import { CameraOutlined, StopOutlined, ReloadOutlined } from '@ant-design/icons';
import { Html5Qrcode } from 'html5-qrcode';

const { Text } = Typography;

/**
 * Modal Quét Mã QR / Mã Vạch Trực Tiếp Bằng Camera Thiết Bị (Laptop / Smartphone)
 */
const QRScannerModal = ({ open, onCancel, onScanSuccess }) => {
    const [cameras, setCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState(null);
    const [scanning, setScanning] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);
    const scannerRef = useRef(null);
    const containerId = 'qr-reader-container';

    // Lấy danh sách camera khi mở modal
    useEffect(() => {
        if (open) {
            setErrorMsg(null);
            Html5Qrcode.getCameras()
                .then((devices) => {
                    if (devices && devices.length > 0) {
                        setCameras(devices);
                        // Ưu tiên camera sau (environment) trên điện thoại
                        const backCam = devices.find((d) =>
                            d.label.toLowerCase().includes('back') ||
                            d.label.toLowerCase().includes('rear') ||
                            d.label.toLowerCase().includes('sau')
                        );
                        setSelectedCamera(backCam ? backCam.id : devices[0].id);
                    } else {
                        setErrorMsg('Không tìm thấy camera trên thiết bị của bạn.');
                    }
                })
                .catch((err) => {
                    console.warn('Không thể truy cập camera:', err);
                    setErrorMsg('Vui lòng cấp quyền truy cập máy ảnh (Camera) trong trình duyệt.');
                });
        } else {
            stopScanner();
        }

        return () => {
            stopScanner();
        };
    }, [open]);

    // Bắt đầu quét khi đã có camera được chọn
    useEffect(() => {
        if (open && selectedCamera && !scanning) {
            startScanner(selectedCamera);
        }
    }, [open, selectedCamera]);

    const startScanner = async (cameraId) => {
        try {
            if (scannerRef.current) {
                try {
                    await scannerRef.current.stop();
                } catch { }
            }

            const html5QrCode = new Html5Qrcode(containerId);
            scannerRef.current = html5QrCode;

            const config = {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
            };

            await html5QrCode.start(
                cameraId,
                config,
                (decodedText) => {
                    handleDecoded(decodedText);
                },
                () => {
                    // Frame không có mã - bỏ qua
                }
            );
            setScanning(true);
            setErrorMsg(null);
        } catch (err) {
            console.error('Lỗi khởi động máy quét:', err);
            setErrorMsg('Không thể mở luồng hình ảnh camera. Hãy kiểm tra quyền truy cập.');
            setScanning(false);
        }
    };

    const stopScanner = async () => {
        if (scannerRef.current) {
            try {
                if (scannerRef.current.isScanning) {
                    await scannerRef.current.stop();
                }
            } catch (err) {
                console.warn('Lỗi khi dừng camera:', err);
            }
            scannerRef.current = null;
        }
        setScanning(false);
    };

    const handleDecoded = (decodedText) => {
        if (!decodedText) return;

        // Phân tích nội dung quét được
        // 1. Dạng URL: http://.../tra-cuu-qr?code=TB-2026-001
        // 2. Dạng Tiền tố: MEDIASSET:TB-2026-001:...
        // 3. Dạng thô: TB-2026-001
        let extractedCode = decodedText.trim();

        if (extractedCode.includes('?code=')) {
            const parts = extractedCode.split('?code=');
            if (parts[1]) extractedCode = parts[1].split('&')[0];
        } else if (extractedCode.includes(':')) {
            const parts = extractedCode.split(':');
            if (parts.length >= 2 && parts[0] === 'MEDIASSET') {
                extractedCode = parts[1];
            }
        }

        message.success(`Quét mã thành công: ${extractedCode}`);
        stopScanner();
        if (onScanSuccess) {
            onScanSuccess(extractedCode);
        }
    };

    const handleClose = () => {
        stopScanner();
        onCancel();
    };

    return (
        <Modal
            title={
                <Space>
                    <CameraOutlined style={{ color: '#0f4c81' }} />
                    <span>Quét Mã QR / Barcode Thiết Bị Y Tế</span>
                </Space>
            }
            open={open}
            onCancel={handleClose}
            footer={[
                <Button key="close" onClick={handleClose}>
                    Đóng
                </Button>,
            ]}
            width={480}
            destroyOnClose
            centered
        >
            <div style={{ marginTop: 8 }}>
                {cameras.length > 1 && (
                    <div style={{ marginBottom: 12 }}>
                        <Text style={{ fontSize: 12, marginRight: 8 }}>Chọn camera:</Text>
                        <Select
                            style={{ width: '100%' }}
                            value={selectedCamera}
                            onChange={(val) => {
                                setSelectedCamera(val);
                                startScanner(val);
                            }}
                            options={cameras.map((c) => ({
                                label: c.label || `Camera ${c.id.substring(0, 8)}`,
                                value: c.id,
                            }))}
                        />
                    </div>
                )}

                {errorMsg ? (
                    <Alert
                        type="warning"
                        showIcon
                        message="Không thể sử dụng Camera"
                        description={errorMsg}
                        style={{ marginBottom: 16 }}
                    />
                ) : (
                    <Alert
                        type="info"
                        showIcon
                        message="Hướng camera vào mã QR hoặc mã vạch trên thân thiết bị"
                        description="Hệ thống sẽ tự động nhận diện mã định danh và mở Hộ chiếu số chi tiết."
                        style={{ marginBottom: 16 }}
                    />
                )}

                <div
                    id={containerId}
                    style={{
                        width: '100%',
                        minHeight: '280px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        background: '#000',
                    }}
                />
            </div>
        </Modal>
    );
};

export default QRScannerModal;

