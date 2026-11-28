using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.Models
{
    [Table("PhieuThanhLy")]
    public class PhieuThanhLy
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [StringLength(50)]
        public string? SoPhieu { get; set; } // Mã phiếu / Số hồ sơ (VD: TL-2026-001)

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        // BƯỚC 1: ĐỀ XUẤT
        [Required(ErrorMessage = "Ngày đề xuất không được để trống")]
        public DateTime NgayDeXuat { get; set; }

        [StringLength(150, ErrorMessage = "Người đề xuất tối đa 150 ký tự")]
        public string? NguoiDeXuat { get; set; }

        [Required(ErrorMessage = "Lý do thanh lý không được để trống")]
        [StringLength(1000, ErrorMessage = "Lý do thanh lý tối đa 1000 ký tự")]
        public string LyDoThanhLy { get; set; } = string.Empty;

        [Required]
        public HinhThucThanhLy HinhThucXuLy { get; set; } = HinhThucThanhLy.Ban;

        // BƯỚC 2: PHÊ DUYỆT
        public DateTime? NgayPheDuyet { get; set; }

        [StringLength(150, ErrorMessage = "Người phê duyệt tối đa 150 ký tự")]
        public string? NguoiPheDuyet { get; set; }

        [StringLength(1000)]
        public string? YKienPheDuyet { get; set; }

        // BƯỚC 3: BÀN GIAO VỀ KHO THU HỒI
        public DateTime? NgayBanGiaoKho { get; set; }

        [StringLength(150)]
        public string? NguoiBanGiao { get; set; }

        [StringLength(150)]
        public string? NguoiTiepNhanKho { get; set; }

        [StringLength(250)]
        public string? KhoThuHoi { get; set; } // Vị trí kho thu hồi (VD: Kho vật tư thanh lý tầng 1)

        [StringLength(1000)]
        public string? TinhTrangKhiThuHoi { get; set; }

        public string? BienBanBanGiaoKho { get; set; } // Tên file hoặc JSON biên bản

        // BƯỚC 4: QUYẾT ĐỊNH XỬ LÝ
        [StringLength(100)]
        public string? SoQuyetDinh { get; set; } // VD: 189/QĐ-BV-TBYT

        public DateTime? NgayQuyetDinh { get; set; }

        [StringLength(150)]
        public string? NguoiKyQuyetDinh { get; set; }

        [StringLength(300)]
        public string? HoiDongXuLy { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? GiaTriUocTinhThuHoi { get; set; }

        [StringLength(1000)]
        public string? NoiDungQuyetDinh { get; set; }

        // BƯỚC 5: LƯU CHỨNG TỪ & XÓA SỔ
        public DateTime? NgayHoanThanh { get; set; }

        [StringLength(150)]
        public string? NguoiThucHien { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? GiaTriThucTeThuHoi { get; set; }

        [StringLength(250)]
        public string? DonViTiepNhanXuLy { get; set; }

        public string? ChungTuDinhKem { get; set; } // JSON các chứng từ: Hóa đơn, biên bản hủy, phiếu nộp ngân sách...

        [StringLength(1000)]
        public string? GhiChuXoaSo { get; set; }

        // TRẠNG THÁI QUY TRÌNH (0: ChoDuyet, 1: DaPheDuyet, 2: DaBanGiaoKho, 3: DaCoQuyetDinh, 4: HoanThanh)
        [Required]
        public TrangThaiThanhLy TrangThai { get; set; } = TrangThaiThanhLy.ChoDuyet;

        // Navigation Property
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;
    }
}
