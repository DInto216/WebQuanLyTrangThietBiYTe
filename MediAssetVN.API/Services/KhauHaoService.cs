using System;

namespace MediAssetVN.API.Services
{
    /// <summary>
    /// Dịch vụ thực thi thuật toán tính khấu hao tài sản.
    /// </summary>
    public class KhauHaoService : IKhauHaoService
    {
        /// <summary>
        /// Tính toán số tiền khấu hao 1 tháng dựa trên nguyên giá và thời gian khấu hao.
        /// Công thức khấu hao đường thẳng: Số tiền khấu hao tháng = Nguyên giá / Số tháng khấu hao.
        /// </summary>
        /// <param name="nguyenGia">Nguyên giá ban đầu của thiết bị y tế</param>
        /// <param name="soThangKhauHao">Tổng số tháng đăng ký tính khấu hao</param>
        /// <returns>Số tiền khấu hao trong 1 tháng (làm tròn 2 chữ số thập phân)</returns>
        public decimal TinhKhauHaoThang(decimal nguyenGia, int soThangKhauHao)
        {
            if (nguyenGia < 0)
            {
                throw new ArgumentException("Nguyên giá của thiết bị không được nhỏ hơn 0.");
            }

            if (soThangKhauHao <= 0)
            {
                throw new ArgumentException("Số tháng tính khấu hao phải lớn hơn 0 và không thể bằng 0.");
            }

            // Thuật toán khấu hao đường thẳng: Chia đều nguyên giá cho tổng số tháng tính khấu hao
            decimal soTienKhauHaoHangThang = nguyenGia / soThangKhauHao;

            // Làm tròn 2 chữ số thập phân cho các giao dịch tài chính và kế toán
            return Math.Round(soTienKhauHaoHangThang, 2, MidpointRounding.AwayFromZero);
        }
    }
}
