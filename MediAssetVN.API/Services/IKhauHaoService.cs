namespace MediAssetVN.API.Services
{
    /// <summary>
    /// Dịch vụ tính toán khấu hao tài sản và thiết bị y tế.
    /// </summary>
    public interface IKhauHaoService
    {
        /// <summary>
        /// Tính toán số tiền khấu hao hàng tháng theo phương pháp khấu hao đường thẳng.
        /// </summary>
        /// <param name="nguyenGia">Nguyên giá của thiết bị (Đơn vị: VNĐ)</param>
        /// <param name="soThangKhauHao">Tổng số tháng tính khấu hao</param>
        /// <returns>Số tiền khấu hao của 1 tháng (decimal)</returns>
        decimal TinhKhauHaoThang(decimal nguyenGia, int soThangKhauHao);
    }
}
