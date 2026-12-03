using System;
using System.Linq;
using System.Threading.Tasks;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Enums;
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

            if (thietBi.TrangThai == TrangThaiThietBi.DaThanhLy)
                return BadRequest(new { Success = false, Message = "Thiết bị đã hoàn tất thanh lý và xóa sổ kế toán, không thể lập hồ sơ khấu hao mới." });

            var existing = await _context.ThongTinKhauHaos.FirstOrDefaultAsync(k => k.ThietBiId == dto.ThietBiId);
            if (existing != null)
                return BadRequest(new { Success = false, Message = "Thiết bị này đã có thông tin khấu hao." });

            decimal khauHaoThang = _khauHaoService.TinhKhauHaoThang(dto.NguyenGia, dto.ThoiGianKhauHaoThang);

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

        private static ThongTinKhauHaoDto MapToDto(ThongTinKhauHao k, DateTime now)
        {
            var soThangDa = (int)Math.Floor((now - k.ThoiDiemBatDau).TotalDays / 30.44);
            soThangDa = Math.Min(soThangDa, k.ThoiGianKhauHaoThang);
            soThangDa = Math.Max(soThangDa, 0);
            var soThangCon = Math.Max(k.ThoiGianKhauHaoThang - soThangDa, 0);
            var khauHaoThang = k.ThoiGianKhauHaoThang > 0 ? k.NguyenGia / k.ThoiGianKhauHaoThang : 0;
            var tiLe = k.ThoiGianKhauHaoThang > 0 ? (int)Math.Round(100.0 / k.ThoiGianKhauHaoThang * 12) : 0;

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
