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
                .AsQueryable();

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
            var total = await _context.LichSuDanhGiaLais.CountAsync();
            var soKT = await _context.LichSuDanhGiaLais.CountAsync(d => d.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaKyThuat);
            var soTC = await _context.LichSuDanhGiaLais.CountAsync(d => d.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaGiaTri);

            var c1 = await _context.LichSuDanhGiaLais.CountAsync(d => d.PhanCapChatLuong == 1);
            var c2 = await _context.LichSuDanhGiaLais.CountAsync(d => d.PhanCapChatLuong == 2);
            var c3 = await _context.LichSuDanhGiaLais.CountAsync(d => d.PhanCapChatLuong == 3);
            var c4 = await _context.LichSuDanhGiaLais.CountAsync(d => d.PhanCapChatLuong == 4);

            var tongChenhLech = await _context.LichSuDanhGiaLais
                .Where(d => d.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaGiaTri)
                .SumAsync(d => d.ChenhLechGiaTri ?? 0);

            return Ok(new
            {
                success = true,
                data = new ThongKeDanhGiaLaiDto
                {
                    TongSoDanhGia = total,
                    SoDanhGiaKyThuat = soKT,
                    SoDanhGiaGiaTri = soTC,
                    ThietBiCap1 = c1,
                    ThietBiCap2 = c2,
                    ThietBiCap3 = c3,
                    ThietBiCap4 = c4,
                    TongChenhLechGiaTri = tongChenhLech,
                }
            });
        }

        // GET: api/DanhGiaLai/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDetail(Guid id)
        {
            var d = await _context.LichSuDanhGiaLais
                .Include(x => x.ThietBi)
                    .ThenInclude(t => t.KhoaPhong)
                .FirstOrDefaultAsync(x => x.Id == id);

            if (d == null)
                return NotFound(new { success = false, message = "Không tìm thấy hồ sơ đánh giá lại" });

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
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] TaoDanhGiaLaiDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var thietBi = await _context.ThietBis.FindAsync(dto.ThietBiId);
            if (thietBi == null)
                return NotFound(new { success = false, message = "Không tìm thấy thiết bị y tế" });

            // Sinh số phiếu tự động
            var prefix = dto.LoaiDanhGia == LoaiDanhGiaLai.DanhGiaKyThuat ? "DGL-KT" : "DGL-TC";
            var countInYear = await _context.LichSuDanhGiaLais
                .CountAsync(x => x.LoaiDanhGia == dto.LoaiDanhGia && x.NgayDanhGia.Year == DateTime.Now.Year);
            var soPhieu = $"{prefix}-{DateTime.Now.Year}-{(countInYear + 1).ToString("D3")}";

            // Tự động phân cấp chất lượng kỹ thuật dựa theo tỷ lệ % nếu người dùng chưa chọn
            int? phanCap = dto.PhanCapChatLuong;
            if (!phanCap.HasValue && dto.TyLeChatLuong.HasValue)
            {
                var pct = dto.TyLeChatLuong.Value;
                phanCap = pct >= 80 ? 1 : pct >= 65 ? 2 : pct >= 50 ? 3 : 4;
            }

            var entity = new LichSuDanhGiaLai
            {
                Id = Guid.NewGuid(),
                SoPhieu = soPhieu,
                ThietBiId = dto.ThietBiId,
                NgayDanhGia = dto.NgayDanhGia ?? DateTime.Now,
                LoaiDanhGia = dto.LoaiDanhGia,
                TyLeChatLuong = dto.TyLeChatLuong,
                PhanCapChatLuong = phanCap,
                DatAnToanDien = dto.DatAnToanDien,
                DatDoChinhXac = dto.DatDoChinhXac,
                DatAnToanBucXa = dto.DatAnToanBucXa,
                KetLuanKyThuat = dto.KetLuanKyThuat,
                GiaTriTaiChinhCu = dto.GiaTriTaiChinhCu,
                GiaTriTaiChinhMoi = dto.GiaTriTaiChinhMoi,
                ChenhLechGiaTri = dto.GiaTriTaiChinhMoi - dto.GiaTriTaiChinhCu,
                LyDoDanhGia = dto.LyDoDanhGia,
                GiuNguyenKhauHao = dto.GiuNguyenKhauHao, // KHÔNG tự động thay đổi số năm khấu hao
                NguoiDanhGia = dto.NguoiDanhGia,
                ThanhPhanHoiDong = dto.ThanhPhanHoiDong,
                BienBanDinhKem = dto.BienBanDinhKem ?? "/uploads/samples/BienBan_DanhGiaLai_Mau.pdf",
                GhiChu = dto.GhiChu,
            };

            _context.LichSuDanhGiaLais.Add(entity);
            await _context.SaveChangesAsync();

            return Ok(new { success = true, message = "Đã lưu phiếu đánh giá lại thành công!", data = entity });
        }

        // DELETE: api/DanhGiaLai/{id}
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
