using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.DTOs
{
    public class ThietBiNhapItemDto
    {
        [Required(ErrorMessage = "Tên thiết bị không được để trống")]
        [StringLength(200, ErrorMessage = "Tên thiết bị tối đa 200 ký tự")]
        public string TenThietBi { get; set; } = string.Empty;

        [StringLength(50, ErrorMessage = "Mã định danh tối đa 50 ký tự")]
        public string? MaDinhDanh { get; set; }

        [Required(ErrorMessage = "Số serial không được để trống")]
        [StringLength(100, ErrorMessage = "Số serial tối đa 100 ký tự")]
        public string SoSerial { get; set; } = string.Empty;

        [Required(ErrorMessage = "Model không được để trống")]
        [StringLength(100, ErrorMessage = "Model tối đa 100 ký tự")]
        public string Model { get; set; } = string.Empty;

        [Required(ErrorMessage = "Hãng sản xuất không được để trống")]
        [StringLength(150, ErrorMessage = "Hãng sản xuất tối đa 150 ký tự")]
        public string HangSanXuat { get; set; } = string.Empty;

        public MucDoRuiRo MucDoRuiRo { get; set; } = MucDoRuiRo.LoaiB;

        [Range(0, 999999999999.99, ErrorMessage = "Nguyên giá phải lớn hơn hoặc bằng 0")]
        public decimal NguyenGia { get; set; }

        [StringLength(100)]
        public string? XuatXu { get; set; }

        [Range(1900, 2100, ErrorMessage = "Năm sản xuất phải từ 1900 đến 2100")]
        public int? NamSanXuat { get; set; }
    }

    public class TaoPhieuNhapKhoDto
    {
        public string? SoPhieuNhap { get; set; }

        public DateTime NgayNhap { get; set; } = DateTime.UtcNow;

        [Required(ErrorMessage = "Vui lòng chọn nguồn gốc nhập thiết bị")]
        public string NguonNhap { get; set; } = string.Empty;

        public string? SoHopDong { get; set; }

        [Required(ErrorMessage = "Tên nhà cung cấp không được để trống")]
        public string NhaCungCap { get; set; } = string.Empty;

        public string? NguoiGiao { get; set; }

        [Required(ErrorMessage = "Cán bộ nhận thiết bị không được để trống")]
        public string NguoiNhan { get; set; } = string.Empty;

        public Guid? KhoaPhongId { get; set; }

        public string? GhiChu { get; set; }

        public string? BienBanNghiemThu { get; set; }

        public string? HoSoDinhKem { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "Phiếu nhập kho phải có ít nhất 1 thiết bị y tế")]
        public List<ThietBiNhapItemDto> DanhSachThietBi { get; set; } = new List<ThietBiNhapItemDto>();
    }
}
