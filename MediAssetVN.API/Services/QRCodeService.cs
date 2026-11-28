using System;
using QRCoder;

namespace MediAssetVN.API.Services
{
    /// <summary>
    /// Class thực thi dịch vụ sinh mã QR định danh thiết bị y tế.
    /// </summary>
    public class QRCodeService : IQRCodeService
    {
        /// <summary>
        /// Tạo chuỗi mã hóa hình ảnh PNG Base64 từ nội dung payload truyền vào.
        /// Sử dụng thư viện QRCoder với class PngByteQRCode tối ưu hiệu năng và không phụ thuộc hệ điều hành.
        /// </summary>
        /// <param name="payload">Nội dung mã định danh thiết bị y tế</param>
        /// <returns>Chuỗi Base64 hoàn chỉnh dùng hiển thị trực tiếp trên thẻ img của Front-end</returns>
        public string GenerateQRCodeBase64(string payload)
        {
            if (string.IsNullOrWhiteSpace(payload))
            {
                throw new ArgumentException("Nội dung tạo mã QR không được để trống.");
            }

            // Khởi tạo đối tượng sinh mã QR
            using var qrGenerator = new QRCodeGenerator();

            // Tạo dữ liệu mã QR với mức độ sửa lỗi Q (Error Correction Level Q thích hợp cho in dán thiết bị)
            var qrCodeData = qrGenerator.CreateQrCode(payload, QRCodeGenerator.ECCLevel.Q);

            // Xuất ra dạng mảng byte hình ảnh PNG
            var qrCode = new PngByteQRCode(qrCodeData);
            byte[] qrCodeBytes = qrCode.GetGraphic(20);

            // Chuyển đổi mảng byte sang chuỗi Base64
            string base64Image = Convert.ToBase64String(qrCodeBytes);

            // Trả về định dạng Data URL chuẩn hình ảnh PNG
            return $"data:image/png;base64,{base64Image}";
        }
    }
}
