using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;

namespace MediAssetVN.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly IConfiguration _configuration;
        private readonly ApplicationDbContext _context;
        private readonly IMemoryCache _cache;
        private readonly IWebHostEnvironment _env;
        private readonly IEmailService _emailService;
        private readonly ILogger<AuthController> _logger;

        private sealed class PasswordResetOtpEntry
        {
            public string OtpCode { get; set; } = string.Empty;
            public int Attempts { get; set; }
            public DateTime CreatedAtUtc { get; set; }
        }

        private static readonly HashSet<string> AllowedRoles = new(StringComparer.Ordinal)
        {
            "Admin", "KySuThietBi", "NhanVienYTe", "KeToanTaiSan"
        };

        public AuthController(
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            IConfiguration configuration,
            ApplicationDbContext context,
            IMemoryCache cache,
            IWebHostEnvironment env,
            IEmailService emailService,
            ILogger<AuthController> logger)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
            _context = context;
            _cache = cache;
            _env = env;
            _emailService = emailService;
            _logger = logger;
        }

        /// <summary>
        /// Đăng nhập tài khoản cán bộ / nhân viên y tế
        /// </summary>
        [HttpPost("login")]
        public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginDto model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = "Dữ liệu đăng nhập không hợp lệ"
                });
            }

            var user = await _userManager.FindByEmailAsync(model.Email);
            if (user == null)
            {
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Email hoặc mật khẩu không chính xác"
                });
            }

            if (await _userManager.IsLockedOutAsync(user))
            {
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Tài khoản đang tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút."
                });
            }

            if (!await _userManager.CheckPasswordAsync(user, model.Password))
            {
                await _userManager.AccessFailedAsync(user);
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Email hoặc mật khẩu không chính xác"
                });
            }

            await _userManager.ResetAccessFailedCountAsync(user);

            var authResponse = await GenerateAuthTokensAsync(user, "Đăng nhập thành công");
            return Ok(authResponse);
        }

        /// <summary>
        /// Làm mới Access Token JWT bằng Refresh Token (có xoay vòng Refresh Token)
        /// </summary>
        [AllowAnonymous]
        [HttpPost("refresh")]
        public async Task<ActionResult<AuthResponseDto>> RefreshToken([FromBody] RefreshTokenRequestDto model)
        {
            if (!ModelState.IsValid || string.IsNullOrWhiteSpace(model.RefreshToken))
            {
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Refresh token không hợp lệ hoặc bị thiếu."
                });
            }

            var tokenHash = ComputeSha256Hex(model.RefreshToken.Trim());
            var user = await _userManager.Users.FirstOrDefaultAsync(u => u.RefreshTokenHash == tokenHash);
            if (user == null || !user.RefreshTokenExpiryUtc.HasValue || user.RefreshTokenExpiryUtc.Value <= DateTime.UtcNow)
            {
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Phiên làm mới đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại."
                });
            }

            if (await _userManager.IsLockedOutAsync(user))
            {
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Tài khoản đang tạm khóa. Vui lòng thử lại sau."
                });
            }

            var authResponse = await GenerateAuthTokensAsync(user, "Làm mới phiên đăng nhập thành công");
            return Ok(authResponse);
        }

        /// <summary>
        /// Đăng xuất và thu hồi Refresh Token hiện tại trên máy chủ
        /// </summary>
        [AllowAnonymous]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout([FromBody] RefreshTokenRequestDto? model = null)
        {
            ApplicationUser? user = null;
            var userId = User?.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!string.IsNullOrWhiteSpace(userId))
            {
                user = await _userManager.FindByIdAsync(userId);
            }
            else if (!string.IsNullOrWhiteSpace(model?.RefreshToken))
            {
                var tokenHash = ComputeSha256Hex(model.RefreshToken.Trim());
                user = await _userManager.Users.FirstOrDefaultAsync(u => u.RefreshTokenHash == tokenHash);
            }

            if (user != null)
            {
                user.RefreshTokenHash = null;
                user.RefreshTokenExpiryUtc = null;
                await _userManager.UpdateAsync(user);
            }

            return Ok(new { Success = true, Message = "Đã đăng xuất và thu hồi phiên làm mới." });
        }

        private static string ComputeSha256Hex(string rawValue)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawValue));
            return Convert.ToHexString(bytes);
        }

        private async Task<AuthResponseDto> GenerateAuthTokensAsync(ApplicationUser user, string successMessage)
        {
            var userRoles = await _userManager.GetRolesAsync(user);
            var primaryRole = userRoles.FirstOrDefault() ?? "NhanVienYTe";

            // Tạo claims cho JWT bao gồm định danh Khoa/Phòng để kiểm soát IDOR
            var authClaims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.HoTen),
                new Claim(ClaimTypes.Email, user.Email ?? string.Empty),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            };

            if (user.KhoaPhongId.HasValue)
            {
                authClaims.Add(new Claim("KhoaPhongId", user.KhoaPhongId.Value.ToString()));
            }

            foreach (var role in userRoles)
            {
                authClaims.Add(new Claim(ClaimTypes.Role, role));
            }

            var jwtKey = _configuration["Jwt:Key"];
            if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
            {
                throw new InvalidOperationException("Chưa cấu hình khóa bí mật JWT hợp lệ trong hệ thống.");
            }
            var authSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));

            var accessMinutes = 60;
            if (int.TryParse(_configuration["Jwt:AccessTokenMinutes"], out var configuredMinutes) && configuredMinutes > 0)
            {
                accessMinutes = configuredMinutes;
            }
            else if (int.TryParse(_configuration["Jwt:DurationInDays"], out var configuredDays) && configuredDays > 0)
            {
                accessMinutes = configuredDays * 24 * 60;
            }
            var expiration = DateTime.UtcNow.AddMinutes(accessMinutes);

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"] ?? "MediAssetVN.API",
                audience: _configuration["Jwt:Audience"] ?? "MediAssetVN.Client",
                expires: expiration,
                claims: authClaims,
                signingCredentials: new SigningCredentials(authSigningKey, SecurityAlgorithms.HmacSha256)
            );

            var refreshDays = 7;
            if (int.TryParse(_configuration["Jwt:RefreshTokenDays"], out var configuredRefreshDays) && configuredRefreshDays > 0)
            {
                refreshDays = configuredRefreshDays;
            }
            var rawRefreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
            var refreshExpiration = DateTime.UtcNow.AddDays(refreshDays);

            user.RefreshTokenHash = ComputeSha256Hex(rawRefreshToken);
            user.RefreshTokenExpiryUtc = refreshExpiration;
            await _userManager.UpdateAsync(user);

            // Lấy tên khoa phòng nếu có
            string? tenKhoaPhong = null;
            if (user.KhoaPhongId.HasValue)
            {
                var khoa = await _context.KhoaPhongs.FindAsync(user.KhoaPhongId.Value);
                tenKhoaPhong = khoa?.TenKhoa;
            }

            return new AuthResponseDto
            {
                Success = true,
                Message = successMessage,
                Token = new JwtSecurityTokenHandler().WriteToken(token),
                Expiration = expiration,
                RefreshToken = rawRefreshToken,
                RefreshTokenExpiration = refreshExpiration,
                User = new UserDto
                {
                    Id = user.Id,
                    HoTen = user.HoTen,
                    Email = user.Email ?? string.Empty,
                    PhoneNumber = user.PhoneNumber,
                    KhoaPhongId = user.KhoaPhongId,
                    TenKhoaPhong = tenKhoaPhong,
                    Role = primaryRole,
                    RoleName = GetRoleFriendlyName(primaryRole)
                }
            };
        }

        /// <summary>
        /// Đăng ký tài khoản nhân viên / cán bộ mới (chỉ Quản trị viên được phép thực hiện)
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPost("register")]
        public async Task<ActionResult<AuthResponseDto>> Register([FromBody] RegisterDto model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = "Dữ liệu đăng ký không hợp lệ"
                });
            }

            var roleToAssign = string.IsNullOrWhiteSpace(model.Role) ? "NhanVienYTe" : model.Role.Trim();
            if (!AllowedRoles.Contains(roleToAssign))
            {
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = "Vai trò phân quyền không nằm trong danh sách hợp lệ của hệ thống"
                });
            }

            var userExists = await _userManager.FindByEmailAsync(model.Email);
            if (userExists != null)
            {
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = "Tài khoản với email này đã tồn tại trong hệ thống"
                });
            }

            if (model.KhoaPhongId.HasValue && model.KhoaPhongId.Value != Guid.Empty)
            {
                var khoaExists = await _context.KhoaPhongs.AnyAsync(k => k.Id == model.KhoaPhongId.Value);
                if (!khoaExists)
                {
                    return BadRequest(new AuthResponseDto
                    {
                        Success = false,
                        Message = "Khoa/Phòng được chọn không tồn tại trong hệ thống"
                    });
                }
            }

            // Kiểm tra vai trò trước khi tạo người dùng để tránh tạo tài khoản mồ côi
            if (!await _roleManager.RoleExistsAsync(roleToAssign))
            {
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = "Vai trò phân quyền chưa được khởi tạo"
                });
            }

            var user = new ApplicationUser
            {
                UserName = model.Email,
                Email = model.Email,
                HoTen = model.HoTen,
                PhoneNumber = model.PhoneNumber,
                KhoaPhongId = model.KhoaPhongId == Guid.Empty ? null : model.KhoaPhongId,
                EmailConfirmed = true
            };

            var result = await _userManager.CreateAsync(user, model.Password);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = $"Tạo tài khoản thất bại: {errors}"
                });
            }

            await _userManager.AddToRoleAsync(user, roleToAssign);

            string? tenKhoaPhong = null;
            if (user.KhoaPhongId.HasValue)
            {
                var khoa = await _context.KhoaPhongs.FindAsync(user.KhoaPhongId.Value);
                tenKhoaPhong = khoa?.TenKhoa;
            }

            return Ok(new AuthResponseDto
            {
                Success = true,
                Message = "Tạo tài khoản cán bộ thành công",
                User = new UserDto
                {
                    Id = user.Id,
                    HoTen = user.HoTen,
                    Email = user.Email,
                    PhoneNumber = user.PhoneNumber,
                    KhoaPhongId = user.KhoaPhongId,
                    TenKhoaPhong = tenKhoaPhong,
                    Role = roleToAssign,
                    RoleName = GetRoleFriendlyName(roleToAssign)
                }
            });
        }

        /// <summary>
        /// Lấy thông tin tài khoản đang đăng nhập từ JWT Token
        /// </summary>
        [Authorize]
        [HttpGet("me")]
        public async Task<ActionResult<UserDto>> GetCurrentUser()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return NotFound("Không tìm thấy người dùng");
            }

            var roles = await _userManager.GetRolesAsync(user);
            var primaryRole = roles.FirstOrDefault() ?? "NhanVienYTe";

            string? tenKhoaPhong = null;
            if (user.KhoaPhongId.HasValue)
            {
                var khoa = await _context.KhoaPhongs.FindAsync(user.KhoaPhongId.Value);
                tenKhoaPhong = khoa?.TenKhoa;
            }

            return Ok(new UserDto
            {
                Id = user.Id,
                HoTen = user.HoTen,
                Email = user.Email ?? string.Empty,
                PhoneNumber = user.PhoneNumber,
                KhoaPhongId = user.KhoaPhongId,
                TenKhoaPhong = tenKhoaPhong,
                Role = primaryRole,
                RoleName = GetRoleFriendlyName(primaryRole)
            });
        }

        /// <summary>
        /// Tự cập nhật thông tin cá nhân của tài khoản đang đăng nhập
        /// </summary>
        [Authorize]
        [HttpPut("me")]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { success = false, message = "Dữ liệu cập nhật không hợp lệ" });
            }

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy người dùng" });
            }

            if (!string.IsNullOrWhiteSpace(model.Email))
            {
                var newEmail = model.Email.Trim();
                if (!string.Equals(newEmail, user.Email, StringComparison.OrdinalIgnoreCase))
                {
                    var existingEmailUser = await _userManager.FindByEmailAsync(newEmail);
                    if (existingEmailUser != null && existingEmailUser.Id != user.Id)
                    {
                        return BadRequest(new { success = false, message = "Địa chỉ Email (Gmail) này đã được sử dụng bởi tài khoản khác." });
                    }
                    user.Email = newEmail;
                    user.UserName = newEmail;
                    user.EmailConfirmed = true;
                }
            }

            user.HoTen = model.HoTen.Trim();
            user.PhoneNumber = model.PhoneNumber?.Trim();

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = $"Cập nhật hồ sơ thất bại: {errors}" });
            }

            var roles = await _userManager.GetRolesAsync(user);
            var primaryRole = roles.FirstOrDefault() ?? "NhanVienYTe";

            string? tenKhoaPhong = null;
            if (user.KhoaPhongId.HasValue)
            {
                var khoa = await _context.KhoaPhongs.AsNoTracking().FirstOrDefaultAsync(k => k.Id == user.KhoaPhongId.Value);
                tenKhoaPhong = khoa?.TenKhoa;
            }

            return Ok(new
            {
                success = true,
                message = "Cập nhật thông tin cá nhân thành công",
                user = new UserDto
                {
                    Id = user.Id,
                    HoTen = user.HoTen,
                    Email = user.Email ?? string.Empty,
                    PhoneNumber = user.PhoneNumber,
                    KhoaPhongId = user.KhoaPhongId,
                    TenKhoaPhong = tenKhoaPhong,
                    Role = primaryRole,
                    RoleName = GetRoleFriendlyName(primaryRole)
                }
            });
        }

        /// <summary>
        /// Người dùng tự đổi mật khẩu tài khoản đang đăng nhập
        /// </summary>
        [Authorize]
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { success = false, message = "Dữ liệu đổi mật khẩu không hợp lệ" });
            }

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy người dùng" });
            }

            var result = await _userManager.ChangePasswordAsync(user, model.OldPassword, model.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = $"Đổi mật khẩu thất bại: {errors}" });
            }

            // Thu hồi Refresh Token cũ sau khi đổi mật khẩu
            user.RefreshTokenHash = null;
            user.RefreshTokenExpiryUtc = null;
            await _userManager.UpdateAsync(user);

            return Ok(new { success = true, message = "Đổi mật khẩu thành công" });
        }

        /// <summary>
        /// Gửi mã OTP 6 chữ số để khôi phục mật khẩu khi người dùng quên mật khẩu
        /// </summary>
        [AllowAnonymous]
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { success = false, message = "Địa chỉ Email không hợp lệ." });
            }

            var normalizedEmail = model.Email.Trim().ToLowerInvariant();
            var cacheKey = $"pwd_reset_otp:{normalizedEmail}";

            if (_cache.TryGetValue<PasswordResetOtpEntry>(cacheKey, out var existingEntry) && existingEntry != null)
            {
                var elapsedSeconds = (DateTime.UtcNow - existingEntry.CreatedAtUtc).TotalSeconds;
                if (elapsedSeconds < 20)
                {
                    var waitSec = Math.Max(1, (int)Math.Ceiling(20 - elapsedSeconds));
                    return BadRequest(new { success = false, message = $"Vui lòng đợi {waitSec} giây trước khi yêu cầu gửi lại mã mới." });
                }
            }

            var user = await _userManager.FindByEmailAsync(model.Email.Trim());
            if (user == null)
            {
                if (_env.IsDevelopment())
                {
                    return NotFound(new { success = false, message = "Không tìm thấy tài khoản sử dụng địa chỉ Email / Gmail này." });
                }

                return Ok(new
                {
                    success = true,
                    deliveryMode = "smtp",
                    message = "Nếu địa chỉ Email tồn tại trong hệ thống, mã xác thực khôi phục mật khẩu đã được gửi đi."
                });
            }

            var otpCode = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
            var entry = new PasswordResetOtpEntry
            {
                OtpCode = otpCode,
                Attempts = 0,
                CreatedAtUtc = DateTime.UtcNow
            };

            _cache.Set(cacheKey, entry, TimeSpan.FromMinutes(10));

            bool sentBySmtp = false;
            try
            {
                sentBySmtp = await _emailService.SendPasswordResetOtpAsync(user.Email ?? model.Email.Trim(), user.HoTen, otpCode);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Lỗi khi gửi email OTP khôi phục mật khẩu cho {Email}", user.Email);
            }

            if (sentBySmtp)
            {
                return Ok(new
                {
                    success = true,
                    deliveryMode = "smtp",
                    message = $"Mã xác thực 6 chữ số đã được gửi tới {user.Email}. Mã có hiệu lực trong 10 phút."
                });
            }

            if (_env.IsDevelopment())
            {
                _logger.LogWarning("DEV OTP khôi phục mật khẩu cho {Email}: {Otp}", user.Email, otpCode);
                return Ok(new
                {
                    success = true,
                    deliveryMode = "development",
                    devOtpCode = otpCode,
                    message = "Máy chủ chưa cấu hình SMTP gửi mail ngoài. Hệ thống cấp mã xác thực kiểm thử (hiệu lực 10 phút) để bạn đặt lại mật khẩu."
                });
            }

            return StatusCode(503, new
            {
                success = false,
                message = "Dịch vụ gửi email khôi phục mật khẩu chưa sẵn sàng. Vui lòng liên hệ Quản trị viên."
            });
        }

        /// <summary>
        /// Xác thực mã OTP và đặt lại mật khẩu mới cho tài khoản
        /// </summary>
        [AllowAnonymous]
        [HttpPost("reset-password-otp")]
        public async Task<IActionResult> ResetPasswordWithOtp([FromBody] ResetPasswordWithOtpDto model)
        {
            if (!ModelState.IsValid)
            {
                var modelErrors = string.Join("; ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));
                return BadRequest(new { success = false, message = string.IsNullOrWhiteSpace(modelErrors) ? "Dữ liệu đặt lại mật khẩu không hợp lệ." : modelErrors });
            }

            var normalizedEmail = model.Email.Trim().ToLowerInvariant();
            var cacheKey = $"pwd_reset_otp:{normalizedEmail}";

            if (!_cache.TryGetValue<PasswordResetOtpEntry>(cacheKey, out var entry) || entry == null)
            {
                return BadRequest(new { success = false, message = "Mã xác thực đã hết hạn hoặc chưa được tạo. Vui lòng yêu cầu gửi mã mới." });
            }

            entry.Attempts += 1;
            if (entry.Attempts > 5)
            {
                _cache.Remove(cacheKey);
                return BadRequest(new { success = false, message = "Bạn đã nhập sai mã xác thực quá 5 lần. Vui lòng yêu cầu cấp mã mới." });
            }

            var expectedBytes = Encoding.UTF8.GetBytes(entry.OtpCode);
            var actualBytes = Encoding.UTF8.GetBytes(model.OtpCode.Trim());
            bool isMatch = expectedBytes.Length == actualBytes.Length && CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes);

            if (!isMatch)
            {
                var remainingTtl = entry.CreatedAtUtc.AddMinutes(10) - DateTime.UtcNow;
                if (remainingTtl <= TimeSpan.Zero)
                {
                    _cache.Remove(cacheKey);
                    return BadRequest(new { success = false, message = "Mã xác thực đã hết hạn. Vui lòng yêu cầu gửi mã mới." });
                }
                _cache.Set(cacheKey, entry, remainingTtl);
                return BadRequest(new { success = false, message = $"Mã xác thực không chính xác (còn {5 - entry.Attempts} lần thử)." });
            }

            var user = await _userManager.FindByEmailAsync(model.Email.Trim());
            if (user == null)
            {
                _cache.Remove(cacheKey);
                return BadRequest(new { success = false, message = "Không tìm thấy tài khoản tương ứng." });
            }

            var identityResetToken = await _userManager.GeneratePasswordResetTokenAsync(user);
            var result = await _userManager.ResetPasswordAsync(user, identityResetToken, model.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = $"Đặt lại mật khẩu thất bại: {errors}" });
            }

            _cache.Remove(cacheKey);
            user.RefreshTokenHash = null;
            user.RefreshTokenExpiryUtc = null;
            await _userManager.UpdateAsync(user);
            await _userManager.ResetAccessFailedCountAsync(user);
            await _userManager.SetLockoutEndDateAsync(user, null);

            return Ok(new
            {
                success = true,
                message = "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ."
            });
        }

        /// <summary>
        /// Danh sách cán bộ và người dùng trong hệ thống (dành cho trang Cán bộ và Phân quyền)
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpGet("users")]
        public async Task<ActionResult<IEnumerable<UserDto>>> GetAllUsers()
        {
            var users = await _userManager.Users
                .AsNoTracking()
                .Include(u => u.KhoaPhong)
                .ToListAsync();

            // Truy vấn gộp vai trò theo lô để loại bỏ lỗi N+1
            var roleMappings = await (
                from ur in _context.UserRoles.AsNoTracking()
                join r in _context.Roles.AsNoTracking() on ur.RoleId equals r.Id
                select new { ur.UserId, RoleName = r.Name }
            ).ToListAsync();

            var roleByUserId = roleMappings
                .GroupBy(x => x.UserId)
                .ToDictionary(g => g.Key, g => g.First().RoleName ?? "NhanVienYTe");

            var userList = users.Select(user =>
            {
                var primaryRole = roleByUserId.GetValueOrDefault(user.Id, "NhanVienYTe");
                return new UserDto
                {
                    Id = user.Id,
                    HoTen = user.HoTen,
                    Email = user.Email ?? string.Empty,
                    PhoneNumber = user.PhoneNumber,
                    KhoaPhongId = user.KhoaPhongId,
                    TenKhoaPhong = user.KhoaPhong?.TenKhoa,
                    Role = primaryRole,
                    RoleName = GetRoleFriendlyName(primaryRole)
                };
            }).ToList();

            return Ok(userList);
        }

        /// <summary>
        /// Đổi vai trò của người dùng
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPost("change-role")]
        public async Task<IActionResult> ChangeUserRole([FromQuery] string userId, [FromQuery] string newRole)
        {
            if (string.IsNullOrWhiteSpace(userId))
            {
                return BadRequest(new { success = false, message = "Mã người dùng không được để trống" });
            }

            if (string.IsNullOrWhiteSpace(newRole) || !AllowedRoles.Contains(newRole) || !await _roleManager.RoleExistsAsync(newRole))
            {
                return BadRequest(new { success = false, message = "Vai trò không hợp lệ" });
            }

            var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (currentUserId == userId && !string.Equals(newRole, "Admin", StringComparison.Ordinal))
            {
                return BadRequest(new { success = false, message = "Không thể tự hạ quyền tài khoản quản trị đang đăng nhập" });
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy người dùng" });
            }

            var currentRoles = await _userManager.GetRolesAsync(user);
            var removeRes = await _userManager.RemoveFromRolesAsync(user, currentRoles);
            if (!removeRes.Succeeded)
            {
                return BadRequest(new { success = false, message = "Không thể gỡ bỏ vai trò cũ của người dùng" });
            }
            var addRes = await _userManager.AddToRoleAsync(user, newRole);
            if (!addRes.Succeeded)
            {
                return BadRequest(new { success = false, message = "Không thể gán vai trò mới cho người dùng" });
            }

            return Ok(new { success = true, message = $"Đã cập nhật vai trò sang {GetRoleFriendlyName(newRole)}" });
        }

        /// <summary>
        /// Xóa tài khoản người dùng
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(string id)
        {
            var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (currentUserId == id)
            {
                return BadRequest(new { success = false, message = "Không thể tự xóa tài khoản quản trị đang đăng nhập" });
            }

            var user = await _userManager.FindByIdAsync(id);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy người dùng" });
            }

            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
            {
                return BadRequest(new { success = false, message = "Xóa người dùng thất bại" });
            }

            return Ok(new { success = true, message = "Đã xóa người dùng khỏi hệ thống" });
        }

        /// <summary>
        /// Cập nhật thông tin cán bộ (Họ tên, Email, SĐT, Khoa phòng, Vai trò)
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("users/{id}")]
        public async Task<IActionResult> UpdateUser(string id, [FromBody] UpdateUserDto model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { success = false, message = "Dữ liệu cập nhật không hợp lệ" });
            }

            var user = await _userManager.FindByIdAsync(id);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy cán bộ yêu cầu" });
            }

            if (model.KhoaPhongId.HasValue && model.KhoaPhongId.Value != Guid.Empty)
            {
                var khoaExists = await _context.KhoaPhongs.AnyAsync(k => k.Id == model.KhoaPhongId.Value);
                if (!khoaExists)
                {
                    return BadRequest(new { success = false, message = "Khoa/Phòng được chọn không tồn tại trong hệ thống" });
                }
            }

            var shouldUpdateRole = !string.IsNullOrWhiteSpace(model.Role) && AllowedRoles.Contains(model.Role) && await _roleManager.RoleExistsAsync(model.Role);
            if (shouldUpdateRole)
            {
                var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (currentUserId == id && !string.Equals(model.Role, "Admin", StringComparison.Ordinal))
                {
                    return BadRequest(new { success = false, message = "Không thể tự hạ quyền tài khoản quản trị đang đăng nhập" });
                }
            }

            if (!string.IsNullOrWhiteSpace(model.Email))
            {
                var newEmail = model.Email.Trim();
                if (!string.Equals(newEmail, user.Email, StringComparison.OrdinalIgnoreCase))
                {
                    var existingEmailUser = await _userManager.FindByEmailAsync(newEmail);
                    if (existingEmailUser != null && existingEmailUser.Id != user.Id)
                    {
                        return BadRequest(new { success = false, message = "Địa chỉ Email (Gmail) này đã được sử dụng bởi tài khoản khác." });
                    }
                    user.Email = newEmail;
                    user.UserName = newEmail;
                    user.EmailConfirmed = true;
                }
            }

            user.HoTen = model.HoTen.Trim();
            user.PhoneNumber = model.PhoneNumber?.Trim();
            user.KhoaPhongId = model.KhoaPhongId == Guid.Empty ? null : model.KhoaPhongId;

            var updateResult = await _userManager.UpdateAsync(user);
            if (!updateResult.Succeeded)
            {
                var errors = string.Join("; ", updateResult.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = $"Cập nhật thông tin thất bại: {errors}" });
            }

            if (shouldUpdateRole)
            {
                var currentRoles = await _userManager.GetRolesAsync(user);
                await _userManager.RemoveFromRolesAsync(user, currentRoles);
                await _userManager.AddToRoleAsync(user, model.Role!);
            }

            return Ok(new { success = true, message = $"Cập nhật thông tin cán bộ {user.HoTen} thành công" });
        }

        /// <summary>
        /// Quản trị viên đặt lại mật khẩu cho cán bộ nhân viên
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto model)
        {
            var user = await _userManager.FindByIdAsync(model.UserId);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy người dùng" });
            }

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var result = await _userManager.ResetPasswordAsync(user, token, model.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = $"Đặt lại mật khẩu thất bại: {errors}" });
            }

            return Ok(new { success = true, message = $"Đã đặt lại mật khẩu thành công cho tài khoản {user.Email}" });
        }

        private static string GetRoleFriendlyName(string role) => role switch
        {
            "Admin" => "Quản trị viên Hệ thống",
            "KySuThietBi" => "Kỹ sư Thiết bị Y tế",
            "NhanVienYTe" => "Bác sĩ / Nhân viên Y tế",
            "KeToanTaiSan" => "Kế toán Quản trị Tài sản",
            _ => role
        };
    }
}
