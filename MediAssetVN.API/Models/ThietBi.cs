using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.Models
{
    [Table("ThietBi")]
    public class ThietBi
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã định danh không được để trống")]
        [StringLength(50, ErrorMessage = "Mã định danh tối đa 50 ký tự")]
        public string MaDinhDanh { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tên thiết bị không được để trống")]
        [StringLength(200, ErrorMessage = "Tên thiết bị tối đa 200 ký tự")]
        public string TenThietBi { get; set; } = string.Empty;

        [Required(ErrorMessage = "Số serial không được để trống")]
        [StringLength(100, ErrorMessage = "Số serial tối đa 100 ký tự")]
        public string SoSerial { get; set; } = string.Empty;

        [Required(ErrorMessage = "Model không được để trống")]
        [StringLength(100, ErrorMessage = "Model tối đa 100 ký tự")]
        public string Model { get; set; } = string.Empty;

        [Required(ErrorMessage = "Hãng sản xuất không được để trống")]
        [StringLength(150, ErrorMessage = "Hãng sản xuất tối đa 150 ký tự")]
        public string HangSanXuat { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ngày mua không được để trống")]
        public DateTime NgayMua { get; set; }

        [Required(ErrorMessage = "Ngày lắp đặt không được để trống")]
        public DateTime NgayLapDat { get; set; }

        [Required(ErrorMessage = "Khoa phòng quản lý không được để trống")]
        public Guid KhoaPhongId { get; set; }

        [Required]
        public TrangThaiThietBi TrangThai { get; set; } = TrangThaiThietBi.SanSangSuDung;

        /// <summary>
        /// Phân loại rủi ro theo Nghị định 98/2021/NĐ-CP (Loại A, B, C, D)
        /// </summary>
        [Required]
        public MucDoRuiRo MucDoRuiRo { get; set; } = MucDoRuiRo.LoaiB;

        /// <summary>
        /// Thiết bị có thuộc diện BẮT BUỘC KIỂM ĐỊNH theo quy định Bộ Y tế không
        /// </summary>
        public bool CanKiemDinh { get; set; } = false;

        /// <summary>
        /// Thiết bị có thuộc diện BẮT BUỘC HIỆU CHUẨN đo lường không
        /// </summary>
        public bool CanHieuChuan { get; set; } = false;

        /// <summary>
        /// Chu kỳ kiểm định định kỳ tính theo tháng (VD: 12 tháng, 24 tháng)
        /// </summary>
        public int ChuKyKiemDinhThang { get; set; } = 12;

        /// <summary>
        /// Chu kỳ hiệu chuẩn định kỳ tính theo tháng (VD: 6 tháng, 12 tháng)
        /// </summary>
        public int ChuKyHieuChuanThang { get; set; } = 12;

        /// <summary>
        /// Tiêu chuẩn / Quy chuẩn kiểm định & hiệu chuẩn tương ứng (QCVN / ĐLVN)
        /// </summary>
        [StringLength(200)]
        public string? QuyChuanKiemDinh { get; set; }

        // Chuỗi JSON hoặc đường dẫn file lưu trữ chứng từ đính kèm
        public string? HoSoDinhKem { get; set; }

        // Navigation Properties
        [ForeignKey("KhoaPhongId")]
        public virtual KhoaPhong KhoaPhong { get; set; } = null!;

        public virtual ICollection<LichBaoTri> LichBaoTris { get; set; } = new List<LichBaoTri>();
        public virtual ICollection<LichKiemDinh> LichKiemDinhs { get; set; } = new List<LichKiemDinh>();
        public virtual ICollection<PhieuBaoHong> PhieuBaoHongs { get; set; } = new List<PhieuBaoHong>();
        public virtual ICollection<PhieuBanGiao> PhieuBanGiaos { get; set; } = new List<PhieuBanGiao>();
        public virtual ICollection<LichSuDieuChuyen> LichSuDieuChuyens { get; set; } = new List<LichSuDieuChuyen>();
        public virtual ICollection<PhieuThanhLy> PhieuThanhLys { get; set; } = new List<PhieuThanhLy>();

        // Cụm Tài chính - Kế toán (1 - 1 với ThongTinKhauHao, 1 - N với LichSuDanhGiaLai)
        public virtual ThongTinKhauHao? ThongTinKhauHao { get; set; }
        public virtual ICollection<LichSuDanhGiaLai> LichSuDanhGiaLais { get; set; } = new List<LichSuDanhGiaLai>();
    }
}
