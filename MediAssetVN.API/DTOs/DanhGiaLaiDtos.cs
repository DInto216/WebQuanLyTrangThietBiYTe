using System;
using System.ComponentModel.DataAnnotations;
using MediAssetVN.API.Models;

namespace MediAssetVN.API.DTOs
{
    public class DanhGiaLaiDto
    {
        public Guid Id { get; set; }
        public string? SoPhieu { get; set; }
        public Guid ThietBiId { get; set; }
        public string? MaDinhDanh { get; set; }
        public string? TenThietBi { get; set; }
        public string? Model { get; set; }
        public string? SoSerial { get; set; }
        public string? HangSanXuat { get; set; }
        public string? TenKhoaPhong { get; set; }

        public DateTime NgayDanhGia { get; set; }
        public LoaiDanhGiaLai LoaiDanhGia { get; set; }
        public string LoaiDanhGiaText => LoaiDanhGia == LoaiDanhGiaLai.DanhGiaKyThuat ? "Đánh giá tình trạng kỹ thuật" : "Đánh giá lại giá trị tài sản";

        // Kỹ thuật
        public int? TyLeChatLuong { get; set; }
        public int? PhanCapChatLuong { get; set; }
        public string? PhanCapChatLuongText => PhanCapChatLuong switch
        {
            1 => "Cấp 1 (Chất lượng rất tốt > 80%)",
            2 => "Cấp 2 (Chất lượng tốt 65% - 80%)",
            3 => "Cấp 3 (Xuống cấp, cần bảo dưỡng 50% - 65%)",
            4 => "Cấp 4 (Kém, không an toàn < 50%)",
            _ => "Chưa phân cấp"
        };
        public bool? DatAnToanDien { get; set; }
        public bool? DatDoChinhXac { get; set; }
        public bool? DatAnToanBucXa { get; set; }
        public string? KetLuanKyThuat { get; set; }

        // Tài chính
        public decimal GiaTriTaiChinhCu { get; set; }
        public decimal GiaTriTaiChinhMoi { get; set; }
        public decimal? ChenhLechGiaTri { get; set; }
        public string? LyDoDanhGia { get; set; }
        public bool GiuNguyenKhauHao { get; set; }

        // Hội đồng
        public string? NguoiDanhGia { get; set; }
        public string? ThanhPhanHoiDong { get; set; }
        public string? BienBanDinhKem { get; set; }
        public string? GhiChu { get; set; }
    }

    public class TaoDanhGiaLaiDto
    {
        [Required(ErrorMessage = "Vui lòng chọn thiết bị")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Chọn loại đánh giá")]
        public LoaiDanhGiaLai LoaiDanhGia { get; set; }

        public DateTime? NgayDanhGia { get; set; }

        // Kỹ thuật
        [Range(0, 100, ErrorMessage = "Tỷ lệ chất lượng phải từ 0 đến 100%")]
        public int? TyLeChatLuong { get; set; }

        [Range(1, 4, ErrorMessage = "Phân cấp chất lượng kỹ thuật từ Cấp 1 đến Cấp 4")]
        public int? PhanCapChatLuong { get; set; }

        public bool? DatAnToanDien { get; set; } = true;
        public bool? DatDoChinhXac { get; set; } = true;
        public bool? DatAnToanBucXa { get; set; } = true;

        [StringLength(1000, ErrorMessage = "Kết luận kỹ thuật tối đa 1000 ký tự")]
        public string? KetLuanKyThuat { get; set; }

        // Tài chính
        [Range(0, 999999999999.99, ErrorMessage = "Giá trị tài chính cũ phải lớn hơn hoặc bằng 0")]
        public decimal GiaTriTaiChinhCu { get; set; } = 0;

        [Range(0, 999999999999.99, ErrorMessage = "Giá trị tài chính mới phải lớn hơn hoặc bằng 0")]
        public decimal GiaTriTaiChinhMoi { get; set; } = 0;

        [StringLength(500, ErrorMessage = "Lý do đánh giá tối đa 500 ký tự")]
        public string? LyDoDanhGia { get; set; }

        // Cập nhật giá thị trường KHÔNG tự động thay đổi số năm khấu hao
        public bool GiuNguyenKhauHao { get; set; } = true;

        // Hội đồng
        [StringLength(150, ErrorMessage = "Người đánh giá tối đa 150 ký tự")]
        public string? NguoiDanhGia { get; set; }

        [StringLength(500, ErrorMessage = "Thành phần hội đồng tối đa 500 ký tự")]
        public string? ThanhPhanHoiDong { get; set; }

        [StringLength(500)]
        public string? BienBanDinhKem { get; set; }

        [StringLength(1000, ErrorMessage = "Ghi chú tối đa 1000 ký tự")]
        public string? GhiChu { get; set; }
    }

    public class ThongKeDanhGiaLaiDto
    {
        public int TongSoDanhGia { get; set; }
        public int SoDanhGiaKyThuat { get; set; }
        public int SoDanhGiaGiaTri { get; set; }
        public int ThietBiCap1 { get; set; }
        public int ThietBiCap2 { get; set; }
        public int ThietBiCap3 { get; set; }
        public int ThietBiCap4 { get; set; }
        public decimal TongChenhLechGiaTri { get; set; }
    }
}
