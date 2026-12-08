using System;
using System.ComponentModel.DataAnnotations;

namespace MediAssetVN.API.DTOs
{
    public class LoginDto
    {
        [Required(ErrorMessage = "Email không được để trống")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu không được để trống")]
        public string Password { get; set; } = string.Empty;
    }

    public class RegisterDto
    {
        [Required(ErrorMessage = "Họ và tên không được để trống")]
        [StringLength(150, ErrorMessage = "Họ và tên tối đa 150 ký tự")]
        public string HoTen { get; set; } = string.Empty;

        [Required(ErrorMessage = "Email không được để trống")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu không được để trống")]
        [MinLength(8, ErrorMessage = "Mật khẩu tối thiểu 8 ký tự")]
        [StringLength(100, ErrorMessage = "Mật khẩu tối đa 100 ký tự")]
        public string Password { get; set; } = string.Empty;

        [StringLength(20, ErrorMessage = "Số điện thoại tối đa 20 ký tự")]
        public string? PhoneNumber { get; set; }

        public Guid? KhoaPhongId { get; set; }

        [RegularExpression("^(Admin|KySuThietBi|NhanVienYTe|KeToanTaiSan)$", ErrorMessage = "Vai trò phân quyền không hợp lệ")]
        public string Role { get; set; } = "NhanVienYTe"; // Mặc định: NhanVienYTe
    }

    public class UserDto
    {
        public string Id { get; set; } = string.Empty;
        public string HoTen { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public Guid? KhoaPhongId { get; set; }
        public string? TenKhoaPhong { get; set; }
        public string Role { get; set; } = string.Empty;
        public string RoleName { get; set; } = string.Empty;
    }

    public class AuthResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public string? Token { get; set; }
        public DateTime? Expiration { get; set; }
        public string? RefreshToken { get; set; }
        public DateTime? RefreshTokenExpiration { get; set; }
        public UserDto? User { get; set; }
    }

    public class RefreshTokenRequestDto
    {
        [Required(ErrorMessage = "Refresh token không được để trống")]
        public string RefreshToken { get; set; } = string.Empty;
    }

    public class ChangePasswordDto
    {
        [Required(ErrorMessage = "Mật khẩu cũ không được để trống")]
        public string OldPassword { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu mới không được để trống")]
        [MinLength(8, ErrorMessage = "Mật khẩu mới tối thiểu 8 ký tự")]
        [StringLength(100, ErrorMessage = "Mật khẩu mới tối đa 100 ký tự")]
        public string NewPassword { get; set; } = string.Empty;
    }

    public class ResetPasswordDto
    {
        [Required]
        public string UserId { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu mới không được để trống")]
        [MinLength(8, ErrorMessage = "Mật khẩu mới tối thiểu 8 ký tự")]
        [StringLength(100, ErrorMessage = "Mật khẩu mới tối đa 100 ký tự")]
        public string NewPassword { get; set; } = string.Empty;
    }

    public class UpdateUserDto
    {
        [Required(ErrorMessage = "Họ và tên không được để trống")]
        [StringLength(150, ErrorMessage = "Họ và tên tối đa 150 ký tự")]
        public string HoTen { get; set; } = string.Empty;

        [EmailAddress(ErrorMessage = "Địa chỉ Email không hợp lệ")]
        [StringLength(256, ErrorMessage = "Địa chỉ Email tối đa 256 ký tự")]
        public string? Email { get; set; }

        [StringLength(20, ErrorMessage = "Số điện thoại tối đa 20 ký tự")]
        public string? PhoneNumber { get; set; }

        public Guid? KhoaPhongId { get; set; }

        [RegularExpression("^(Admin|KySuThietBi|NhanVienYTe|KeToanTaiSan)?$", ErrorMessage = "Vai trò phân quyền không hợp lệ")]
        public string? Role { get; set; }
    }

    public class UpdateProfileDto
    {
        [Required(ErrorMessage = "Họ và tên không được để trống")]
        [StringLength(150, ErrorMessage = "Họ và tên tối đa 150 ký tự")]
        public string HoTen { get; set; } = string.Empty;

        [EmailAddress(ErrorMessage = "Địa chỉ Email không hợp lệ")]
        [StringLength(256, ErrorMessage = "Địa chỉ Email tối đa 256 ký tự")]
        public string? Email { get; set; }

        [StringLength(20, ErrorMessage = "Số điện thoại tối đa 20 ký tự")]
        public string? PhoneNumber { get; set; }
    }

    public class ForgotPasswordDto
    {
        [Required(ErrorMessage = "Vui lòng nhập địa chỉ Email / Gmail")]
        [EmailAddress(ErrorMessage = "Địa chỉ Email không hợp lệ")]
        [StringLength(256, ErrorMessage = "Địa chỉ Email tối đa 256 ký tự")]
        public string Email { get; set; } = string.Empty;
    }

    public class ResetPasswordWithOtpDto
    {
        [Required(ErrorMessage = "Vui lòng nhập địa chỉ Email / Gmail")]
        [EmailAddress(ErrorMessage = "Địa chỉ Email không hợp lệ")]
        [StringLength(256, ErrorMessage = "Địa chỉ Email tối đa 256 ký tự")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập mã xác thực 6 chữ số")]
        [RegularExpression(@"^\d{6}$", ErrorMessage = "Mã xác thực phải gồm đúng 6 chữ số")]
        public string OtpCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu mới không được để trống")]
        [MinLength(8, ErrorMessage = "Mật khẩu mới tối thiểu 8 ký tự")]
        [StringLength(100, ErrorMessage = "Mật khẩu mới tối đa 100 ký tự")]
        public string NewPassword { get; set; } = string.Empty;
    }
}
