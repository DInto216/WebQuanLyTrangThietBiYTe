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
        public string SoHopDong { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tên nhà cung cấp là bắt buộc")]
        public string TenNhaCungCap { get; set; } = string.Empty;

        public string? SdtNCC { get; set; }
        public string? EmailNCC { get; set; }
        public int LoaiHopDong { get; set; } = 0;
        public string? MoTa { get; set; }

        [Required(ErrorMessage = "Ngày bắt đầu là bắt buộc")]
        public DateTime NgayBatDau { get; set; }

        [Required(ErrorMessage = "Ngày kết thúc là bắt buộc")]
        public DateTime NgayKetThuc { get; set; }

        public decimal GiaTriHopDong { get; set; } = 0;
        public int SoLanBaoTri { get; set; } = 0;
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
