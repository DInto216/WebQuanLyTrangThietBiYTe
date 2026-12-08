using System.Security.Cryptography;
using System.Text;
using MediAssetVN.API.Controllers;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace MediAssetVN.Tests
{
    public class AuthRefreshTokenTests : IDisposable
    {
        private readonly SqliteConnection _connection;
        private readonly ApplicationDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly AuthController _controller;

        private sealed class FakeEnv : IWebHostEnvironment
        {
            public string WebRootPath { get; set; } = string.Empty;
            public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
            public string ApplicationName { get; set; } = "MediAssetVN.Tests";
            public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
            public string ContentRootPath { get; set; } = string.Empty;
            public string EnvironmentName { get; set; } = "Development";
        }

        private sealed class FakeEmailService : IEmailService
        {
            public Task<bool> SendPasswordResetOtpAsync(string toEmail, string hoTen, string otpCode) => Task.FromResult(true);
            public Task<bool> SendHtmlEmailAsync(string toEmail, string subject, string htmlBody) => Task.FromResult(true);
        }

        public AuthRefreshTokenTests()
        {
            _connection = new SqliteConnection("DataSource=:memory:");
            _connection.Open();

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(_connection)
                .Options;

            _context = new ApplicationDbContext(options);
            _context.Database.EnsureCreated();

            var store = new UserStore<ApplicationUser>(_context);
            var identityOptions = Options.Create(new IdentityOptions());
            var hasher = new PasswordHasher<ApplicationUser>();
            var validators = new List<IUserValidator<ApplicationUser>> { new UserValidator<ApplicationUser>() };
            var pwdValidators = new List<IPasswordValidator<ApplicationUser>> { new PasswordValidator<ApplicationUser>() };

            _userManager = new UserManager<ApplicationUser>(
                store,
                identityOptions,
                hasher,
                validators,
                pwdValidators,
                new UpperInvariantLookupNormalizer(),
                new IdentityErrorDescriber(),
                null!,
                NullLogger<UserManager<ApplicationUser>>.Instance);

            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Jwt:Key"] = "MediAssetVN_SuperSecretTestKey_AtLeast32BytesLong!",
                    ["Jwt:Issuer"] = "MediAssetVN.API",
                    ["Jwt:Audience"] = "MediAssetVN.Client",
                    ["Jwt:AccessTokenMinutes"] = "60",
                    ["Jwt:RefreshTokenDays"] = "7"
                })
                .Build();

            _controller = new AuthController(
                _userManager,
                null!,
                config,
                _context,
                new MemoryCache(new MemoryCacheOptions()),
                new FakeEnv(),
                new FakeEmailService(),
                NullLogger<AuthController>.Instance);
        }

        public void Dispose()
        {
            _userManager.Dispose();
            _context.Dispose();
            _connection.Dispose();
        }

        [Fact]
        public async Task RefreshToken_ValidToken_RotatesRefreshTokenAndIssuesNewJwt()
        {
            var rawRefresh = "test-refresh-token-valid-123";
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawRefresh)));

            var user = new ApplicationUser
            {
                UserName = "refresh.user@mediasset.vn",
                Email = "refresh.user@mediasset.vn",
                HoTen = "Cán bộ Kiểm thử",
                RefreshTokenHash = hash,
                RefreshTokenExpiryUtc = DateTime.UtcNow.AddDays(3)
            };
            var created = await _userManager.CreateAsync(user, "StrongPass!123");
            Assert.True(created.Succeeded);

            var actionResult = await _controller.RefreshToken(new RefreshTokenRequestDto { RefreshToken = rawRefresh });
            var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
            var payload = Assert.IsType<AuthResponseDto>(okResult.Value);

            Assert.True(payload.Success);
            Assert.False(string.IsNullOrWhiteSpace(payload.Token));
            Assert.False(string.IsNullOrWhiteSpace(payload.RefreshToken));
            Assert.NotEqual(rawRefresh, payload.RefreshToken);

            // Token cũ bị thu hồi ngay sau khi xoay vòng
            var reuseResult = await _controller.RefreshToken(new RefreshTokenRequestDto { RefreshToken = rawRefresh });
            Assert.IsType<UnauthorizedObjectResult>(reuseResult.Result);
        }

        [Fact]
        public async Task RefreshToken_ExpiredToken_ReturnsUnauthorized()
        {
            var rawRefresh = "expired-refresh-token-456";
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawRefresh)));

            var user = new ApplicationUser
            {
                UserName = "expired.user@mediasset.vn",
                Email = "expired.user@mediasset.vn",
                HoTen = "Cán bộ Hết Hạn",
                RefreshTokenHash = hash,
                RefreshTokenExpiryUtc = DateTime.UtcNow.AddMinutes(-5)
            };
            await _userManager.CreateAsync(user, "StrongPass!123");

            var actionResult = await _controller.RefreshToken(new RefreshTokenRequestDto { RefreshToken = rawRefresh });
            Assert.IsType<UnauthorizedObjectResult>(actionResult.Result);
        }

        [Fact]
        public async Task Logout_RevokesRefreshToken()
        {
            var rawRefresh = "logout-refresh-token-789";
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawRefresh)));

            var user = new ApplicationUser
            {
                UserName = "logout.user@mediasset.vn",
                Email = "logout.user@mediasset.vn",
                HoTen = "Cán bộ Đăng Xuất",
                RefreshTokenHash = hash,
                RefreshTokenExpiryUtc = DateTime.UtcNow.AddDays(5)
            };
            await _userManager.CreateAsync(user, "StrongPass!123");

            var logoutResult = await _controller.Logout(new RefreshTokenRequestDto { RefreshToken = rawRefresh });
            Assert.IsType<OkObjectResult>(logoutResult);

            var afterLogout = await _controller.RefreshToken(new RefreshTokenRequestDto { RefreshToken = rawRefresh });
            Assert.IsType<UnauthorizedObjectResult>(afterLogout.Result);
        }
    }
}
