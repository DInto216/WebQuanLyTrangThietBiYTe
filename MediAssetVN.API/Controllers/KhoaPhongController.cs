using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Models;

namespace MediAssetVN.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class KhoaPhongController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public KhoaPhongController(ApplicationDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Lấy danh sách toàn bộ Khoa / Phòng trong bệnh viện kèm số lượng thiết bị và nhân viên.
        /// Có hỗ trợ tìm kiếm theo từ khóa.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetDanhSachKhoaPhong([FromQuery] string? search = null)
        {
            var query = _context.KhoaPhongs.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(k =>
                    k.TenKhoa.ToLower().Contains(s) ||
                    (k.MaKhoa != null && k.MaKhoa.ToLower().Contains(s)) ||
                    (k.TruongKhoa != null && k.TruongKhoa.ToLower().Contains(s)) ||
                    (k.ViTri != null && k.ViTri.ToLower().Contains(s)) ||
                    (k.SoDienThoai != null && k.SoDienThoai.ToLower().Contains(s)));
            }

            var list = await query
                .OrderBy(k => k.TenKhoa)
                .Select(k => new KhoaPhongDto
                {
                    Id = k.Id,
                    MaKhoa = k.MaKhoa,
                    TenKhoa = k.TenKhoa,
                    TruongKhoa = k.TruongKhoa,
                    ViTri = k.ViTri,
                    SoDienThoai = k.SoDienThoai,
                    GhiChu = k.GhiChu,
                    SoLuongThietBi = k.ThietBis.Count,
                    SoLuongNhanVien = k.ApplicationUsers.Count
                })
                .ToListAsync();

            return Ok(new
            {
                Success = true,
                Message = "Lấy danh sách khoa phòng thành công",
                Data = list,
                TotalCount = list.Count
            });
        }

        /// <summary>
        /// Lấy thông tin chi tiết một Khoa / Phòng theo ID.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var dto = await _context.KhoaPhongs
                .AsNoTracking()
                .Where(x => x.Id == id)
                .Select(k => new KhoaPhongDto
                {
                    Id = k.Id,
                    MaKhoa = k.MaKhoa,
                    TenKhoa = k.TenKhoa,
                    TruongKhoa = k.TruongKhoa,
                    ViTri = k.ViTri,
                    SoDienThoai = k.SoDienThoai,
                    GhiChu = k.GhiChu,
                    SoLuongThietBi = k.ThietBis.Count,
                    SoLuongNhanVien = k.ApplicationUsers.Count
                })
                .FirstOrDefaultAsync();

            if (dto == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy khoa/phòng." });

            return Ok(new { Success = true, Data = dto });
        }

        /// <summary>
        /// Thêm mới một Khoa / Phòng trong bệnh viện.
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateKhoaPhongDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var tenKhoa = dto.TenKhoa.Trim();
            var checkExist = await _context.KhoaPhongs.AnyAsync(k => k.TenKhoa.ToLower() == tenKhoa.ToLower());
            if (checkExist)
                return BadRequest(new { Success = false, Message = $"Khoa/Phòng [{tenKhoa}] đã tồn tại trong hệ thống." });

            // Sinh mã khoa tự động không trùng lặp nếu người dùng để trống
            var maKhoa = dto.MaKhoa?.Trim();
            if (string.IsNullOrWhiteSpace(maKhoa))
            {
                var seq = await _context.KhoaPhongs.CountAsync() + 1;
                do
                {
                    maKhoa = $"KP-{seq:D2}";
                    seq++;
                } while (await _context.KhoaPhongs.AnyAsync(k => k.MaKhoa != null && k.MaKhoa.ToLower() == maKhoa.ToLower()));
            }
            else
            {
                var duplicateCode = await _context.KhoaPhongs.AnyAsync(k => k.MaKhoa != null && k.MaKhoa.ToLower() == maKhoa.ToLower());
                if (duplicateCode)
                    return BadRequest(new { Success = false, Message = $"Mã Khoa/Phòng [{maKhoa}] đã tồn tại trong hệ thống." });
            }

            var khoaPhong = new KhoaPhong
            {
                Id = Guid.NewGuid(),
                MaKhoa = maKhoa,
                TenKhoa = tenKhoa,
                TruongKhoa = dto.TruongKhoa?.Trim(),
                ViTri = dto.ViTri?.Trim(),
                SoDienThoai = dto.SoDienThoai?.Trim() ?? "024-3825-1100",
                GhiChu = dto.GhiChu?.Trim()
            };

            _context.KhoaPhongs.Add(khoaPhong);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Thêm mới Khoa/Phòng [{khoaPhong.TenKhoa}] thành công!",
                Data = new KhoaPhongDto
                {
                    Id = khoaPhong.Id,
                    MaKhoa = khoaPhong.MaKhoa,
                    TenKhoa = khoaPhong.TenKhoa,
                    TruongKhoa = khoaPhong.TruongKhoa,
                    ViTri = khoaPhong.ViTri,
                    SoDienThoai = khoaPhong.SoDienThoai,
                    GhiChu = khoaPhong.GhiChu,
                    SoLuongThietBi = 0,
                    SoLuongNhanVien = 0
                }
            });
        }

        /// <summary>
        /// Chỉnh sửa / Cập nhật thông tin Khoa / Phòng.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, [FromBody] UpdateKhoaPhongDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var khoaPhong = await _context.KhoaPhongs.FindAsync(id);
            if (khoaPhong == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy khoa/phòng cần cập nhật." });

            var tenKhoaMoi = dto.TenKhoa.Trim();
            var checkExist = await _context.KhoaPhongs.AnyAsync(k => k.Id != id && k.TenKhoa.ToLower() == tenKhoaMoi.ToLower());
            if (checkExist)
                return BadRequest(new { Success = false, Message = $"Tên Khoa/Phòng [{tenKhoaMoi}] đã được sử dụng bởi khoa/phòng khác." });

            var maKhoaMoi = string.IsNullOrWhiteSpace(dto.MaKhoa) ? khoaPhong.MaKhoa : dto.MaKhoa.Trim();
            if (!string.IsNullOrWhiteSpace(maKhoaMoi))
            {
                var duplicateCode = await _context.KhoaPhongs.AnyAsync(k => k.Id != id && k.MaKhoa != null && k.MaKhoa.ToLower() == maKhoaMoi.ToLower());
                if (duplicateCode)
                    return BadRequest(new { Success = false, Message = $"Mã Khoa/Phòng [{maKhoaMoi}] đã được sử dụng bởi khoa/phòng khác." });
            }

            khoaPhong.TenKhoa = tenKhoaMoi;
            khoaPhong.MaKhoa = maKhoaMoi;
            khoaPhong.TruongKhoa = dto.TruongKhoa?.Trim();
            khoaPhong.ViTri = dto.ViTri?.Trim();
            khoaPhong.SoDienThoai = dto.SoDienThoai?.Trim();
            khoaPhong.GhiChu = dto.GhiChu?.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Cập nhật thông tin Khoa/Phòng [{khoaPhong.TenKhoa}] thành công!"
            });
        }

        /// <summary>
        /// Xóa Khoa / Phòng. Bắt buộc kiểm tra an toàn: Không được xóa khoa có thiết bị hoặc nhân viên trực thuộc.
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var khoaPhong = await _context.KhoaPhongs
                .Include(k => k.ThietBis)
                .Include(k => k.ApplicationUsers)
                .FirstOrDefaultAsync(k => k.Id == id);

            if (khoaPhong == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy khoa/phòng cần xóa." });

            // Bảo vệ Kho tổng vật tư y tế
            if (khoaPhong.TenKhoa.Contains("Kho tổng", StringComparison.OrdinalIgnoreCase) ||
                khoaPhong.TenKhoa.Contains("Phòng Vật tư", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Đây là Kho tổng / Phòng Vật tư TBYT mặc định của viện, không được phép xóa!"
                });
            }

            // Kiểm tra ràng buộc thiết bị
            if (khoaPhong.ThietBis.Any())
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = $"Không thể xóa [{khoaPhong.TenKhoa}] vì đang quản lý {khoaPhong.ThietBis.Count} thiết bị y tế. Vui lòng điều chuyển thiết bị sang khoa khác trước khi xóa!"
                });
            }

            // Kiểm tra ràng buộc nhân viên
            if (khoaPhong.ApplicationUsers.Any())
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = $"Không thể xóa [{khoaPhong.TenKhoa}] vì đang có {khoaPhong.ApplicationUsers.Count} cán bộ nhân viên trực thuộc. Vui lòng chuyển công tác nhân viên trước khi xóa!"
                });
            }

            // Kiểm tra lịch sử chứng từ liên kết (DeleteBehavior.Restrict)
            var hasHistory = await _context.PhieuBanGiaos.AnyAsync(p => p.KhoaPhongNhanId == id)
                || await _context.LichSuDieuChuyens.AnyAsync(l => l.KhoaPhongCuId == id || l.KhoaPhongMoiId == id)
                || await _context.PhieuNhapKhos.AnyAsync(p => p.KhoaPhongId == id);
            if (hasHistory)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = $"Không thể xóa [{khoaPhong.TenKhoa}] vì còn lưu lịch sử phiếu nhập kho, bàn giao hoặc điều chuyển liên quan."
                });
            }

            _context.KhoaPhongs.Remove(khoaPhong);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã xóa Khoa/Phòng [{khoaPhong.TenKhoa}] thành công!"
            });
        }
    }
}
