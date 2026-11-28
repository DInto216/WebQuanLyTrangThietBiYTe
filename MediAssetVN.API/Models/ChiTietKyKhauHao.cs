using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MediAssetVN.API.Models
{
    [Table("ChiTietKyKhauHao")]
    public class ChiTietKyKhauHao
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required(ErrorMessage = "Mã thông tin khấu hao không được để trống")]
        public Guid ThongTinKhauHaoId { get; set; }

        [Required(ErrorMessage = "Kỳ khấu hao không được để trống")]
        [StringLength(7, ErrorMessage = "Kỳ khấu hao theo định dạng MM/yyyy (ví dụ: 09/2026)")]
        public string KyKhauHao { get; set; } = string.Empty;

        [Required(ErrorMessage = "Số tiền khấu hao không được để trống")]
        [Column(TypeName = "decimal(18,2)")]
        [Range(0, 999999999999.99, ErrorMessage = "Số tiền khấu hao phải lớn hơn hoặc bằng 0")]
        public decimal SoTienKhauHao { get; set; }

        [Required(ErrorMessage = "Ngày thực hiện không được để trống")]
        public DateTime NgayThucHien { get; set; }

        // Navigation Property
        [ForeignKey("ThongTinKhauHaoId")]
        public virtual ThongTinKhauHao ThongTinKhauHao { get; set; } = null!;
    }
}
