using System;
using System.ComponentModel.DataAnnotations;

namespace MediAssetVN.API.DTOs
{
    public class KhoaPhongDto
    {
        public Guid Id { get; set; }
        public string? MaKhoa { get; set; }
        public string TenKhoa { get; set; } = string.Empty;
        public string? TruongKhoa { get; set; }
        public string? ViTri { get; set; }
        public string? SoDienThoai { get; set; }
        public string? GhiChu { get; set; }
        public int SoLuongThietBi { get; set; }
        public int SoLuongNhanVien { get; set; }
    }

    public class CreateKhoaPhongDto
    {
        [StringLength(50)]
        public string? MaKhoa { get; set; }

        [Required(ErrorMessage = "Tên khoa/phòng không được để trống")]
        [StringLength(200, ErrorMessage = "Tên khoa/phòng tối đa 200 ký tự")]
        public string TenKhoa { get; set; } = string.Empty;

        [StringLength(150)]
        public string? TruongKhoa { get; set; }

        [StringLength(200)]
        public string? ViTri { get; set; }

        [StringLength(50)]
        public string? SoDienThoai { get; set; }

        [StringLength(500)]
        public string? GhiChu { get; set; }
    }

    public class UpdateKhoaPhongDto
    {
        [StringLength(50)]
        public string? MaKhoa { get; set; }

        [Required(ErrorMessage = "Tên khoa/phòng không được để trống")]
        [StringLength(200, ErrorMessage = "Tên khoa/phòng tối đa 200 ký tự")]
        public string TenKhoa { get; set; } = string.Empty;

        [StringLength(150)]
        public string? TruongKhoa { get; set; }

        [StringLength(200)]
        public string? ViTri { get; set; }

        [StringLength(50)]
        public string? SoDienThoai { get; set; }

        [StringLength(500)]
        public string? GhiChu { get; set; }
    }
}
