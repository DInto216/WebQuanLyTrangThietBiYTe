using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    /// <summary>
    /// Thực thể quản lý Hợp đồng Bảo hành, Bảo trì và Dịch vụ kỹ thuật của thiết bị y tế.
    /// </summary>
    public class HopDongBaoHanh
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Số hợp đồng không được để trống")]
        [StringLength(100)]
        public string SoHopDong { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tên nhà cung cấp/đơn vị dịch vụ không được để trống")]
        [StringLength(255)]
        public string TenNhaCungCap { get; set; } = string.Empty;

        [StringLength(50)]
        public string? SdtNCC { get; set; }

        [StringLength(100)]
        public string? EmailNCC { get; set; }

        /// <summary>
        /// 0: Bảo hành thiết bị, 1: Bảo trì định kỳ, 2: Hợp đồng dịch vụ, 3: Thuê thiết bị, 4: Hợp đồng sửa chữa
        /// </summary>
        public int LoaiHopDong { get; set; } = 0;

        [StringLength(500)]
        public string? MoTa { get; set; }

        [Required]
        public DateTime NgayBatDau { get; set; }

        [Required]
        public DateTime NgayKetThuc { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal GiaTriHopDong { get; set; } = 0;

        public int SoLanBaoTri { get; set; } = 0;

        [StringLength(1000)]
        public string? GhiChu { get; set; }

        /// <summary>
        /// Danh sách mã định danh thiết bị liên quan, phân tách bằng dấu phẩy
        /// </summary>
        [StringLength(500)]
        public string? ThietBiLienQuan { get; set; }

        public DateTime NgayTao { get; set; } = DateTime.UtcNow;
    }
}
