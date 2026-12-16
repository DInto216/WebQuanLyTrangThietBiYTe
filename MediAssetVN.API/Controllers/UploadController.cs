using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace MediAssetVN.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class UploadController : ControllerBase
    {
        private readonly IWebHostEnvironment _env;

        private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx", ".xls", ".xlsx"
        };

        public UploadController(IWebHostEnvironment env)
        {
            _env = env;
        }

        /// <summary>
        /// API Tải lên tài liệu đính kèm phục vụ nghiệp vụ Nhập tài sản:
        /// Hóa đơn, Biên bản bàn giao, Hướng dẫn sử dụng, Hồ sơ bảo hành
        /// </summary>
        [Authorize(Roles = "Admin,KySuThietBi,KeToanTaiSan")]
        [HttpPost]
        public async Task<IActionResult> UploadFile(
            [FromForm] IFormFile? file,
            [FromForm] string? loaiTaiLieu,
            [FromForm] string? tenTaiLieu)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { Success = false, Message = "Vui lòng chọn tệp tài liệu để tải lên." });
            }

            // Giới hạn dung lượng tối đa 25MB
            if (file.Length > 25 * 1024 * 1024)
            {
                return BadRequest(new { Success = false, Message = "Dung lượng tệp vượt quá giới hạn cho phép (tối đa 25MB)." });
            }

            var originalFileName = Path.GetFileName(file.FileName);
            var extension = Path.GetExtension(originalFileName);
            if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận: .pdf, .jpg, .jpeg, .png, .doc, .docx, .xls, .xlsx."
                });
            }

            if (!await HasValidMagicSignatureAsync(file, extension))
            {
                return BadRequest(new
                {
                    Success = false,
                    Message = "Nội dung tệp không khớp với phần mở rộng khai báo. Vui lòng kiểm tra lại tệp tải lên."
                });
            }

            // Làm sạch tên thư mục loại tài liệu, chặn hoàn toàn tấn công Path Traversal
            var rawLoai = string.IsNullOrWhiteSpace(loaiTaiLieu) ? "Khac" : loaiTaiLieu.Trim();
            var safeLoai = Regex.Replace(rawLoai, @"[^a-zA-Z0-9_-]", "");
            if (string.IsNullOrWhiteSpace(safeLoai))
            {
                safeLoai = "Khac";
            }

            var webRoot = _env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
            var uploadRoot = Path.GetFullPath(Path.Combine(webRoot, "uploads"));
            var uploadDir = Path.GetFullPath(Path.Combine(uploadRoot, safeLoai));

            if (!uploadDir.StartsWith(uploadRoot + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { Success = false, Message = "Đường dẫn lưu trữ tài liệu không hợp lệ." });
            }

            if (!Directory.Exists(uploadDir))
            {
                Directory.CreateDirectory(uploadDir);
            }

            var uniqueFileName = $"{DateTime.UtcNow:yyyyMMdd_HHmmss}_{Guid.NewGuid().ToString("N")[..8]}{extension.ToLowerInvariant()}";
            var filePath = Path.GetFullPath(Path.Combine(uploadDir, uniqueFileName));

            if (!filePath.StartsWith(uploadDir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { Success = false, Message = "Tên tệp tải lên không hợp lệ." });
            }

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var relativeUrl = $"/uploads/{safeLoai}/{uniqueFileName}";
            var fileSizeFormatted = FormatFileSize(file.Length);

            var docInfo = new
            {
                id = Guid.NewGuid().ToString(),
                loaiTaiLieu = safeLoai,
                tenTaiLieu = string.IsNullOrWhiteSpace(tenTaiLieu) ? originalFileName : tenTaiLieu.Trim(),
                fileName = originalFileName,
                fileUrl = relativeUrl,
                fileSize = fileSizeFormatted,
                ngayDinhKem = DateTime.Now.ToString("dd/MM/yyyy HH:mm")
            };

            return Ok(new
            {
                Success = true,
                Message = "Tải lên tài liệu đính kèm thành công",
                Data = docInfo
            });
        }

        private static string FormatFileSize(long bytes)
        {
            if (bytes >= 1024 * 1024)
                return $"{((double)bytes / (1024 * 1024)):F1} MB";
            if (bytes >= 1024)
                return $"{((double)bytes / 1024):F0} KB";
            return $"{bytes} B";
        }

        private static async Task<bool> HasValidMagicSignatureAsync(IFormFile file, string extension)
        {
            var ext = extension.ToLowerInvariant();
            var header = new byte[8];
            using var stream = file.OpenReadStream();
            var read = await stream.ReadAsync(header.AsMemory(0, header.Length));
            if (read < 4) return false;

            return ext switch
            {
                ".pdf" => header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44 && header[3] == 0x46,
                ".png" => header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47,
                ".jpg" or ".jpeg" => header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
                ".docx" or ".xlsx" => header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04,
                ".doc" or ".xls" => header[0] == 0xD0 && header[1] == 0xCF && header[2] == 0x11 && header[3] == 0xE0,
                _ => false,
            };
        }
    }
}
