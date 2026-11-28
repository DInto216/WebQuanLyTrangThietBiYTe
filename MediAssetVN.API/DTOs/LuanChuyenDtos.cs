using System;
using System.ComponentModel.DataAnnotations;

namespace MediAssetVN.API.DTOs
{
    public class LichSuDieuChuyenDto
    {
        public Guid Id { get; set; }
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public Guid? KhoaPhongCuId { get; set; }
        public string? TenKhoaCu { get; set; }
        public Guid KhoaPhongMoiId { get; set; }
        public string TenKhoaMoi { get; set; } = string.Empty;
        public string? NguoiPheDuyet { get; set; }
        public DateTime NgayChuyen { get; set; }
        public string? TinhTrangKhiChuyen { get; set; }
        public string? BienBanDinhKem { get; set; }
    }

    public class CreateDieuChuyenDto
    {
        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Khoa/Phòng mới không được để trống")]
        public Guid KhoaPhongMoiId { get; set; }

        [StringLength(150)]
        public string? NguoiPheDuyet { get; set; }

        [Required(ErrorMessage = "Ngày chuyển không được để trống")]
        public DateTime NgayChuyen { get; set; }

        [StringLength(500)]
        public string? TinhTrangKhiChuyen { get; set; }

        public string? BienBanDinhKem { get; set; }
    }

    public class PhieuBanGiaoDto
    {
        public Guid Id { get; set; }
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string SoSerial { get; set; } = string.Empty;
        public string HangSanXuat { get; set; } = string.Empty;
        public string NguoiBanGiao { get; set; } = string.Empty;
        public string NguoiNhan { get; set; } = string.Empty;
        public string? ViTriBanGiao { get; set; }
        public Guid? KhoaPhongNhanId { get; set; }
        public string? TenKhoaPhongNhan { get; set; }
        public DateTime NgayBanGiao { get; set; }
        public string? TinhTrangBanGiao { get; set; }
        public string? BienBanDinhKem { get; set; }
    }

    public class CreatePhieuBanGiaoDto
    {
        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Người bàn giao không được để trống")]
        [StringLength(150)]
        public string NguoiBanGiao { get; set; } = string.Empty;

        [Required(ErrorMessage = "Người nhận không được để trống")]
        [StringLength(150)]
        public string NguoiNhan { get; set; } = string.Empty;

        public Guid? KhoaPhongNhanId { get; set; }

        [StringLength(250)]
        public string? ViTriBanGiao { get; set; }

        [Required(ErrorMessage = "Ngày bàn giao không được để trống")]
        public DateTime NgayBanGiao { get; set; }

        [StringLength(500)]
        public string? TinhTrangBanGiao { get; set; }

        public string? BienBanDinhKem { get; set; }
    }
}
