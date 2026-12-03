using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Models;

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

        private static readonly HashSet<string> AllowedRoles = new(StringComparer.Ordinal)
        {
            "Admin", "KySuThietBi", "NhanVienYTe", "KeToanTaiSan"
        };

        public AuthController(
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            IConfiguration configuration,
            ApplicationDbContext context)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
            _context = context;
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
            var tokenDurationDays = Convert.ToInt32(_configuration["Jwt:DurationInDays"] ?? "7");
            var expiration = DateTime.UtcNow.AddDays(tokenDurationDays);

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"] ?? "MediAssetVN.API",
                audience: _configuration["Jwt:Audience"] ?? "MediAssetVN.Client",
                expires: expiration,
                claims: authClaims,
                signingCredentials: new SigningCredentials(authSigningKey, SecurityAlgorithms.HmacSha256)
            );

            // Lấy tên khoa phòng nếu có
            string? tenKhoaPhong = null;
            if (user.KhoaPhongId.HasValue)
            {
                var khoa = await _context.KhoaPhongs.FindAsync(user.KhoaPhongId.Value);
                tenKhoaPhong = khoa?.TenKhoa;
            }

            return Ok(new AuthResponseDto
            {
                Success = true,
                Message = "Đăng nhập thành công",
                Token = new JwtSecurityTokenHandler().WriteToken(token),
                Expiration = expiration,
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
            });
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

            var user = new ApplicationUser
            {
                UserName = model.Email,
                Email = model.Email,
                HoTen = model.HoTen,
                PhoneNumber = model.PhoneNumber,
                KhoaPhongId = model.KhoaPhongId,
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

            // Chỉ gán vai trò đã được định nghĩa sẵn trong hệ thống
            if (!await _roleManager.RoleExistsAsync(roleToAssign))
            {
                return BadRequest(new AuthResponseDto
                {
                    Success = false,
                    Message = "Vai trò phân quyền chưa được khởi tạo"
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
            await _userManager.RemoveFromRolesAsync(user, currentRoles);
            await _userManager.AddToRoleAsync(user, newRole);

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
        /// Cập nhật thông tin cán bộ (Họ tên, SĐT, Khoa phòng, Vai trò)
        /// </summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("users/{id}")]
        public async Task<IActionResult> UpdateUser(string id, [FromBody] UpdateUserDto model)
        {
            var user = await _userManager.FindByIdAsync(id);
            if (user == null)
            {
                return NotFound(new { success = false, message = "Không tìm thấy cán bộ yêu cầu" });
            }

            user.HoTen = model.HoTen.Trim();
            user.PhoneNumber = model.PhoneNumber?.Trim();
            user.KhoaPhongId = model.KhoaPhongId;

            var updateResult = await _userManager.UpdateAsync(user);
            if (!updateResult.Succeeded)
            {
                return BadRequest(new { success = false, message = "Cập nhật thông tin thất bại" });
            }

            if (!string.IsNullOrWhiteSpace(model.Role) && AllowedRoles.Contains(model.Role) && await _roleManager.RoleExistsAsync(model.Role))
            {
                var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (currentUserId == id && !string.Equals(model.Role, "Admin", StringComparison.Ordinal))
                {
                    return BadRequest(new { success = false, message = "Không thể tự hạ quyền tài khoản quản trị đang đăng nhập" });
                }

                var currentRoles = await _userManager.GetRolesAsync(user);
                await _userManager.RemoveFromRolesAsync(user, currentRoles);
                await _userManager.AddToRoleAsync(user, model.Role);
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
