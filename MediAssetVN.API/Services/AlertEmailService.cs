using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading.Tasks;
using MediAssetVN.API.Data;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace MediAssetVN.API.Services
{
    public class AlertEmailResult
    {
        public bool Sent { get; set; }
        public string Message { get; set; } = string.Empty;
        public List<string> Recipients { get; set; } = new();
        public int BaoHongCount { get; set; }
        public int BaoTriCount { get; set; }
        public int KiemDinhCount { get; set; }
        public int HopDongCount { get; set; }
    }

    public interface IAlertEmailService
    {
        Task<AlertEmailResult> SendAlertDigestAsync(
            string? customRecipientEmail = null,
            bool includeBaoHong = true,
            bool includeBaoTri = true,
            bool includeKiemDinh = true,
            bool includeHopDong = true);

        Task SendUrgentBreakdownAlertAsync(PhieuBaoHong phieu, ThietBi thietBi);
    }

    /// <summary>
    /// Dịch vụ tổng hợp cảnh báo thiết bị y tế và gửi thông báo tự động qua Email SMTP.
    /// </summary>
    public class AlertEmailService : IAlertEmailService
    {
        private readonly ApplicationDbContext _context;
        private readonly IEmailService _emailService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AlertEmailService> _logger;

        public AlertEmailService(
            ApplicationDbContext context,
            IEmailService emailService,
            IConfiguration configuration,
            ILogger<AlertEmailService> logger)
        {
            _context = context;
            _emailService = emailService;
            _configuration = configuration;
            _logger = logger;
        }

        private async Task<List<string>> ResolveRecipientsAsync(string? customRecipientEmail)
        {
            if (!string.IsNullOrWhiteSpace(customRecipientEmail))
            {
                return customRecipientEmail
                    .Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Where(e => e.Contains('@'))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();
            }

            var recipients = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            var configuredList = _configuration["EmailSettings:AlertRecipients"];
            if (!string.IsNullOrWhiteSpace(configuredList))
            {
                foreach (var item in configuredList.Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
                {
                    if (item.Contains('@'))
                    {
                        recipients.Add(item);
                    }
                }
            }

            // Lấy các email thật của Quản trị viên và Kỹ sư thiết bị (bỏ qua địa chỉ mẫu nội bộ @mediasset.vn)
            var staffEmails = await (
                from u in _context.Users.AsNoTracking()
                join ur in _context.UserRoles.AsNoTracking() on u.Id equals ur.UserId
                join r in _context.Roles.AsNoTracking() on ur.RoleId equals r.Id
                where (r.Name == "Admin" || r.Name == "KySuThietBi")
                      && u.Email != null
                      && !u.Email.EndsWith("@mediasset.vn")
                select u.Email!
            ).Distinct().ToListAsync();

            foreach (var email in staffEmails)
            {
                recipients.Add(email);
            }

            if (recipients.Count == 0)
            {
                var senderFallback = _configuration["EmailSettings:SenderEmail"];
                if (!string.IsNullOrWhiteSpace(senderFallback))
                {
                    recipients.Add(senderFallback.Trim());
                }
            }

            return recipients.ToList();
        }

        public async Task<AlertEmailResult> SendAlertDigestAsync(
            string? customRecipientEmail = null,
            bool includeBaoHong = true,
            bool includeBaoTri = true,
            bool includeKiemDinh = true,
            bool includeHopDong = true)
        {
            var now = DateTime.UtcNow.Date;
            var thirtyDaysLater = now.AddDays(30);

            var baoHongList = includeBaoHong
                ? await _context.PhieuBaoHongs
                    .AsNoTracking()
                    .Include(p => p.ThietBi).ThenInclude(t => t.KhoaPhong)
                    .Where(p => !p.DaXuLy)
                    .OrderByDescending(p => p.MucDoUuTien)
                    .ThenByDescending(p => p.NgayBao)
                    .Take(15)
                    .ToListAsync()
                : new List<PhieuBaoHong>();

            var baoTriList = includeBaoTri
                ? await _context.LichBaoTris
                    .AsNoTracking()
                    .Include(b => b.ThietBi).ThenInclude(t => t.KhoaPhong)
                    .Where(b => b.TrangThai != TrangThaiBaoTri.HoanThanh
                             && b.TrangThai != TrangThaiBaoTri.DaHuy
                             && b.NgayBaoTriDuKien <= now.AddDays(15))
                    .OrderBy(b => b.NgayBaoTriDuKien)
                    .Take(15)
                    .ToListAsync()
                : new List<LichBaoTri>();

            var kiemDinhList = includeKiemDinh
                ? await _context.LichKiemDinhs
                    .AsNoTracking()
                    .Include(k => k.ThietBi).ThenInclude(t => t.KhoaPhong)
                    .Where(k => k.NgayHetHan <= thirtyDaysLater)
                    .OrderBy(k => k.NgayHetHan)
                    .Take(15)
                    .ToListAsync()
                : new List<LichKiemDinh>();

            var hopDongList = includeHopDong
                ? await _context.HopDongBaoHanhs
                    .AsNoTracking()
                    .Where(h => h.NgayKetThuc <= thirtyDaysLater)
                    .OrderBy(h => h.NgayKetThuc)
                    .Take(15)
                    .ToListAsync()
                : new List<HopDongBaoHanh>();

            var totalAlerts = baoHongList.Count + baoTriList.Count + kiemDinhList.Count + hopDongList.Count;
            if (totalAlerts == 0)
            {
                return new AlertEmailResult
                {
                    Sent = false,
                    Message = "Hiện không có cảnh báo sự cố, bảo trì, kiểm định hoặc hợp đồng đến hạn nào cần gửi."
                };
            }

            var recipients = await ResolveRecipientsAsync(customRecipientEmail);
            if (recipients.Count == 0)
            {
                return new AlertEmailResult
                {
                    Sent = false,
                    Message = "Chưa có địa chỉ Email nhận cảnh báo hợp lệ."
                };
            }

            var sb = new StringBuilder();
            sb.Append("<div style='font-family: Arial, sans-serif; max-width: 720px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;'>");
            sb.Append("<div style='background: #b91c1c; color: #ffffff; padding: 18px 24px;'>");
            sb.Append($"<h2 style='margin: 0; font-size: 18px;'>MediAssetVN - Báo cáo Cảnh báo Thiết bị Y tế ({DateTime.Now:dd/MM/yyyy HH:mm})</h2>");
            sb.Append("</div>");
            sb.Append("<div style='padding: 20px 24px; color: #1e293b; line-height: 1.55;'>");
            sb.Append($"<p>Hệ thống ghi nhận tổng cộng <strong>{totalAlerts}</strong> mục cảnh báo cần theo dõi và xử lý kịp thời:</p>");
            sb.Append("<ul>");
            if (includeBaoHong) sb.Append($"<li><strong>Sự cố hỏng hóc chờ xử lý:</strong> {baoHongList.Count} phiếu</li>");
            if (includeBaoTri) sb.Append($"<li><strong>Lịch bảo trì quá hạn hoặc sắp tới:</strong> {baoTriList.Count} lịch</li>");
            if (includeKiemDinh) sb.Append($"<li><strong>Hồ sơ kiểm định quá hạn hoặc sắp hết hạn:</strong> {kiemDinhList.Count} hồ sơ</li>");
            if (includeHopDong) sb.Append($"<li><strong>Hợp đồng bảo hành sắp hết hoặc đã hết hạn:</strong> {hopDongList.Count} hợp đồng</li>");
            sb.Append("</ul>");

            if (baoHongList.Count > 0)
            {
                sb.Append("<h3 style='color: #b91c1c; margin-top: 18px;'>1. Sự cố hỏng hóc đang chờ xử lý</h3>");
                sb.Append("<table style='width: 100%; border-collapse: collapse; font-size: 13px;'>");
                sb.Append("<tr style='background: #fef2f2; text-align: left;'><th style='padding: 6px; border: 1px solid #fecaca;'>Thiết bị</th><th style='padding: 6px; border: 1px solid #fecaca;'>Khoa / Phòng</th><th style='padding: 6px; border: 1px solid #fecaca;'>Mức độ</th><th style='padding: 6px; border: 1px solid #fecaca;'>Mô tả lỗi</th></tr>");
                foreach (var p in baoHongList)
                {
                    var mucDo = p.MucDoUuTien == MucDoUuTien.KhanCap ? "Khẩn cấp" : p.MucDoUuTien == MucDoUuTien.Cao ? "Cao" : p.MucDoUuTien == MucDoUuTien.TrungBinh ? "Trung bình" : "Thấp";
                    sb.Append($"<tr><td style='padding: 6px; border: 1px solid #e2e8f0;'>[{WebUtility.HtmlEncode(p.ThietBi?.MaDinhDanh)}] {WebUtility.HtmlEncode(p.ThietBi?.TenThietBi)}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{WebUtility.HtmlEncode(p.ThietBi?.KhoaPhong?.TenKhoa ?? "-")}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'><strong>{mucDo}</strong></td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{WebUtility.HtmlEncode(p.MoTaLoi)}</td></tr>");
                }
                sb.Append("</table>");
            }

            if (baoTriList.Count > 0)
            {
                sb.Append("<h3 style='color: #d97706; margin-top: 18px;'>2. Lịch bảo trì quá hạn hoặc sắp đến hạn</h3>");
                sb.Append("<table style='width: 100%; border-collapse: collapse; font-size: 13px;'>");
                sb.Append("<tr style='background: #fffbeb; text-align: left;'><th style='padding: 6px; border: 1px solid #fde68a;'>Thiết bị</th><th style='padding: 6px; border: 1px solid #fde68a;'>Khoa / Phòng</th><th style='padding: 6px; border: 1px solid #fde68a;'>Ngày dự kiến</th></tr>");
                foreach (var b in baoTriList)
                {
                    sb.Append($"<tr><td style='padding: 6px; border: 1px solid #e2e8f0;'>[{WebUtility.HtmlEncode(b.ThietBi?.MaDinhDanh)}] {WebUtility.HtmlEncode(b.ThietBi?.TenThietBi)}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{WebUtility.HtmlEncode(b.ThietBi?.KhoaPhong?.TenKhoa ?? "-")}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{b.NgayBaoTriDuKien:dd/MM/yyyy}</td></tr>");
                }
                sb.Append("</table>");
            }

            if (kiemDinhList.Count > 0)
            {
                sb.Append("<h3 style='color: #0369a1; margin-top: 18px;'>3. Kiểm định và Hiệu chuẩn sắp hết hạn hoặc quá hạn</h3>");
                sb.Append("<table style='width: 100%; border-collapse: collapse; font-size: 13px;'>");
                sb.Append("<tr style='background: #f0f9ff; text-align: left;'><th style='padding: 6px; border: 1px solid #bae6fd;'>Thiết bị</th><th style='padding: 6px; border: 1px solid #bae6fd;'>Đơn vị kiểm định</th><th style='padding: 6px; border: 1px solid #bae6fd;'>Ngày hết hạn</th></tr>");
                foreach (var k in kiemDinhList)
                {
                    sb.Append($"<tr><td style='padding: 6px; border: 1px solid #e2e8f0;'>[{WebUtility.HtmlEncode(k.ThietBi?.MaDinhDanh)}] {WebUtility.HtmlEncode(k.ThietBi?.TenThietBi)}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{WebUtility.HtmlEncode(k.DonViKiemDinh)}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{k.NgayHetHan:dd/MM/yyyy}</td></tr>");
                }
                sb.Append("</table>");
            }

            if (hopDongList.Count > 0)
            {
                sb.Append("<h3 style='color: #7c3aed; margin-top: 18px;'>4. Hợp đồng bảo hành và dịch vụ đến hạn</h3>");
                sb.Append("<table style='width: 100%; border-collapse: collapse; font-size: 13px;'>");
                sb.Append("<tr style='background: #f5f3ff; text-align: left;'><th style='padding: 6px; border: 1px solid #ddd6fe;'>Số hợp đồng</th><th style='padding: 6px; border: 1px solid #ddd6fe;'>Nhà cung cấp</th><th style='padding: 6px; border: 1px solid #ddd6fe;'>Ngày hết hạn</th></tr>");
                foreach (var h in hopDongList)
                {
                    sb.Append($"<tr><td style='padding: 6px; border: 1px solid #e2e8f0;'>{WebUtility.HtmlEncode(h.SoHopDong)}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{WebUtility.HtmlEncode(h.TenNhaCungCap)}</td><td style='padding: 6px; border: 1px solid #e2e8f0;'>{h.NgayKetThuc:dd/MM/yyyy}</td></tr>");
                }
                sb.Append("</table>");
            }

            var frontendUrl = _configuration["FrontendBaseUrl"] ?? "http://localhost:5173";
            sb.Append($"<p style='margin-top: 20px; font-size: 13px; color: #475569;'>Truy cập <a href='{WebUtility.HtmlEncode(frontendUrl)}/canh-bao'>Trung tâm Cảnh báo MediAssetVN</a> để tiếp nhận và xử lý chi tiết.</p>");
            sb.Append("</div></div>");

            var subject = $"[MediAssetVN] Cảnh báo {totalAlerts} mục sự cố và hạn kỹ thuật thiết bị y tế ({DateTime.Now:dd/MM/yyyy})";
            var sentRecipients = new List<string>();
            foreach (var email in recipients)
            {
                try
                {
                    if (await _emailService.SendHtmlEmailAsync(email, subject, sb.ToString()))
                    {
                        sentRecipients.Add(email);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Không thể gửi email cảnh báo tới {Email}", email);
                }
            }

            if (sentRecipients.Count == 0)
            {
                return new AlertEmailResult
                {
                    Sent = false,
                    Message = "Gửi email thất bại. Vui lòng kiểm tra cấu hình SMTP Gmail trong EmailSettings."
                };
            }

            return new AlertEmailResult
            {
                Sent = true,
                Recipients = sentRecipients,
                BaoHongCount = baoHongList.Count,
                BaoTriCount = baoTriList.Count,
                KiemDinhCount = kiemDinhList.Count,
                HopDongCount = hopDongList.Count,
                Message = $"Đã gửi báo cáo gồm {totalAlerts} cảnh báo tới {string.Join(", ", sentRecipients)}."
            };
        }

        public async Task SendUrgentBreakdownAlertAsync(PhieuBaoHong phieu, ThietBi thietBi)
        {
            var recipients = await ResolveRecipientsAsync(null);
            if (recipients.Count == 0) return;

            var mucDoText = phieu.MucDoUuTien == MucDoUuTien.KhanCap ? "KHẨN CẤP" : "MỨC ĐỘ CAO";
            var subject = $"[MediAssetVN - {mucDoText}] Sự cố thiết bị {thietBi.MaDinhDanh} - {thietBi.TenThietBi}";
            var frontendUrl = _configuration["FrontendBaseUrl"] ?? "http://localhost:5173";

            var body = $@"
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 10px; overflow: hidden;'>
                    <div style='background: #cf1322; color: #ffffff; padding: 16px 24px;'>
                        <h2 style='margin: 0; font-size: 18px;'>CẢNH BÁO SỰ CỐ THIẾT BỊ Y TẾ ({mucDoText})</h2>
                    </div>
                    <div style='padding: 20px 24px; color: #1e293b; line-height: 1.6;'>
                        <p>Hệ thống vừa ghi nhận phiếu báo hỏng mới cần kỹ sư tiếp nhận xử lý ngay:</p>
                        <ul>
                            <li><strong>Số phiếu:</strong> {WebUtility.HtmlEncode(phieu.SoPhieu)}</li>
                            <li><strong>Thiết bị:</strong> [{WebUtility.HtmlEncode(thietBi.MaDinhDanh)}] {WebUtility.HtmlEncode(thietBi.TenThietBi)}</li>
                            <li><strong>Người báo:</strong> {WebUtility.HtmlEncode(phieu.NguoiBao)}</li>
                            <li><strong>Mô tả lỗi:</strong> {WebUtility.HtmlEncode(phieu.MoTaLoi)}</li>
                        </ul>
                        <p style='margin-top: 16px;'><a href='{WebUtility.HtmlEncode(frontendUrl)}/canh-bao'>Mở Trung tâm Cảnh báo để xử lý</a></p>
                    </div>
                </div>";

            foreach (var email in recipients)
            {
                try
                {
                    await _emailService.SendHtmlEmailAsync(email, subject, body);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Không thể gửi email cảnh báo khẩn cấp tới {Email}", email);
                }
            }
        }
    }
}
