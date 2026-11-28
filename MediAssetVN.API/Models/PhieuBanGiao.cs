using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    [Table("PhieuBanGiao")]
    public class PhieuBanGiao
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Người bàn giao không được để trống")]
        [StringLength(150, ErrorMessage = "Người bàn giao tối đa 150 ký tự")]
        public string NguoiBanGiao { get; set; } = string.Empty;

        [Required(ErrorMessage = "Người nhận không được để trống")]
        [StringLength(150, ErrorMessage = "Người nhận tối đa 150 ký tự")]
        public string NguoiNhan { get; set; } = string.Empty;

        [StringLength(250, ErrorMessage = "Vị trí bàn giao tối đa 250 ký tự")]
        public string? ViTriBanGiao { get; set; }

        [Required(ErrorMessage = "Ngày bàn giao không được để trống")]
        public DateTime NgayBanGiao { get; set; }

        [StringLength(500)]
        public string? TinhTrangBanGiao { get; set; }

        public Guid? KhoaPhongNhanId { get; set; }

        // Chuỗi JSON hoặc đường dẫn file biên bản bàn giao đính kèm
        public string? BienBanDinhKem { get; set; }

        // Navigation Property
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;

        [ForeignKey("KhoaPhongNhanId")]
        public virtual KhoaPhong? KhoaPhongNhan { get; set; }
    }
}
