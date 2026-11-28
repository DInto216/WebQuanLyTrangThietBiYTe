using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    [Table("KhoaPhong")]
    public class KhoaPhong
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [StringLength(50, ErrorMessage = "Mã khoa/phòng tối đa 50 ký tự")]
        public string? MaKhoa { get; set; }

        [Required(ErrorMessage = "Tên khoa/phòng không được để trống")]
        [StringLength(200, ErrorMessage = "Tên khoa/phòng tối đa 200 ký tự")]
        public string TenKhoa { get; set; } = string.Empty;

        [StringLength(150, ErrorMessage = "Trưởng khoa tối đa 150 ký tự")]
        public string? TruongKhoa { get; set; }

        [StringLength(200, ErrorMessage = "Vị trí tối đa 200 ký tự")]
        public string? ViTri { get; set; }

        [StringLength(50, ErrorMessage = "Số điện thoại tối đa 50 ký tự")]
        public string? SoDienThoai { get; set; }

        [StringLength(500, ErrorMessage = "Ghi chú tối đa 500 ký tự")]
        public string? GhiChu { get; set; }

        // Navigation property liên kết danh sách thiết bị thuộc khoa phòng
        public virtual ICollection<ThietBi> ThietBis { get; set; } = new List<ThietBi>();

        // Navigation properties liên kết lịch sử điều chuyển cũ và mới
        [InverseProperty("KhoaPhongCu")]
        public virtual ICollection<LichSuDieuChuyen> LichSuDieuChuyenCus { get; set; } = new List<LichSuDieuChuyen>();

        [InverseProperty("KhoaPhongMoi")]
        public virtual ICollection<LichSuDieuChuyen> LichSuDieuChuyenMois { get; set; } = new List<LichSuDieuChuyen>();

        // Navigation property liên kết danh sách cán bộ nhân viên thuộc khoa phòng
        public virtual ICollection<ApplicationUser> ApplicationUsers { get; set; } = new List<ApplicationUser>();
    }
}
