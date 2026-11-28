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
            if (user == null || !await _userManager.CheckPasswordAsync(user, model.Password))
            {
                return Unauthorized(new AuthResponseDto
                {
                    Success = false,
                    Message = "Email hoặc mật khẩu không chính xác"
                });
            }

            var userRoles = await _userManager.GetRolesAsync(user);
            var primaryRole = userRoles.FirstOrDefault() ?? "NhanVienYTe";

            // Tạo claims cho JWT
            var authClaims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.HoTen),
                new Claim(ClaimTypes.Email, user.Email ?? string.Empty),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            };

            foreach (var role in userRoles)
            {
                authClaims.Add(new Claim(ClaimTypes.Role, role));
            }

            var jwtKey = _configuration["Jwt:Key"] ?? "MediAssetVN_Secret_Key_For_Medical_Equipment_Management_System_2026";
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
        /// Đăng ký tài khoản nhân viên / cán bộ mới
        /// </summary>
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

            // Gán role
            var roleToAssign = string.IsNullOrEmpty(model.Role) ? "NhanVienYTe" : model.Role;
            if (!await _roleManager.RoleExistsAsync(roleToAssign))
            {
                await _roleManager.CreateAsync(new IdentityRole(roleToAssign));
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
        /// Danh sách cán bộ & người dùng trong hệ thống (dành cho trang Cán bộ & Phân quyền)
        /// </summary>
        [HttpGet("users")]
        public async Task<ActionResult<IEnumerable<UserDto>>> GetAllUsers()
        {
            var users = await _userManager.Users.Include(u => u.KhoaPhong).ToListAsync();
            var userList = new List<UserDto>();

            foreach (var user in users)
            {
                var roles = await _userManager.GetRolesAsync(user);
                var primaryRole = roles.FirstOrDefault() ?? "NhanVienYTe";

                userList.Add(new UserDto
                {
                    Id = user.Id,
                    HoTen = user.HoTen,
                    Email = user.Email ?? string.Empty,
                    PhoneNumber = user.PhoneNumber,
                    KhoaPhongId = user.KhoaPhongId,
                    TenKhoaPhong = user.KhoaPhong?.TenKhoa,
                    Role = primaryRole,
                    RoleName = GetRoleFriendlyName(primaryRole)
                });
            }

            return Ok(userList);
        }

        /// <summary>
        /// Đổi vai trò của người dùng
        /// </summary>
        [HttpPost("change-role")]
        public async Task<IActionResult> ChangeUserRole([FromQuery] string userId, [FromQuery] string newRole)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return NotFound("Không tìm thấy người dùng");
            }

            if (!await _roleManager.RoleExistsAsync(newRole))
            {
                return BadRequest("Vai trò không hợp lệ");
            }

            var currentRoles = await _userManager.GetRolesAsync(user);
            await _userManager.RemoveFromRolesAsync(user, currentRoles);
            await _userManager.AddToRoleAsync(user, newRole);

            return Ok(new { success = true, message = $"Đã cập nhật vai trò sang {GetRoleFriendlyName(newRole)}" });
        }

        /// <summary>
        /// Xóa tài khoản người dùng
        /// </summary>
        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(string id)
        {
            var user = await _userManager.FindByIdAsync(id);
            if (user == null)
            {
                return NotFound("Không tìm thấy người dùng");
            }

            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
            {
                return BadRequest("Xóa người dùng thất bại");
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

            if (!string.IsNullOrWhiteSpace(model.Role) && await _roleManager.RoleExistsAsync(model.Role))
            {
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
