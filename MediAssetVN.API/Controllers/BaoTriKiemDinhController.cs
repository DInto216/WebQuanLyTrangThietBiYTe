using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Extensions;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;

namespace MediAssetVN.API.Controllers
{
    /// <summary>
    /// API Controller quản lý phân hệ Bảo trì, Kiểm định và Xử lý Báo hỏng thiết bị y tế.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class BaoTriKiemDinhController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAlertEmailService _alertEmailService;

        public BaoTriKiemDinhController(ApplicationDbContext context, IAlertEmailService alertEmailService)
        {
            _context = context;
            _alertEmailService = alertEmailService;
        }

        // ==================== 1. THỐNG KÊ TỔNG QUAN ====================
        [HttpGet("thong-ke")]
        public async Task<IActionResult> GetThongKe()
        {
            var now = DateTime.UtcNow.Date;
            var thirtyDaysLater = now.AddDays(30);

            var baoTriQuery = _context.LichBaoTris.AsNoTracking();
            var kiemDinhQuery = _context.LichKiemDinhs.AsNoTracking();
            var baoHongQuery = _context.PhieuBaoHongs.AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (userKhoaId.HasValue)
                {
                    baoTriQuery = baoTriQuery.Where(b => b.ThietBi.KhoaPhongId == userKhoaId.Value);
                    kiemDinhQuery = kiemDinhQuery.Where(k => k.ThietBi.KhoaPhongId == userKhoaId.Value);
                    baoHongQuery = baoHongQuery.Where(p => p.ThietBi.KhoaPhongId == userKhoaId.Value);
                }
                else
                {
                    baoTriQuery = baoTriQuery.Where(_ => false);
                    kiemDinhQuery = kiemDinhQuery.Where(_ => false);
                    baoHongQuery = baoHongQuery.Where(_ => false);
                }
            }

            var tongLichBaoTri = await baoTriQuery.CountAsync();
            var baoTriDangThucHien = await baoTriQuery.CountAsync(b => b.TrangThai == TrangThaiBaoTri.DangThucHien);
            var baoTriHoanThanh = await baoTriQuery.CountAsync(b => b.TrangThai == TrangThaiBaoTri.HoanThanh);
            var baoTriQuaHan = await baoTriQuery.CountAsync(b => b.NgayBaoTriDuKien < now && b.TrangThai != TrangThaiBaoTri.HoanThanh);

            var tongLichKiemDinh = await kiemDinhQuery.CountAsync();
            var kiemDinhSapHetHan = await kiemDinhQuery.CountAsync(k => k.NgayHetHan >= now && k.NgayHetHan <= thirtyDaysLater);
            var kiemDinhQuaHan = await kiemDinhQuery.CountAsync(k => k.NgayHetHan < now);

            var tongPhieuBaoHong = await baoHongQuery.CountAsync();
            var baoHongKhanCap = await baoHongQuery.CountAsync(p => !p.DaXuLy && (p.MucDoUuTien == MucDoUuTien.KhanCap || p.MucDoUuTien == MucDoUuTien.Cao));
            var baoHongChoXuLy = await baoHongQuery.CountAsync(p => !p.DaXuLy);
            var baoHongDaXuLy = await baoHongQuery.CountAsync(p => p.DaXuLy);

            int tongHopDong = 0;
            int hdSapHetHan = 0;
            int hdDaHetHan = 0;
            if (!User.IsDepartmentScopedRole())
            {
                tongHopDong = await _context.HopDongBaoHanhs.AsNoTracking().CountAsync();
                hdSapHetHan = await _context.HopDongBaoHanhs.AsNoTracking().CountAsync(h => h.NgayKetThuc >= now && h.NgayKetThuc <= thirtyDaysLater);
                hdDaHetHan = await _context.HopDongBaoHanhs.AsNoTracking().CountAsync(h => h.NgayKetThuc < now);
            }

            var stats = new ThongKeBaoTriKiemDinhDto
            {
                TongLichBaoTri = tongLichBaoTri,
                BaoTriDangThucHien = baoTriDangThucHien,
                BaoTriHoanThanh = baoTriHoanThanh,
                BaoTriQuaHan = baoTriQuaHan,
                TongLichKiemDinh = tongLichKiemDinh,
                KiemDinhSapHetHan = kiemDinhSapHetHan,
                KiemDinhQuaHan = kiemDinhQuaHan,
                TongPhieuBaoHong = tongPhieuBaoHong,
                BaoHongKhanCap = baoHongKhanCap,
                BaoHongChoXuLy = baoHongChoXuLy,
                BaoHongDaXuLy = baoHongDaXuLy,
                TongHopDongBaoHanh = tongHopDong,
                HopDongSapHetHan = hdSapHetHan,
                HopDongDaHetHan = hdDaHetHan
            };

            return Ok(new { Success = true, Data = stats });
        }

        // ==================== 2. LỊCH BẢO TRÌ ====================
        [HttpGet("bao-tri")]
        public async Task<IActionResult> GetDanhSachBaoTri(
            [FromQuery] TrangThaiBaoTri? trangThai,
            [FromQuery] string? keyword,
            [FromQuery] bool? quaHan)
        {
            var now = DateTime.UtcNow.Date;
            var query = _context.LichBaoTris
                .Include(l => l.ThietBi)
                .ThenInclude(t => t.KhoaPhong)
                .AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue)
                    return StatusCode(403, new { Success = false, Message = "Tài khoản chưa được gắn Khoa/Phòng quản lý." });
                query = query.Where(l => l.ThietBi.KhoaPhongId == userKhoaId.Value);
            }

            if (trangThai.HasValue)
            {
                query = query.Where(l => l.TrangThai == trangThai.Value);
            }

            if (quaHan == true)
            {
                query = query.Where(l => l.NgayBaoTriDuKien < now && l.TrangThai != TrangThaiBaoTri.HoanThanh);
            }

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var kw = keyword.Trim().ToLower();
                query = query.Where(l => l.ThietBi.MaDinhDanh.ToLower().Contains(kw) ||
                                         l.ThietBi.TenThietBi.ToLower().Contains(kw) ||
                                         (l.NguoiThucHien != null && l.NguoiThucHien.ToLower().Contains(kw)));
            }

            var list = await query
                .OrderBy(l => l.NgayBaoTriDuKien)
                .Select(l => new
                {
                    l.Id,
                    l.ThietBiId,
                    l.ThietBi.MaDinhDanh,
                    l.ThietBi.TenThietBi,
                    TenKhoaPhong = l.ThietBi.KhoaPhong.TenKhoa,
                    l.NgayBaoTriDuKien,
                    l.NguoiThucHien,
                    l.TrangThai,
                    l.GhiChu
                })
                .ToListAsync();

            var dtos = list.Select(l =>
            {
                var daysDiff = (int)(l.NgayBaoTriDuKien.Date - now).TotalDays;
                var isQuaHan = daysDiff < 0 && l.TrangThai != TrangThaiBaoTri.HoanThanh;
                return new LichBaoTriDto
                {
                    Id = l.Id,
                    ThietBiId = l.ThietBiId,
                    MaDinhDanh = l.MaDinhDanh,
                    TenThietBi = l.TenThietBi,
                    TenKhoaPhong = l.TenKhoaPhong,
                    NgayBaoTriDuKien = l.NgayBaoTriDuKien,
                    NguoiThucHien = l.NguoiThucHien,
                    TrangThai = l.TrangThai,
                    TrangThaiText = l.TrangThai == TrangThaiBaoTri.LenLich ? "Lên lịch" :
                                    l.TrangThai == TrangThaiBaoTri.DangThucHien ? "Đang thực hiện" :
                                    l.TrangThai == TrangThaiBaoTri.HoanThanh ? "Hoàn thành" : "Đã hủy",
                    GhiChu = l.GhiChu,
                    SoNgayConLai = daysDiff,
                    DaQuaHan = isQuaHan,
                    SoNgayQuaHan = isQuaHan ? Math.Abs(daysDiff) : 0
                };
            }).ToList();

            return Ok(new { Success = true, Data = dtos });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("bao-tri")]
        public async Task<IActionResult> TaoLichBaoTri([FromBody] TaoLichBaoTriDto request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var thietBi = await _context.ThietBis.FindAsync(request.ThietBiId);
            if (thietBi == null) return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang ở trạng thái thu hồi hoặc thanh lý, không thể lập lịch bảo trì." });

            var item = new LichBaoTri
            {
                Id = Guid.NewGuid(),
                ThietBiId = request.ThietBiId,
                NgayBaoTriDuKien = request.NgayBaoTriDuKien,
                NguoiThucHien = request.NguoiThucHien,
                TrangThai = request.TrangThai,
                GhiChu = request.GhiChu
            };

            // Nếu lịch ở trạng thái đang thực hiện và thiết bị không đang sửa chữa sự cố, cập nhật sang Đang bảo trì
            if (request.TrangThai == TrangThaiBaoTri.DangThucHien && thietBi.TrangThai != TrangThaiThietBi.DangSuaChua)
            {
                thietBi.TrangThai = TrangThaiThietBi.DangBaoTri;
            }

            _context.LichBaoTris.Add(item);
            await _context.SaveChangesAsync();

            return Ok(new { Success = true, Message = "Tạo lịch bảo trì thành công.", Data = item });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPut("bao-tri/{id}")]
        public async Task<IActionResult> CapNhatLichBaoTri(Guid id, [FromBody] CapNhatLichBaoTriDto request)
        {
            var item = await _context.LichBaoTris.Include(l => l.ThietBi).FirstOrDefaultAsync(l => l.Id == id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy lịch bảo trì." });

            if (item.ThietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = "Thiết bị đang thuộc diện thu hồi hoặc thanh lý, không thể cập nhật vận hành bảo trì." });

            item.NgayBaoTriDuKien = request.NgayBaoTriDuKien;
            item.NguoiThucHien = request.NguoiThucHien;
            item.TrangThai = request.TrangThai;
            item.GhiChu = request.GhiChu;

            // Đồng bộ trạng thái thiết bị dựa trên phiếu báo hỏng mở và các lịch bảo trì đang thực hiện khác
            var hasOpenBreakdown = await _context.PhieuBaoHongs.AsNoTracking()
                .AnyAsync(p => p.ThietBiId == item.ThietBiId && !p.DaXuLy);
            if (hasOpenBreakdown)
            {
                item.ThietBi.TrangThai = TrangThaiThietBi.DangSuaChua;
            }
            else if (request.TrangThai == TrangThaiBaoTri.DangThucHien)
            {
                item.ThietBi.TrangThai = TrangThaiThietBi.DangBaoTri;
            }
            else if (item.ThietBi.TrangThai == TrangThaiThietBi.DangBaoTri)
            {
                var hasOtherActive = await _context.LichBaoTris.AsNoTracking()
                    .AnyAsync(b => b.Id != id && b.ThietBiId == item.ThietBiId && b.TrangThai == TrangThaiBaoTri.DangThucHien);
                item.ThietBi.TrangThai = hasOtherActive ? TrangThaiThietBi.DangBaoTri : TrangThaiThietBi.SanSangSuDung;
            }

            await _context.SaveChangesAsync();
            return Ok(new { Success = true, Message = "Cập nhật lịch bảo trì thành công." });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpDelete("bao-tri/{id}")]
        public async Task<IActionResult> XoaLichBaoTri(Guid id)
        {
            var item = await _context.LichBaoTris.Include(l => l.ThietBi).FirstOrDefaultAsync(l => l.Id == id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy lịch bảo trì." });

            if (item.TrangThai == TrangThaiBaoTri.DangThucHien && item.ThietBi != null && !item.ThietBi.TrangThai.IsLockedForOperationalWorkflow())
            {
                var hasOpenBreakdown = await _context.PhieuBaoHongs.AsNoTracking()
                    .AnyAsync(p => p.ThietBiId == item.ThietBiId && !p.DaXuLy);
                var hasOtherActive = await _context.LichBaoTris.AsNoTracking()
                    .AnyAsync(b => b.Id != id && b.ThietBiId == item.ThietBiId && b.TrangThai == TrangThaiBaoTri.DangThucHien);
                if (!hasOpenBreakdown && !hasOtherActive && item.ThietBi.TrangThai == TrangThaiThietBi.DangBaoTri)
                {
                    item.ThietBi.TrangThai = TrangThaiThietBi.SanSangSuDung;
                }
            }

            _context.LichBaoTris.Remove(item);
            await _context.SaveChangesAsync();
            return Ok(new { Success = true, Message = "Đã xóa lịch bảo trì." });
        }

        // ==================== 3. KIỂM ĐỊNH VÀ HIỆU CHUẨN ====================
        [HttpGet("kiem-dinh")]
        public async Task<IActionResult> GetDanhSachKiemDinh(
            [FromQuery] string? keyword,
            [FromQuery] string? canhBao,
            [FromQuery] LoaiHinhKiemDinh? loaiHinh,
            [FromQuery] bool? chiCanThucHien)
        {
            var query = _context.LichKiemDinhs
                .Include(k => k.ThietBi)
                .ThenInclude(t => t.KhoaPhong)
                .AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue)
                    return StatusCode(403, new { Success = false, Message = "Tài khoản chưa được gắn Khoa/Phòng quản lý." });
                query = query.Where(k => k.ThietBi.KhoaPhongId == userKhoaId.Value);
            }

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var kw = keyword.Trim().ToLower();
                query = query.Where(k => k.ThietBi.MaDinhDanh.ToLower().Contains(kw) ||
                                         k.ThietBi.TenThietBi.ToLower().Contains(kw) ||
                                         k.DonViKiemDinh.ToLower().Contains(kw) ||
                                         (k.SoGiayChungNhan != null && k.SoGiayChungNhan.ToLower().Contains(kw)) ||
                                         (k.KiemDinhVien != null && k.KiemDinhVien.ToLower().Contains(kw)));
            }

            if (loaiHinh.HasValue)
            {
                query = query.Where(k => k.LoaiHinh == loaiHinh.Value);
            }

            if (chiCanThucHien == true)
            {
                query = query.Where(k => k.ThietBi.CanKiemDinh || k.ThietBi.CanHieuChuan);
            }

            var now = DateTime.UtcNow.Date;
            var list = await query
                .OrderBy(k => k.NgayHetHan)
                .Select(k => new
                {
                    k.Id,
                    k.ThietBiId,
                    k.ThietBi.MaDinhDanh,
                    k.ThietBi.TenThietBi,
                    k.ThietBi.Model,
                    k.ThietBi.SoSerial,
                    TenKhoaPhong = k.ThietBi.KhoaPhong.TenKhoa,
                    k.LoaiHinh,
                    k.SoGiayChungNhan,
                    k.NgayKiemDinh,
                    k.DonViKiemDinh,
                    k.KiemDinhVien,
                    k.KetQua,
                    k.NgayHetHan,
                    k.ChiPhi,
                    k.QuyChuanApDung,
                    k.NoiDungKetLuan,
                    k.BienBanDinhKem,
                    k.ThietBi.CanKiemDinh,
                    k.ThietBi.CanHieuChuan
                })
                .ToListAsync();

            var dtos = list.Select(k =>
            {
                var diffDays = (int)(k.NgayHetHan.Date - now).TotalDays;
                string mucDo = "ConHan";
                if (diffDays < 0) mucDo = "QuaHan";
                else if (diffDays <= 30) mucDo = "SapHetHan";

                string loaiHinhText = k.LoaiHinh switch
                {
                    LoaiHinhKiemDinh.KiemDinh => "Kiểm định kỹ thuật",
                    LoaiHinhKiemDinh.HieuChuan => "Hiệu chuẩn đo lường",
                    LoaiHinhKiemDinh.KiemDinhVaHieuChuan => "Kiểm định & Hiệu chuẩn",
                    _ => "Kiểm định"
                };

                return new LichKiemDinhDto
                {
                    Id = k.Id,
                    ThietBiId = k.ThietBiId,
                    MaDinhDanh = k.MaDinhDanh,
                    TenThietBi = k.TenThietBi,
                    Model = k.Model,
                    SoSerial = k.SoSerial,
                    TenKhoaPhong = k.TenKhoaPhong,
                    LoaiHinh = k.LoaiHinh,
                    LoaiHinhText = loaiHinhText,
                    SoGiayChungNhan = k.SoGiayChungNhan,
                    NgayKiemDinh = k.NgayKiemDinh,
                    DonViKiemDinh = k.DonViKiemDinh,
                    KiemDinhVien = k.KiemDinhVien,
                    KetQua = k.KetQua,
                    KetQuaText = k.KetQua == KetQuaKiemDinh.Dat ? "Đạt chuẩn" : "Không đạt",
                    NgayHetHan = k.NgayHetHan,
                    SoNgayConLai = diffDays,
                    MucDoCanhBao = mucDo,
                    ChiPhi = k.ChiPhi,
                    QuyChuanApDung = k.QuyChuanApDung,
                    NoiDungKetLuan = k.NoiDungKetLuan,
                    BienBanDinhKem = k.BienBanDinhKem,
                    CanKiemDinh = k.CanKiemDinh,
                    CanHieuChuan = k.CanHieuChuan
                };
            });

            if (!string.IsNullOrWhiteSpace(canhBao))
            {
                dtos = dtos.Where(d => d.MucDoCanhBao.Equals(canhBao, StringComparison.OrdinalIgnoreCase));
            }

            return Ok(new { Success = true, Data = dtos.ToList() });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("kiem-dinh")]
        public async Task<IActionResult> TaoLichKiemDinh([FromBody] TaoLichKiemDinhDto request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var thietBi = await _context.ThietBis.FindAsync(request.ThietBiId);
            if (thietBi == null) return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang ở trạng thái thu hồi hoặc thanh lý, không thể lập hồ sơ kiểm định." });

            if (request.ChiPhi < 0)
                return BadRequest(new { Success = false, Message = "Chi phí kiểm định không được âm." });

            if (request.NgayHetHan.Date <= request.NgayKiemDinh.Date)
                return BadRequest(new { Success = false, Message = "Ngày hết hạn hiệu lực phải sau ngày thực hiện kiểm định." });

            var ngayHetHan = request.NgayHetHan;

            string soChungNhan = request.SoGiayChungNhan?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(soChungNhan))
            {
                string prefix = request.LoaiHinh == LoaiHinhKiemDinh.HieuChuan ? "GCHC" : "GCKD";
                do
                {
                    soChungNhan = $"{prefix}-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}";
                } while (await _context.LichKiemDinhs.AnyAsync(k => k.SoGiayChungNhan != null && k.SoGiayChungNhan.ToLower() == soChungNhan.ToLower()));
            }
            else if (await _context.LichKiemDinhs.AnyAsync(k => k.SoGiayChungNhan != null && k.SoGiayChungNhan.ToLower() == soChungNhan.ToLower()))
            {
                return BadRequest(new { Success = false, Message = $"Số giấy chứng nhận '{soChungNhan}' đã tồn tại trong hệ thống." });
            }

            var item = new LichKiemDinh
            {
                Id = Guid.NewGuid(),
                ThietBiId = request.ThietBiId,
                LoaiHinh = request.LoaiHinh,
                SoGiayChungNhan = soChungNhan,
                NgayKiemDinh = request.NgayKiemDinh,
                DonViKiemDinh = request.DonViKiemDinh.Trim(),
                KiemDinhVien = request.KiemDinhVien?.Trim(),
                KetQua = request.KetQua,
                NgayHetHan = ngayHetHan,
                ChiPhi = request.ChiPhi,
                QuyChuanApDung = request.QuyChuanApDung?.Trim(),
                NoiDungKetLuan = request.NoiDungKetLuan?.Trim(),
                BienBanDinhKem = request.BienBanDinhKem
            };

            // Nếu kiểm định/hiệu chuẩn không đạt -> Khóa an toàn, chuyển sang sửa chữa
            if (request.KetQua == KetQuaKiemDinh.KhongDat)
            {
                thietBi.TrangThai = TrangThaiThietBi.DangSuaChua;
            }
            else if (request.KetQua == KetQuaKiemDinh.Dat && (thietBi.TrangThai == TrangThaiThietBi.DangBaoTri || thietBi.TrangThai == TrangThaiThietBi.DangSuaChua))
            {
                thietBi.TrangThai = await SecurityAccessExtensions.ResolveSafeDeviceStatusAsync(_context, thietBi.Id, TrangThaiThietBi.SanSangSuDung);
            }

            _context.LichKiemDinhs.Add(item);
            await _context.SaveChangesAsync();

            var loaiText = request.LoaiHinh == LoaiHinhKiemDinh.HieuChuan ? "hiệu chuẩn" : "kiểm định";
            var msg = request.KetQua == KetQuaKiemDinh.Dat
                ? $"Ghi nhận {loaiText} thành công! Thiết bị đạt chuẩn, hiệu lực đến {ngayHetHan:dd/MM/yyyy}."
                : $"Ghi nhận {loaiText} thành công! Thiết bị KHÔNG ĐẠT chuẩn an toàn - đã kích hoạt khóa bảo vệ và chuyển sang trạng thái Sửa chữa.";

            return Ok(new { Success = true, Message = msg, Data = item });
        }

        /// <summary>
        /// Gia hạn nhanh kỳ kiểm định/hiệu chuẩn (+12 tháng) khi có biên bản đạt chuẩn mới.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("kiem-dinh/{id}/gia-han")]
        public async Task<IActionResult> GiaHanKiemDinh(Guid id, [FromBody] GiaHanKiemDinhDto? request)
        {
            var item = await _context.LichKiemDinhs.Include(k => k.ThietBi).FirstOrDefaultAsync(k => k.Id == id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy bản ghi kiểm định/hiệu chuẩn." });

            if (item.ThietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = "Thiết bị đang thuộc diện thu hồi hoặc thanh lý, không thể gia hạn kiểm định." });

            var ngayKiemDinh = request?.NgayKiemDinh ?? DateTime.UtcNow;
            int chuKy = item.LoaiHinh == LoaiHinhKiemDinh.HieuChuan ? item.ThietBi.ChuKyHieuChuanThang : item.ThietBi.ChuKyKiemDinhThang;
            item.NgayKiemDinh = ngayKiemDinh;
            item.NgayHetHan = ngayKiemDinh.AddMonths(chuKy > 0 ? chuKy : 12);
            item.KetQua = KetQuaKiemDinh.Dat;
            if (!string.IsNullOrWhiteSpace(request?.DonViKiemDinh))
            {
                item.DonViKiemDinh = request.DonViKiemDinh.Trim();
            }

            if (item.ThietBi.TrangThai == TrangThaiThietBi.DangBaoTri || item.ThietBi.TrangThai == TrangThaiThietBi.DangSuaChua)
            {
                item.ThietBi.TrangThai = await SecurityAccessExtensions.ResolveSafeDeviceStatusAsync(_context, item.ThietBiId, TrangThaiThietBi.SanSangSuDung);
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã gia hạn { (item.LoaiHinh == LoaiHinhKiemDinh.HieuChuan ? "hiệu chuẩn" : "kiểm định") } đạt chuẩn cho thiết bị \"{item.ThietBi.TenThietBi}\" đến {item.NgayHetHan:dd/MM/yyyy}!"
            });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPut("kiem-dinh/{id}")]
        public async Task<IActionResult> CapNhatLichKiemDinh(Guid id, [FromBody] CapNhatLichKiemDinhDto request)
        {
            var item = await _context.LichKiemDinhs.Include(k => k.ThietBi).FirstOrDefaultAsync(k => k.Id == id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy bản ghi kiểm định/hiệu chuẩn." });

            if (item.ThietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = "Thiết bị đang thuộc diện thu hồi hoặc thanh lý, không thể cập nhật kiểm định." });

            if (request.ChiPhi < 0)
                return BadRequest(new { Success = false, Message = "Chi phí kiểm định không được âm." });

            if (request.NgayHetHan.Date <= request.NgayKiemDinh.Date)
                return BadRequest(new { Success = false, Message = "Ngày hết hạn hiệu lực phải sau ngày thực hiện kiểm định." });

            if (!string.IsNullOrWhiteSpace(request.SoGiayChungNhan))
            {
                var sgc = request.SoGiayChungNhan.Trim().ToLower();
                if (await _context.LichKiemDinhs.AnyAsync(k => k.Id != id && k.SoGiayChungNhan != null && k.SoGiayChungNhan.ToLower() == sgc))
                    return BadRequest(new { Success = false, Message = $"Số giấy chứng nhận '{request.SoGiayChungNhan.Trim()}' đã được sử dụng cho hồ sơ khác." });
            }

            item.LoaiHinh = request.LoaiHinh;
            item.SoGiayChungNhan = request.SoGiayChungNhan?.Trim();
            item.NgayKiemDinh = request.NgayKiemDinh;
            item.DonViKiemDinh = request.DonViKiemDinh.Trim();
            item.KiemDinhVien = request.KiemDinhVien?.Trim();
            item.KetQua = request.KetQua;
            item.NgayHetHan = request.NgayHetHan;
            item.ChiPhi = request.ChiPhi;
            item.QuyChuanApDung = request.QuyChuanApDung?.Trim();
            item.NoiDungKetLuan = request.NoiDungKetLuan?.Trim();
            item.BienBanDinhKem = request.BienBanDinhKem;

            if (request.KetQua == KetQuaKiemDinh.KhongDat)
            {
                item.ThietBi.TrangThai = TrangThaiThietBi.DangSuaChua;
            }
            else if (request.KetQua == KetQuaKiemDinh.Dat && (item.ThietBi.TrangThai == TrangThaiThietBi.DangBaoTri || item.ThietBi.TrangThai == TrangThaiThietBi.DangSuaChua))
            {
                item.ThietBi.TrangThai = await SecurityAccessExtensions.ResolveSafeDeviceStatusAsync(_context, item.ThietBiId, TrangThaiThietBi.SanSangSuDung);
            }

            await _context.SaveChangesAsync();
            return Ok(new { Success = true, Message = "Cập nhật hồ sơ kiểm định/hiệu chuẩn thành công." });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpDelete("kiem-dinh/{id}")]
        public async Task<IActionResult> XoaLichKiemDinh(Guid id)
        {
            var item = await _context.LichKiemDinhs.FindAsync(id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy bản ghi kiểm định/hiệu chuẩn." });

            _context.LichKiemDinhs.Remove(item);
            await _context.SaveChangesAsync();
            return Ok(new { Success = true, Message = "Đã xóa bản ghi kiểm định/hiệu chuẩn." });
        }

        /// <summary>
        /// Nạp mẫu dữ liệu Kiểm định & Hiệu chuẩn chuẩn nghiệp vụ y tế phục vụ nghiệm thu / demo.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("kiem-dinh/nap-mau")]
        public async Task<IActionResult> NapMauKiemDinhHieuChuan()
        {
            var thietBis = await _context.ThietBis.ToListAsync();
            if (!thietBis.Any())
            {
                return BadRequest(new { Success = false, Message = "Chưa có thiết bị nào trong hệ thống." });
            }

            var tbXQ = thietBis.FirstOrDefault(t => t.MaDinhDanh.Contains("XQ")) ?? thietBis[0];
            var tbMS = thietBis.FirstOrDefault(t => t.MaDinhDanh.Contains("MS")) ?? (thietBis.Count > 1 ? thietBis[1] : thietBis[0]);
            var tbNT = thietBis.FirstOrDefault(t => t.MaDinhDanh.Contains("NT")) ?? (thietBis.Count > 2 ? thietBis[2] : thietBis[0]);
            var tbSA = thietBis.FirstOrDefault(t => t.MaDinhDanh.Contains("SA")) ?? (thietBis.Count > 3 ? thietBis[3] : thietBis[0]);

            // Cập nhật cờ CanKiemDinh / CanHieuChuan cho các thiết bị trọng điểm
            tbXQ.CanKiemDinh = true;
            tbXQ.CanHieuChuan = true;
            tbXQ.ChuKyKiemDinhThang = 12;
            tbXQ.ChuKyHieuChuanThang = 12;
            tbXQ.QuyChuanKiemDinh = "QCVN 02:2019/BYT & ĐLVN 24:2017";

            tbMS.CanKiemDinh = true;
            tbMS.CanHieuChuan = true;
            tbMS.ChuKyKiemDinhThang = 12;
            tbMS.ChuKyHieuChuanThang = 6;
            tbMS.QuyChuanKiemDinh = "Thông tư 05/2022/TT-BYT & IEC 60601-2-12";

            tbNT.CanKiemDinh = false;
            tbNT.CanHieuChuan = true;
            tbNT.ChuKyHieuChuanThang = 12;
            tbNT.QuyChuanKiemDinh = "ĐLVN 330:2016 (Máy đo điện tim/Monitor)";

            tbSA.CanKiemDinh = true;
            tbSA.CanHieuChuan = false;
            tbSA.ChuKyKiemDinhThang = 24;
            tbSA.QuyChuanKiemDinh = "TCVN 7303-1:2009 / IEC 60601-1";

            var now = DateTime.UtcNow;

            var samples = new List<LichKiemDinh>
            {
                new LichKiemDinh
                {
                    Id = Guid.NewGuid(),
                    ThietBiId = tbXQ.Id,
                    LoaiHinh = LoaiHinhKiemDinh.KiemDinh,
                    SoGiayChungNhan = "GCKD-ATBX-2026/088",
                    NgayKiemDinh = now.AddMonths(-11),
                    NgayHetHan = now.AddDays(20), // Sắp hết hạn trong 20 ngày
                    DonViKiemDinh = "Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1 (QUATEST 1)",
                    KiemDinhVien = "KS. Phan Trọng Tín (Thẻ KĐV: ATBX-0914)",
                    KetQua = KetQuaKiemDinh.Dat,
                    ChiPhi = 8500000m,
                    QuyChuanApDung = "QCVN 02:2019/BYT - Quy chuẩn quốc gia an toàn bức xạ X-quang y tế",
                    NoiDungKetLuan = "Điện áp đỉnh kVp sai số +1.2% (cho phép ±5%), thời gian phát tia sai số +0.8%, độ rò rỉ chùm tia ngoài buồng che chắn < 0.1 mGy/h. ĐẠT YÊU CẦU KIỂM ĐỊNH AN TOÀN.",
                    BienBanDinhKem = "/uploads/samples/GCN_KiemDinh_XQuang.pdf"
                },
                new LichKiemDinh
                {
                    Id = Guid.NewGuid(),
                    ThietBiId = tbMS.Id,
                    LoaiHinh = LoaiHinhKiemDinh.HieuChuan,
                    SoGiayChungNhan = "GCHC-DLVN-2026/142",
                    NgayKiemDinh = now.AddMonths(-5),
                    NgayHetHan = now.AddMonths(1), // Còn hạn 1 tháng
                    DonViKiemDinh = "Viện Trang thiết bị và Công trình Y tế (Bộ Y tế)",
                    KiemDinhVien = "ThS. Đỗ Hoàng Long (Chuyên viên đo lường)",
                    KetQua = KetQuaKiemDinh.Dat,
                    ChiPhi = 6200000m,
                    QuyChuanApDung = "ĐLVN IEC 60601-2-12: Phương pháp hiệu chuẩn máy giúp thở y tế",
                    NoiDungKetLuan = "Hiệu chuẩn thể tích khí lưu thông VT sai số sai số trung bình +2.1% (ngưỡng ±5%), nồng độ Oxy FiO2 sai lệch 0.5% O2, áp lực đường thở PEEP sai lệch 0.3 cmH2O. ĐẠT CHUẨN ĐO LƯỜNG LÂM SÀNG.",
                    BienBanDinhKem = "/uploads/samples/GCN_HieuChuan_MayTho.pdf"
                },
                new LichKiemDinh
                {
                    Id = Guid.NewGuid(),
                    ThietBiId = tbNT.Id,
                    LoaiHinh = LoaiHinhKiemDinh.KiemDinhVaHieuChuan,
                    SoGiayChungNhan = "GCN-KDHC-2025/309",
                    NgayKiemDinh = now.AddMonths(-13),
                    NgayHetHan = now.AddDays(-25), // Đã quá hạn 25 ngày
                    DonViKiemDinh = "Viện Đo lường Việt Nam (VMI)",
                    KiemDinhVien = "KS. Vũ Đình Khang",
                    KetQua = KetQuaKiemDinh.Dat,
                    ChiPhi = 4500000m,
                    QuyChuanApDung = "ĐLVN 330:2016 - Quy trình kiểm định & hiệu chuẩn thiết bị theo dõi bệnh nhân đa thông số",
                    NoiDungKetLuan = "Đo kiểm nhịp tim ECG sai số < 1 nhịp/phút, huyết áp NIBP sai số ±2 mmHg, nồng độ SpO2 sai số ±1%. CẢNH BÁO: HỒ SƠ ĐÃ QUÁ HẠN KIỂM ĐỊNH, CẦN THỰC HIỆN TÁI KIỂM ĐỊNH NGAY.",
                    BienBanDinhKem = "/uploads/samples/GCN_KiemDinh_Monitor.pdf"
                }
            };

            _context.LichKiemDinhs.AddRange(samples);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Đã nạp thành công 3 hồ sơ mẫu Kiểm định an toàn kỹ thuật và Hiệu chuẩn đo lường chuẩn y tế!",
                Count = samples.Count
            });
        }

        /// <summary>
        /// Nạp bộ dữ liệu cảnh báo mẫu toàn diện: Thiết bị hỏng khẩn cấp, Bảo trì quá hạn, Hợp đồng bảo hành sắp hết hạn.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("canh-bao/nap-mau")]
        public async Task<IActionResult> NapMauCanhBaoTongHop()
        {
            var thietBis = await _context.ThietBis.Include(t => t.KhoaPhong).ToListAsync();
            if (!thietBis.Any())
            {
                return BadRequest(new { Success = false, Message = "Chưa có thiết bị y tế trong hệ thống để gán cảnh báo." });
            }

            var now = DateTime.UtcNow;
            var tb1 = thietBis[0];
            var tb2 = thietBis.Count > 1 ? thietBis[1] : thietBis[0];
            var tb3 = thietBis.Count > 2 ? thietBis[2] : thietBis[0];
            var tb4 = thietBis.Count > 3 ? thietBis[3] : thietBis[0];

            // 1. Nạp phiếu báo hỏng khẩn cấp
            var phieu1 = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                SoPhieu = $"PBH-{DateTime.UtcNow:yyyy}-ALT01",
                ThietBiId = tb1.Id,
                NgayBao = now.AddHours(-16),
                NguoiBao = "ĐD. Trưởng kíp trực Nguyễn Thị Thu Hà (Khoa Hồi sức)",
                MoTaLoi = "Mất áp lực đỉnh Ppeak đột ngột, còi báo động E-402 vang liên tục, không duy trì được nồng độ oxy FiO2 cài đặt cho bệnh nhân nặng.",
                MucDoUuTien = MucDoUuTien.KhanCap,
                DonViSuaChua = "Trung tâm Kỹ thuật Y tế Dräger Vietnam",
                ThoiGianNgungHoatDong = 16,
                LinhKienThayThe = "01 Cảm biến Sensor Flow O2; 01 Van thở ra Solenoid áp lực cao",
                ChiPhi = 14500000m,
                DaXuLy = false
            };
            tb1.TrangThai = TrangThaiThietBi.DangSuaChua;

            var phieu2 = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                SoPhieu = $"PBH-{DateTime.UtcNow:yyyy}-ALT02",
                ThietBiId = tb2.Id,
                NgayBao = now.AddHours(-6),
                NguoiBao = "BS. Lê Quốc Tuấn (Khoa Cấp cứu A9)",
                MoTaLoi = "Thời gian nạp năng lượng sốc điện kéo dài quá 15 giây (vượt ngưỡng cho phép < 5s), cảnh báo điện áp Defib Failure không thể phóng xung.",
                MucDoUuTien = MucDoUuTien.KhanCap,
                DonViSuaChua = "Zoll Medical Vietnam Service",
                ThoiGianNgungHoatDong = 6,
                LinhKienThayThe = "01 Bộ tụ nạp cao áp 360 Joules; 01 Cáp điện cực ngoài Defib Paddle",
                ChiPhi = 18200000m,
                DaXuLy = false
            };
            tb2.TrangThai = TrangThaiThietBi.DangSuaChua;

            var phieu3 = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                SoPhieu = $"PBH-{DateTime.UtcNow:yyyy}-ALT03",
                ThietBiId = tb3.Id,
                NgayBao = now.AddDays(-1),
                NguoiBao = "KTV. Phạm Văn Minh (Phòng Mổ)",
                MoTaLoi = "Hệ thống nội soi bị sụt giảm độ sáng quang thông 45%, hình ảnh camera nhiễu sọc màu, mất tín hiệu cân bằng trắng.",
                MucDoUuTien = MucDoUuTien.Cao,
                DonViSuaChua = "Karl Storz Vietnam Technical Support",
                ThoiGianNgungHoatDong = 26,
                LinhKienThayThe = "01 Dây dẫn sáng sợi thủy tinh phi 4.8mm; 01 Bóng đèn Xenon 300W",
                ChiPhi = 9800000m,
                DaXuLy = false
            };
            tb3.TrangThai = TrangThaiThietBi.DangSuaChua;

            _context.PhieuBaoHongs.AddRange(phieu1, phieu2, phieu3);

            // 2. Nạp Lịch bảo trì quá hạn
            var bt1 = new LichBaoTri
            {
                Id = Guid.NewGuid(),
                ThietBiId = tb4.Id,
                NgayBaoTriDuKien = now.AddDays(-12),
                NguoiThucHien = "KS. Trần Văn Hùng",
                TrangThai = TrangThaiBaoTri.DangThucHien,
                GhiChu = "Bảo trì định kỳ máy gây mê kèm thở - Thay ron làm kín buồng bốc hơi và kiểm tra van xả khí thừa APL (Quá hạn 12 ngày)."
            };

            var bt2 = new LichBaoTri
            {
                Id = Guid.NewGuid(),
                ThietBiId = tb1.Id,
                NgayBaoTriDuKien = now.AddDays(-5),
                NguoiThucHien = "KS. Lê Hoàng Nam",
                TrangThai = TrangThaiBaoTri.LenLich,
                GhiChu = "Bảo dưỡng định kỳ khối xử lý tín hiệu và quạt tản nhiệt bo mạch công suất (Quá hạn 5 ngày)."
            };

            _context.LichBaoTris.AddRange(bt1, bt2);

            // 3. Nạp Hợp đồng bảo hành sắp hết hạn và đã hết hạn
            var hd1 = new HopDongBaoHanh
            {
                Id = Guid.NewGuid(),
                SoHopDong = $"HD-BH-{DateTime.UtcNow:yyyy}-099",
                TenNhaCungCap = "Công ty TNHH Siemens Healthineers Việt Nam",
                SdtNCC = "028.3836.7890",
                EmailNCC = "support.healthcare.vn@siemens-healthineers.com",
                LoaiHopDong = 0, // Bảo hành thiết bị
                MoTa = "Gói bảo hành toàn diện hệ thống chụp cắt lớp vi tính và cộng hưởng từ - Bao gồm phụ tùng chính hãng và hỗ trợ 24/7.",
                NgayBatDau = now.AddYears(-1),
                NgayKetThuc = now.AddDays(14), // Sắp hết hạn trong 14 ngày
                GiaTriHopDong = 185000000m,
                SoLanBaoTri = 4,
                GhiChu = "CẦN GIA HẠN NGAY: Hạn bảo hành còn 14 ngày. Liên hệ phòng Mua sắm & Vật tư để làm tờ trình tái ký.",
                ThietBiLienQuan = $"{tb1.MaDinhDanh}, {tb2.MaDinhDanh}",
                NgayTao = now.AddYears(-1)
            };

            var hd2 = new HopDongBaoHanh
            {
                Id = Guid.NewGuid(),
                SoHopDong = $"HD-DV-{DateTime.UtcNow:yyyy - 1}-042",
                TenNhaCungCap = "Philips Healthcare Vietnam Co., Ltd",
                SdtNCC = "028.3825.8800",
                EmailNCC = "service.vn@philips.com",
                LoaiHopDong = 2, // Hợp đồng dịch vụ
                MoTa = "Hợp đồng dịch vụ bảo trì định kỳ và thay thế màng cảm biến hệ thống máy thở trung tâm.",
                NgayBatDau = now.AddYears(-1).AddMonths(-2),
                NgayKetThuc = now.AddDays(-10), // Đã hết hạn 10 ngày
                GiaTriHopDong = 72000000m,
                SoLanBaoTri = 3,
                GhiChu = "ĐÃ HẾT HẠN BẢO HÀNH: Thiết bị chuyển sang diện tự bảo dưỡng nội bộ hoặc trình ký gói bảo hiểm rủi ro mới.",
                ThietBiLienQuan = $"{tb3.MaDinhDanh}, {tb4.MaDinhDanh}",
                NgayTao = now.AddYears(-1).AddMonths(-2)
            };

            _context.HopDongBaoHanhs.AddRange(hd1, hd2);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Đã nạp thành công bộ dữ liệu cảnh báo toàn diện: 3 sự cố hỏng hóc khẩn cấp, 2 lịch bảo trì quá hạn, 2 hợp đồng bảo hành đến hạn!",
                Data = new
                {
                    PhieuBaoHongCount = 3,
                    BaoTriQuaHanCount = 2,
                    HopDongBaoHanhCount = 2
                }
            });
        }

        // ==================== 4. PHIẾU BÁO HỎNG ====================
        [HttpGet("bao-hong")]
        public async Task<IActionResult> GetDanhSachBaoHong([FromQuery] string? keyword, [FromQuery] MucDoUuTien? mucDo)
        {
            var query = _context.PhieuBaoHongs
                .Include(p => p.ThietBi)
                .ThenInclude(t => t.KhoaPhong)
                .AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue)
                    return StatusCode(403, new { Success = false, Message = "Tài khoản chưa được gắn Khoa/Phòng quản lý." });
                query = query.Where(p => p.ThietBi.KhoaPhongId == userKhoaId.Value);
            }

            if (mucDo.HasValue)
            {
                query = query.Where(p => p.MucDoUuTien == mucDo.Value);
            }

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var kw = keyword.Trim().ToLower();
                query = query.Where(p => p.ThietBi.MaDinhDanh.ToLower().Contains(kw) ||
                                         p.ThietBi.TenThietBi.ToLower().Contains(kw) ||
                                         p.NguoiBao.ToLower().Contains(kw) ||
                                         p.MoTaLoi.ToLower().Contains(kw));
            }

            var list = await query
                .OrderByDescending(p => p.NgayBao)
                .Select(p => new PhieuBaoHongDto
                {
                    Id = p.Id,
                    SoPhieu = p.SoPhieu ?? string.Empty,
                    ThietBiId = p.ThietBiId,
                    MaDinhDanh = p.ThietBi.MaDinhDanh,
                    TenThietBi = p.ThietBi.TenThietBi,
                    Model = p.ThietBi.Model,
                    SoSerial = p.ThietBi.SoSerial,
                    HangSanXuat = p.ThietBi.HangSanXuat,
                    TenKhoaPhong = p.ThietBi.KhoaPhong.TenKhoa,
                    NgayBao = p.NgayBao,
                    NguoiBao = p.NguoiBao,
                    MoTaLoi = p.MoTaLoi,
                    MucDoUuTien = p.MucDoUuTien,
                    MucDoUuTienText = p.MucDoUuTien == MucDoUuTien.Thap ? "Thấp" :
                                      p.MucDoUuTien == MucDoUuTien.TrungBinh ? "Trung bình" :
                                      p.MucDoUuTien == MucDoUuTien.Cao ? "Cao" : "Khẩn cấp",
                    DonViSuaChua = p.DonViSuaChua,
                    ThoiGianNgungHoatDong = p.ThoiGianNgungHoatDong,
                    LinhKienThayThe = p.LinhKienThayThe,
                    ChiPhi = p.ChiPhi,
                    DaXuLy = p.DaXuLy,
                    NgayXuLy = p.NgayXuLy,
                    NguoiXuLy = p.NguoiXuLy,
                    KetQuaXuLy = p.KetQuaXuLy,
                    NguoiNghiemThu = p.NguoiNghiemThu,
                    NgayNghiemThu = p.NgayNghiemThu,
                    DanhGiaNghiemThu = p.DanhGiaNghiemThu,
                    BienBanDinhKem = p.BienBanDinhKem
                })
                .ToListAsync();

            return Ok(new { Success = true, Data = list });
        }

        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan,NhanVienYTe")]
        [HttpPost("bao-hong")]
        public async Task<IActionResult> TaoPhieuBaoHong([FromBody] TaoPhieuBaoHongDto request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var thietBi = await _context.ThietBis.FindAsync(request.ThietBiId);
            if (thietBi == null) return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue || thietBi.KhoaPhongId != userKhoaId.Value)
                    return StatusCode(403, new { Success = false, Message = "Bạn chỉ được báo hỏng cho thiết bị thuộc khoa/phòng mình quản lý." });
            }

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang thuộc diện thu hồi hoặc thanh lý, không thể lập phiếu báo hỏng hoặc sửa chữa." });

            if (request.ChiPhi.HasValue && request.ChiPhi.Value < 0)
                return BadRequest(new { Success = false, Message = "Chi phí sửa chữa không được âm." });

            string soPhieu = request.SoPhieu?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(soPhieu))
            {
                var year = request.NgayBao.Year;
                var seq = await _context.PhieuBaoHongs.CountAsync() + 1;
                do
                {
                    soPhieu = $"PBH-{year}-{seq:D3}";
                    seq++;
                } while (await _context.PhieuBaoHongs.AnyAsync(p => p.SoPhieu != null && p.SoPhieu.ToLower() == soPhieu.ToLower()));
            }
            else if (await _context.PhieuBaoHongs.AnyAsync(p => p.SoPhieu != null && p.SoPhieu.ToLower() == soPhieu.ToLower()))
            {
                return BadRequest(new { Success = false, Message = $"Số phiếu báo hỏng '{soPhieu}' đã tồn tại trong hệ thống." });
            }

            var item = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                SoPhieu = soPhieu,
                ThietBiId = request.ThietBiId,
                NgayBao = request.NgayBao,
                NguoiBao = request.NguoiBao.Trim(),
                MoTaLoi = request.MoTaLoi.Trim(),
                MucDoUuTien = request.MucDoUuTien,
                DonViSuaChua = request.DonViSuaChua?.Trim(),
                ThoiGianNgungHoatDong = request.ThoiGianNgungHoatDong,
                LinhKienThayThe = request.LinhKienThayThe?.Trim(),
                ChiPhi = request.ChiPhi ?? 0,
                BienBanDinhKem = request.BienBanDinhKem?.Trim()
            };

            // Tự động chuyển trạng thái thiết bị sang Đang sửa chữa
            thietBi.TrangThai = TrangThaiThietBi.DangSuaChua;

            _context.PhieuBaoHongs.Add(item);
            await _context.SaveChangesAsync();

            // Tự động gửi email thông báo ngay khi phát sinh sự cố mức độ Khẩn cấp hoặc Cao
            if (item.MucDoUuTien == MucDoUuTien.KhanCap || item.MucDoUuTien == MucDoUuTien.Cao)
            {
                try
                {
                    await _alertEmailService.SendUrgentBreakdownAlertAsync(item, thietBi);
                }
                catch
                {
                    // Không làm gián đoạn thao tác lập phiếu báo hỏng nếu gửi email gặp sự cố mạng
                }
            }

            return Ok(new { Success = true, Message = $"Lập phiếu báo hỏng {item.SoPhieu} thành công.", Data = item });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPut("bao-hong/{id}")]
        public async Task<IActionResult> CapNhatPhieuBaoHong(Guid id, [FromBody] CapNhatPhieuBaoHongDto request)
        {
            var item = await _context.PhieuBaoHongs.FindAsync(id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy phiếu báo hỏng." });

            item.MoTaLoi = request.MoTaLoi.Trim();
            item.MucDoUuTien = request.MucDoUuTien;
            item.DonViSuaChua = request.DonViSuaChua?.Trim();
            item.ThoiGianNgungHoatDong = request.ThoiGianNgungHoatDong;
            item.LinhKienThayThe = request.LinhKienThayThe?.Trim();
            if (request.ChiPhi.HasValue)
            {
                if (request.ChiPhi.Value < 0)
                    return BadRequest(new { Success = false, Message = "Chi phí sửa chữa không được âm." });
                item.ChiPhi = request.ChiPhi.Value;
            }
            if (!string.IsNullOrWhiteSpace(request.BienBanDinhKem)) item.BienBanDinhKem = request.BienBanDinhKem.Trim();

            await _context.SaveChangesAsync();
            return Ok(new { Success = true, Message = "Cập nhật phiếu báo hỏng & sửa chữa thành công." });
        }

        // ==================== 5. NGHIỆM THU SỬA CHỮA ====================
        /// <summary>
        /// Nghiệm thu phiếu báo hỏng: ghi nhận đơn vị sửa chữa, linh kiện thay thế, chi phí,
        /// người nghiệm thu, đánh giá an toàn và chuyển trạng thái thiết bị về "Sẵn sàng sử dụng".
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("bao-hong/{id}/nghiem-thu")]
        public async Task<IActionResult> NghiemThuBaoHong(Guid id, [FromBody] NghiemThuBaoHongDto request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var phieu = await _context.PhieuBaoHongs
                .Include(p => p.ThietBi)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (phieu == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy phiếu báo hỏng." });

            if (phieu.ThietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = "Thiết bị đang thuộc diện thu hồi hoặc thanh lý, không thể nghiệm thu mở khóa vận hành." });

            if (phieu.DaXuLy)
                return BadRequest(new { Success = false, Message = "Phiếu này đã được nghiệm thu trước đó." });

            // Cập nhật thông tin sửa chữa và nghiệm thu
            phieu.DaXuLy = true;
            phieu.NgayXuLy = DateTime.UtcNow;
            phieu.NguoiXuLy = request.NguoiXuLy.Trim();
            phieu.KetQuaXuLy = request.KetQuaXuLy.Trim();

            if (!string.IsNullOrWhiteSpace(request.DonViSuaChua))
                phieu.DonViSuaChua = request.DonViSuaChua.Trim();

            if (!string.IsNullOrWhiteSpace(request.LinhKienThayThe))
                phieu.LinhKienThayThe = request.LinhKienThayThe.Trim();

            if (request.ChiPhi.HasValue)
            {
                if (request.ChiPhi.Value < 0)
                    return BadRequest(new { Success = false, Message = "Chi phí sửa chữa không được âm." });
                phieu.ChiPhi = request.ChiPhi.Value;
            }

            phieu.NguoiNghiemThu = string.IsNullOrWhiteSpace(request.NguoiNghiemThu)
                ? request.NguoiXuLy.Trim()
                : request.NguoiNghiemThu.Trim();

            phieu.NgayNghiemThu = request.NgayNghiemThu ?? DateTime.UtcNow;

            phieu.DanhGiaNghiemThu = string.IsNullOrWhiteSpace(request.DanhGiaNghiemThu)
                ? "Thiết bị đã kiểm tra an toàn điện y tế và hiệu chuẩn thông số đạt chuẩn, đủ điều kiện đưa vào vận hành lâm sàng."
                : request.DanhGiaNghiemThu.Trim();

            if (!string.IsNullOrWhiteSpace(request.BienBanDinhKem))
                phieu.BienBanDinhKem = request.BienBanDinhKem.Trim();

            // Chỉ trả về Sẵn sàng sử dụng nếu không còn phiếu báo hỏng nào khác chưa xử lý và không đang bảo trì
            var hasOtherOpenBreakdown = await _context.PhieuBaoHongs.AsNoTracking()
                .AnyAsync(p => p.Id != id && p.ThietBiId == phieu.ThietBiId && !p.DaXuLy);
            if (hasOtherOpenBreakdown)
            {
                phieu.ThietBi.TrangThai = TrangThaiThietBi.DangSuaChua;
            }
            else
            {
                var hasActiveMaintenance = await _context.LichBaoTris.AsNoTracking()
                    .AnyAsync(b => b.ThietBiId == phieu.ThietBiId && b.TrangThai == TrangThaiBaoTri.DangThucHien);
                phieu.ThietBi.TrangThai = hasActiveMaintenance ? TrangThaiThietBi.DangBaoTri : TrangThaiThietBi.SanSangSuDung;
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Nghiệm thu sửa chữa thành công! Thiết bị \"{phieu.ThietBi.TenThietBi}\" đã hoàn thành nghiệm thu."
            });
        }

        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpDelete("bao-hong/{id}")]
        public async Task<IActionResult> XoaPhieuBaoHong(Guid id)
        {
            var item = await _context.PhieuBaoHongs.Include(p => p.ThietBi).FirstOrDefaultAsync(p => p.Id == id);
            if (item == null) return NotFound(new { Success = false, Message = "Không tìm thấy phiếu báo hỏng." });

            if (!item.DaXuLy && item.ThietBi != null && !item.ThietBi.TrangThai.IsLockedForOperationalWorkflow())
            {
                var hasOtherOpenBreakdown = await _context.PhieuBaoHongs.AsNoTracking()
                    .AnyAsync(p => p.Id != id && p.ThietBiId == item.ThietBiId && !p.DaXuLy);
                if (!hasOtherOpenBreakdown)
                {
                    var hasActiveMaintenance = await _context.LichBaoTris.AsNoTracking()
                        .AnyAsync(b => b.ThietBiId == item.ThietBiId && b.TrangThai == TrangThaiBaoTri.DangThucHien);
                    item.ThietBi.TrangThai = hasActiveMaintenance ? TrangThaiThietBi.DangBaoTri : TrangThaiThietBi.SanSangSuDung;
                }
            }

            _context.PhieuBaoHongs.Remove(item);
            await _context.SaveChangesAsync();
            return Ok(new { Success = true, Message = "Đã xóa phiếu báo hỏng." });
        }

        /// <summary>
        /// Gửi báo cáo tổng hợp các cảnh báo sự cố, bảo trì, kiểm định và hợp đồng qua Email SMTP.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPost("canh-bao/gui-email")]
        public async Task<IActionResult> GuiEmailCanhBao([FromBody] GuiEmailCanhBaoRequestDto? request)
        {
            var result = await _alertEmailService.SendAlertDigestAsync(
                request?.RecipientEmail,
                request?.IncludeBaoHong ?? true,
                request?.IncludeBaoTri ?? true,
                request?.IncludeKiemDinh ?? true,
                request?.IncludeHopDong ?? true);

            if (!result.Sent)
            {
                return BadRequest(new { Success = false, Message = result.Message, Data = result });
            }

            return Ok(new { Success = true, Message = result.Message, Data = result });
        }
    }

    public class GuiEmailCanhBaoRequestDto
    {
        public string? RecipientEmail { get; set; }
        public bool IncludeBaoHong { get; set; } = true;
        public bool IncludeBaoTri { get; set; } = true;
        public bool IncludeKiemDinh { get; set; } = true;
        public bool IncludeHopDong { get; set; } = true;
    }
}
