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
    /// Controller quản lý quy trình 5 bước Thu hồi và Thanh lý thiết bị y tế:
    /// Bước 1: Đề xuất -> Bước 2: Phê duyệt -> Bước 3: Bàn giao về kho (Khóa thiết bị)
    /// -> Bước 4: Quyết định xử lý -> Bước 5: Lưu chứng từ & Xóa sổ tài sản.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ThanhLyController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ThanhLyController(ApplicationDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Lấy danh sách phiếu thu hồi, thanh lý (có tìm kiếm, lọc theo trạng thái, phân trang).
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? search = null,
            [FromQuery] TrangThaiThanhLy? trangThai = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var query = _context.PhieuThanhLys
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

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(p =>
                    (p.SoPhieu != null && p.SoPhieu.ToLower().Contains(s)) ||
                    p.ThietBi.TenThietBi.ToLower().Contains(s) ||
                    p.ThietBi.MaDinhDanh.ToLower().Contains(s) ||
                    (p.NguoiDeXuat != null && p.NguoiDeXuat.ToLower().Contains(s)) ||
                    (p.SoQuyetDinh != null && p.SoQuyetDinh.ToLower().Contains(s)));
            }

            if (trangThai.HasValue)
                query = query.Where(p => p.TrangThai == trangThai.Value);

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(p => p.NgayDeXuat)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var devIds = items.Select(p => p.ThietBiId).Distinct().ToList();
            var khauHaos = await _context.ThongTinKhauHaos
                .Where(k => devIds.Contains(k.ThietBiId))
                .ToDictionaryAsync(k => k.ThietBiId);

            var dtos = items.Select(p =>
            {
                khauHaos.TryGetValue(p.ThietBiId, out var kh);
                return MapToDto(p, kh);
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
        /// Lấy thống kê KPI 5 bước quy trình thu hồi, thanh lý.
        /// </summary>
        [HttpGet("thong-ke")]
        public async Task<IActionResult> GetThongKe()
        {
            var phieuQuery = _context.PhieuThanhLys.AsNoTracking();
            var tbQuery = _context.ThietBis.AsNoTracking();

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (userKhoaId.HasValue)
                {
                    phieuQuery = phieuQuery.Where(p => p.ThietBi.KhoaPhongId == userKhoaId.Value);
                    tbQuery = tbQuery.Where(t => t.KhoaPhongId == userKhoaId.Value);
                }
                else
                {
                    phieuQuery = phieuQuery.Where(_ => false);
                    tbQuery = tbQuery.Where(_ => false);
                }
            }

            var grouped = await phieuQuery
                .GroupBy(p => p.TrangThai)
                .Select(g => new { TrangThai = g.Key, Count = g.Count() })
                .ToListAsync();

            var lockedCount = await tbQuery.CountAsync(t =>
                t.TrangThai == TrangThaiThietBi.ChoThuHoi ||
                t.TrangThai == TrangThaiThietBi.ChoThanhLy ||
                t.TrangThai == TrangThaiThietBi.DaThanhLy);

            return Ok(new
            {
                Success = true,
                Data = new ThanhLyThongKeDto
                {
                    TongDeXuat = grouped.Sum(x => x.Count),
                    ChoDuyet = grouped.Where(x => x.TrangThai == TrangThaiThanhLy.ChoDuyet).Sum(x => x.Count),
                    DaPheDuyet = grouped.Where(x => x.TrangThai == TrangThaiThanhLy.DaPheDuyet).Sum(x => x.Count),
                    DaBanGiaoKho = grouped.Where(x => x.TrangThai == TrangThaiThanhLy.DaBanGiaoKho).Sum(x => x.Count),
                    DaCoQuyetDinh = grouped.Where(x => x.TrangThai == TrangThaiThanhLy.DaCoQuyetDinh).Sum(x => x.Count),
                    HoanThanh = grouped.Where(x => x.TrangThai == TrangThaiThanhLy.HoanThanh).Sum(x => x.Count),
                    DangKhoaSuDung = lockedCount
                }
            });
        }

        /// <summary>
        /// Lấy chi tiết hồ sơ thu hồi, thanh lý theo ID.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var entity = await _context.PhieuThanhLys
                .Include(p => p.ThietBi).ThenInclude(t => t.KhoaPhong)
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == id);

            if (entity == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy hồ sơ thanh lý." });

            if (User.IsDepartmentScopedRole())
            {
                var userKhoaId = await User.GetUserKhoaPhongIdAsync(_context);
                if (!userKhoaId.HasValue || entity.ThietBi.KhoaPhongId != userKhoaId.Value)
                    return StatusCode(403, new { Success = false, Message = "Bạn chỉ được xem hồ sơ thanh lý của khoa/phòng mình." });
            }

            var kh = await _context.ThongTinKhauHaos.AsNoTracking().FirstOrDefaultAsync(k => k.ThietBiId == entity.ThietBiId);
            return Ok(new { Success = true, Data = MapToDto(entity, kh) });
        }

        /// <summary>
        /// BƯỚC 1: Lập đề xuất thu hồi / thanh lý thiết bị.
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePhieuThanhLyDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var thietBi = await _context.ThietBis.FindAsync(dto.ThietBiId);
            if (thietBi == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy thiết bị." });

            // Kiểm tra nếu thiết bị đang trong luồng thu hồi/thanh lý hoặc đã có phiếu chưa hoàn thành
            if (thietBi.TrangThai.IsLockedForOperationalWorkflow())
                return BadRequest(new { Success = false, Message = "Thiết bị này đang trong diện thu hồi hoặc đã thanh lý." });

            if (!Enum.IsDefined(typeof(HinhThucThanhLy), dto.HinhThucXuLy))
                return BadRequest(new { Success = false, Message = "Hình thức xử lý thanh lý không hợp lệ." });

            var daCoPhieu = await _context.PhieuThanhLys.AnyAsync(p =>
                p.ThietBiId == dto.ThietBiId &&
                p.TrangThai != TrangThaiThanhLy.HoanThanh);
            if (daCoPhieu)
                return BadRequest(new { Success = false, Message = "Thiết bị này đang có một hồ sơ thu hồi/thanh lý đang xử lý." });

            // Sinh số phiếu tự động không trùng lặp nếu chưa có
            var soPhieu = dto.SoPhieu?.Trim();
            if (string.IsNullOrWhiteSpace(soPhieu))
            {
                var seq = await _context.PhieuThanhLys.CountAsync(p => p.NgayDeXuat.Year == dto.NgayDeXuat.Year) + 1;
                do
                {
                    soPhieu = $"TL-{dto.NgayDeXuat.Year}-{seq:D3}";
                    seq++;
                } while (await _context.PhieuThanhLys.AnyAsync(p => p.SoPhieu != null && p.SoPhieu.ToLower() == soPhieu.ToLower()));
            }
            else if (await _context.PhieuThanhLys.AnyAsync(p => p.SoPhieu != null && p.SoPhieu.ToLower() == soPhieu.ToLower()))
            {
                return BadRequest(new { Success = false, Message = $"Số phiếu thanh lý '{soPhieu}' đã tồn tại." });
            }

            var phieu = new PhieuThanhLy
            {
                Id = Guid.NewGuid(),
                SoPhieu = soPhieu,
                ThietBiId = dto.ThietBiId,
                NgayDeXuat = dto.NgayDeXuat,
                NguoiDeXuat = dto.NguoiDeXuat?.Trim(),
                LyDoThanhLy = dto.LyDoThanhLy.Trim(),
                HinhThucXuLy = dto.HinhThucXuLy,
                TrangThai = TrangThaiThanhLy.ChoDuyet
            };

            _context.PhieuThanhLys.Add(phieu);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã lập đề xuất thu hồi/thanh lý thành công (Số hồ sơ: {phieu.SoPhieu}).",
                Data = new { id = phieu.Id, soPhieu = phieu.SoPhieu }
            });
        }

        /// <summary>
        /// BƯỚC 2: Phê duyệt đề xuất thanh lý từ Ban Giám đốc / Hội đồng chuyên môn.
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpPut("{id}/phe-duyet")]
        public async Task<IActionResult> PheDuyet(Guid id, [FromBody] PheDuyetThanhLyDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var phieu = await _context.PhieuThanhLys
                .Include(p => p.ThietBi)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (phieu == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy hồ sơ thanh lý." });

            if (phieu.TrangThai != TrangThaiThanhLy.ChoDuyet)
                return BadRequest(new { Success = false, Message = "Chỉ có thể phê duyệt hồ sơ đang ở trạng thái 'Chờ duyệt'." });

            var ngayPheDuyet = dto.NgayPheDuyet ?? DateTime.Now;
            if (ngayPheDuyet.Date < phieu.NgayDeXuat.Date)
                return BadRequest(new { Success = false, Message = "Ngày phê duyệt không được trước ngày lập đề xuất." });

            phieu.TrangThai = TrangThaiThanhLy.DaPheDuyet;
            phieu.NguoiPheDuyet = dto.NguoiPheDuyet.Trim();
            phieu.NgayPheDuyet = ngayPheDuyet;
            phieu.YKienPheDuyet = dto.YKienPheDuyet?.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã phê duyệt đề xuất thanh lý [{phieu.SoPhieu}]. Chuyển sang bước Bàn giao về kho thu hồi."
            });
        }

        /// <summary>
        /// BƯỚC 3: Ghi nhận bàn giao thiết bị về kho thu hồi.
        /// Thiết bị thu hồi chuyển trạng thái Chờ thu hồi và BỊ KHÓA không cho phân công sử dụng!
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPut("{id}/ban-giao-kho")]
        public async Task<IActionResult> BanGiaoKho(Guid id, [FromBody] BanGiaoKhoDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var phieu = await _context.PhieuThanhLys
                .Include(p => p.ThietBi)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (phieu == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy hồ sơ thanh lý." });

            if (phieu.TrangThai != TrangThaiThanhLy.DaPheDuyet)
                return BadRequest(new { Success = false, Message = "Hồ sơ phải được phê duyệt trước khi lập biên bản bàn giao về kho." });

            var minDate = (phieu.NgayPheDuyet ?? phieu.NgayDeXuat).Date;
            if (dto.NgayBanGiaoKho.Date < minDate)
                return BadRequest(new { Success = false, Message = "Ngày bàn giao kho không được trước ngày phê duyệt." });

            phieu.TrangThai = TrangThaiThanhLy.DaBanGiaoKho;
            phieu.NgayBanGiaoKho = dto.NgayBanGiaoKho;
            phieu.NguoiBanGiao = dto.NguoiBanGiao.Trim();
            phieu.NguoiTiepNhanKho = dto.NguoiTiepNhanKho.Trim();
            phieu.KhoThuHoi = dto.KhoThuHoi?.Trim() ?? "Kho vật tư thu hồi - Phòng Vật tư TBYT";
            phieu.TinhTrangKhiThuHoi = dto.TinhTrangKhiThuHoi?.Trim();
            phieu.BienBanBanGiaoKho = dto.BienBanBanGiaoKho?.Trim();

            // QUAN TRỌNG: Thiết bị thu hồi phải chuyển trạng thái để không tiếp tục được phân công sử dụng
            phieu.ThietBi.TrangThai = TrangThaiThietBi.ChoThuHoi;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã tiếp nhận bàn giao thiết bị [{phieu.ThietBi.MaDinhDanh}] về kho thu hồi. Thiết bị đã chuyển trạng thái 'Chờ thu hồi' và bị KHÓA hoàn toàn việc phân công sử dụng."
            });
        }

        /// <summary>
        /// BƯỚC 4: Ban hành quyết định xử lý (Bán đấu giá / Tiêu hủy nguy hại / Tận dụng linh kiện).
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpPut("{id}/quyet-dinh")]
        public async Task<IActionResult> QuyetDinhXuLy(Guid id, [FromBody] QuyetDinhXuLyDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var phieu = await _context.PhieuThanhLys
                .Include(p => p.ThietBi)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (phieu == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy hồ sơ thanh lý." });

            if (phieu.TrangThai != TrangThaiThanhLy.DaBanGiaoKho)
                return BadRequest(new { Success = false, Message = "Thiết bị phải được bàn giao về kho thu hồi trước khi ban hành Quyết định xử lý." });

            if (!Enum.IsDefined(typeof(HinhThucThanhLy), dto.HinhThucXuLy))
                return BadRequest(new { Success = false, Message = "Hình thức xử lý không hợp lệ." });

            if (dto.GiaTriUocTinhThuHoi.HasValue && dto.GiaTriUocTinhThuHoi.Value < 0)
                return BadRequest(new { Success = false, Message = "Giá trị ước tính thu hồi không được âm." });

            var minDate = (phieu.NgayBanGiaoKho ?? phieu.NgayPheDuyet ?? phieu.NgayDeXuat).Date;
            if (dto.NgayQuyetDinh.Date < minDate)
                return BadRequest(new { Success = false, Message = "Ngày ra quyết định không được trước ngày bàn giao kho thu hồi." });

            phieu.TrangThai = TrangThaiThanhLy.DaCoQuyetDinh;
            phieu.SoQuyetDinh = dto.SoQuyetDinh.Trim();
            phieu.NgayQuyetDinh = dto.NgayQuyetDinh;
            phieu.NguoiKyQuyetDinh = dto.NguoiKyQuyetDinh.Trim();
            phieu.HoiDongXuLy = dto.HoiDongXuLy?.Trim();
            phieu.HinhThucXuLy = dto.HinhThucXuLy;
            phieu.GiaTriUocTinhThuHoi = dto.GiaTriUocTinhThuHoi;
            phieu.NoiDungQuyetDinh = dto.NoiDungQuyetDinh?.Trim();

            // Thiết bị chuyển sang Chờ thanh lý thực tế
            phieu.ThietBi.TrangThai = TrangThaiThietBi.ChoThanhLy;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã ban hành Quyết định xử lý số [{phieu.SoQuyetDinh}]. Chuyển sang bước Thực hiện & Lưu chứng từ."
            });
        }

        /// <summary>
        /// BƯỚC 5: Lưu chứng từ thanh lý (Hóa đơn, biên bản hủy, nộp ngân sách) và Xóa sổ tài sản.
        /// Thiết bị chuyển trạng thái Đã thanh lý (xóa sổ kế toán).
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpPut("{id}/hoan-thanh")]
        public async Task<IActionResult> HoanThanh(Guid id, [FromBody] HoanThanhThanhLyDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { Success = false, Errors = ModelState });

            var phieu = await _context.PhieuThanhLys
                .Include(p => p.ThietBi)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (phieu == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy hồ sơ thanh lý." });

            if (phieu.TrangThai != TrangThaiThanhLy.DaCoQuyetDinh)
                return BadRequest(new { Success = false, Message = "Hồ sơ phải có Quyết định xử lý trước khi lưu chứng từ và hoàn tất xóa sổ." });

            if (dto.GiaTriThucTeThuHoi.HasValue && dto.GiaTriThucTeThuHoi.Value < 0)
                return BadRequest(new { Success = false, Message = "Giá trị thực tế thu hồi không được âm." });

            var minDate = (phieu.NgayQuyetDinh ?? phieu.NgayBanGiaoKho ?? phieu.NgayDeXuat).Date;
            if (dto.NgayHoanThanh.Date < minDate)
                return BadRequest(new { Success = false, Message = "Ngày hoàn tất xóa sổ không được trước ngày ban hành quyết định." });

            phieu.TrangThai = TrangThaiThanhLy.HoanThanh;
            phieu.NgayHoanThanh = dto.NgayHoanThanh;
            phieu.NguoiThucHien = dto.NguoiThucHien.Trim();
            phieu.GiaTriThucTeThuHoi = dto.GiaTriThucTeThuHoi;
            phieu.DonViTiepNhanXuLy = dto.DonViTiepNhanXuLy?.Trim();
            phieu.ChungTuDinhKem = dto.ChungTuDinhKem?.Trim();
            phieu.GhiChuXoaSo = dto.GhiChuXoaSo?.Trim();

            // Cập nhật trạng thái thiết bị thành ĐÃ THANH LÝ và đóng sổ khấu hao kế toán nếu có
            phieu.ThietBi.TrangThai = TrangThaiThietBi.DaThanhLy;
            var khauHao = await _context.ThongTinKhauHaos.FirstOrDefaultAsync(k => k.ThietBiId == phieu.ThietBiId);
            if (khauHao != null)
            {
                khauHao.TrangThai = TrangThaiKhauHao.DaHetKhauHao;
                khauHao.GiaTriConLai = 0;
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = $"Đã lưu đầy đủ chứng từ và hoàn tất quy trình xóa sổ thiết bị [{phieu.ThietBi.MaDinhDanh}]."
            });
        }

        /// <summary>
        /// Hủy bỏ hồ sơ thanh lý (chỉ được hủy khi đang ở trạng thái Chờ duyệt).
        /// </summary>
        [Authorize(Roles = "Admin,KeToanTaiSan")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var phieu = await _context.PhieuThanhLys
                .Include(p => p.ThietBi)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (phieu == null)
                return NotFound(new { Success = false, Message = "Không tìm thấy hồ sơ thanh lý." });

            if (phieu.TrangThai == TrangThaiThanhLy.HoanThanh)
                return BadRequest(new { Success = false, Message = "Hồ sơ đã hoàn tất xóa sổ không thể hủy bỏ." });

            // Khôi phục trạng thái an toàn cho thiết bị nếu đã bị khóa ở bước 3 hoặc bước 4
            if (phieu.ThietBi.TrangThai == TrangThaiThietBi.ChoThuHoi || phieu.ThietBi.TrangThai == TrangThaiThietBi.ChoThanhLy)
            {
                phieu.ThietBi.TrangThai = await SecurityAccessExtensions.ResolveSafeDeviceStatusAsync(
                    _context, phieu.ThietBiId, TrangThaiThietBi.SanSangSuDung);
            }

            _context.PhieuThanhLys.Remove(phieu);
            await _context.SaveChangesAsync();

            return Ok(new { Success = true, Message = "Đã hủy bỏ đề xuất thanh lý thành công." });
        }

        /// <summary>
        /// Nạp bộ dữ liệu kiểm thử đầy đủ 5 bước quy trình thu hồi, thanh lý (chỉ áp dụng khi chưa có dữ liệu).
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPost("nap-mau-du-lieu")]
        public async Task<IActionResult> NapMauDuLieu()
        {
            if (await _context.PhieuThanhLys.AnyAsync())
            {
                return BadRequest(new { Success = false, Message = "Hệ thống đã có hồ sơ thu hồi/thanh lý. Chức năng nạp mẫu không ghi đè dữ liệu hiện có." });
            }

            var devices = await _context.ThietBis.ToListAsync();
            if (devices.Count < 5)
            {
                return BadRequest(new { Success = false, Message = "Chưa đủ danh mục thiết bị để nạp mẫu 5 bước." });
            }

            var sampleRecords = new List<PhieuThanhLy>
            {
                // Bước 1: Đề xuất thanh lý
                new PhieuThanhLy
                {
                    Id = Guid.NewGuid(),
                    SoPhieu = "TL-2026-001",
                    ThietBiId = devices[0].Id,
                    NgayDeXuat = DateTime.Now.AddDays(-10),
                    NguoiDeXuat = "KS. Nguyễn Văn Kỹ (Phòng VTTBYT)",
                    LyDoThanhLy = "Thiết bị vận hành trên 10 năm, bo mạch phát cao tần cháy hỏng hoàn toàn không thể phục hồi, linh kiện phụ tùng hãng đã ngừng sản xuất (EOL).",
                    HinhThucXuLy = HinhThucThanhLy.Ban,
                    TrangThai = TrangThaiThanhLy.ChoDuyet
                },
                // Bước 2: Đã phê duyệt đề xuất
                new PhieuThanhLy
                {
                    Id = Guid.NewGuid(),
                    SoPhieu = "TL-2026-002",
                    ThietBiId = devices[1].Id,
                    NgayDeXuat = DateTime.Now.AddDays(-18),
                    NguoiDeXuat = "KS. Trần Quốc Tuấn",
                    LyDoThanhLy = "Máy siêu âm xách tay hỏng khối nguồn và chập đầu dò âm đạo, chi phí sửa chữa vượt quá 75% giá trị tài sản mới.",
                    HinhThucXuLy = HinhThucThanhLy.TanDungLinhKien,
                    TrangThai = TrangThaiThanhLy.DaPheDuyet,
                    NgayPheDuyet = DateTime.Now.AddDays(-14),
                    NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng (Giám đốc Bệnh viện)",
                    YKienPheDuyet = "Đồng ý đề xuất thanh lý. Giao Phòng VTTBYT phối hợp Khoa Cấp cứu lập thủ tục tiếp nhận bàn giao về kho thu hồi tập trung để rã xác lấy linh kiện phụ tùng thay thế."
                },
                // Bước 3: Đã bàn giao về kho thu hồi (Thiết bị chuyển Chờ thu hồi & Khóa sử dụng)
                new PhieuThanhLy
                {
                    Id = Guid.NewGuid(),
                    SoPhieu = "TL-2026-003",
                    ThietBiId = devices[2].Id,
                    NgayDeXuat = DateTime.Now.AddDays(-28),
                    NguoiDeXuat = "CN. Lê Minh Hoàng (Khoa Hồi sức tích cực)",
                    LyDoThanhLy = "Monitor theo dõi bệnh nhân 5 thông số bị rò điện áp xung, khối đo SpO2 chập cháy nổ, không đảm bảo an toàn tính mạng người bệnh.",
                    HinhThucXuLy = HinhThucThanhLy.TieuHuy,
                    TrangThai = TrangThaiThanhLy.DaBanGiaoKho,
                    NgayPheDuyet = DateTime.Now.AddDays(-24),
                    NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng (Giám đốc BV)",
                    YKienPheDuyet = "Nhất trí chủ trương thu hồi khẩn cấp, đưa về kho cách ly niêm phong ngay.",
                    NgayBanGiaoKho = DateTime.Now.AddDays(-20),
                    NguoiBanGiao = "CN. Lê Minh Hoàng (Khoa Hồi sức ICU)",
                    NguoiTiepNhanKho = "ThS. Đỗ Hoàng Long (Thủ kho VTTBYT)",
                    KhoThuHoi = "Kho tài sản thu hồi cách ly tầng 1 - Khu Kỹ thuật",
                    TinhTrangKhiThuHoi = "Đã ngắt nguồn điện, tháo dỡ các sensor, dán tem NIÊM PHONG CẤM PHÂN CÔNG SỬ DỤNG số NP-0492/2026.",
                    BienBanBanGiaoKho = "/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf"
                },
                // Bước 4: Đã có quyết định xử lý
                new PhieuThanhLy
                {
                    Id = Guid.NewGuid(),
                    SoPhieu = "TL-2026-004",
                    ThietBiId = devices[3].Id,
                    NgayDeXuat = DateTime.Now.AddDays(-42),
                    NguoiDeXuat = "KS. Nguyễn Văn Kỹ",
                    LyDoThanhLy = "Hệ thống chụp X-Quang di động bóng phát tia bị suy giảm cường độ phát xạ, tấm cảm biến FPD hỏng điểm ảnh hàng loạt.",
                    HinhThucXuLy = HinhThucThanhLy.Ban,
                    TrangThai = TrangThaiThanhLy.DaCoQuyetDinh,
                    NgayPheDuyet = DateTime.Now.AddDays(-38),
                    NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng",
                    YKienPheDuyet = "Chấp thuận thanh lý theo hình thức bán đấu giá tài sản công thu nộp ngân sách.",
                    NgayBanGiaoKho = DateTime.Now.AddDays(-32),
                    NguoiBanGiao = "BS. Phạm Văn Nam (Trưởng khoa CĐHA)",
                    NguoiTiepNhanKho = "ThS. Đỗ Hoàng Long (Thủ kho)",
                    KhoThuHoi = "Kho thiết bị thanh lý Bệnh viện",
                    TinhTrangKhiThuHoi = "Đã tháo dỡ an toàn, chì cản xạ nguyên vẹn, niêm phong kho bảo quản.",
                    BienBanBanGiaoKho = "/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf",
                    SoQuyetDinh = "142/QĐ-BV-TBYT",
                    NgayQuyetDinh = DateTime.Now.AddDays(-10),
                    NguoiKyQuyetDinh = "PGS.TS. Lê Đình Hoàng (Giám đốc BV)",
                    HoiDongXuLy = "Hội đồng xử lý tài sản công BV gồm Ban Giám đốc, Phòng Tài chính - Kế toán, Phòng VTTBYT, Ban Thanh tra nhân dân",
                    GiaTriUocTinhThuHoi = 45000000m,
                    NoiDungQuyetDinh = "Ban hành Quyết định phê duyệt phương án bán đấu giá công khai phế liệu và kim loại màu thu hồi, giá khởi điểm 45.000.000 VNĐ."
                },
                // Bước 5: Hoàn tất xử lý, lưu chứng từ & xóa sổ
                new PhieuThanhLy
                {
                    Id = Guid.NewGuid(),
                    SoPhieu = "TL-2025-088",
                    ThietBiId = devices[4].Id,
                    NgayDeXuat = new DateTime(2025, 10, 10),
                    NguoiDeXuat = "KS. Nguyễn Văn Kỹ",
                    LyDoThanhLy = "Hỏng rotor và motor quay chính sau 10 năm khai thác liên tục, hết niên hạn sử dụng.",
                    HinhThucXuLy = HinhThucThanhLy.TieuHuy,
                    TrangThai = TrangThaiThanhLy.HoanThanh,
                    NgayPheDuyet = new DateTime(2025, 10, 15),
                    NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng",
                    YKienPheDuyet = "Phê duyệt xử lý tiêu hủy theo quy chuẩn rác thải kỹ thuật y tế độc hại.",
                    NgayBanGiaoKho = new DateTime(2025, 10, 20),
                    NguoiBanGiao = "KTV. Lê Thị Mai",
                    NguoiTiepNhanKho = "ThS. Đỗ Hoàng Long",
                    KhoThuHoi = "Kho tập kết vật tư hư hỏng",
                    TinhTrangKhiThuHoi = "Đã ngắt điện, tách rời buồng quay.",
                    BienBanBanGiaoKho = "/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf",
                    SoQuyetDinh = "328/QĐ-BV-TBYT",
                    NgayQuyetDinh = new DateTime(2025, 11, 01),
                    NguoiKyQuyetDinh = "PGS.TS. Lê Đình Hoàng",
                    HoiDongXuLy = "Hội đồng thanh lý Bệnh viện và Sở Y tế",
                    GiaTriUocTinhThuHoi = 5000000m,
                    NoiDungQuyetDinh = "Tiêu hủy an toàn môi trường và thu hồi xác kim loại phế liệu.",
                    NgayHoanThanh = new DateTime(2025, 11, 20),
                    NguoiThucHien = "CN. Phạm Thanh Thảo (Kế toán tài sản)",
                    GiaTriThucTeThuHoi = 5200000m,
                    DonViTiepNhanXuLy = "Công ty CP Môi trường Đô thị & Xử lý chất thải y tế URENCO",
                    ChungTuDinhKem = "[{\"ten\":\"BienBan_TieuHuy_URENCO.pdf\",\"url\":\"/uploads/samples/BienBan_TieuHuy.pdf\"},{\"ten\":\"HoaDon_ThanhLy_00912.pdf\",\"url\":\"/uploads/samples/HoaDon_ThanhLy.pdf\"},{\"ten\":\"GiayNopTien_KhoBac_NganSach.pdf\",\"url\":\"/uploads/samples/GiayNopTien.pdf\"}]",
                    GhiChuXoaSo = "Đã nộp 5.200.000 VNĐ vào tài khoản tạm giữ Kho bạc Nhà nước, kế toán đã thực hiện bút toán xóa sổ tài sản cố định số thẻ TSCĐ-00192."
                }
            };

            devices[0].TrangThai = TrangThaiThietBi.SanSangSuDung;
            devices[1].TrangThai = TrangThaiThietBi.DangSuDung;
            devices[2].TrangThai = TrangThaiThietBi.ChoThuHoi;
            devices[3].TrangThai = TrangThaiThietBi.ChoThanhLy;
            devices[4].TrangThai = TrangThaiThietBi.DaThanhLy;

            _context.PhieuThanhLys.AddRange(sampleRecords);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                Success = true,
                Message = "Đã nạp thành công bộ 5 hồ sơ mẫu quy trình Thu hồi & Thanh lý thiết bị y tế khép kín!",
                Count = sampleRecords.Count
            });
        }

        private static PhieuThanhLyDto MapToDto(PhieuThanhLy p, ThongTinKhauHao? kh = null)
        {
            var tb = p.ThietBi;
            var isLocked = tb != null && (
                tb.TrangThai == TrangThaiThietBi.ChoThuHoi ||
                tb.TrangThai == TrangThaiThietBi.ChoThanhLy ||
                tb.TrangThai == TrangThaiThietBi.DaThanhLy);

            return new PhieuThanhLyDto
            {
                Id = p.Id,
                SoPhieu = p.SoPhieu,
                ThietBiId = p.ThietBiId,
                MaDinhDanh = tb?.MaDinhDanh ?? "",
                TenThietBi = tb?.TenThietBi ?? "",
                Model = tb?.Model,
                SoSerial = tb?.SoSerial,
                TenKhoa = tb?.KhoaPhong?.TenKhoa ?? "Chưa phân bổ",
                NguyenGia = kh?.NguyenGia ?? 0,
                GiaTriConLai = kh?.GiaTriConLai ?? 0,

                // Bước 1
                NgayDeXuat = p.NgayDeXuat,
                NguoiDeXuat = p.NguoiDeXuat,
                LyDoThanhLy = p.LyDoThanhLy,
                HinhThucXuLy = p.HinhThucXuLy,
                HinhThucXuLyText = p.HinhThucXuLy switch
                {
                    HinhThucThanhLy.Ban => "Bán đấu giá / Thanh lý",
                    HinhThucThanhLy.TieuHuy => "Tiêu hủy chất thải y tế",
                    HinhThucThanhLy.TanDungLinhKien => "Tận dụng linh kiện / Phụ tùng",
                    _ => "Bán thanh lý"
                },

                // Bước 2
                NgayPheDuyet = p.NgayPheDuyet,
                NguoiPheDuyet = p.NguoiPheDuyet,
                YKienPheDuyet = p.YKienPheDuyet,

                // Bước 3
                NgayBanGiaoKho = p.NgayBanGiaoKho,
                NguoiBanGiao = p.NguoiBanGiao,
                NguoiTiepNhanKho = p.NguoiTiepNhanKho,
                KhoThuHoi = p.KhoThuHoi,
                TinhTrangKhiThuHoi = p.TinhTrangKhiThuHoi,
                BienBanBanGiaoKho = p.BienBanBanGiaoKho,

                // Bước 4
                SoQuyetDinh = p.SoQuyetDinh,
                NgayQuyetDinh = p.NgayQuyetDinh,
                NguoiKyQuyetDinh = p.NguoiKyQuyetDinh,
                HoiDongXuLy = p.HoiDongXuLy,
                GiaTriUocTinhThuHoi = p.GiaTriUocTinhThuHoi,
                NoiDungQuyetDinh = p.NoiDungQuyetDinh,

                // Bước 5
                NgayHoanThanh = p.NgayHoanThanh,
                NguoiThucHien = p.NguoiThucHien,
                GiaTriThucTeThuHoi = p.GiaTriThucTeThuHoi,
                DonViTiepNhanXuLy = p.DonViTiepNhanXuLy,
                ChungTuDinhKem = p.ChungTuDinhKem,
                GhiChuXoaSo = p.GhiChuXoaSo,

                // Trạng thái & Khóa
                TrangThai = p.TrangThai,
                TrangThaiText = p.TrangThai switch
                {
                    TrangThaiThanhLy.ChoDuyet => "1. Chờ phê duyệt đề xuất",
                    TrangThaiThanhLy.DaPheDuyet => "2. Đã duyệt - Chờ bàn giao kho",
                    TrangThaiThanhLy.DaBanGiaoKho => "3. Đã về kho - Khóa sử dụng",
                    TrangThaiThanhLy.DaCoQuyetDinh => "4. Đã có quyết định xử lý",
                    TrangThaiThanhLy.HoanThanh => "5. Đã lưu chứng từ & Xóa sổ",
                    _ => "Chờ duyệt"
                },
                TrangThaiThietBi = tb?.TrangThai ?? TrangThaiThietBi.SanSangSuDung,
                TrangThaiThietBiText = tb?.TrangThai switch
                {
                    TrangThaiThietBi.SanSangSuDung => "Sẵn sàng sử dụng",
                    TrangThaiThietBi.DangSuDung => "Đang sử dụng",
                    TrangThaiThietBi.DangBaoTri => "Đang bảo trì",
                    TrangThaiThietBi.DangSuaChua => "Đang sửa chữa",
                    TrangThaiThietBi.ChoThuHoi => "Chờ thu hồi (Khóa sử dụng)",
                    TrangThaiThietBi.ChoThanhLy => "Chờ thanh lý (Khóa sử dụng)",
                    TrangThaiThietBi.DaThanhLy => "Đã thanh lý (Đã xóa sổ)",
                    _ => "Không xác định"
                },
                KhoaPhanCongSuDung = isLocked
            };
        }
    }
}
