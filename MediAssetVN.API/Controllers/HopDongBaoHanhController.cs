using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MediAssetVN.API.Controllers
{
    /// <summary>
    /// API Controller quản lý Hợp đồng Bảo hành, Bảo trì và Dịch vụ kỹ thuật thiết bị y tế.
    /// </summary>
    [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
    [ApiController]
    [Route("api/[controller]")]
    public class HopDongBaoHanhController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public HopDongBaoHanhController(ApplicationDbContext context)
        {
            _context = context;
        }

        private static string GetLoaiHopDongText(int loai) => loai switch
        {
            0 => "Bảo hành thiết bị",
            1 => "Bảo trì định kỳ",
            2 => "Hợp đồng dịch vụ",
            3 => "Thuê thiết bị",
            4 => "Hợp đồng sửa chữa",
            _ => "Khác"
        };

        private static (int TrangThai, string TrangThaiText, int SoNgayConLai) CalculateStatus(DateTime ngayKetThuc)
        {
            var now = DateTime.UtcNow.Date;
            var daysRemaining = (int)(ngayKetThuc.Date - now).TotalDays;

            if (daysRemaining < 0)
                return (2, "Đã hết hạn", daysRemaining);
            if (daysRemaining <= 30)
                return (1, "Sắp hết hạn", daysRemaining);
            return (0, "Còn hiệu lực", daysRemaining);
        }

        private static HopDongBaoHanhDto MapToDto(HopDongBaoHanh c)
        {
            var (trangThai, trangThaiText, soNgayConLai) = CalculateStatus(c.NgayKetThuc);
            var thietBis = string.IsNullOrWhiteSpace(c.ThietBiLienQuan)
                ? new List<string>()
                : c.ThietBiLienQuan.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();

            return new HopDongBaoHanhDto
            {
                Id = c.Id,
                SoHopDong = c.SoHopDong,
                TenNhaCungCap = c.TenNhaCungCap,
                SdtNCC = c.SdtNCC,
                EmailNCC = c.EmailNCC,
                LoaiHopDong = c.LoaiHopDong,
                LoaiHopDongText = GetLoaiHopDongText(c.LoaiHopDong),
                MoTa = c.MoTa,
                NgayBatDau = c.NgayBatDau,
                NgayKetThuc = c.NgayKetThuc,
                GiaTriHopDong = c.GiaTriHopDong,
                SoLanBaoTri = c.SoLanBaoTri,
                GhiChu = c.GhiChu,
                ThietBiLienQuan = thietBis,
                TrangThai = trangThai,
                TrangThaiText = trangThaiText,
                SoNgayConLai = soNgayConLai
            };
        }

        /// <summary>
        /// Lấy danh sách hợp đồng bảo hành / dịch vụ có tìm kiếm và bộ lọc.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? search = null,
            [FromQuery] int? loaiHopDong = null,
            [FromQuery] int? trangThai = null)
        {
            var query = _context.HopDongBaoHanhs.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(c =>
                    c.SoHopDong.ToLower().Contains(s) ||
                    c.TenNhaCungCap.ToLower().Contains(s) ||
                    (c.MoTa != null && c.MoTa.ToLower().Contains(s)));
            }

            if (loaiHopDong.HasValue)
            {
                query = query.Where(c => c.LoaiHopDong == loaiHopDong.Value);
            }

            var list = await query.OrderByDescending(c => c.NgayTao).ToListAsync();
            var dtos = list.Select(MapToDto).ToList();

            if (trangThai.HasValue)
            {
                dtos = dtos.Where(d => d.TrangThai == trangThai.Value).ToList();
            }

            return Ok(new
            {
                Success = true,
                Message = "Lấy danh sách hợp đồng thành công",
                Data = dtos
            });
        }

        /// <summary>
        /// Thống kê hợp đồng bảo hành và dịch vụ kỹ thuật.
        /// </summary>
        [HttpGet("thong-ke")]
        public async Task<IActionResult> GetThongKe()
        {
            var list = await _context.HopDongBaoHanhs.AsNoTracking().ToListAsync();
            var dtos = list.Select(MapToDto).ToList();

            var stats = new HopDongThongKeDto
            {
                TongSoHopDong = dtos.Count,
                ConHieuLuc = dtos.Count(d => d.TrangThai == 0),
                SapHetHan = dtos.Count(d => d.TrangThai == 1),
                DaHetHan = dtos.Count(d => d.TrangThai == 2),
                TongGiaTri = dtos.Sum(d => d.GiaTriHopDong)
            };

            return Ok(new
            {
                Success = true,
                Data = stats
            });
        }

        /// <summary>
        /// Lấy chi tiết hợp đồng theo ID.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var item = await _context.HopDongBaoHanhs.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
            if (item == null)
            {
                return NotFound(new { Success = false, Message = "Không tìm thấy hợp đồng." });
            }

            return Ok(new
            {
                Success = true,
                Data = MapToDto(item)
            });
        }

        /// <summary>
        /// Tạo mới hợp đồng bảo hành / bảo trì.
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan,KySuThietBi")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateHopDongBaoHanhDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { Success = false, Errors = ModelState });
            }

            if (request.NgayKetThuc.Date <= request.NgayBatDau.Date)
            {
                return BadRequest(new { Success = false, Message = "Ngày kết thúc hợp đồng phải lớn hơn ngày bắt đầu." });
            }

            var exists = await _context.HopDongBaoHanhs.AnyAsync(c => c.SoHopDong.ToLower() == request.SoHopDong.Trim().ToLower());
            if (exists)
            {
                return BadRequest(new { Success = false, Message = $"Số hợp đồng '{request.SoHopDong}' đã tồn tại trong hệ thống." });
            }

            var item = new HopDongBaoHanh
            {
                Id = Guid.NewGuid(),
                SoHopDong = request.SoHopDong.Trim(),
                TenNhaCungCap = request.TenNhaCungCap.Trim(),
                SdtNCC = request.SdtNCC?.Trim(),
                EmailNCC = request.EmailNCC?.Trim(),
                LoaiHopDong = request.LoaiHopDong,
                MoTa = request.MoTa?.Trim(),
                NgayBatDau = request.NgayBatDau,
                NgayKetThuc = request.NgayKetThuc,
                GiaTriHopDong = request.GiaTriHopDong,
                SoLanBaoTri = request.SoLanBaoTri,
                GhiChu = request.GhiChu?.Trim(),
                ThietBiLienQuan = request.ThietBiLienQuan != null && request.ThietBiLienQuan.Any()
                    ? string.Join(", ", request.ThietBiLienQuan)
                    : null,
                NgayTao = DateTime.UtcNow
            };

            _context.HopDongBaoHanhs.Add(item);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Tạo hợp đồng thành công.",
                Data = MapToDto(item)
            });
        }

        /// <summary>
        /// Cập nhật hợp đồng bảo hành / bảo trì.
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan,KySuThietBi")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, [FromBody] UpdateHopDongBaoHanhDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { Success = false, Errors = ModelState });
            }

            if (request.NgayKetThuc.Date <= request.NgayBatDau.Date)
            {
                return BadRequest(new { Success = false, Message = "Ngày kết thúc hợp đồng phải lớn hơn ngày bắt đầu." });
            }

            var item = await _context.HopDongBaoHanhs.FindAsync(id);
            if (item == null)
            {
                return NotFound(new { Success = false, Message = "Không tìm thấy hợp đồng." });
            }

            var exists = await _context.HopDongBaoHanhs.AnyAsync(c => c.Id != id && c.SoHopDong.ToLower() == request.SoHopDong.Trim().ToLower());
            if (exists)
            {
                return BadRequest(new { Success = false, Message = $"Số hợp đồng '{request.SoHopDong}' đã trùng với hợp đồng khác." });
            }

            item.SoHopDong = request.SoHopDong.Trim();
            item.TenNhaCungCap = request.TenNhaCungCap.Trim();
            item.SdtNCC = request.SdtNCC?.Trim();
            item.EmailNCC = request.EmailNCC?.Trim();
            item.LoaiHopDong = request.LoaiHopDong;
            item.MoTa = request.MoTa?.Trim();
            item.NgayBatDau = request.NgayBatDau;
            item.NgayKetThuc = request.NgayKetThuc;
            item.GiaTriHopDong = request.GiaTriHopDong;
            item.SoLanBaoTri = request.SoLanBaoTri;
            item.GhiChu = request.GhiChu?.Trim();
            item.ThietBiLienQuan = request.ThietBiLienQuan != null && request.ThietBiLienQuan.Any()
                ? string.Join(", ", request.ThietBiLienQuan)
                : null;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Cập nhật hợp đồng thành công.",
                Data = MapToDto(item)
            });
        }

        /// <summary>
        /// Xóa hợp đồng.
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var item = await _context.HopDongBaoHanhs.FindAsync(id);
            if (item == null)
            {
                return NotFound(new { Success = false, Message = "Không tìm thấy hợp đồng." });
            }

            _context.HopDongBaoHanhs.Remove(item);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Đã xóa hợp đồng thành công."
            });
        }
    }
}
