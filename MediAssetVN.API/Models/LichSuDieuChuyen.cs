using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    [Table("LichSuDieuChuyen")]
    public class LichSuDieuChuyen
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        public Guid? KhoaPhongCuId { get; set; }

        [Required(ErrorMessage = "Khoa/Phòng mới không được để trống")]
        public Guid KhoaPhongMoiId { get; set; }

        [StringLength(150, ErrorMessage = "Người phê duyệt tối đa 150 ký tự")]
        public string? NguoiPheDuyet { get; set; }

        [Required(ErrorMessage = "Ngày chuyển không được để trống")]
        public DateTime NgayChuyen { get; set; }

        [StringLength(500, ErrorMessage = "Tình trạng khi chuyển tối đa 500 ký tự")]
        public string? TinhTrangKhiChuyen { get; set; }

        // Chuỗi JSON hoặc đường dẫn file biên bản đính kèm
        public string? BienBanDinhKem { get; set; }

        // Navigation Properties
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;

        [ForeignKey("KhoaPhongCuId")]
        public virtual KhoaPhong? KhoaPhongCu { get; set; }

        [ForeignKey("KhoaPhongMoiId")]
        public virtual KhoaPhong KhoaPhongMoi { get; set; } = null!;
    }
}
