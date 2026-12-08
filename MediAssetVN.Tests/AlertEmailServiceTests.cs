using MediAssetVN.API.Data;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace MediAssetVN.Tests
{
    public class AlertEmailServiceTests : IDisposable
    {
        private readonly SqliteConnection _connection;
        private readonly ApplicationDbContext _context;

        public AlertEmailServiceTests()
        {
            _connection = new SqliteConnection("DataSource=:memory:");
            _connection.Open();

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(_connection)
                .Options;

            _context = new ApplicationDbContext(options);
            _context.Database.EnsureCreated();
        }

        public void Dispose()
        {
            _context.Dispose();
            _connection.Dispose();
        }

        private sealed class FakeEmailService : IEmailService
        {
            public List<(string To, string Subject, string Body)> SentEmails { get; } = new();

            public Task<bool> SendPasswordResetOtpAsync(string toEmail, string hoTen, string otpCode)
                => Task.FromResult(true);

            public Task<bool> SendHtmlEmailAsync(string toEmail, string subject, string htmlBody)
            {
                SentEmails.Add((toEmail, subject, htmlBody));
                return Task.FromResult(true);
            }
        }

        private static IConfiguration BuildConfig(string? alertRecipients = "admin.test@gmail.com")
        {
            var dict = new Dictionary<string, string?>
            {
                ["EmailSettings:AlertRecipients"] = alertRecipients,
                ["EmailSettings:SenderEmail"] = "sender.test@gmail.com",
                ["FrontendBaseUrl"] = "http://localhost:5173"
            };
            return new ConfigurationBuilder().AddInMemoryCollection(dict).Build();
        }

        [Fact]
        public async Task SendAlertDigestAsync_NoAlerts_DoesNotSendEmail()
        {
            var fakeEmail = new FakeEmailService();
            var service = new AlertEmailService(_context, fakeEmail, BuildConfig(), NullLogger<AlertEmailService>.Instance);

            var result = await service.SendAlertDigestAsync();

            Assert.False(result.Sent);
            Assert.Empty(fakeEmail.SentEmails);
        }

        [Fact]
        public async Task SendAlertDigestAsync_WithActiveAlerts_AggregatesAndSendsEmail()
        {
            var khoa = new KhoaPhong
            {
                Id = Guid.NewGuid(),
                MaKhoa = "KP01",
                TenKhoa = "Khoa Hồi sức Tích cực"
            };
            var thietBi = new ThietBi
            {
                Id = Guid.NewGuid(),
                MaDinhDanh = "TB-ICU-01",
                TenThietBi = "Máy thở cao cấp",
                KhoaPhongId = khoa.Id,
                TrangThai = TrangThaiThietBi.DangSuDung,
                NgayMua = DateTime.UtcNow.AddYears(-1)
            };

            _context.KhoaPhongs.Add(khoa);
            _context.ThietBis.Add(thietBi);
            _context.PhieuBaoHongs.Add(new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                ThietBiId = thietBi.Id,
                NgayBao = DateTime.UtcNow.AddDays(-1),
                MoTaLoi = "Lỗi cảm biến oxy",
                MucDoUuTien = MucDoUuTien.KhanCap,
                DaXuLy = false
            });
            _context.LichBaoTris.Add(new LichBaoTri
            {
                Id = Guid.NewGuid(),
                ThietBiId = thietBi.Id,
                NgayBaoTriDuKien = DateTime.UtcNow.AddDays(-3),
                TrangThai = TrangThaiBaoTri.LenLich
            });
            _context.LichKiemDinhs.Add(new LichKiemDinh
            {
                Id = Guid.NewGuid(),
                ThietBiId = thietBi.Id,
                NgayKiemDinh = DateTime.UtcNow.AddMonths(-13),
                NgayHetHan = DateTime.UtcNow.AddDays(-5),
                DonViKiemDinh = "Trung tâm Kiểm định Y tế",
                KetQua = KetQuaKiemDinh.Dat
            });
            _context.HopDongBaoHanhs.Add(new HopDongBaoHanh
            {
                Id = Guid.NewGuid(),
                SoHopDong = "HD-2026-01",
                TenNhaCungCap = "MedTech VN",
                NgayBatDau = DateTime.UtcNow.AddYears(-1),
                NgayKetThuc = DateTime.UtcNow.AddDays(10)
            });
            await _context.SaveChangesAsync();

            var fakeEmail = new FakeEmailService();
            var service = new AlertEmailService(_context, fakeEmail, BuildConfig(), NullLogger<AlertEmailService>.Instance);

            var result = await service.SendAlertDigestAsync();

            Assert.True(result.Sent);
            Assert.Equal(1, result.BaoHongCount);
            Assert.Equal(1, result.BaoTriCount);
            Assert.Equal(1, result.KiemDinhCount);
            Assert.Equal(1, result.HopDongCount);
            Assert.Single(fakeEmail.SentEmails);
            Assert.Equal("admin.test@gmail.com", fakeEmail.SentEmails[0].To);
            Assert.Contains("TB-ICU-01", fakeEmail.SentEmails[0].Body);
        }

        [Fact]
        public async Task SendUrgentBreakdownAlertAsync_SendsImmediateEmailToConfiguredRecipient()
        {
            var fakeEmail = new FakeEmailService();
            var service = new AlertEmailService(_context, fakeEmail, BuildConfig(), NullLogger<AlertEmailService>.Instance);

            var thietBi = new ThietBi
            {
                Id = Guid.NewGuid(),
                MaDinhDanh = "TB-URGENT-99",
                TenThietBi = "Máy sốc tim",
                TrangThai = TrangThaiThietBi.DangSuaChua
            };
            var phieu = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                ThietBiId = thietBi.Id,
                SoPhieu = "BH-999",
                MoTaLoi = "ERR-POWER-500: Khong len nguon",
                MucDoUuTien = MucDoUuTien.KhanCap,
                DaXuLy = false
            };

            await service.SendUrgentBreakdownAlertAsync(phieu, thietBi);

            Assert.Single(fakeEmail.SentEmails);
            Assert.Contains("TB-URGENT-99", fakeEmail.SentEmails[0].Subject);
            Assert.Contains("ERR-POWER-500", fakeEmail.SentEmails[0].Body);
        }
    }
}
