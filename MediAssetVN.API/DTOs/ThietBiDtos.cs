using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.DTOs
{
    /// <summary>
    /// DTO hiển thị danh sách và chi tiết thiết bị y tế.
    /// </summary>
    public class ThietBiDto
    {
        public Guid Id { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string SoSerial { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string HangSanXuat { get; set; } = string.Empty;
        public DateTime NgayMua { get; set; }
        public DateTime NgayLapDat { get; set; }
        public Guid KhoaPhongId { get; set; }
        public string TenKhoaPhong { get; set; } = string.Empty;
        public TrangThaiThietBi TrangThai { get; set; }
        public string TrangThaiText { get; set; } = string.Empty;
        public MucDoRuiRo MucDoRuiRo { get; set; } = MucDoRuiRo.LoaiB;
        public string MucDoRuiRoText { get; set; } = string.Empty;
        public string? HoSoDinhKem { get; set; }
        public string? QrCodeBase64 { get; set; }

        // Bắt buộc Kiểm định / Hiệu chuẩn theo luật định
        public bool CanKiemDinh { get; set; } = false;
        public bool CanHieuChuan { get; set; } = false;
        [Range(1, 120, ErrorMessage = "Chu kỳ kiểm định phải từ 1 đến 120 tháng")]
        public int ChuKyKiemDinhThang { get; set; } = 12;

        [Range(1, 120, ErrorMessage = "Chu kỳ hiệu chuẩn phải từ 1 đến 120 tháng")]
        public int ChuKyHieuChuanThang { get; set; } = 12;
        public string? QuyChuanKiemDinh { get; set; }

        // Cảnh báo an toàn người bệnh (Safety Lockout per NĐ 98/2021)
        public bool DuDieuKienSuDung { get; set; } = true;
        public string? LyDoCanhBaoAnToan { get; set; }
        public DateTime? NgayHetHanKiemDinh { get; set; }
        public bool KiemDinhQuaHan { get; set; } = false;
        public bool CoPhieuBaoHongChuaXuLy { get; set; } = false;
    }

    /// <summary>
    /// DTO tạo mới thiết bị y tế.
    /// </summary>
    public class TaoThietBiDto
    {
        [StringLength(50, ErrorMessage = "Mã định danh tối đa 50 ký tự")]
        public string? MaDinhDanh { get; set; }

        [Required(ErrorMessage = "Tên thiết bị không được để trống")]
        [StringLength(200, ErrorMessage = "Tên thiết bị tối đa 200 ký tự")]
        public string TenThietBi { get; set; } = string.Empty;

        [Required(ErrorMessage = "Số serial không được để trống")]
        [StringLength(100, ErrorMessage = "Số serial tối đa 100 ký tự")]
        public string SoSerial { get; set; } = string.Empty;

        [Required(ErrorMessage = "Model không được để trống")]
        [StringLength(100, ErrorMessage = "Model tối đa 100 ký tự")]
        public string Model { get; set; } = string.Empty;

        [Required(ErrorMessage = "Hãng sản xuất không được để trống")]
        [StringLength(150, ErrorMessage = "Hãng sản xuất tối đa 150 ký tự")]
        public string HangSanXuat { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ngày mua không được để trống")]
        public DateTime NgayMua { get; set; } = DateTime.UtcNow;

        [Required(ErrorMessage = "Ngày lắp đặt không được để trống")]
        public DateTime NgayLapDat { get; set; } = DateTime.UtcNow;

        [Required(ErrorMessage = "Vui lòng chọn Khoa/Phòng quản lý")]
        public Guid KhoaPhongId { get; set; }

        public TrangThaiThietBi TrangThai { get; set; } = TrangThaiThietBi.SanSangSuDung;

        public MucDoRuiRo MucDoRuiRo { get; set; } = MucDoRuiRo.LoaiB;

        public bool CanKiemDinh { get; set; } = false;
        public bool CanHieuChuan { get; set; } = false;
        [Range(1, 120, ErrorMessage = "Chu kỳ kiểm định phải từ 1 đến 120 tháng")]
        public int ChuKyKiemDinhThang { get; set; } = 12;

        [Range(1, 120, ErrorMessage = "Chu kỳ hiệu chuẩn phải từ 1 đến 120 tháng")]
        public int ChuKyHieuChuanThang { get; set; } = 12;
        [StringLength(200)]
        public string? QuyChuanKiemDinh { get; set; }

        public string? HoSoDinhKem { get; set; }
    }

    /// <summary>
    /// DTO cập nhật thông tin thiết bị y tế.
    /// </summary>
    public class CapNhatThietBiDto
    {
        [Required(ErrorMessage = "Tên thiết bị không được để trống")]
        [StringLength(200, ErrorMessage = "Tên thiết bị tối đa 200 ký tự")]
        public string TenThietBi { get; set; } = string.Empty;

        [Required(ErrorMessage = "Số serial không được để trống")]
        [StringLength(100, ErrorMessage = "Số serial tối đa 100 ký tự")]
        public string SoSerial { get; set; } = string.Empty;

        [Required(ErrorMessage = "Model không được để trống")]
        [StringLength(100, ErrorMessage = "Model tối đa 100 ký tự")]
        public string Model { get; set; } = string.Empty;

        [Required(ErrorMessage = "Hãng sản xuất không được để trống")]
        [StringLength(150, ErrorMessage = "Hãng sản xuất tối đa 150 ký tự")]
        public string HangSanXuat { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ngày mua không được để trống")]
        public DateTime NgayMua { get; set; }

        [Required(ErrorMessage = "Ngày lắp đặt không được để trống")]
        public DateTime NgayLapDat { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn Khoa/Phòng quản lý")]
        public Guid KhoaPhongId { get; set; }

        public TrangThaiThietBi TrangThai { get; set; }

        public MucDoRuiRo MucDoRuiRo { get; set; } = MucDoRuiRo.LoaiB;

        public bool CanKiemDinh { get; set; } = false;
        public bool CanHieuChuan { get; set; } = false;
        [Range(1, 120, ErrorMessage = "Chu kỳ kiểm định phải từ 1 đến 120 tháng")]
        public int ChuKyKiemDinhThang { get; set; } = 12;

        [Range(1, 120, ErrorMessage = "Chu kỳ hiệu chuẩn phải từ 1 đến 120 tháng")]
        public int ChuKyHieuChuanThang { get; set; } = 12;
        [StringLength(200)]
        public string? QuyChuanKiemDinh { get; set; }

        public string? HoSoDinhKem { get; set; }
    }

    /// <summary>
    /// Tham số tìm kiếm và phân trang thiết bị.
    /// </summary>
    public class ThietBiQueryParameters
    {
        public string? Keyword { get; set; }
        public Guid? KhoaPhongId { get; set; }
        public TrangThaiThietBi? TrangThai { get; set; }
        public MucDoRuiRo? MucDoRuiRo { get; set; }
        public bool? CanKiemDinh { get; set; }
        public bool? CanHieuChuan { get; set; }
        [Range(1, int.MaxValue)]
        public int Page { get; set; } = 1;

        [Range(1, 200)]
        public int PageSize { get; set; } = 10;
    }

    /// <summary>
    /// Kết quả danh sách phân trang.
    /// </summary>
    public class PagedResult<T>
    {
        public List<T> Items { get; set; } = new List<T>();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages => (int)Math.Ceiling((double)TotalCount / (PageSize > 0 ? PageSize : 10));
    }

    /// <summary>
    /// Thống kê trạng thái thiết bị y tế.
    /// </summary>
    public class ThongKeThietBiDto
    {
        public int TongSoThietBi { get; set; }
        public int SanSangSuDung { get; set; }
        public int DangSuDung { get; set; }
        public int DangBaoTri { get; set; }
        public int DangSuaChua { get; set; }
        public int ChoThanhLy { get; set; }

        // Phân loại rủi ro theo Nghị định 98/2021/NĐ-CP
        public int SoLuongLoaiA { get; set; }
        public int SoLuongLoaiB { get; set; }
        public int SoLuongLoaiC { get; set; }
        public int SoLuongLoaiD { get; set; }
    }
}
