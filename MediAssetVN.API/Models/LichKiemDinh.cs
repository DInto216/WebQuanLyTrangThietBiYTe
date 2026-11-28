using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.Models
{
    [Table("LichKiemDinh")]
    public class LichKiemDinh
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        /// <summary>
        /// Phân loại hình thức: Kiểm định (Inspection) hay Hiệu chuẩn (Calibration)
        /// </summary>
        [Required]
        public LoaiHinhKiemDinh LoaiHinh { get; set; } = LoaiHinhKiemDinh.KiemDinh;

        [StringLength(100)]
        public string? SoGiayChungNhan { get; set; } // Số Giấy chứng nhận / Số tem KĐ/HC

        [Required(ErrorMessage = "Ngày kiểm định/hiệu chuẩn không được để trống")]
        public DateTime NgayKiemDinh { get; set; }

        [Required(ErrorMessage = "Đơn vị kiểm định/hiệu chuẩn không được để trống")]
        [StringLength(200, ErrorMessage = "Đơn vị tối đa 200 ký tự")]
        public string DonViKiemDinh { get; set; } = string.Empty;

        [StringLength(150)]
        public string? KiemDinhVien { get; set; } // Kiểm định viên / Chuyên viên đo lường thực hiện

        [Required]
        public KetQuaKiemDinh KetQua { get; set; } = KetQuaKiemDinh.Dat;

        [Required(ErrorMessage = "Ngày hết hạn không được để trống")]
        public DateTime NgayHetHan { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal ChiPhi { get; set; } = 0;

        [StringLength(200)]
        public string? QuyChuanApDung { get; set; } // QCVN 02:2019/BYT, ĐLVN 24:2017...

        [StringLength(1000)]
        public string? NoiDungKetLuan { get; set; } // Sai số, độ không đảm bảo đo, khuyến cáo kỹ thuật

        public string? BienBanDinhKem { get; set; } // Tệp scan GCN / Tem kiểm định

        // Navigation Property
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;
    }
}
