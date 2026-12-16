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

namespace MediAssetVN.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DanhGiaLaiController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DanhGiaLaiController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/DanhGiaLai?loaiDanhGia=0&search=...
        [HttpGet]
        public async Task<IActionResult> GetList([FromQuery] LoaiDanhGiaLai? loaiDanhGia, [FromQuery] string? search, [FromQuery] Guid? thietBiId)
        {
            var query = _context.LichSuDanhGiaLais
                .Include(d => d.ThietBi)
                    .ThenInclude(t => t.KhoaPhong)
                .AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue)
                    return StatusCode(403, new { success = false, message = "Tài khoản chưa được gắn Khoa/Phòng quản lý" });

                query = query.Where(d => d.ThietBi.KhoaPhongId == userKhoaId.Value);
            }

            if (loaiDanhGia.HasValue)
            {
                query = query.Where(d => d.LoaiDanhGia == loaiDanhGia.Value);
            }

            if (thietBiId.HasValue && thietBiId.Value != Guid.Empty)
            {
                query = query.Where(d => d.ThietBiId == thietBiId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(d =>
                    (d.SoPhieu != null && d.SoPhieu.ToLower().Contains(term)) ||
                    d.ThietBi.MaDinhDanh.ToLower().Contains(term) ||
                    d.ThietBi.TenThietBi.ToLower().Contains(term) ||
                    (d.NguoiDanhGia != null && d.NguoiDanhGia.ToLower().Contains(term)) ||
                    (d.LyDoDanhGia != null && d.LyDoDanhGia.ToLower().Contains(term)));
            }

            var list = await query
                .OrderByDescending(d => d.NgayDanhGia)
                .Select(d => new DanhGiaLaiDto
                {
                    Id = d.Id,
                    SoPhieu = d.SoPhieu,
                    ThietBiId = d.ThietBiId,
                    MaDinhDanh = d.ThietBi.MaDinhDanh,
                    TenThietBi = d.ThietBi.TenThietBi,
                    Model = d.ThietBi.Model,
                    SoSerial = d.ThietBi.SoSerial,
                    HangSanXuat = d.ThietBi.HangSanXuat,
                    TenKhoaPhong = d.ThietBi.KhoaPhong != null ? d.ThietBi.KhoaPhong.TenKhoa : null,
                    NgayDanhGia = d.NgayDanhGia,
                    LoaiDanhGia = d.LoaiDanhGia,
                    TyLeChatLuong = d.TyLeChatLuong,
                    PhanCapChatLuong = d.PhanCapChatLuong,
                    DatAnToanDien = d.DatAnToanDien,
                    DatDoChinhXac = d.DatDoChinhXac,
                    DatAnToanBucXa = d.DatAnToanBucXa,
                    KetLuanKyThuat = d.KetLuanKyThuat,
                    GiaTriTaiChinhCu = d.GiaTriTaiChinhCu,
                    GiaTriTaiChinhMoi = d.GiaTriTaiChinhMoi,
                    ChenhLechGiaTri = d.ChenhLechGiaTri,
                    LyDoDanhGia = d.LyDoDanhGia,
                    GiuNguyenKhauHao = d.GiuNguyenKhauHao,
                    NguoiDanhGia = d.NguoiDanhGia,
                    ThanhPhanHoiDong = d.ThanhPhanHoiDong,
                    BienBanDinhKem = d.BienBanDinhKem,
                    GhiChu = d.GhiChu,
                })
                .ToListAsync();

            return Ok(new { success = true, data = list });
        }

        // GET: api/DanhGiaLai/thong-ke
        [HttpGet("thong-ke")]
        public async Task<IActionResult> GetThongKe()
        {
            var query = _context.LichSuDanhGiaLais.AsNoTracking();
            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                query = userKhoaId.HasValue
                    ? query.Where(d => d.ThietBi.KhoaPhongId == userKhoaId.Value)
                    : query.Where(_ => false);
            }

            var stats = await query
                .GroupBy(_ => 1)
                .Select(g => new ThongKeDanhGiaLaiDto
                {
                    TongSoDanhGia = g.Count(),
                    SoDanhGiaKyThuat = g.Count(d => d.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaKyThuat),
                    SoDanhGiaGiaTri = g.Count(d => d.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaGiaTri),
                    ThietBiCap1 = g.Count(d => d.PhanCapChatLuong == 1),
                    ThietBiCap2 = g.Count(d => d.PhanCapChatLuong == 2),
                    ThietBiCap3 = g.Count(d => d.PhanCapChatLuong == 3),
                    ThietBiCap4 = g.Count(d => d.PhanCapChatLuong == 4),
                    TongChenhLechGiaTri = g.Sum(d => d.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaGiaTri ? (d.ChenhLechGiaTri ?? 0) : 0)
                })
                .FirstOrDefaultAsync();

            return Ok(new
            {
                success = true,
                data = stats ?? new ThongKeDanhGiaLaiDto()
            });
        }

        // GET: api/DanhGiaLai/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDetail(Guid id)
        {
            var d = await _context.LichSuDanhGiaLais
                .Include(x => x.ThietBi)
                    .ThenInclude(t => t.KhoaPhong)
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id);

            if (d == null)
                return NotFound(new { success = false, message = "Không tìm thấy hồ sơ đánh giá lại" });

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue || d.ThietBi.KhoaPhongId != userKhoaId.Value)
                    return StatusCode(403, new { success = false, message = "Bạn chỉ được xem hồ sơ đánh giá thiết bị thuộc khoa/phòng mình" });
            }

            var dto = new DanhGiaLaiDto
            {
                Id = d.Id,
                SoPhieu = d.SoPhieu,
                ThietBiId = d.ThietBiId,
                MaDinhDanh = d.ThietBi.MaDinhDanh,
                TenThietBi = d.ThietBi.TenThietBi,
                Model = d.ThietBi.Model,
                SoSerial = d.ThietBi.SoSerial,
                HangSanXuat = d.ThietBi.HangSanXuat,
                TenKhoaPhong = d.ThietBi.KhoaPhong?.TenKhoa,
                NgayDanhGia = d.NgayDanhGia,
                LoaiDanhGia = d.LoaiDanhGia,
                TyLeChatLuong = d.TyLeChatLuong,
                PhanCapChatLuong = d.PhanCapChatLuong,
                DatAnToanDien = d.DatAnToanDien,
                DatDoChinhXac = d.DatDoChinhXac,
                DatAnToanBucXa = d.DatAnToanBucXa,
                KetLuanKyThuat = d.KetLuanKyThuat,
                GiaTriTaiChinhCu = d.GiaTriTaiChinhCu,
                GiaTriTaiChinhMoi = d.GiaTriTaiChinhMoi,
                ChenhLechGiaTri = d.ChenhLechGiaTri,
                LyDoDanhGia = d.LyDoDanhGia,
                GiuNguyenKhauHao = d.GiuNguyenKhauHao,
                NguoiDanhGia = d.NguoiDanhGia,
                ThanhPhanHoiDong = d.ThanhPhanHoiDong,
                BienBanDinhKem = d.BienBanDinhKem,
                GhiChu = d.GhiChu,
            };

            return Ok(new { success = true, data = dto });
        }

        // POST: api/DanhGiaLai
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] TaoDanhGiaLaiDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (!Enum.IsDefined(typeof(LoaiDanhGiaLai), dto.LoaiDanhGia))
                return BadRequest(new { success = false, message = "Loại đánh giá lại không hợp lệ." });

            // Tách bạch thẩm quyền giữa Đánh giá tình trạng kỹ thuật và Đánh giá lại giá trị tài chính
            if (dto.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaKyThuat && !User.IsInRole("Admin") && !User.IsInRole("KySuThietBi"))
                return StatusCode(403, new { success = false, message = "Chỉ Quản trị viên hoặc Kỹ sư Thiết bị được phép lập phiếu Đánh giá kỹ thuật" });

            if (dto.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaGiaTri && !User.IsInRole("Admin") && !User.IsInRole("KeToanTaiSan"))
                return StatusCode(403, new { success = false, message = "Chỉ Quản trị viên hoặc Kế toán Tài sản được phép lập phiếu Đánh giá lại giá trị tài chính" });

            var thietBi = await _context.ThietBis.FindAsync(dto.ThietBiId);
            if (thietBi == null)
                return NotFound(new { success = false, message = "Không tìm thấy thiết bị y tế" });

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { success = false, message = "Thiết bị đang ở trạng thái thu hồi hoặc thanh lý, không thể lập phiếu đánh giá lại." });

            var isTechnical = dto.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaKyThuat;
            if (isTechnical)
            {
                if (!dto.TyLeChatLuong.HasValue || dto.TyLeChatLuong.Value < 0 || dto.TyLeChatLuong.Value > 100)
                    return BadRequest(new { success = false, message = "Tỷ lệ chất lượng kỹ thuật phải nằm trong khoảng từ 0 đến 100%." });
            }
            else
            {
                if (dto.GiaTriTaiChinhCu < 0 || dto.GiaTriTaiChinhMoi < 0)
                    return BadRequest(new { success = false, message = "Giá trị tài chính đánh giá lại không được âm." });
            }

            // Sinh số phiếu tự động không trùng lặp theo năm của ngày đánh giá
            var ngayDanhGia = dto.NgayDanhGia ?? DateTime.Now;
            var prefix = isTechnical ? "DGL-KT" : "DGL-TC";
            var seq = await _context.LichSuDanhGiaLais
                .CountAsync(x => x.LoaiDanhGia == dto.LoaiDanhGia && x.NgayDanhGia.Year == ngayDanhGia.Year) + 1;
            string soPhieu;
            do
            {
                soPhieu = $"{prefix}-{ngayDanhGia.Year}-{seq:D3}";
                seq++;
            } while (await _context.LichSuDanhGiaLais.AnyAsync(x => x.SoPhieu != null && x.SoPhieu.ToLower() == soPhieu.ToLower()));

            // Tự động phân cấp chất lượng kỹ thuật nhất quán dựa theo tỷ lệ %
            int? phanCap = null;
            if (isTechnical && dto.TyLeChatLuong.HasValue)
            {
                var pct = dto.TyLeChatLuong.Value;
                phanCap = pct >= 80 ? 1 : pct >= 65 ? 2 : pct >= 50 ? 3 : 4;
            }

            var giaTriCu = isTechnical ? 0m : dto.GiaTriTaiChinhCu;
            var giaTriMoi = isTechnical ? 0m : dto.GiaTriTaiChinhMoi;

            var entity = new LichSuDanhGiaLai
            {
                Id = Guid.NewGuid(),
                SoPhieu = soPhieu,
                ThietBiId = dto.ThietBiId,
                NgayDanhGia = ngayDanhGia,
                LoaiDanhGia = dto.LoaiDanhGia,
                TyLeChatLuong = isTechnical ? dto.TyLeChatLuong : null,
                PhanCapChatLuong = phanCap,
                DatAnToanDien = isTechnical ? dto.DatAnToanDien : true,
                DatDoChinhXac = isTechnical ? dto.DatDoChinhXac : true,
                DatAnToanBucXa = isTechnical ? dto.DatAnToanBucXa : true,
                KetLuanKyThuat = isTechnical ? dto.KetLuanKyThuat : null,
                GiaTriTaiChinhCu = giaTriCu,
                GiaTriTaiChinhMoi = giaTriMoi,
                ChenhLechGiaTri = giaTriMoi - giaTriCu,
                LyDoDanhGia = dto.LyDoDanhGia,
                GiuNguyenKhauHao = true, // Luôn tách bạch hoàn toàn với lịch khấu hao kế toán
                NguoiDanhGia = dto.NguoiDanhGia,
                ThanhPhanHoiDong = dto.ThanhPhanHoiDong,
                BienBanDinhKem = dto.BienBanDinhKem,
                GhiChu = dto.GhiChu,
            };

            _context.LichSuDanhGiaLais.Add(entity);
            await _context.SaveChangesAsync();

            return Ok(new { success = true, message = "Đã lưu phiếu đánh giá lại thành công!", data = entity });
        }

        // DELETE: api/DanhGiaLai/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var entity = await _context.LichSuDanhGiaLais.FindAsync(id);
            if (entity == null)
                return NotFound(new { success = false, message = "Không tìm thấy hồ sơ đánh giá lại" });

            _context.LichSuDanhGiaLais.Remove(entity);
            await _context.SaveChangesAsync();

            return Ok(new { success = true, message = "Đã xóa bản ghi đánh giá lại" });
        }
    }
}
