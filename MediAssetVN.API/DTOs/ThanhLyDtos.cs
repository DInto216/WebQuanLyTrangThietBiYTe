using System;
using System.ComponentModel.DataAnnotations;
using MediAssetVN.API.Enums;

namespace MediAssetVN.API.DTOs
{
    public class PhieuThanhLyDto
    {
        public Guid Id { get; set; }
        public string? SoPhieu { get; set; }
        public Guid ThietBiId { get; set; }
        public string MaDinhDanh { get; set; } = string.Empty;
        public string TenThietBi { get; set; } = string.Empty;
        public string? Model { get; set; }
        public string? SoSerial { get; set; }
        public string TenKhoa { get; set; } = string.Empty;
        public decimal NguyenGia { get; set; }
        public decimal GiaTriConLai { get; set; }

        // BƯỚC 1: ĐỀ XUẤT
        public DateTime NgayDeXuat { get; set; }
        public string? NguoiDeXuat { get; set; }
        public string LyDoThanhLy { get; set; } = string.Empty;
        public HinhThucThanhLy HinhThucXuLy { get; set; }
        public string HinhThucXuLyText { get; set; } = string.Empty;

        // BƯỚC 2: PHÊ DUYỆT
        public DateTime? NgayPheDuyet { get; set; }
        public string? NguoiPheDuyet { get; set; }
        public string? YKienPheDuyet { get; set; }

        // BƯỚC 3: BÀN GIAO VỀ KHO THU HỒI
        public DateTime? NgayBanGiaoKho { get; set; }
        public string? NguoiBanGiao { get; set; }
        public string? NguoiTiepNhanKho { get; set; }
        public string? KhoThuHoi { get; set; }
        public string? TinhTrangKhiThuHoi { get; set; }
        public string? BienBanBanGiaoKho { get; set; }

        // BƯỚC 4: QUYẾT ĐỊNH XỬ LÝ
        public string? SoQuyetDinh { get; set; }
        public DateTime? NgayQuyetDinh { get; set; }
        public string? NguoiKyQuyetDinh { get; set; }
        public string? HoiDongXuLy { get; set; }
        public decimal? GiaTriUocTinhThuHoi { get; set; }
        public string? NoiDungQuyetDinh { get; set; }

        // BƯỚC 5: LƯU CHỨNG TỪ & XÓA SỔ
        public DateTime? NgayHoanThanh { get; set; }
        public string? NguoiThucHien { get; set; }
        public decimal? GiaTriThucTeThuHoi { get; set; }
        public string? DonViTiepNhanXuLy { get; set; }
        public string? ChungTuDinhKem { get; set; }
        public string? GhiChuXoaSo { get; set; }

        // Trạng thái quy trình & Khóa phân công
        public TrangThaiThanhLy TrangThai { get; set; }
        public string TrangThaiText { get; set; } = string.Empty;
        public TrangThaiThietBi TrangThaiThietBi { get; set; }
        public string TrangThaiThietBiText { get; set; } = string.Empty;
        public bool KhoaPhanCongSuDung { get; set; } // True nếu thiết bị đang bị khóa không cho sử dụng
    }

    public class CreatePhieuThanhLyDto
    {
        [Required(ErrorMessage = "Mã thiết bị không được để trống")]
        public Guid ThietBiId { get; set; }

        [StringLength(50)]
        public string? SoPhieu { get; set; }

        [Required(ErrorMessage = "Ngày đề xuất không được để trống")]
        public DateTime NgayDeXuat { get; set; }

        [StringLength(150)]
        public string? NguoiDeXuat { get; set; }

        [Required(ErrorMessage = "Lý do thanh lý không được để trống")]
        [StringLength(1000)]
        public string LyDoThanhLy { get; set; } = string.Empty;

        [Required]
        public HinhThucThanhLy HinhThucXuLy { get; set; } = HinhThucThanhLy.Ban;
    }

    public class PheDuyetThanhLyDto
    {
        [Required(ErrorMessage = "Người phê duyệt không được để trống")]
        [StringLength(150)]
        public string NguoiPheDuyet { get; set; } = string.Empty;

        public DateTime? NgayPheDuyet { get; set; }

        [StringLength(1000)]
        public string? YKienPheDuyet { get; set; }
    }

    public class BanGiaoKhoDto
    {
        [Required(ErrorMessage = "Ngày bàn giao về kho không được để trống")]
        public DateTime NgayBanGiaoKho { get; set; }

        [Required(ErrorMessage = "Người đại diện bàn giao không được để trống")]
        [StringLength(150)]
        public string NguoiBanGiao { get; set; } = string.Empty;

        [Required(ErrorMessage = "Người tiếp nhận kho không được để trống")]
        [StringLength(150)]
        public string NguoiTiepNhanKho { get; set; } = string.Empty;

        [StringLength(250)]
        public string? KhoThuHoi { get; set; }

        [StringLength(1000)]
        public string? TinhTrangKhiThuHoi { get; set; }

        public string? BienBanBanGiaoKho { get; set; }
    }

    public class QuyetDinhXuLyDto
    {
        [Required(ErrorMessage = "Số quyết định xử lý không được để trống")]
        [StringLength(100)]
        public string SoQuyetDinh { get; set; } = string.Empty;

        [Required(ErrorMessage = "Ngày ban hành quyết định không được để trống")]
        public DateTime NgayQuyetDinh { get; set; }

        [Required(ErrorMessage = "Người ký quyết định không được để trống")]
        [StringLength(150)]
        public string NguoiKyQuyetDinh { get; set; } = string.Empty;

        [StringLength(300)]
        public string? HoiDongXuLy { get; set; }

        public HinhThucThanhLy HinhThucXuLy { get; set; }

        public decimal? GiaTriUocTinhThuHoi { get; set; }

        [StringLength(1000)]
        public string? NoiDungQuyetDinh { get; set; }
    }

    public class HoanThanhThanhLyDto
    {
        [Required(ErrorMessage = "Ngày hoàn thành không được để trống")]
        public DateTime NgayHoanThanh { get; set; }

        [Required(ErrorMessage = "Người thực hiện xóa sổ / lưu chứng từ không được để trống")]
        [StringLength(150)]
        public string NguoiThucHien { get; set; } = string.Empty;

        public decimal? GiaTriThucTeThuHoi { get; set; }

        [StringLength(250)]
        public string? DonViTiepNhanXuLy { get; set; }

        public string? ChungTuDinhKem { get; set; }

        [StringLength(1000)]
        public string? GhiChuXoaSo { get; set; }
    }

    public class ThanhLyThongKeDto
    {
        public int TongDeXuat { get; set; }
        public int ChoDuyet { get; set; }
        public int DaPheDuyet { get; set; }
        public int DaBanGiaoKho { get; set; }
        public int DaCoQuyetDinh { get; set; }
        public int HoanThanh { get; set; }
        public int DangKhoaSuDung { get; set; } // Tổng thiết bị thu hồi đang bị khóa không cho sử dụng
    }
}
