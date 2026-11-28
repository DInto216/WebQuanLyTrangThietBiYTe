using Microsoft.AspNetCore.Mvc;
using System;
using System.IO;
using System.Threading.Tasks;

namespace MediAssetVN.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UploadController : ControllerBase
    {
        private readonly IWebHostEnvironment _env;

        public UploadController(IWebHostEnvironment env)
        {
            _env = env;
        }

        /// <summary>
        /// API Tải lên tài liệu đính kèm phục vụ nghiệp vụ Nhập tài sản:
        /// Hóa đơn, Biên bản bàn giao, Hướng dẫn sử dụng, Hồ sơ bảo hành
        /// </summary>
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

            var safeLoai = string.IsNullOrWhiteSpace(loaiTaiLieu) ? "Khac" : loaiTaiLieu.Trim();
            var webRoot = _env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
            var uploadDir = Path.Combine(webRoot, "uploads", safeLoai);

            if (!Directory.Exists(uploadDir))
            {
                Directory.CreateDirectory(uploadDir);
            }

            var originalFileName = Path.GetFileName(file.FileName);
            var extension = Path.GetExtension(originalFileName);
            var uniqueFileName = $"{DateTime.Now:yyyyMMdd_HHmmss}_{Guid.NewGuid().ToString().Substring(0, 8)}{extension}";
            var filePath = Path.Combine(uploadDir, uniqueFileName);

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
    }
}
