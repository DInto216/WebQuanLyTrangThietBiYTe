namespace MediAssetVN.API.Services
{
    /// <summary>
    /// Dịch vụ khởi tạo và quản lý mã QR cho các trang thiết bị y tế.
    /// </summary>
    public interface IQRCodeService
    {
        /// <summary>
        /// Sinh hình ảnh mã QR định danh dưới dạng chuỗi Base64.
        /// </summary>
        /// <param name="payload">Nội dung mã định danh hoặc dữ liệu của thiết bị y tế</param>
        /// <returns>Chuỗi dữ liệu hình ảnh dạng Base64 (data:image/png;base64,...)</returns>
        string GenerateQRCodeBase64(string payload);
    }
}
