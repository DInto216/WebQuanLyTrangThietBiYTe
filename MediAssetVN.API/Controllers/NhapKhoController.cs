using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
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
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class NhapKhoController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IQRCodeService _qrCodeService;

        public NhapKhoController(ApplicationDbContext context, IQRCodeService qrCodeService)
        {
            _context = context;
            _qrCodeService = qrCodeService;
        }

        /// <summary>
        /// Lấy danh sách các Phiếu Nhập Kho thiết bị y tế (Hỗ trợ phân trang và tìm kiếm)
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetDanhSach(
            [FromQuery] string? search,
            [FromQuery] string? nguonNhap,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            try
            {
                page = Math.Max(1, page);
                pageSize = Math.Clamp(pageSize, 1, 100);

                var query = _context.PhieuNhapKhos
                    .Include(p => p.KhoaPhong)
                    .AsNoTracking();

                if (User.IsDepartmentScopedRole())
                {
                    var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                    if (!userKhoaId.HasValue)
                    {
                        return StatusCode(403, new { Success = false, Message = "Tài khoản chưa được gắn Khoa/Phòng quản lý." });
                    }
                    query = query.Where(p => p.KhoaPhongId == userKhoaId.Value);
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var keyword = search.Trim().ToLower();
                    query = query.Where(p =>
                        p.SoPhieuNhap.ToLower().Contains(keyword) ||
                        p.NhaCungCap.ToLower().Contains(keyword) ||
                        (p.SoHopDong != null && p.SoHopDong.ToLower().Contains(keyword)) ||
                        p.NguoiNhan.ToLower().Contains(keyword));
                }

                if (!string.IsNullOrWhiteSpace(nguonNhap))
                {
                    query = query.Where(p => p.NguonNhap.ToLower() == nguonNhap.Trim().ToLower());
                }

                var totalCount = await query.CountAsync();
                var items = await query
                    .OrderByDescending(p => p.NgayNhap)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .Select(p => new
                    {
                        p.Id,
                        p.SoPhieuNhap,
                        p.NgayNhap,
                        p.NguonNhap,
                        p.SoHopDong,
                        p.NhaCungCap,
                        p.NguoiGiao,
                        p.NguoiNhan,
                        p.KhoaPhongId,
                        TenKhoaPhong = p.KhoaPhong != null ? p.KhoaPhong.TenKhoa : "Kho tổng thiết bị",
                        p.TongGiaTri,
                        p.SoLuongThietBi,
                        p.GhiChu,
                        p.BienBanNghiemThu,
                        p.HoSoDinhKem
                    })
                    .ToListAsync();

                return Ok(new
                {
                    Success = true,
                    Message = "Lấy danh sách phiếu nhập kho thành công",
                    Data = items,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Success = false, Message = "Lỗi khi lấy danh sách phiếu nhập kho: " + ex.Message });
            }
        }

        /// <summary>
        /// Xem chi tiết một Phiếu Nhập Kho kèm danh sách thiết bị chi tiết để in biên bản
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetChiTiet(Guid id)
        {
            var pnk = await _context.PhieuNhapKhos
                .Include(p => p.KhoaPhong)
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == id);

            if (pnk == null)
            {
                return NotFound(new { Success = false, Message = "Không tìm thấy phiếu nhập kho yêu cầu." });
            }

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue || pnk.KhoaPhongId != userKhoaId.Value)
                {
                    return StatusCode(403, new { Success = false, Message = "Bạn không có quyền xem phiếu nhập kho của khoa/phòng khác." });
                }
            }

            object? thietBiList = null;
            if (!string.IsNullOrWhiteSpace(pnk.DanhSachThietBiJson))
            {
                try
                {
                    thietBiList = JsonSerializer.Deserialize<List<object>>(pnk.DanhSachThietBiJson);
                }
                catch { }
            }

            return Ok(new
            {
                Success = true,
                Data = new
                {
                    pnk.Id,
                    pnk.SoPhieuNhap,
                    pnk.NgayNhap,
                    pnk.NguonNhap,
                    pnk.SoHopDong,
                    pnk.NhaCungCap,
                    pnk.NguoiGiao,
                    pnk.NguoiNhan,
                    pnk.KhoaPhongId,
                    TenKhoaPhong = pnk.KhoaPhong != null ? pnk.KhoaPhong.TenKhoa : "Kho tổng thiết bị",
                    pnk.TongGiaTri,
                    pnk.SoLuongThietBi,
                    pnk.GhiChu,
                    pnk.BienBanNghiemThu,
                    pnk.HoSoDinhKem,
                    DanhSachThietBi = thietBiList
                }
            });
        }

        /// <summary>
        /// Lập Phiếu Nhập Kho và Tự động sinh danh mục Thiết bị y tế vào cơ sở dữ liệu
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPost]
        public async Task<IActionResult> TaoMoi([FromBody] TaoPhieuNhapKhoDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { Success = false, Errors = ModelState });
            }

            if (request.DanhSachThietBi == null || request.DanhSachThietBi.Count == 0)
            {
                return BadRequest(new { Success = false, Message = "Phiếu nhập kho phải chứa ít nhất 1 thiết bị y tế." });
            }

            // Xác định Kho nhận: Kiểm tra tồn tại nếu client gửi, hoặc lấy Kho tổng / Khoa đầu tiên
            Guid targetKhoaId;
            if (request.KhoaPhongId.HasValue && request.KhoaPhongId.Value != Guid.Empty)
            {
                var khoaExists = await _context.KhoaPhongs.AnyAsync(k => k.Id == request.KhoaPhongId.Value);
                if (!khoaExists)
                {
                    return BadRequest(new { Success = false, Message = "Khoa/Phòng tiếp nhận không tồn tại trong hệ thống." });
                }
                targetKhoaId = request.KhoaPhongId.Value;
            }
            else
            {
                var khoTong = await _context.KhoaPhongs
                    .FirstOrDefaultAsync(k => k.TenKhoa.Contains("Kho") || k.TenKhoa.Contains("Vật tư"));
                var fallbackKhoa = khoTong ?? await _context.KhoaPhongs.FirstOrDefaultAsync();
                if (fallbackKhoa == null)
                {
                    return BadRequest(new { Success = false, Message = "Hệ thống chưa có Khoa/Phòng nào để tiếp nhận nhập kho." });
                }
                targetKhoaId = fallbackKhoa.Id;
            }

            // Tự sinh số phiếu nhập không trùng lặp nếu để trống
            var year = request.NgayNhap.Year;
            string soPhieu = request.SoPhieuNhap?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(soPhieu))
            {
                var seq = await _context.PhieuNhapKhos.CountAsync(p => p.NgayNhap.Year == year) + 1;
                do
                {
                    soPhieu = $"PNK-{year}-{seq:D3}";
                    seq++;
                } while (await _context.PhieuNhapKhos.AnyAsync(p => p.SoPhieuNhap.ToLower() == soPhieu.ToLower()));
            }
            else if (await _context.PhieuNhapKhos.AnyAsync(p => p.SoPhieuNhap.ToLower() == soPhieu.ToLower()))
            {
                return BadRequest(new { Success = false, Message = $"Số phiếu nhập kho '{soPhieu}' đã tồn tại." });
            }

            // Kiểm tra trùng lặp serial trong cùng lô nhập và trong cơ sở dữ liệu
            var seenSerials = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var item in request.DanhSachThietBi)
            {
                var serial = item.SoSerial.Trim();
                if (!seenSerials.Add(serial))
                {
                    return BadRequest(new
                    {
                        Success = false,
                        Message = $"Số serial '{serial}' bị trùng lặp trong cùng phiếu nhập kho."
                    });
                }
                if (await _context.ThietBis.AnyAsync(t => t.SoSerial.ToLower() == serial.ToLower()))
                {
                    return BadRequest(new
                    {
                        Success = false,
                        Message = $"Thiết bị '{item.TenThietBi}' có số serial '{serial}' đã tồn tại trong hệ thống. Vui lòng kiểm tra lại."
                    });
                }
            }

            decimal tongTien = 0;
            var listJsonThietBi = new List<object>();
            var newThietBis = new List<ThietBi>();
            var newKhauHaos = new List<ThongTinKhauHao>();

            int currentDeviceCount = await _context.ThietBis.CountAsync(t => t.NgayLapDat.Year == year);

            foreach (var item in request.DanhSachThietBi)
            {
                currentDeviceCount++;
                string maDinhDanh = item.MaDinhDanh?.Trim() ?? string.Empty;
                if (string.IsNullOrWhiteSpace(maDinhDanh))
                {
                    maDinhDanh = $"TB-MED-{year}-{currentDeviceCount:D3}";
                }

                // Kiểm tra trùng mã định danh
                while (await _context.ThietBis.AnyAsync(t => t.MaDinhDanh.ToLower() == maDinhDanh.ToLower()) ||
                       newThietBis.Any(t => t.MaDinhDanh.ToLower() == maDinhDanh.ToLower()))
                {
                    currentDeviceCount++;
                    maDinhDanh = $"TB-MED-{year}-{currentDeviceCount:D3}";
                }

                tongTien += item.NguyenGia;

                var thietBi = new ThietBi
                {
                    Id = Guid.NewGuid(),
                    MaDinhDanh = maDinhDanh,
                    TenThietBi = item.TenThietBi.Trim(),
                    SoSerial = item.SoSerial.Trim(),
                    Model = item.Model.Trim(),
                    HangSanXuat = item.HangSanXuat.Trim(),
                    NgayMua = request.NgayNhap,
                    NgayLapDat = request.NgayNhap,
                    KhoaPhongId = targetKhoaId,
                    TrangThai = TrangThaiThietBi.SanSangSuDung,
                    MucDoRuiRo = item.MucDoRuiRo,
                    HoSoDinhKem = !string.IsNullOrWhiteSpace(request.HoSoDinhKem)
                        ? request.HoSoDinhKem
                        : $"Nhập kho theo Phiếu số {soPhieu} từ Nhà cung cấp {request.NhaCungCap}. Nghiệm thu đạt chuẩn kỹ thuật y tế."
                };

                newThietBis.Add(thietBi);

                // Khởi tạo thông tin khấu hao tài sản cố định y tế
                if (item.NguyenGia > 0)
                {
                    var namSuDung = item.MucDoRuiRo switch
                    {
                        MucDoRuiRo.LoaiD => 10,
                        MucDoRuiRo.LoaiC => 8,
                        MucDoRuiRo.LoaiB => 5,
                        _ => 5
                    };

                    newKhauHaos.Add(new ThongTinKhauHao
                    {
                        Id = Guid.NewGuid(),
                        ThietBiId = thietBi.Id,
                        NguyenGia = item.NguyenGia,
                        GiaTriConLai = item.NguyenGia,
                        ThoiGianKhauHaoThang = namSuDung * 12,
                        ThoiDiemBatDau = request.NgayNhap,
                        GiaTriDaKhauHaoLuyKe = 0,
                        TrangThai = TrangThaiKhauHao.DangKhauHao
                    });
                }

                listJsonThietBi.Add(new
                {
                    maDinhDanh = thietBi.MaDinhDanh,
                    tenThietBi = thietBi.TenThietBi,
                    model = thietBi.Model,
                    soSerial = thietBi.SoSerial,
                    hangSanXuat = thietBi.HangSanXuat,
                    nguyenGia = item.NguyenGia,
                    mucDoRuiRo = (int)thietBi.MucDoRuiRo,
                    mucDoRuiRoText = thietBi.MucDoRuiRo switch
                    {
                        MucDoRuiRo.LoaiA => "Loại A (Rủi ro thấp)",
                        MucDoRuiRo.LoaiB => "Loại B (Rủi ro TB thấp)",
                        MucDoRuiRo.LoaiC => "Loại C (Rủi ro TB cao)",
                        MucDoRuiRo.LoaiD => "Loại D (Rủi ro cao)",
                        _ => "Không xác định"
                    }
                });
            }

            var phieuNhap = new PhieuNhapKho
            {
                Id = Guid.NewGuid(),
                SoPhieuNhap = soPhieu,
                NgayNhap = request.NgayNhap,
                NguonNhap = request.NguonNhap.Trim(),
                SoHopDong = request.SoHopDong?.Trim(),
                NhaCungCap = request.NhaCungCap.Trim(),
                NguoiGiao = request.NguoiGiao?.Trim(),
                NguoiNhan = request.NguoiNhan.Trim(),
                KhoaPhongId = targetKhoaId,
                TongGiaTri = tongTien,
                SoLuongThietBi = newThietBis.Count,
                GhiChu = request.GhiChu?.Trim(),
                BienBanNghiemThu = request.BienBanNghiemThu?.Trim() ?? "Thiết bị mới 100%, đầy đủ phụ kiện và tài liệu kỹ thuật, đủ điều kiện nhập kho và đưa vào khai thác sử dụng.",
                HoSoDinhKem = request.HoSoDinhKem?.Trim(),
                DanhSachThietBiJson = JsonSerializer.Serialize(listJsonThietBi)
            };

            await _context.PhieuNhapKhos.AddAsync(phieuNhap);
            await _context.ThietBis.AddRangeAsync(newThietBis);
            if (newKhauHaos.Count > 0)
            {
                await _context.ThongTinKhauHaos.AddRangeAsync(newKhauHaos);
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Nhập kho thành công Phiếu {soPhieu} gồm {newThietBis.Count} thiết bị y tế!",
                Data = new
                {
                    PhieuNhapKhoId = phieuNhap.Id,
                    SoPhieuNhap = phieuNhap.SoPhieuNhap,
                    SoLuongThietBi = phieuNhap.SoLuongThietBi,
                    TongGiaTri = phieuNhap.TongGiaTri,
                    DanhSachThietBi = listJsonThietBi
                }
            });
        }
    }
}
