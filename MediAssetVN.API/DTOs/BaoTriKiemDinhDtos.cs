using System;
using System.ComponentModel.DataAnnotations;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.DTOs
{
    // ==================== BẢO TRÌ ====================
    public class LichBaoTriDto
    {
        public Guid Id { get; set; }
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string TenKhoaPhong { get; set; } = string.Empty;
        public DateTime NgayBaoTriDuKien { get; set; }
        public string? NguoiThucHien { get; set; }
        public TrangThaiBaoTri TrangThai { get; set; }
        public string TrangThaiText { get; set; } = string.Empty;
        public string? GhiChu { get; set; }
        public int SoNgayConLai { get; set; }
        public bool DaQuaHan { get; set; }
        public int SoNgayQuaHan { get; set; }
    }

    public class TaoLichBaoTriDto
    {
        [Required(ErrorMessage = "Vui lòng chọn thiết bị y tế")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Ngày bảo trì dự kiến không được để trống")]
        public DateTime NgayBaoTriDuKien { get; set; }

        [StringLength(150, ErrorMessage = "Người thực hiện tối đa 150 ký tự")]
        public string? NguoiThucHien { get; set; }

        public TrangThaiBaoTri TrangThai { get; set; } = TrangThaiBaoTri.LenLich;

        [StringLength(500, ErrorMessage = "Ghi chú tối đa 500 ký tự")]
        public string? GhiChu { get; set; }
    }

    public class CapNhatLichBaoTriDto
    {
        [Required(ErrorMessage = "Ngày bảo trì dự kiến không được để trống")]
        public DateTime NgayBaoTriDuKien { get; set; }

        [StringLength(150, ErrorMessage = "Người thực hiện tối đa 150 ký tự")]
        public string? NguoiThucHien { get; set; }

        public TrangThaiBaoTri TrangThai { get; set; }

        [StringLength(500, ErrorMessage = "Ghi chú tối đa 500 ký tự")]
        public string? GhiChu { get; set; }
    }

    // ==================== KIỂM ĐỊNH & HIỆU CHUẨN ====================
    public class LichKiemDinhDto
    {
        public Guid Id { get; set; }
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string SoSerial { get; set; } = string.Empty;
        public string TenKhoaPhong { get; set; } = string.Empty;
        public LoaiHinhKiemDinh LoaiHinh { get; set; } = LoaiHinhKiemDinh.KiemDinh;
        public string LoaiHinhText { get; set; } = "Kiểm định";
        public string? SoGiayChungNhan { get; set; }
        public DateTime NgayKiemDinh { get; set; }
        public string DonViKiemDinh { get; set; } = string.Empty;
        public string? KiemDinhVien { get; set; }
        public KetQuaKiemDinh KetQua { get; set; }
        public string KetQuaText { get; set; } = string.Empty;
        public DateTime NgayHetHan { get; set; }
        public int SoNgayConLai { get; set; }
        public string MucDoCanhBao { get; set; } = "ConHan"; // "ConHan", "SapHetHan", "QuaHan"
        public decimal ChiPhi { get; set; }
        public string? QuyChuanApDung { get; set; }
        public string? NoiDungKetLuan { get; set; }
        public string? BienBanDinhKem { get; set; }
        public bool CanKiemDinh { get; set; }
        public bool CanHieuChuan { get; set; }
    }

    public class TaoLichKiemDinhDto
    {
        [Required(ErrorMessage = "Vui lòng chọn thiết bị y tế")]
        public Guid ThietBiId { get; set; }

        public LoaiHinhKiemDinh LoaiHinh { get; set; } = LoaiHinhKiemDinh.KiemDinh;

        [StringLength(100)]
        public string? SoGiayChungNhan { get; set; }

        [Required(ErrorMessage = "Ngày thực hiện không được để trống")]
        public DateTime NgayKiemDinh { get; set; }

        [Required(ErrorMessage = "Đơn vị thực hiện không được để trống")]
        [StringLength(200, ErrorMessage = "Đơn vị tối đa 200 ký tự")]
        public string DonViKiemDinh { get; set; } = string.Empty;

        [StringLength(150)]
        public string? KiemDinhVien { get; set; }

        public KetQuaKiemDinh KetQua { get; set; } = KetQuaKiemDinh.Dat;

        [Required(ErrorMessage = "Ngày hết hạn không được để trống")]
        public DateTime NgayHetHan { get; set; }

        public decimal ChiPhi { get; set; } = 0;

        [StringLength(200)]
        public string? QuyChuanApDung { get; set; }

        [StringLength(1000)]
        public string? NoiDungKetLuan { get; set; }

        public string? BienBanDinhKem { get; set; }
    }

    public class CapNhatLichKiemDinhDto
    {
        public LoaiHinhKiemDinh LoaiHinh { get; set; } = LoaiHinhKiemDinh.KiemDinh;

        [StringLength(100)]
        public string? SoGiayChungNhan { get; set; }

        [Required(ErrorMessage = "Ngày thực hiện không được để trống")]
        public DateTime NgayKiemDinh { get; set; }

        [Required(ErrorMessage = "Đơn vị thực hiện không được để trống")]
        [StringLength(200, ErrorMessage = "Đơn vị tối đa 200 ký tự")]
        public string DonViKiemDinh { get; set; } = string.Empty;

        [StringLength(150)]
        public string? KiemDinhVien { get; set; }

        public KetQuaKiemDinh KetQua { get; set; }

        [Required(ErrorMessage = "Ngày hết hạn không được để trống")]
        public DateTime NgayHetHan { get; set; }

        public decimal ChiPhi { get; set; } = 0;

        [StringLength(200)]
        public string? QuyChuanApDung { get; set; }

        [StringLength(1000)]
        public string? NoiDungKetLuan { get; set; }

        public string? BienBanDinhKem { get; set; }
    }

    public class GiaHanKiemDinhDto
    {
        public DateTime? NgayKiemDinh { get; set; }

        [StringLength(200, ErrorMessage = "Đơn vị kiểm định tối đa 200 ký tự")]
        public string? DonViKiemDinh { get; set; }
    }

    // ==================== BÁO HỎNG & SỬA CHỮA ====================
    public class PhieuBaoHongDto
    {
        public Guid Id { get; set; }
        public string SoPhieu { get; set; } = string.Empty;
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string SoSerial { get; set; } = string.Empty;
        public string HangSanXuat { get; set; } = string.Empty;
        public string TenKhoaPhong { get; set; } = string.Empty;
        public DateTime NgayBao { get; set; }
        public string NguoiBao { get; set; } = string.Empty;
        public string MoTaLoi { get; set; } = string.Empty;
        public MucDoUuTien MucDoUuTien { get; set; }
        public string MucDoUuTienText { get; set; } = string.Empty;
        public string? DonViSuaChua { get; set; }
        public int ThoiGianNgungHoatDong { get; set; }
        public string? LinhKienThayThe { get; set; }
        public decimal ChiPhi { get; set; }
        public bool DaXuLy { get; set; }
        public DateTime? NgayXuLy { get; set; }
        public string? NguoiXuLy { get; set; }
        public string? KetQuaXuLy { get; set; }
        public string? NguoiNghiemThu { get; set; }
        public DateTime? NgayNghiemThu { get; set; }
        public string? DanhGiaNghiemThu { get; set; }
        public string? BienBanDinhKem { get; set; }
    }

    public class TaoPhieuBaoHongDto
    {
        public string? SoPhieu { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn thiết bị báo hỏng")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Ngày báo hỏng không được để trống")]
        public DateTime NgayBao { get; set; } = DateTime.UtcNow;

        [Required(ErrorMessage = "Họ tên người báo hỏng không được để trống")]
        [StringLength(150, ErrorMessage = "Người báo hỏng tối đa 150 ký tự")]
        public string NguoiBao { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mô tả sự cố / hiện tượng hỏng hóc không được để trống")]
        [StringLength(1000, ErrorMessage = "Mô tả lỗi tối đa 1000 ký tự")]
        public string MoTaLoi { get; set; } = string.Empty;

        public MucDoUuTien MucDoUuTien { get; set; } = MucDoUuTien.TrungBinh;

        [StringLength(200)]
        public string? DonViSuaChua { get; set; }

        [Range(0, 87600, ErrorMessage = "Thời gian ngừng hoạt động tính bằng giờ (>= 0)")]
        public int ThoiGianNgungHoatDong { get; set; }

        [StringLength(1000)]
        public string? LinhKienThayThe { get; set; }

        public decimal? ChiPhi { get; set; }

        public string? BienBanDinhKem { get; set; }
    }

    public class CapNhatPhieuBaoHongDto
    {
        [Required(ErrorMessage = "Mô tả lỗi không được để trống")]
        [StringLength(1000, ErrorMessage = "Mô tả lỗi tối đa 1000 ký tự")]
        public string MoTaLoi { get; set; } = string.Empty;

        public MucDoUuTien MucDoUuTien { get; set; }

        [StringLength(200)]
        public string? DonViSuaChua { get; set; }

        [Range(0, 87600, ErrorMessage = "Thời gian ngừng hoạt động tính bằng giờ (>= 0)")]
        public int ThoiGianNgungHoatDong { get; set; }

        [StringLength(1000)]
        public string? LinhKienThayThe { get; set; }

        public decimal? ChiPhi { get; set; }

        public string? BienBanDinhKem { get; set; }
    }

    public class NghiemThuBaoHongDto
    {
        [Required(ErrorMessage = "Họ tên người xử lý / Kỹ sư sửa chữa không được để trống")]
        [StringLength(150, ErrorMessage = "Họ tên tối đa 150 ký tự")]
        public string NguoiXuLy { get; set; } = string.Empty;

        [Required(ErrorMessage = "Kết quả / Phương án khắc phục không được để trống")]
        [StringLength(1000, ErrorMessage = "Kết quả khắc phục tối đa 1000 ký tự")]
        public string KetQuaXuLy { get; set; } = string.Empty;

        [StringLength(200)]
        public string? DonViSuaChua { get; set; }

        [StringLength(1000)]
        public string? LinhKienThayThe { get; set; }

        public decimal? ChiPhi { get; set; }

        [StringLength(150)]
        public string? NguoiNghiemThu { get; set; }

        public DateTime? NgayNghiemThu { get; set; }

        [StringLength(1000)]
        public string? DanhGiaNghiemThu { get; set; }

        public string? BienBanDinhKem { get; set; }
    }

    // ==================== THỐNG KÊ TỔNG HỢP ====================
    public class ThongKeBaoTriKiemDinhDto
    {
        public int TongLichBaoTri { get; set; }
        public int BaoTriDangThucHien { get; set; }
        public int BaoTriHoanThanh { get; set; }
        public int BaoTriQuaHan { get; set; }

        public int TongLichKiemDinh { get; set; }
        public int KiemDinhSapHetHan { get; set; }
        public int KiemDinhQuaHan { get; set; }

        public int TongPhieuBaoHong { get; set; }
        public int BaoHongKhanCap { get; set; }
        public int BaoHongChoXuLy { get; set; }
        public int BaoHongDaXuLy { get; set; }

        public int TongHopDongBaoHanh { get; set; }
        public int HopDongSapHetHan { get; set; }
        public int HopDongDaHetHan { get; set; }
    }
}
