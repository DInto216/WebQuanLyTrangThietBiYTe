using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.Models
{
    [Table("PhieuBaoHong")]
    public class PhieuBaoHong
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [StringLength(50)]
        public string SoPhieu { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Ngày báo hỏng không được để trống")]
        public DateTime NgayBao { get; set; }

        [Required(ErrorMessage = "Người báo hỏng không được để trống")]
        [StringLength(150, ErrorMessage = "Người báo hỏng tối đa 150 ký tự")]
        public string NguoiBao { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mô tả lỗi không được để trống")]
        [StringLength(1000, ErrorMessage = "Mô tả lỗi tối đa 1000 ký tự")]
        public string MoTaLoi { get; set; } = string.Empty;

        [Required]
        public MucDoUuTien MucDoUuTien { get; set; } = MucDoUuTien.TrungBinh;

        // Đơn vị sửa chữa (Nội bộ hoặc đơn vị dịch vụ kỹ thuật bên ngoài)
        [StringLength(200)]
        public string? DonViSuaChua { get; set; }

        // Thời gian ngừng hoạt động tính theo giờ
        [Range(0, 87600, ErrorMessage = "Thời gian ngừng hoạt động phải tính bằng giờ và không được âm")]
        public int ThoiGianNgungHoatDong { get; set; }

        // Danh mục linh kiện, phụ kiện thay thế
        [StringLength(1000)]
        public string? LinhKienThayThe { get; set; }

        // Chi phí sửa chữa / thay thế phụ tùng (VNĐ)
        [Column(TypeName = "decimal(18,2)")]
        public decimal ChiPhi { get; set; } = 0;

        // Trạng thái xử lý sự cố / Nghiệm thu
        public bool DaXuLy { get; set; } = false;

        public DateTime? NgayXuLy { get; set; }

        [StringLength(150)]
        public string? NguoiXuLy { get; set; }

        [StringLength(1000)]
        public string? KetQuaXuLy { get; set; }

        // Thông tin nghiệm thu hoàn thành sửa chữa
        [StringLength(150)]
        public string? NguoiNghiemThu { get; set; }

        public DateTime? NgayNghiemThu { get; set; }

        [StringLength(1000)]
        public string? DanhGiaNghiemThu { get; set; }

        // Đường dẫn tệp biên bản đính kèm
        public string? BienBanDinhKem { get; set; }

        // Navigation Property
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;
    }
}
