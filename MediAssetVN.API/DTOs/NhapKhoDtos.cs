using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.DTOs
{
    public class ThietBiNhapItemDto
    {
        [Required(ErrorMessage = "Tên thiết bị không được để trống")]
        public string TenThietBi { get; set; } = string.Empty;

        public string? MaDinhDanh { get; set; }

        [Required(ErrorMessage = "Số serial không được để trống")]
        public string SoSerial { get; set; } = string.Empty;

        [Required(ErrorMessage = "Model không được để trống")]
        public string Model { get; set; } = string.Empty;

        [Required(ErrorMessage = "Hãng sản xuất không được để trống")]
        public string HangSanXuat { get; set; } = string.Empty;

        public MucDoRuiRo MucDoRuiRo { get; set; } = MucDoRuiRo.LoaiB;

        public decimal NguyenGia { get; set; }

        public string? XuatXu { get; set; }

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
