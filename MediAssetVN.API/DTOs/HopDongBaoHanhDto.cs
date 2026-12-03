using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace MediAssetVN.API.DTOs
{
    public class HopDongBaoHanhDto
    {
        public Guid Id { get; set; }
        public string SoHopDong { get; set; } = string.Empty;
        public string TenNhaCungCap { get; set; } = string.Empty;
        public string? SdtNCC { get; set; }
        public string? EmailNCC { get; set; }
        public int LoaiHopDong { get; set; }
        public string LoaiHopDongText { get; set; } = string.Empty;
        public string? MoTa { get; set; }
        public DateTime NgayBatDau { get; set; }
        public DateTime NgayKetThuc { get; set; }
        public decimal GiaTriHopDong { get; set; }
        public int SoLanBaoTri { get; set; }
        public string? GhiChu { get; set; }
        public List<string> ThietBiLienQuan { get; set; } = new();
        public int TrangThai { get; set; } // 0: Còn hiệu lực, 1: Sắp hết hạn (<= 30 ngày), 2: Đã hết hạn
        public string TrangThaiText { get; set; } = string.Empty;
        public int SoNgayConLai { get; set; }
    }

    public class CreateHopDongBaoHanhDto
    {
        [Required(ErrorMessage = "Số hợp đồng là bắt buộc")]
        [StringLength(100, ErrorMessage = "Số hợp đồng tối đa 100 ký tự")]
        public string SoHopDong { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tên nhà cung cấp là bắt buộc")]
        [StringLength(255, ErrorMessage = "Tên nhà cung cấp tối đa 255 ký tự")]
        public string TenNhaCungCap { get; set; } = string.Empty;

        [StringLength(50, ErrorMessage = "Số điện thoại nhà cung cấp tối đa 50 ký tự")]
        public string? SdtNCC { get; set; }

        [EmailAddress(ErrorMessage = "Email nhà cung cấp không hợp lệ")]
        [StringLength(100, ErrorMessage = "Email nhà cung cấp tối đa 100 ký tự")]
        public string? EmailNCC { get; set; }

        [Range(0, 4, ErrorMessage = "Loại hợp đồng không hợp lệ")]
        public int LoaiHopDong { get; set; } = 0;

        [StringLength(500, ErrorMessage = "Mô tả tối đa 500 ký tự")]
        public string? MoTa { get; set; }

        [Required(ErrorMessage = "Ngày bắt đầu là bắt buộc")]
        public DateTime NgayBatDau { get; set; }

        [Required(ErrorMessage = "Ngày kết thúc là bắt buộc")]
        public DateTime NgayKetThuc { get; set; }

        [Range(0, 999999999999.99, ErrorMessage = "Giá trị hợp đồng phải lớn hơn hoặc bằng 0")]
        public decimal GiaTriHopDong { get; set; } = 0;

        [Range(0, 1000, ErrorMessage = "Số lần bảo trì phải từ 0 đến 1000")]
        public int SoLanBaoTri { get; set; } = 0;

        [StringLength(1000, ErrorMessage = "Ghi chú tối đa 1000 ký tự")]
        public string? GhiChu { get; set; }

        public List<string>? ThietBiLienQuan { get; set; }
    }

    public class UpdateHopDongBaoHanhDto : CreateHopDongBaoHanhDto
    {
    }

    public class HopDongThongKeDto
    {
        public int TongSoHopDong { get; set; }
        public int ConHieuLuc { get; set; }
        public int SapHetHan { get; set; }
        public int DaHetHan { get; set; }
        public decimal TongGiaTri { get; set; }
    }
}
