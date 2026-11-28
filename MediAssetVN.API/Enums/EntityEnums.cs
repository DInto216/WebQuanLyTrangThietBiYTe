namespace MediAssetVN.API.Enums
{
    /// <summary>
    /// Phân loại mức độ rủi ro theo Nghị định 98/2021/NĐ-CP và Nghị định 07/2023/NĐ-CP của Chính phủ
    /// </summary>
    public enum MucDoRuiRo
    {
        LoaiA = 0, // Mức độ rủi ro thấp (Băng ca, giường cơ, nhiệt kế, đèn khám...)
        LoaiB = 1, // Mức độ rủi ro trung bình thấp (Máy hút dịch, máy đo SpO2, máy siêu âm chẩn đoán...)
        LoaiC = 2, // Mức độ rủi ro trung bình cao (Máy X-quang, dao mổ điện, máy theo dõi bệnh nhân đa thông số...)
        LoaiD = 3  // Mức độ rủi ro cao (Máy thở xâm nhập ICU, máy sốc tim, máy gây mê kèm thở, CT Scanner, MRI...)
    }

    /// <summary>
    /// Trạng thái hoạt động và quản lý của Thiết bị y tế.
    /// </summary>
    public enum TrangThaiThietBi
    {
        SanSangSuDung = 0,
        DangSuDung = 1,
        DangBaoTri = 2,
        DangSuaChua = 3,
        ChoThuHoi = 4,
        ChoThanhLy = 5,
        DaThanhLy = 6
    }

    /// <summary>
    /// Trạng thái thực hiện lịch bảo trì.
    /// </summary>
    public enum TrangThaiBaoTri
    {
        LenLich = 0,
        DangThucHien = 1,
        HoanThanh = 2,
        DaHuy = 3
    }

    /// <summary>
    /// Kết quả kiểm định hoặc hiệu chuẩn thiết bị.
    /// </summary>
    public enum KetQuaKiemDinh
    {
        Dat = 1,
        KhongDat = 0
    }

    /// <summary>
    /// Phân loại hình thức đo lường an toàn kỹ thuật: Kiểm định hay Hiệu chuẩn.
    /// </summary>
    public enum LoaiHinhKiemDinh
    {
        KiemDinh = 0,            // Kiểm định an toàn kỹ thuật (bắt buộc theo Nghị định 98 & Thông tư 05/2022/TT-BYT)
        HieuChuan = 1,           // Hiệu chuẩn đo lường (so sánh chuẩn đo lường và xác định sai số theo ĐLVN)
        KiemDinhVaHieuChuan = 2  // Cả kiểm định và hiệu chuẩn kết hợp
    }

    /// <summary>
    /// Mức độ ưu tiên của phiếu báo hỏng.
    /// </summary>
    public enum MucDoUuTien
    {
        Thap = 0,
        TrungBinh = 1,
        Cao = 2,
        KhanCap = 3
    }

    /// <summary>
    /// Hình thức xử lý thanh lý thiết bị.
    /// </summary>
    public enum HinhThucThanhLy
    {
        Ban = 0,             // Bán thanh lý / Bán đấu giá tài sản công
        TieuHuy = 1,         // Tiêu hủy chất thải y tế nguy hại theo quy định
        TanDungLinhKien = 2  // Tận dụng linh kiện / Rã xác lấy phụ tùng thay thế
    }

    /// <summary>
    /// Trạng thái quy trình 5 bước thu hồi, thanh lý tài sản.
    /// </summary>
    public enum TrangThaiThanhLy
    {
        ChoDuyet = 0,        // Bước 1: Đề xuất thanh lý (Chờ phê duyệt)
        DaPheDuyet = 1,      // Bước 2: Đã phê duyệt đề xuất (Chờ bàn giao về kho)
        DaBanGiaoKho = 2,    // Bước 3: Đã bàn giao về kho thu hồi (Thiết bị chuyển Chờ thu hồi, khóa sử dụng)
        DaCoQuyetDinh = 3,   // Bước 4: Đã có quyết định xử lý (Chờ thực hiện & nộp chứng từ)
        HoanThanh = 4        // Bước 5: Đã hoàn tất xử lý, lưu chứng từ và xóa sổ tài sản (Thiết bị Đã thanh lý)
    }

    /// <summary>
    /// Trạng thái tính khấu hao của thiết bị.
    /// </summary>
    public enum TrangThaiKhauHao
    {
        DangKhauHao = 0,
        DaHetKhauHao = 1
    }
}
