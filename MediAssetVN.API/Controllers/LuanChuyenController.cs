using System;
using System.Linq;
using System.Threading.Tasks;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Extensions;
using MediAssetVN.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MediAssetVN.API.Controllers
{
    /// <summary>
    /// Controller quản lý luân chuyển (điều chuyển và bàn giao) thiết bị y tế giữa các khoa phòng.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class LuanChuyenController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public LuanChuyenController(ApplicationDbContext context)
        {
            _context = context;
        }

        // ==================== ĐIỀU CHUYỂN ====================

        /// <summary>
        /// Lấy lịch sử điều chuyển toàn bộ thiết bị (có lọc, phân trang và kiểm soát IDOR).
        /// </summary>
        [HttpGet("dieu-chuyen")]
        public async Task<IActionResult> GetDieuChuyen(
            [FromQuery] string? search = null,
            [FromQuery] Guid? thietBiId = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var query = _context.LichSuDieuChuyens
                .Include(l => l.ThietBi)
                .Include(l => l.KhoaPhongCu)
                .Include(l => l.KhoaPhongMoi)
                .AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue)
                {
                    return StatusCode(403, new { Success = false, Message = "Tài khoản chưa được gắn Khoa/Phòng quản lý." });
                }
                query = query.Where(l =>
                    l.KhoaPhongCuId == userKhoaId.Value ||
                    l.KhoaPhongMoiId == userKhoaId.Value ||
                    l.ThietBi.KhoaPhongId == userKhoaId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(l =>
                    l.ThietBi.TenThietBi.ToLower().Contains(s) ||
                    l.ThietBi.MaDinhDanh.ToLower().Contains(s) ||
                    (l.NguoiPheDuyet != null && l.NguoiPheDuyet.ToLower().Contains(s)));
            }

            if (thietBiId.HasValue)
                query = query.Where(l => l.ThietBiId == thietBiId.Value);

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(l => l.NgayChuyen)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var dtos = items.Select(l => new LichSuDieuChuyenDto
            {
                Id = l.Id,
                ThietBiId = l.ThietBiId,
                MaDinhDanh = l.ThietBi.MaDinhDanh,
                TenThietBi = l.ThietBi.TenThietBi,
                KhoaPhongCuId = l.KhoaPhongCuId,
                TenKhoaCu = l.KhoaPhongCu?.TenKhoa,
                KhoaPhongMoiId = l.KhoaPhongMoiId,
                TenKhoaMoi = l.KhoaPhongMoi.TenKhoa,
                NguoiPheDuyet = l.NguoiPheDuyet,
                NgayChuyen = l.NgayChuyen,
                TinhTrangKhiChuyen = l.TinhTrangKhiChuyen,
                BienBanDinhKem = l.BienBanDinhKem
            }).ToList();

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
        /// Tạo lệnh điều chuyển thiết bị sang khoa phòng mới.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("dieu-chuyen")]
        public async Task<IActionResult> CreateDieuChuyen([FromBody] CreateDieuChuyenDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var thietBi = await _context.ThietBis.FindAsync(dto.ThietBiId);
            if (thietBi == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang trong diện thu hồi / thanh lý, bị KHÓA hoàn toàn và không được phép điều chuyển hoặc phân công sử dụng!" });

            if (thietBi.TrangThai == TrangThaiThietBi.DangBaoTri || thietBi.TrangThai == TrangThaiThietBi.DangSuaChua)
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang trong quá trình bảo trì hoặc sửa chữa, không thể điều chuyển giữa các khoa." });

            var khoaMoi = await _context.KhoaPhongs.FindAsync(dto.KhoaPhongMoiId);
            if (khoaMoi == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy khoa/phòng đích." });

            if (thietBi.KhoaPhongId == dto.KhoaPhongMoiId)
                return BadRequest(new { Success = false, Message = "Thiết bị đang ở khoa/phòng này, không thể điều chuyển đến cùng vị trí." });

            // Lấy thông tin khoa cũ để ghi nhận
            var khoaCuId = thietBi.KhoaPhongId;
            KhoaPhong? khoaCu = khoaCuId != Guid.Empty
                ? await _context.KhoaPhongs.FindAsync(khoaCuId)
                : null;

            var lichSu = new LichSuDieuChuyen
            {
                Id = Guid.NewGuid(),
                ThietBiId = dto.ThietBiId,
                KhoaPhongCuId = khoaCuId,
                KhoaPhongMoiId = dto.KhoaPhongMoiId,
                NguoiPheDuyet = dto.NguoiPheDuyet,
                NgayChuyen = dto.NgayChuyen,
                TinhTrangKhiChuyen = dto.TinhTrangKhiChuyen,
                BienBanDinhKem = dto.BienBanDinhKem?.Trim()
            };

            // Cập nhật đơn vị quản lý và nơi sử dụng thiết bị
            thietBi.KhoaPhongId = dto.KhoaPhongMoiId;

            _context.LichSuDieuChuyens.Add(lichSu);
            await _context.SaveChangesAsync();

            var resultDto = new LichSuDieuChuyenDto
            {
                Id = lichSu.Id,
                ThietBiId = thietBi.Id,
                MaDinhDanh = thietBi.MaDinhDanh,
                TenThietBi = thietBi.TenThietBi,
                KhoaPhongCuId = khoaCuId,
                TenKhoaCu = khoaCu?.TenKhoa,
                KhoaPhongMoiId = dto.KhoaPhongMoiId,
                TenKhoaMoi = khoaMoi.TenKhoa,
                NguoiPheDuyet = dto.NguoiPheDuyet,
                NgayChuyen = dto.NgayChuyen,
                TinhTrangKhiChuyen = dto.TinhTrangKhiChuyen,
                BienBanDinhKem = lichSu.BienBanDinhKem
            };

            return Ok(new
            {
                Success = true,
                Message = $"Đã điều chuyển thiết bị [{thietBi.MaDinhDanh}] sang {khoaMoi.TenKhoa}. Đã cập nhật đơn vị quản lý và nơi sử dụng.",
                Data = resultDto
            });
        }

        /// <summary>
        /// Xóa bản ghi lịch sử điều chuyển.
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("dieu-chuyen/{id}")]
        public async Task<IActionResult> DeleteDieuChuyen(Guid id)
        {
            var entity = await _context.LichSuDieuChuyens.FindAsync(id);
            if (entity == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy bản ghi." });

            _context.LichSuDieuChuyens.Remove(entity);
            await _context.SaveChangesAsync();

            return Ok(new { Success = true, Message = "Đã xóa bản ghi điều chuyển." });
        }

        // ==================== BÀN GIAO ====================

        /// <summary>
        /// Lấy danh sách phiếu bàn giao thiết bị (có lọc, phân trang và kiểm soát IDOR).
        /// </summary>
        [HttpGet("ban-giao")]
        public async Task<IActionResult> GetBanGiao(
            [FromQuery] string? search = null,
            [FromQuery] Guid? thietBiId = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var query = _context.PhieuBanGiaos
                .Include(p => p.ThietBi)
                    .ThenInclude(t => t.KhoaPhong)
                .Include(p => p.KhoaPhongNhan)
                .AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue)
                {
                    return StatusCode(403, new { Success = false, Message = "Tài khoản chưa được gắn Khoa/Phòng quản lý." });
                }
                query = query.Where(p =>
                    p.ThietBi.KhoaPhongId == userKhoaId.Value ||
                    p.KhoaPhongNhanId == userKhoaId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(p =>
                    p.ThietBi.TenThietBi.ToLower().Contains(s) ||
                    p.ThietBi.MaDinhDanh.ToLower().Contains(s) ||
                    p.NguoiBanGiao.ToLower().Contains(s) ||
                    p.NguoiNhan.ToLower().Contains(s) ||
                    (p.ViTriBanGiao != null && p.ViTriBanGiao.ToLower().Contains(s)));
            }

            if (thietBiId.HasValue)
                query = query.Where(p => p.ThietBiId == thietBiId.Value);

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(p => p.NgayBanGiao)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var dtos = items.Select(p => new PhieuBanGiaoDto
            {
                Id = p.Id,
                ThietBiId = p.ThietBiId,
                MaDinhDanh = p.ThietBi.MaDinhDanh,
                TenThietBi = p.ThietBi.TenThietBi,
                Model = p.ThietBi.Model,
                SoSerial = p.ThietBi.SoSerial,
                HangSanXuat = p.ThietBi.HangSanXuat,
                NguoiBanGiao = p.NguoiBanGiao,
                NguoiNhan = p.NguoiNhan,
                ViTriBanGiao = p.ViTriBanGiao,
                KhoaPhongNhanId = p.KhoaPhongNhanId,
                TenKhoaPhongNhan = p.KhoaPhongNhan != null ? p.KhoaPhongNhan.TenKhoa : (p.ThietBi.KhoaPhong != null ? p.ThietBi.KhoaPhong.TenKhoa : null),
                NgayBanGiao = p.NgayBanGiao,
                TinhTrangBanGiao = p.TinhTrangBanGiao,
                BienBanDinhKem = p.BienBanDinhKem
            }).ToList();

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
        /// Lập phiếu Bàn giao và đưa vào sử dụng thiết bị y tế tại khoa/phòng.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost("ban-giao")]
        public async Task<IActionResult> CreateBanGiao([FromBody] CreatePhieuBanGiaoDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var thietBi = await _context.ThietBis
                .Include(t => t.KhoaPhong)
                .FirstOrDefaultAsync(t => t.Id == dto.ThietBiId);

            if (thietBi == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang trong diện thu hồi / thanh lý, bị KHÓA hoàn toàn và không được phép bàn giao đưa vào sử dụng!" });

            if (thietBi.TrangThai == TrangThaiThietBi.DangBaoTri || thietBi.TrangThai == TrangThaiThietBi.DangSuaChua)
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] đang bảo trì hoặc đang sửa chữa, không thể bàn giao đưa vào sử dụng lâm sàng." });

            var hasOpenBreakdown = await _context.PhieuBaoHongs.AnyAsync(p => p.ThietBiId == dto.ThietBiId && !p.DaXuLy);
            if (hasOpenBreakdown)
                return BadRequest(new { Success = false, Message = $"Thiết bị [{thietBi.MaDinhDanh}] vẫn còn phiếu báo hỏng chưa nghiệm thu an toàn." });

            if (dto.KhoaPhongNhanId.HasValue && dto.KhoaPhongNhanId.Value != Guid.Empty)
            {
                var khoaNhanExists = await _context.KhoaPhongs.AnyAsync(k => k.Id == dto.KhoaPhongNhanId.Value);
                if (!khoaNhanExists)
                    return BadRequest(new { Success = false, Message = "Khoa/Phòng tiếp nhận không tồn tại trong hệ thống." });
            }

            var phieu = new PhieuBanGiao
            {
                Id = Guid.NewGuid(),
                ThietBiId = dto.ThietBiId,
                NguoiBanGiao = dto.NguoiBanGiao.Trim(),
                NguoiNhan = dto.NguoiNhan.Trim(),
                KhoaPhongNhanId = dto.KhoaPhongNhanId,
                ViTriBanGiao = dto.ViTriBanGiao?.Trim(),
                NgayBanGiao = dto.NgayBanGiao,
                TinhTrangBanGiao = dto.TinhTrangBanGiao?.Trim() ?? "Thiết bị hoạt động ổn định, đủ điều kiện đưa vào sử dụng điều trị lâm sàng.",
                BienBanDinhKem = dto.BienBanDinhKem?.Trim()
            };

            // Nếu bàn giao tới một Khoa/Phòng mới khác vị trí cũ, cập nhật khoa quản lý và ghi nhận điều chuyển
            if (dto.KhoaPhongNhanId.HasValue && dto.KhoaPhongNhanId.Value != Guid.Empty && dto.KhoaPhongNhanId.Value != thietBi.KhoaPhongId)
            {
                var lichSu = new LichSuDieuChuyen
                {
                    Id = Guid.NewGuid(),
                    ThietBiId = thietBi.Id,
                    KhoaPhongCuId = thietBi.KhoaPhongId,
                    KhoaPhongMoiId = dto.KhoaPhongNhanId.Value,
                    NguoiPheDuyet = dto.NguoiBanGiao,
                    NgayChuyen = dto.NgayBanGiao,
                    TinhTrangKhiChuyen = $"Bàn giao đưa vào sử dụng tại vị trí: {dto.ViTriBanGiao ?? "Khoa phòng lâm sàng"}",
                    BienBanDinhKem = dto.BienBanDinhKem
                };
                _context.LichSuDieuChuyens.Add(lichSu);

                thietBi.KhoaPhongId = dto.KhoaPhongNhanId.Value;
            }

            // Đưa trạng thái thiết bị thành Đang sử dụng (In Clinical Use)
            thietBi.TrangThai = TrangThaiThietBi.DangSuDung;

            _context.PhieuBanGiaos.Add(phieu);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã lập Biên bản bàn giao và đưa thiết bị [{thietBi.MaDinhDanh}] vào sử dụng thành công.",
                Data = new { phieuId = phieu.Id }
            });
        }

        /// <summary>
        /// Xóa phiếu bàn giao.
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("ban-giao/{id}")]
        public async Task<IActionResult> DeleteBanGiao(Guid id)
        {
            var entity = await _context.PhieuBanGiaos.FindAsync(id);
            if (entity == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy phiếu bàn giao." });

            _context.PhieuBanGiaos.Remove(entity);
            await _context.SaveChangesAsync();

            return Ok(new { Success = true, Message = "Đã xóa phiếu bàn giao." });
        }
    }
}
