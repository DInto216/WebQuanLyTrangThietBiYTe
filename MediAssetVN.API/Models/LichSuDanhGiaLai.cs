using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    public enum LoaiDanhGiaLai
    {
        DanhGiaKyThuat = 0,    // Đánh giá tình trạng kỹ thuật & chất lượng còn lại
        DanhGiaGiaTri = 1      // Đánh giá lại giá trị tài sản (Tài chính / Giá thị trường)
    }

    [Table("LichSuDanhGiaLai")]
    public class LichSuDanhGiaLai
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [StringLength(50)]
        public string? SoPhieu { get; set; } // Mã phiếu: DGL-KT-2026-001 hoặc DGL-TC-2026-001

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Ngày đánh giá không được để trống")]
        public DateTime NgayDanhGia { get; set; } = DateTime.Now;

        // Phân loại nghiệp vụ tách riêng biệt
        public LoaiDanhGiaLai LoaiDanhGia { get; set; } = LoaiDanhGiaLai.DanhGiaKyThuat;

        // ==================== CÁC TRƯỜNG ĐÁNH GIÁ TÌNH TRẠNG KỸ THUẬT ====================
        [Range(0, 100, ErrorMessage = "Tỷ lệ chất lượng còn lại từ 0% đến 100%")]
        public int? TyLeChatLuong { get; set; } // % chất lượng thực tế (VD: 85%)

        public int? PhanCapChatLuong { get; set; } // 1: Cấp 1 (>80%), 2: Cấp 2 (65-80%), 3: Cấp 3 (50-65%), 4: Cấp 4 (<50%)

        public bool? DatAnToanDien { get; set; } = true;
        public bool? DatDoChinhXac { get; set; } = true;
        public bool? DatAnToanBucXa { get; set; } = true;

        [StringLength(500)]
        public string? KetLuanKyThuat { get; set; } // Đủ điều kiện sử dụng / Cần bảo dưỡng / Cấm sử dụng

        // ==================== CÁC TRƯỜNG ĐÁNH GIÁ LẠI GIÁ TRỊ TÀI SẢN ====================
        [Column(TypeName = "decimal(18,2)")]
        [Range(0, 999999999999.99, ErrorMessage = "Giá trị tài chính cũ không được âm")]
        public decimal GiaTriTaiChinhCu { get; set; } = 0;

        [Column(TypeName = "decimal(18,2)")]
        [Range(0, 999999999999.99, ErrorMessage = "Giá trị tài chính mới không được âm")]
        public decimal GiaTriTaiChinhMoi { get; set; } = 0;

        [Column(TypeName = "decimal(18,2)")]
        public decimal? ChenhLechGiaTri { get; set; } // GiaTriTaiChinhMoi - GiaTriTaiChinhCu

        [StringLength(300)]
        public string? LyDoDanhGia { get; set; } // Kiểm kê định kỳ, Thẩm định giá thị trường, Tái định giá theo Thông tư 45

        // Nguyên tắc quan trọng: Cập nhật giá thị trường KHÔNG tự động thay đổi số năm khấu hao
        public bool GiuNguyenKhauHao { get; set; } = true;

        // ==================== HỘI ĐỒNG & CHỨNG TỪ ====================
        [StringLength(150, ErrorMessage = "Người đánh giá tối đa 150 ký tự")]
        public string? NguoiDanhGia { get; set; }

        [StringLength(500)]
        public string? ThanhPhanHoiDong { get; set; } // Hội đồng gồm: Giám đốc, Kế toán trưởng, Trưởng phòng TTBYT, Trưởng khoa

        // Chuỗi JSON hoặc đường dẫn file biên bản đánh giá đính kèm
        public string? BienBanDinhKem { get; set; }

        [StringLength(1000, ErrorMessage = "Ghi chú tối đa 1000 ký tự")]
        public string? GhiChu { get; set; }

        // Navigation Property
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;
    }
}
