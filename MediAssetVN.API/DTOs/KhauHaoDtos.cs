using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.DTOs
{
    public class ThongTinKhauHaoDto
    {
        public Guid Id { get; set; }
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string TenKhoa { get; set; } = string.Empty;
        public decimal NguyenGia { get; set; }
        public int ThoiGianKhauHaoThang { get; set; }
        public DateTime ThoiDiemBatDau { get; set; }
        public decimal GiaTriDaKhauHaoLuyKe { get; set; }
        public decimal GiaTriConLai { get; set; }
        public decimal KhauHaoHangThang { get; set; }
        public int TiLeKhauHaoPercent { get; set; }
        public TrangThaiKhauHao TrangThai { get; set; }
        public string TrangThaiText { get; set; } = string.Empty;
        public int SoThangDaKhauHao { get; set; }
        public int SoThangConLai { get; set; }
    }

    public class CreateThongTinKhauHaoDto
    {
        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Nguyên giá không được để trống")]
        [Range(0, 999999999999.99)]
        public decimal NguyenGia { get; set; }

        [Required(ErrorMessage = "Thời gian khấu hao không được để trống")]
        [Range(1, 1200)]
        public int ThoiGianKhauHaoThang { get; set; }

        [Required(ErrorMessage = "Thời điểm bắt đầu không được để trống")]
        public DateTime ThoiDiemBatDau { get; set; }
    }

    public class ChiTietKyKhauHaoDto
    {
        public Guid Id { get; set; }
        public string KyKhauHao { get; set; } = string.Empty;
        public decimal SoTienKhauHao { get; set; }
        public DateTime NgayThucHien { get; set; }
    }

    public class KhauHaoThongKeDto
    {
        public int TongTaiSan { get; set; }
        public int DangKhauHao { get; set; }
        public int DaHetKhauHao { get; set; }
        public decimal TongNguyenGia { get; set; }
        public decimal TongGiaTriConLai { get; set; }
        public decimal TongDaKhauHao { get; set; }
    }
}
