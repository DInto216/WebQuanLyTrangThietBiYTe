using System;
using System.Linq;
using System.Threading.Tasks;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Extensions;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MediAssetVN.API.Controllers
{
    /// <summary>
    /// Controller quản lý thông tin khấu hao tài sản thiết bị y tế.
    /// Quyền hạn: Kế toán tài sản và Ban giám hiệu / Quản trị viên.
    /// </summary>
    [Authorize(Roles = "Admin,KeToanTaiSan")]
    [ApiController]
    [Route("api/[controller]")]
    public class ThongTinKhauHaoController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IKhauHaoService _khauHaoService;

        public ThongTinKhauHaoController(ApplicationDbContext context, IKhauHaoService khauHaoService)
        {
            _context = context;
            _khauHaoService = khauHaoService;
        }

        /// <summary>
        /// Lấy danh sách thông tin khấu hao tất cả thiết bị (có hỗ trợ lọc và phân trang).
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? search = null,
            [FromQuery] TrangThaiKhauHao? trangThai = null,
            [FromQuery] Guid? khoaPhongId = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var query = _context.ThongTinKhauHaos
                .Include(k => k.ThietBi)
                    .ThenInclude(t => t.KhoaPhong)
                .AsNoTracking();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(k =>
                    k.ThietBi.TenThietBi.ToLower().Contains(s) ||
                    k.ThietBi.MaDinhDanh.ToLower().Contains(s));
            }

            if (trangThai.HasValue)
                query = query.Where(k => k.TrangThai == trangThai.Value);

            if (khoaPhongId.HasValue)
                query = query.Where(k => k.ThietBi.KhoaPhongId == khoaPhongId.Value);

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(k => k.ThoiDiemBatDau)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var now = DateTime.UtcNow;
            var dtos = items.Select(k => MapToDto(k, now)).ToList();

            return Ok(new
            {
                Success = true,
                Data = dtos,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            });
        }

        /// <summary>
        /// Lấy thống kê tổng quan khấu hao tài sản.
        /// </summary>
        [HttpGet("thong-ke")]
        public async Task<IActionResult> GetThongKe()
        {
            var agg = await _context.ThongTinKhauHaos
                .AsNoTracking()
                .GroupBy(_ => 1)
                .Select(g => new KhauHaoThongKeDto
                {
                    TongTaiSan = g.Count(),
                    DangKhauHao = g.Count(k => k.TrangThai == TrangThaiKhauHao.DangKhauHao),
                    DaHetKhauHao = g.Count(k => k.TrangThai == TrangThaiKhauHao.DaHetKhauHao),
                    TongNguyenGia = g.Sum(k => k.NguyenGia),
                    TongGiaTriConLai = g.Sum(k => k.GiaTriConLai),
                    TongDaKhauHao = g.Sum(k => k.GiaTriDaKhauHaoLuyKe)
                })
                .FirstOrDefaultAsync();

            return Ok(new { Success = true, Data = agg ?? new KhauHaoThongKeDto() });
        }

        /// <summary>
        /// Lấy chi tiết thông tin khấu hao của một thiết bị.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var entity = await _context.ThongTinKhauHaos
                .Include(k => k.ThietBi).ThenInclude(t => t.KhoaPhong)
                .Include(k => k.ChiTietKyKhauHaos)
                .AsNoTracking()
                .FirstOrDefaultAsync(k => k.Id == id);

            if (entity == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy thông tin khấu hao." });

            var dto = MapToDto(entity, DateTime.UtcNow);
            var chiTiet = entity.ChiTietKyKhauHaos
                .OrderBy(c => c.KyKhauHao)
                .Select(c => new ChiTietKyKhauHaoDto
                {
                    Id = c.Id,
                    KyKhauHao = c.KyKhauHao,
                    SoTienKhauHao = c.SoTienKhauHao,
                    NgayThucHien = c.NgayThucHien
                }).ToList();

            return Ok(new { Success = true, Data = new { ThongTin = dto, ChiTiet = chiTiet } });
        }

        /// <summary>
        /// Tạo mới thông tin khấu hao cho thiết bị.
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateThongTinKhauHaoDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var thietBi = await _context.ThietBis.FindAsync(dto.ThietBiId);
            if (thietBi == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = "Thiết bị đang thuộc diện thu hồi hoặc thanh lý, không thể lập hồ sơ khấu hao mới." });

            if (dto.NguyenGia <= 0)
                return BadRequest(new { Success = false, Message = "Nguyên giá thiết bị phải lớn hơn 0." });

            var existing = await _context.ThongTinKhauHaos.FirstOrDefaultAsync(k => k.ThietBiId == dto.ThietBiId);
            if (existing != null)
                return BadRequest(new { Success = false, Message = "Thiết bị này đã có thông tin khấu hao." });

            var entity = new ThongTinKhauHao
            {
                ThietBiId = dto.ThietBiId,
                NguyenGia = dto.NguyenGia,
                ThoiGianKhauHaoThang = dto.ThoiGianKhauHaoThang,
                ThoiDiemBatDau = dto.ThoiDiemBatDau,
                GiaTriConLai = dto.NguyenGia,
                GiaTriDaKhauHaoLuyKe = 0,
                TrangThai = TrangThaiKhauHao.DangKhauHao
            };

            _context.ThongTinKhauHaos.Add(entity);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = entity.Id },
                new { Success = true, Message = "Tạo thông tin khấu hao thành công.", Data = entity.Id });
        }

        /// <summary>
        /// Ghi nhận trích khấu hao 1 kỳ (MM/yyyy), chống trùng kỳ và không vượt quá giá trị còn lại.
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpPost("{id}/trich-khau-hao")]
        public async Task<IActionResult> TrichKhauHaoKy(Guid id, [FromQuery] string? kyKhauHao = null)
        {
            var entity = await _context.ThongTinKhauHaos
                .Include(k => k.ThietBi)
                .FirstOrDefaultAsync(k => k.Id == id);
            if (entity == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy thông tin khấu hao." });

            if (entity.TrangThai == TrangThaiKhauHao.DaHetKhauHao || entity.GiaTriConLai <= 0)
                return BadRequest(new { Success = false, Message = "Tài sản đã khấu hao hết giá trị." });

            if (entity.ThietBi != null && entity.ThietBi.TrangThai == TrangThaiThietBi.DaThanhLy)
                return BadRequest(new { Success = false, Message = "Thiết bị đã thanh lý xóa sổ, không thể tiếp tục trích khấu hao." });

            var ky = string.IsNullOrWhiteSpace(kyKhauHao) ? DateTime.UtcNow.ToString("MM/yyyy") : kyKhauHao.Trim();
            var alreadyPosted = await _context.ChiTietKyKhauHaos
                .AnyAsync(c => c.ThongTinKhauHaoId == id && c.KyKhauHao == ky);
            if (alreadyPosted)
                return BadRequest(new { Success = false, Message = $"Kỳ khấu hao [{ky}] đã được trích trước đó." });

            var soTienKy = _khauHaoService.TinhKhauHaoThang(entity.NguyenGia, entity.ThoiGianKhauHaoThang);
            if (soTienKy > entity.GiaTriConLai)
            {
                soTienKy = entity.GiaTriConLai;
            }

            entity.GiaTriDaKhauHaoLuyKe += soTienKy;
            entity.GiaTriConLai = Math.Max(0, entity.NguyenGia - entity.GiaTriDaKhauHaoLuyKe);
            if (entity.GiaTriConLai <= 0)
            {
                entity.TrangThai = TrangThaiKhauHao.DaHetKhauHao;
            }

            var detail = new ChiTietKyKhauHao
            {
                Id = Guid.NewGuid(),
                ThongTinKhauHaoId = entity.Id,
                KyKhauHao = ky,
                SoTienKhauHao = soTienKy,
                NgayThucHien = DateTime.UtcNow
            };

            _context.ChiTietKyKhauHaos.Add(detail);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã trích khấu hao kỳ {ky} số tiền {soTienKy:N0} VNĐ.",
                Data = detail
            });
        }

        /// <summary>
        /// Trích khấu hao hàng loạt cho tất cả tài sản đang khấu hao trong kỳ (mặc định tháng hiện tại MM/yyyy).
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpPost("trich-khau-hao-hang-loat")]
        public async Task<IActionResult> TrichKhauHaoHangLoat([FromQuery] string? kyKhauHao = null)
        {
            var ky = string.IsNullOrWhiteSpace(kyKhauHao) ? DateTime.UtcNow.ToString("MM/yyyy") : kyKhauHao.Trim();

            var activeList = await _context.ThongTinKhauHaos
                .Include(k => k.ThietBi)
                .Where(k => k.TrangThai == TrangThaiKhauHao.DangKhauHao && k.GiaTriConLai > 0)
                .ToListAsync();

            var postedIds = (await _context.ChiTietKyKhauHaos
                .Where(c => c.KyKhauHao == ky)
                .Select(c => c.ThongTinKhauHaoId)
                .ToListAsync()).ToHashSet();

            int count = 0;
            decimal totalAmount = 0;

            foreach (var entity in activeList)
            {
                if (postedIds.Contains(entity.Id)) continue;
                if (entity.ThietBi != null && entity.ThietBi.TrangThai == TrangThaiThietBi.DaThanhLy) continue;
                if (entity.ThoiGianKhauHaoThang <= 0 || entity.NguyenGia <= 0) continue;

                var soTienKy = _khauHaoService.TinhKhauHaoThang(entity.NguyenGia, entity.ThoiGianKhauHaoThang);
                if (soTienKy > entity.GiaTriConLai)
                    soTienKy = entity.GiaTriConLai;

                if (soTienKy <= 0) continue;

                entity.GiaTriDaKhauHaoLuyKe += soTienKy;
                entity.GiaTriConLai = Math.Max(0, entity.NguyenGia - entity.GiaTriDaKhauHaoLuyKe);
                if (entity.GiaTriConLai <= 0)
                    entity.TrangThai = TrangThaiKhauHao.DaHetKhauHao;

                _context.ChiTietKyKhauHaos.Add(new ChiTietKyKhauHao
                {
                    Id = Guid.NewGuid(),
                    ThongTinKhauHaoId = entity.Id,
                    KyKhauHao = ky,
                    SoTienKhauHao = soTienKy,
                    NgayThucHien = DateTime.UtcNow
                });

                count++;
                totalAmount += soTienKy;
            }

            if (count == 0)
            {
                return Ok(new
                {
                    Success = true,
                    Message = $"Tất cả tài sản đang khấu hao đều đã được trích cho kỳ {ky}.",
                    Count = 0
                });
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã trích khấu hao kỳ {ky} cho {count} tài sản (Tổng: {totalAmount:N0} VNĐ).",
                Count = count,
                TotalAmount = totalAmount
            });
        }

        private static ThongTinKhauHaoDto MapToDto(ThongTinKhauHao k, DateTime now)
        {
            var soThangDa = (int)Math.Floor((now - k.ThoiDiemBatDau).TotalDays / 30.44);
            soThangDa = Math.Min(soThangDa, k.ThoiGianKhauHaoThang);
            soThangDa = Math.Max(soThangDa, 0);
            var soThangCon = Math.Max(k.ThoiGianKhauHaoThang - soThangDa, 0);
            var khauHaoThang = k.ThoiGianKhauHaoThang > 0
                ? Math.Round(k.NguyenGia / k.ThoiGianKhauHaoThang, 2, MidpointRounding.AwayFromZero)
                : 0;
            var tiLe = k.ThoiGianKhauHaoThang > 0
                ? Math.Min(100, (int)Math.Round(100.0 / k.ThoiGianKhauHaoThang * 12))
                : 0;

            return new ThongTinKhauHaoDto
            {
                Id = k.Id,
                ThietBiId = k.ThietBiId,
                MaDinhDanh = k.ThietBi?.MaDinhDanh ?? "",
                TenThietBi = k.ThietBi?.TenThietBi ?? "",
                TenKhoa = k.ThietBi?.KhoaPhong?.TenKhoa ?? "",
                NguyenGia = k.NguyenGia,
                ThoiGianKhauHaoThang = k.ThoiGianKhauHaoThang,
                ThoiDiemBatDau = k.ThoiDiemBatDau,
                GiaTriDaKhauHaoLuyKe = k.GiaTriDaKhauHaoLuyKe,
                GiaTriConLai = k.GiaTriConLai,
                KhauHaoHangThang = khauHaoThang,
                TiLeKhauHaoPercent = tiLe,
                TrangThai = k.TrangThai,
                TrangThaiText = k.TrangThai == TrangThaiKhauHao.DangKhauHao ? "Đang khấu hao" : "Đã hết khấu hao",
                SoThangDaKhauHao = soThangDa,
                SoThangConLai = soThangCon
            };
        }
    }
}
