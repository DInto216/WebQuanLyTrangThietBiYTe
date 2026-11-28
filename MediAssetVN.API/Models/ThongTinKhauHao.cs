using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.Models
{
    [Table("ThongTinKhauHao")]
    public class ThongTinKhauHao
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [Required(ErrorMessage = "Nguyên giá không được để trống")]
        [Column(TypeName = "decimal(18,2)")]
        [Range(0, 999999999999.99, ErrorMessage = "Nguyên giá phải lớn hơn hoặc bằng 0")]
        public decimal NguyenGia { get; set; }

        [Required(ErrorMessage = "Thời gian khấu hao không được để trống")]
        [Range(1, 1200, ErrorMessage = "Thời gian khấu hao tính theo tháng (từ 1 đến 1200 tháng)")]
        public int ThoiGianKhauHaoThang { get; set; }

        [Required(ErrorMessage = "Thời điểm bắt đầu tính khấu hao không được để trống")]
        public DateTime ThoiDiemBatDau { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        [Range(0, 999999999999.99, ErrorMessage = "Giá trị đã khấu hao lũy kế không được âm")]
        public decimal GiaTriDaKhauHaoLuyKe { get; set; } = 0;

        [Column(TypeName = "decimal(18,2)")]
        [Range(0, 999999999999.99, ErrorMessage = "Giá trị còn lại không được âm")]
        public decimal GiaTriConLai { get; set; }

        [Required]
        public TrangThaiKhauHao TrangThai { get; set; } = TrangThaiKhauHao.DangKhauHao;

        // Navigation Properties
        [ForeignKey("ThietBiId")]
        public virtual ThietBi ThietBi { get; set; } = null!;

        public virtual ICollection<ChiTietKyKhauHao> ChiTietKyKhauHaos { get; set; } = new List<ChiTietKyKhauHao>();
    }
}
