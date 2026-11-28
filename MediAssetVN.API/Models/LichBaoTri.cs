using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.Models
{
    [Table("LichBaoTri")]
    public class LichBaoTri
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Ngày bảo trì dự kiến không được để trống")]
        public DateTime NgayBaoTriDuKien { get; set; }

        [StringLength(150, ErrorMessage = "Người thực hiện tối đa 150 ký tự")]
        public string? NguoiThucHien { get; set; }

        [Required]
        public TrangThaiBaoTri TrangThai { get; set; } = TrangThaiBaoTri.LenLich;

        [StringLength(500, ErrorMessage = "Ghi chú tối đa 500 ký tự")]
        public string? GhiChu { get; set; }

        // Navigation Property
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;
    }
}
