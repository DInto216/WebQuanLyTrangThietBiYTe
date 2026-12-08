using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.AspNetCore.Identity;

namespace MediAssetVN.API.Models
{
    public class ApplicationUser : IdentityUser
    {
        [Required(ErrorMessage = "Họ và tên không được để trống")]
        [StringLength(150, ErrorMessage = "Họ và tên tối đa 150 ký tự")]
        public string HoTen { get; set; } = string.Empty;

        public Guid? KhoaPhongId { get; set; }

        // Navigation Property liên kết với bảng KhoaPhong
        [ForeignKey("KhoaPhongId")]
        public virtual KhoaPhong? KhoaPhong { get; set; }

        [StringLength(128)]
        public string? RefreshTokenHash { get; set; }

        public DateTime? RefreshTokenExpiryUtc { get; set; }
    }
}
