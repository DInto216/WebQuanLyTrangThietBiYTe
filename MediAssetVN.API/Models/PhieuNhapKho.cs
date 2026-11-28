using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    [Table("PhieuNhapKho")]
    public class PhieuNhapKho
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Số phiếu nhập không được để trống")]
        [StringLength(50)]
        public string SoPhieuNhap { get; set; } = string.Empty;

        [Required]
        public DateTime NgayNhap { get; set; } = DateTime.UtcNow;

        [Required(ErrorMessage = "Nguồn gốc nhập không được để trống")]
        [StringLength(200)]
        public string NguonNhap { get; set; } = string.Empty;

        [StringLength(100)]
        public string? SoHopDong { get; set; }

        [Required(ErrorMessage = "Nhà cung cấp không được để trống")]
        [StringLength(200)]
        public string NhaCungCap { get; set; } = string.Empty;

        [StringLength(150)]
        public string? NguoiGiao { get; set; }

        [Required(ErrorMessage = "Người nhận không được để trống")]
        [StringLength(150)]
        public string NguoiNhan { get; set; } = string.Empty;

        public Guid KhoaPhongId { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal TongGiaTri { get; set; }

        public int SoLuongThietBi { get; set; }

        public string? GhiChu { get; set; }

        public string? BienBanNghiemThu { get; set; }

        public string? HoSoDinhKem { get; set; }

        // Chuỗi JSON danh sách chi tiết các thiết bị trong lô nhập
        public string? DanhSachThietBiJson { get; set; }

        [ForeignKey("KhoaPhongId")]
        public virtual KhoaPhong? KhoaPhong { get; set; }
    }
}
