using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Extensions;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;

namespace MediAssetVN.API.Controllers
{
    /// <summary>
    /// API Controller quản lý các thao tác và nghiệp vụ liên quan tới Trang thiết bị Y tế.
    /// Bao gồm: Danh sách phân trang, Tìm kiếm, Thêm mới, Cập nhật, Xóa, Thống kê và Sinh mã QR.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ThietBiController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IQRCodeService _qrCodeService;
        private readonly IConfiguration _configuration;

        public ThietBiController(ApplicationDbContext context, IQRCodeService qrCodeService, IConfiguration configuration)
        {
            _context = context;
            _qrCodeService = qrCodeService;
            _configuration = configuration;
        }

        private string BuildDeviceQrUrl(string maDinhDanh, string? clientOrigin = null)
        {
            var baseUrl = _configuration["FrontendBaseUrl"];
            if (string.IsNullOrWhiteSpace(baseUrl))
            {
                baseUrl = "http://localhost:5173";
            }

            if (!string.IsNullOrWhiteSpace(clientOrigin) && Uri.TryCreate(clientOrigin.Trim(), UriKind.Absolute, out var uri))
            {
                var candidate = $"{uri.Scheme}://{uri.Authority}".TrimEnd('/');
                var allowedOrigins = _configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
                var isAllowed = candidate.Equals(baseUrl.TrimEnd('/'), StringComparison.OrdinalIgnoreCase)
                    || allowedOrigins.Any(o => o.TrimEnd('/').Equals(candidate, StringComparison.OrdinalIgnoreCase));
                if (isAllowed)
                {
                    baseUrl = candidate;
                }
            }

            return $"{baseUrl.TrimEnd('/')}/tra-cuu-qr?code={Uri.EscapeDataString(maDinhDanh.Trim())}";
        }

        private static string GetTrangThaiText(TrangThaiThietBi trangThai) => trangThai switch
        {
            TrangThaiThietBi.SanSangSuDung => "Sẵn sàng sử dụng",
            TrangThaiThietBi.DangSuDung => "Đang sử dụng",
            TrangThaiThietBi.DangBaoTri => "Đang bảo trì",
            TrangThaiThietBi.DangSuaChua => "Đang sửa chữa",
            TrangThaiThietBi.ChoThuHoi => "Chờ thu hồi",
            TrangThaiThietBi.ChoThanhLy => "Chờ thanh lý",
            TrangThaiThietBi.DaThanhLy => "Đã thanh lý",
            _ => "Không xác định"
        };

        private static string GetMucDoRuiRoText(MucDoRuiRo ruiRo) => ruiRo switch
        {
            MucDoRuiRo.LoaiA => "Loại A (Rủi ro thấp)",
            MucDoRuiRo.LoaiB => "Loại B (Rủi ro TB thấp)",
            MucDoRuiRo.LoaiC => "Loại C (Rủi ro TB cao)",
            MucDoRuiRo.LoaiD => "Loại D (Rủi ro cao)",
            _ => "Không xác định"
        };

        /// <summary>
        /// API Endpoint lấy danh sách thiết bị có phân trang, tìm kiếm và lọc theo phân quyền khoa phòng.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetDanhSach([FromQuery] ThietBiQueryParameters query)
        {
            try
            {
                var queryable = _context.ThietBis
                    .Include(t => t.KhoaPhong)
                    .AsNoTracking();

                // Chặn truy cập chéo khoa phòng (IDOR) đối với Nhân viên Y tế lâm sàng
                if (User.IsDepartmentScopedRole())
                {
                    var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                    if (!userKhoaId.HasValue)
                    {
                        return StatusCode(403, new
                        {
                            Success = false,
                            Message = "Tài khoản nhân viên lâm sàng chưa được gắn Khoa/Phòng quản lý."
                        });
                    }
                    queryable = queryable.Where(t => t.KhoaPhongId == userKhoaId.Value);
                }

                // Lọc theo từ khóa tìm kiếm
                if (!string.IsNullOrWhiteSpace(query.Keyword))
                {
                    var keyword = query.Keyword.Trim().ToLower();
                    queryable = queryable.Where(t =>
                        t.MaDinhDanh.ToLower().Contains(keyword) ||
                        t.TenThietBi.ToLower().Contains(keyword) ||
                        t.Model.ToLower().Contains(keyword) ||
                        t.SoSerial.ToLower().Contains(keyword) ||
                        t.HangSanXuat.ToLower().Contains(keyword) ||
                        t.KhoaPhong.TenKhoa.ToLower().Contains(keyword));
                }

                // Lọc theo Khoa/Phòng
                if (query.KhoaPhongId.HasValue && query.KhoaPhongId.Value != Guid.Empty)
                {
                    queryable = queryable.Where(t => t.KhoaPhongId == query.KhoaPhongId.Value);
                }

                // Lọc theo Trạng thái
                if (query.TrangThai.HasValue)
                {
                    queryable = queryable.Where(t => t.TrangThai == query.TrangThai.Value);
                }

                // Lọc theo Phân loại rủi ro (Nghị định 98)
                if (query.MucDoRuiRo.HasValue)
                {
                    queryable = queryable.Where(t => t.MucDoRuiRo == query.MucDoRuiRo.Value);
                }

                // Lọc theo yêu cầu Bắt buộc Kiểm định / Hiệu chuẩn
                if (query.CanKiemDinh.HasValue)
                {
                    queryable = queryable.Where(t => t.CanKiemDinh == query.CanKiemDinh.Value);
                }
                if (query.CanHieuChuan.HasValue)
                {
                    queryable = queryable.Where(t => t.CanHieuChuan == query.CanHieuChuan.Value);
                }

                var totalCount = await queryable.CountAsync();

                var page = query.Page > 0 ? query.Page : 1;
                var pageSize = query.PageSize > 0 ? query.PageSize : 10;

                var items = await queryable
                    .OrderByDescending(t => t.NgayLapDat)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .Select(t => new ThietBiDto
                    {
                        Id = t.Id,
                        MaDinhDanh = t.MaDinhDanh,
                        TenThietBi = t.TenThietBi,
                        SoSerial = t.SoSerial,
                        Model = t.Model,
                        HangSanXuat = t.HangSanXuat,
                        NgayMua = t.NgayMua,
                        NgayLapDat = t.NgayLapDat,
                        KhoaPhongId = t.KhoaPhongId,
                        TenKhoaPhong = t.KhoaPhong.TenKhoa,
                        TrangThai = t.TrangThai,
                        TrangThaiText = GetTrangThaiText(t.TrangThai),
                        MucDoRuiRo = t.MucDoRuiRo,
                        MucDoRuiRoText = GetMucDoRuiRoText(t.MucDoRuiRo),
                        HoSoDinhKem = t.HoSoDinhKem,
                        CanKiemDinh = t.CanKiemDinh,
                        CanHieuChuan = t.CanHieuChuan,
                        ChuKyKiemDinhThang = t.ChuKyKiemDinhThang,
                        ChuKyHieuChuanThang = t.ChuKyHieuChuanThang,
                        QuyChuanKiemDinh = t.QuyChuanKiemDinh
                    })
                    .ToListAsync();

                // Tính toán cảnh báo an toàn người bệnh (Safety Lockout) cho từng thiết bị
                var deviceIds = items.Select(x => x.Id).ToList();
                var activeBreakdowns = await _context.PhieuBaoHongs
                    .Where(p => deviceIds.Contains(p.ThietBiId) && !p.DaXuLy)
                    .Select(p => p.ThietBiId)
                    .Distinct()
                    .ToListAsync();

                var latestInspections = await _context.LichKiemDinhs
                    .Where(k => deviceIds.Contains(k.ThietBiId))
                    .OrderByDescending(k => k.NgayHetHan)
                    .ToListAsync();

                var now = DateTime.UtcNow.Date;
                foreach (var item in items)
                {
                    var kiemDinh = latestInspections.FirstOrDefault(k => k.ThietBiId == item.Id);
                    var coBaoHong = activeBreakdowns.Contains(item.Id);
                    item.CoPhieuBaoHongChuaXuLy = coBaoHong;
                    if (kiemDinh != null)
                    {
                        item.NgayHetHanKiemDinh = kiemDinh.NgayHetHan;
                        item.KiemDinhQuaHan = kiemDinh.NgayHetHan < now;
                    }

                    if (item.TrangThai == TrangThaiThietBi.DangSuaChua)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = "Thiết bị đang ghi nhận sự cố hỏng hóc, đang trong quá trình sửa chữa kỹ thuật.";
                    }
                    else if (item.TrangThai == TrangThaiThietBi.DangBaoTri)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = "Thiết bị đang trong quá trình bảo dưỡng kỹ thuật định kỳ.";
                    }
                    else if (item.TrangThai == TrangThaiThietBi.ChoThuHoi || item.TrangThai == TrangThaiThietBi.ChoThanhLy || item.TrangThai == TrangThaiThietBi.DaThanhLy)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = "Thiết bị thuộc diện thu hồi / thanh lý, bị KHÓA hoàn toàn và không được phép phân công sử dụng.";
                    }
                    else if (coBaoHong)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = "Thiết bị có phiếu báo hỏng sự cố chưa được nghiệm thu an toàn.";
                    }
                    else if (item.CanKiemDinh && kiemDinh == null)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = "Thiết bị thuộc diện bắt buộc kiểm định theo Thông tư 05/2022/TT-BYT nhưng chưa được ghi nhận lịch kiểm định.";
                    }
                    else if (kiemDinh != null && kiemDinh.NgayHetHan < now)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = $"Thiết bị đã quá hạn kiểm định định kỳ ({kiemDinh.NgayHetHan:dd/MM/yyyy}), bắt buộc tái kiểm định trước khi vận hành.";
                    }
                    else if (kiemDinh != null && kiemDinh.KetQua == KetQuaKiemDinh.KhongDat)
                    {
                        item.DuDieuKienSuDung = false;
                        item.LyDoCanhBaoAnToan = "Biên bản kiểm định gần nhất không đạt tiêu chuẩn an toàn kỹ thuật.";
                    }
                    else
                    {
                        item.DuDieuKienSuDung = true;
                        item.LyDoCanhBaoAnToan = null;
                    }
                }

                var result = new PagedResult<ThietBiDto>
                {
                    Items = items,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize
                };

                return Ok(new
                {
                    Success = true,
                    Message = "Lấy danh sách thiết bị thành công",
                    Data = result
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    Success = false,
                    Message = "Lỗi khi lấy danh sách thiết bị: " + ex.Message
                });
            }
        }

        /// <summary>
        /// API Endpoint lấy chi tiết một thiết bị y tế theo ID (kiểm soát phạm vi khoa phòng).
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetChiTiet(Guid id)
        {
            var thietBi = await _context.ThietBis
                .Include(t => t.KhoaPhong)
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == id);

            if (thietBi == null)
            {
                return NotFound(new
                {
                    Success = false,
                    Message = "Không tìm thấy thiết bị y tế yêu cầu."
                });
            }

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue || thietBi.KhoaPhongId != userKhoaId.Value)
                {
                    return StatusCode(403, new
                    {
                        Success = false,
                        Message = "Bạn chỉ được xem chi tiết thiết bị thuộc khoa/phòng mình quản lý."
                    });
                }
            }

            string? qrBase64 = null;
            try
            {
                qrBase64 = _qrCodeService.GenerateQRCodeBase64(BuildDeviceQrUrl(thietBi.MaDinhDanh));
            }
            catch { }

            var kiemDinh = await _context.LichKiemDinhs
                .AsNoTracking()
                .Where(k => k.ThietBiId == thietBi.Id)
                .OrderByDescending(k => k.NgayHetHan)
                .FirstOrDefaultAsync();

            var coBaoHong = await _context.PhieuBaoHongs
                .AsNoTracking()
                .AnyAsync(p => p.ThietBiId == thietBi.Id && !p.DaXuLy);

            var now = DateTime.UtcNow.Date;
            bool duDieuKien = true;
            string? lyDo = null;

            if (thietBi.TrangThai == TrangThaiThietBi.DangSuaChua)
            {
                duDieuKien = false;
                lyDo = "Thiết bị đang ghi nhận sự cố hỏng hóc, đang trong quá trình sửa chữa kỹ thuật.";
            }
            else if (thietBi.TrangThai == TrangThaiThietBi.DangBaoTri)
            {
                duDieuKien = false;
                lyDo = "Thiết bị đang trong quá trình bảo dưỡng kỹ thuật định kỳ.";
            }
            else if (thietBi.TrangThai == TrangThaiThietBi.ChoThuHoi || thietBi.TrangThai == TrangThaiThietBi.ChoThanhLy || thietBi.TrangThai == TrangThaiThietBi.DaThanhLy)
            {
                duDieuKien = false;
                lyDo = "Thiết bị thuộc diện thu hồi / thanh lý, bị KHÓA hoàn toàn và không được phép phân công sử dụng.";
            }
            else if (coBaoHong)
            {
                duDieuKien = false;
                lyDo = "Thiết bị có phiếu báo hỏng sự cố chưa được kỹ sư nghiệm thu an toàn.";
            }
            else if (thietBi.CanKiemDinh && kiemDinh == null)
            {
                duDieuKien = false;
                lyDo = "Thiết bị thuộc diện bắt buộc kiểm định theo Thông tư 05/2022/TT-BYT nhưng chưa được ghi nhận lịch kiểm định.";
            }
            else if (kiemDinh != null && kiemDinh.NgayHetHan < now)
            {
                duDieuKien = false;
                lyDo = $"Thiết bị đã quá hạn kiểm định định kỳ ({kiemDinh.NgayHetHan:dd/MM/yyyy}), bắt buộc tái kiểm định trước khi vận hành.";
            }
            else if (kiemDinh != null && kiemDinh.KetQua == KetQuaKiemDinh.KhongDat)
            {
                duDieuKien = false;
                lyDo = "Biên bản kiểm định gần nhất không đạt tiêu chuẩn an toàn kỹ thuật.";
            }

            var dto = new ThietBiDto
            {
                Id = thietBi.Id,
                MaDinhDanh = thietBi.MaDinhDanh,
                TenThietBi = thietBi.TenThietBi,
                SoSerial = thietBi.SoSerial,
                Model = thietBi.Model,
                HangSanXuat = thietBi.HangSanXuat,
                NgayMua = thietBi.NgayMua,
                NgayLapDat = thietBi.NgayLapDat,
                KhoaPhongId = thietBi.KhoaPhongId,
                TenKhoaPhong = thietBi.KhoaPhong.TenKhoa,
                TrangThai = thietBi.TrangThai,
                TrangThaiText = GetTrangThaiText(thietBi.TrangThai),
                MucDoRuiRo = thietBi.MucDoRuiRo,
                MucDoRuiRoText = GetMucDoRuiRoText(thietBi.MucDoRuiRo),
                HoSoDinhKem = thietBi.HoSoDinhKem,
                CanKiemDinh = thietBi.CanKiemDinh,
                CanHieuChuan = thietBi.CanHieuChuan,
                ChuKyKiemDinhThang = thietBi.ChuKyKiemDinhThang,
                ChuKyHieuChuanThang = thietBi.ChuKyHieuChuanThang,
                QuyChuanKiemDinh = thietBi.QuyChuanKiemDinh,
                QrCodeBase64 = qrBase64,
                DuDieuKienSuDung = duDieuKien,
                LyDoCanhBaoAnToan = lyDo,
                NgayHetHanKiemDinh = kiemDinh?.NgayHetHan,
                KiemDinhQuaHan = kiemDinh != null && kiemDinh.NgayHetHan < now,
                CoPhieuBaoHongChuaXuLy = coBaoHong
            };

            return Ok(new
            {
                Success = true,
                Message = "Lấy chi tiết thiết bị thành công",
                Data = dto
            });
        }

        /// <summary>
        /// API Endpoint thống kê tổng quan trạng thái và phân loại rủi ro trang thiết bị.
        /// </summary>
        [HttpGet("thong-ke")]
        public async Task<IActionResult> GetThongKe()
        {
            var baseQuery = _context.ThietBis.AsNoTracking();
            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                baseQuery = userKhoaId.HasValue
                    ? baseQuery.Where(t => t.KhoaPhongId == userKhoaId.Value)
                    : baseQuery.Where(_ => false);
            }

            var grouped = await baseQuery
                .GroupBy(t => new { t.TrangThai, t.MucDoRuiRo })
                .Select(g => new { g.Key.TrangThai, g.Key.MucDoRuiRo, Count = g.Count() })
                .ToListAsync();

            var stats = new ThongKeThietBiDto
            {
                TongSoThietBi = grouped.Sum(x => x.Count),
                SanSangSuDung = grouped.Where(x => x.TrangThai == TrangThaiThietBi.SanSangSuDung).Sum(x => x.Count),
                DangSuDung = grouped.Where(x => x.TrangThai == TrangThaiThietBi.DangSuDung).Sum(x => x.Count),
                DangBaoTri = grouped.Where(x => x.TrangThai == TrangThaiThietBi.DangBaoTri).Sum(x => x.Count),
                DangSuaChua = grouped.Where(x => x.TrangThai == TrangThaiThietBi.DangSuaChua).Sum(x => x.Count),
                ChoThanhLy = grouped.Where(x => x.TrangThai == TrangThaiThietBi.ChoThanhLy || x.TrangThai == TrangThaiThietBi.ChoThuHoi).Sum(x => x.Count),
                // Thống kê phân loại rủi ro theo Nghị định 98/2021/NĐ-CP
                SoLuongLoaiA = grouped.Where(x => x.MucDoRuiRo == MucDoRuiRo.LoaiA).Sum(x => x.Count),
                SoLuongLoaiB = grouped.Where(x => x.MucDoRuiRo == MucDoRuiRo.LoaiB).Sum(x => x.Count),
                SoLuongLoaiC = grouped.Where(x => x.MucDoRuiRo == MucDoRuiRo.LoaiC).Sum(x => x.Count),
                SoLuongLoaiD = grouped.Where(x => x.MucDoRuiRo == MucDoRuiRo.LoaiD).Sum(x => x.Count),
            };

            return Ok(new
            {
                Success = true,
                Data = stats
            });
        }

        /// <summary>
        /// API Endpoint tạo mới thiết bị y tế.
        /// Tự động kiểm tra trùng lặp Số Serial và Mã định danh.
        /// Yêu cầu quyền: Quản trị viên (Admin) hoặc Kỹ sư thiết bị (KySuThietBi).
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPost]
        public async Task<IActionResult> TaoMoi([FromBody] TaoThietBiDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { Success = false, Errors = ModelState });
            }

            // Kiểm tra Khoa phòng tồn tại
            var khoaPhongExists = await _context.KhoaPhongs.AnyAsync(k => k.Id == request.KhoaPhongId);
            if (!khoaPhongExists)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Khoa/Phòng được chọn không tồn tại trong hệ thống."
                });
            }

            // Kiểm tra trùng Số Serial
            var serialExists = await _context.ThietBis.AnyAsync(t => t.SoSerial.ToLower() == request.SoSerial.Trim().ToLower());
            if (serialExists)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = $"Số serial '{request.SoSerial}' đã tồn tại trên một thiết bị khác."
                });
            }

            if (!Enum.IsDefined(typeof(TrangThaiThietBi), request.TrangThai) || !Enum.IsDefined(typeof(MucDoRuiRo), request.MucDoRuiRo))
            {
                return BadRequest(new { Success = false, Message = "Trạng thái hoặc mức độ rủi ro thiết bị không hợp lệ." });
            }

            if (request.TrangThai != TrangThaiThietBi.SanSangSuDung && request.TrangThai != TrangThaiThietBi.DangSuDung)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Thiết bị tạo mới chỉ được phép ở trạng thái Sẵn sàng sử dụng hoặc Đang sử dụng."
                });
            }

            if (request.NgayLapDat.Date < request.NgayMua.Date)
            {
                return BadRequest(new { Success = false, Message = "Ngày lắp đặt không được trước ngày mua thiết bị." });
            }

            // Tự sinh mã định danh không trùng lặp nếu client không nhập
            string maDinhDanh = request.MaDinhDanh?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(maDinhDanh))
            {
                var year = DateTime.UtcNow.Year;
                var seq = await _context.ThietBis.CountAsync(t => t.NgayLapDat.Year == year) + 1;
                do
                {
                    maDinhDanh = $"TB-MED-{year}-{seq:D3}";
                    seq++;
                } while (await _context.ThietBis.AnyAsync(t => t.MaDinhDanh.ToLower() == maDinhDanh.ToLower()));
            }
            else
            {
                // Kiểm tra trùng mã định danh
                var maExists = await _context.ThietBis.AnyAsync(t => t.MaDinhDanh.ToLower() == maDinhDanh.ToLower());
                if (maExists)
                {
                    return BadRequest(new
                    {
                        Success = false,
                        Message = $"Mã định danh '{maDinhDanh}' đã được sử dụng."
                    });
                }
            }

            var thietBi = new ThietBi
            {
                Id = Guid.NewGuid(),
                MaDinhDanh = maDinhDanh,
                TenThietBi = request.TenThietBi.Trim(),
                SoSerial = request.SoSerial.Trim(),
                Model = request.Model.Trim(),
                HangSanXuat = request.HangSanXuat.Trim(),
                NgayMua = request.NgayMua,
                NgayLapDat = request.NgayLapDat,
                KhoaPhongId = request.KhoaPhongId,
                TrangThai = request.TrangThai,
                MucDoRuiRo = request.MucDoRuiRo,
                HoSoDinhKem = request.HoSoDinhKem,
                CanKiemDinh = request.CanKiemDinh,
                CanHieuChuan = request.CanHieuChuan,
                ChuKyKiemDinhThang = request.ChuKyKiemDinhThang > 0 ? request.ChuKyKiemDinhThang : 12,
                ChuKyHieuChuanThang = request.ChuKyHieuChuanThang > 0 ? request.ChuKyHieuChuanThang : 12,
                QuyChuanKiemDinh = request.QuyChuanKiemDinh?.Trim()
            };

            _context.ThietBis.Add(thietBi);
            await _context.SaveChangesAsync();

            // Lấy lại kèm thông tin KhoaPhong để trả về
            var createdThietBi = await _context.ThietBis
                .Include(t => t.KhoaPhong)
                .FirstAsync(t => t.Id == thietBi.Id);

            var dto = new ThietBiDto
            {
                Id = createdThietBi.Id,
                MaDinhDanh = createdThietBi.MaDinhDanh,
                TenThietBi = createdThietBi.TenThietBi,
                SoSerial = createdThietBi.SoSerial,
                Model = createdThietBi.Model,
                HangSanXuat = createdThietBi.HangSanXuat,
                NgayMua = createdThietBi.NgayMua,
                NgayLapDat = createdThietBi.NgayLapDat,
                KhoaPhongId = createdThietBi.KhoaPhongId,
                TenKhoaPhong = createdThietBi.KhoaPhong.TenKhoa,
                TrangThai = createdThietBi.TrangThai,
                TrangThaiText = GetTrangThaiText(createdThietBi.TrangThai),
                MucDoRuiRo = createdThietBi.MucDoRuiRo,
                MucDoRuiRoText = GetMucDoRuiRoText(createdThietBi.MucDoRuiRo),
                HoSoDinhKem = createdThietBi.HoSoDinhKem,
                CanKiemDinh = createdThietBi.CanKiemDinh,
                CanHieuChuan = createdThietBi.CanHieuChuan,
                ChuKyKiemDinhThang = createdThietBi.ChuKyKiemDinhThang,
                ChuKyHieuChuanThang = createdThietBi.ChuKyHieuChuanThang,
                QuyChuanKiemDinh = createdThietBi.QuyChuanKiemDinh
            };

            return CreatedAtAction(nameof(GetChiTiet), new { id = thietBi.Id }, new
            {
                Success = true,
                Message = "Tạo mới thiết bị y tế thành công.",
                Data = dto
            });
        }

        /// <summary>
        /// API Endpoint cập nhật thông tin thiết bị y tế.
        /// Yêu cầu quyền: Quản trị viên (Admin) hoặc Kỹ sư thiết bị (KySuThietBi).
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi")]
        [HttpPut("{id}")]
        public async Task<IActionResult> CapNhat(Guid id, [FromBody] CapNhatThietBiDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { Success = false, Errors = ModelState });
            }

            var thietBi = await _context.ThietBis.FirstOrDefaultAsync(t => t.Id == id);
            if (thietBi == null)
            {
                return NotFound(new
                {
                    Success = false,
                    Message = "Không tìm thấy thiết bị để cập nhật."
                });
            }

            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Thiết bị đang ở trạng thái Chờ thu hồi, Chờ thanh lý hoặc Đã thanh lý không thể chỉnh sửa."
                });
            }

            if (!Enum.IsDefined(typeof(TrangThaiThietBi), request.TrangThai) || !Enum.IsDefined(typeof(MucDoRuiRo), request.MucDoRuiRo))
            {
                return BadRequest(new { Success = false, Message = "Trạng thái hoặc mức độ rủi ro thiết bị không hợp lệ." });
            }

            if (request.NgayLapDat.Date < request.NgayMua.Date)
            {
                return BadRequest(new { Success = false, Message = "Ngày lắp đặt không được trước ngày mua thiết bị." });
            }

            if (request.TrangThai.IsLockedForOperationalWorkflow())
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Không thể chuyển trực tiếp sang trạng thái Thu hồi / Thanh lý. Vui lòng thực hiện qua quy trình Thanh lý."
                });
            }

            if (request.TrangThai == TrangThaiThietBi.SanSangSuDung || request.TrangThai == TrangThaiThietBi.DangSuDung)
            {
                var resolved = await SecurityAccessExtensions.ResolveSafeDeviceStatusAsync(_context, id, request.TrangThai);
                if (resolved != request.TrangThai)
                {
                    return BadRequest(new
                    {
                        Success = false,
                        Message = "Thiết bị còn phiếu báo hỏng chưa nghiệm thu hoặc lịch bảo trì đang thực hiện, không thể mở khóa sang trạng thái sử dụng."
                    });
                }
            }

            // Kiểm tra trùng Số Serial với thiết bị khác
            var serialExists = await _context.ThietBis.AnyAsync(t => t.Id != id && t.SoSerial.ToLower() == request.SoSerial.Trim().ToLower());
            if (serialExists)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = $"Số serial '{request.SoSerial}' đã trùng với một thiết bị khác."
                });
            }

            // Kiểm tra Khoa phòng tồn tại
            var khoaPhongExists = await _context.KhoaPhongs.AnyAsync(k => k.Id == request.KhoaPhongId);
            if (!khoaPhongExists)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Khoa/Phòng được chọn không tồn tại."
                });
            }

            thietBi.TenThietBi = request.TenThietBi.Trim();
            thietBi.SoSerial = request.SoSerial.Trim();
            thietBi.Model = request.Model.Trim();
            thietBi.HangSanXuat = request.HangSanXuat.Trim();
            thietBi.NgayMua = request.NgayMua;
            thietBi.NgayLapDat = request.NgayLapDat;
            thietBi.KhoaPhongId = request.KhoaPhongId;
            thietBi.TrangThai = request.TrangThai;
            thietBi.MucDoRuiRo = request.MucDoRuiRo;
            thietBi.HoSoDinhKem = request.HoSoDinhKem;
            thietBi.CanKiemDinh = request.CanKiemDinh;
            thietBi.CanHieuChuan = request.CanHieuChuan;
            thietBi.ChuKyKiemDinhThang = request.ChuKyKiemDinhThang > 0 ? request.ChuKyKiemDinhThang : 12;
            thietBi.ChuKyHieuChuanThang = request.ChuKyHieuChuanThang > 0 ? request.ChuKyHieuChuanThang : 12;
            thietBi.QuyChuanKiemDinh = request.QuyChuanKiemDinh?.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Cập nhật thiết bị y tế thành công."
            });
        }

        /// <summary>
        /// API Endpoint xóa thiết bị y tế.
        /// Yêu cầu quyền: Quản trị viên (Admin).
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Xoa(Guid id)
        {
            var thietBi = await _context.ThietBis.FirstOrDefaultAsync(t => t.Id == id);

            if (thietBi == null)
            {
                return NotFound(new
                {
                    Success = false,
                    Message = "Không tìm thấy thiết bị để xóa."
                });
            }

            // Kiểm tra toàn bộ lịch sử vòng đời và tài chính trước khi cho phép xóa vật lý
            bool hasHistory = await _context.LichBaoTris.AnyAsync(x => x.ThietBiId == id)
                || await _context.LichKiemDinhs.AnyAsync(x => x.ThietBiId == id)
                || await _context.PhieuBaoHongs.AnyAsync(x => x.ThietBiId == id)
                || await _context.PhieuBanGiaos.AnyAsync(x => x.ThietBiId == id)
                || await _context.LichSuDieuChuyens.AnyAsync(x => x.ThietBiId == id)
                || await _context.PhieuThanhLys.AnyAsync(x => x.ThietBiId == id)
                || await _context.ThongTinKhauHaos.AnyAsync(x => x.ThietBiId == id)
                || await _context.LichSuDanhGiaLais.AnyAsync(x => x.ThietBiId == id);

            if (hasHistory)
            {
                thietBi.TrangThai = TrangThaiThietBi.DaThanhLy;
                await _context.SaveChangesAsync();
                return Ok(new
                {
                    Success = true,
                    Message = "Thiết bị đã phát sinh lịch sử vòng đời hoặc hồ sơ tài chính nên hệ thống chuyển trạng thái sang 'Đã thanh lý' thay vì xóa để bảo toàn dữ liệu."
                });
            }

            _context.ThietBis.Remove(thietBi);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Đã xóa thiết bị y tế thành công."
            });
        }

        /// <summary>
        /// API Endpoint sinh mã QR định danh nhúng đường dẫn tra cứu thiết bị y tế.
        /// Cho phép mọi cán bộ đã đăng nhập in tem nhãn trong phạm vi khoa phòng được phân quyền.
        /// </summary>
        [HttpPost("tao-qr")]
        public async Task<IActionResult> TaoQRCodeDinhDanh([FromBody] TaoQRCodeRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var maDinhDanh = request.MaDinhDanh.Trim();
                if (User.IsDepartmentScopedRole())
                {
                    var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                    var dev = await _context.ThietBis.AsNoTracking().FirstOrDefaultAsync(t => t.MaDinhDanh.ToLower() == maDinhDanh.ToLower());
                    if (dev != null && (!userKhoaId.HasValue || dev.KhoaPhongId != userKhoaId.Value))
                    {
                        return StatusCode(403, new
                        {
                            Success = false,
                            Message = "Bạn chỉ được in mã QR cho thiết bị thuộc khoa/phòng mình quản lý."
                        });
                    }
                }

                var qrUrl = BuildDeviceQrUrl(maDinhDanh, request.ClientOrigin);
                string qrCodeBase64 = _qrCodeService.GenerateQRCodeBase64(qrUrl);

                return Ok(new
                {
                    Success = true,
                    Message = "Sinh mã QR định danh thiết bị thành công.",
                    Data = new
                    {
                        MaDinhDanh = maDinhDanh,
                        QrUrl = qrUrl,
                        QrCodeBase64 = qrCodeBase64
                    }
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = ex.Message
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    Success = false,
                    Message = "Đã xảy ra lỗi trong quá trình khởi tạo mã QR: " + ex.Message
                });
            }
        }
    }

    /// <summary>
    /// Class DTO nhận thông tin yêu cầu sinh mã QR từ Client.
    /// </summary>
    public class TaoQRCodeRequestDto
    {
        [Required(ErrorMessage = "Mã định danh thiết bị không được để trống")]
        [StringLength(100)]
        public string MaDinhDanh { get; set; } = string.Empty;

        [StringLength(300)]
        public string? ClientOrigin { get; set; }
    }
}
