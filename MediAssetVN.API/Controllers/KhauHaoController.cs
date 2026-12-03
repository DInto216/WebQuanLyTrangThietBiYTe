using System;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MediAssetVN.API.Services;

namespace MediAssetVN.API.Controllers
{
    /// <summary>
    /// API Controller quản lý các thao tác tính toán và dự báo khấu hao tài sản.
    /// Yêu cầu quyền: Quản trị viên (Admin) hoặc Kế toán tài sản (KeToanTaiSan).
    /// </summary>
    [Authorize(Roles = "Admin,KeToanTaiSan")]
    [ApiController]
    [Route("api/[controller]")]
    public class KhauHaoController : ControllerBase
    {
        private readonly IKhauHaoService _khauHaoService;

        /// <summary>
        /// Constructor tiêm phụ thuộc IKhauHaoService vào Controller.
        /// </summary>
        public KhauHaoController(IKhauHaoService khauHaoService)
        {
            _khauHaoService = khauHaoService;
        }

        /// <summary>
        /// Endpoint tính toán số tiền khấu hao hàng tháng cho thiết bị y tế.
        /// Luồng đi của dữ liệu: Client gửi thông tin qua Request Body -> DTO bind dữ liệu -> Controller nhận yêu cầu và truyền dữ liệu tới KhauHaoService -> KhauHaoService thực thi thuật toán và kiểm tra ràng buộc -> Controller nhận kết quả và trả về cho Client response HTTP 200 hoặc HTTP 400.
        /// </summary>
        /// <param name="request">DTO chứa nguyên giá và số tháng tính khấu hao</param>
        /// <returns>HTTP 200 Ok chứa số tiền khấu hao 1 tháng hoặc HTTP 400 BadRequest nếu có ngoại lệ</returns>
        [HttpPost("tinh-toan")]
        public IActionResult TinhToanKhauHao([FromBody] TinhKhauHaoRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                // Gọi dịch vụ nghiệp vụ để tính khấu hao 1 tháng
                decimal soTienKhauHaoHangThang = _khauHaoService.TinhKhauHaoThang(request.NguyenGia, request.SoThangKhauHao);

                return Ok(new
                {
                    Success = true,
                    Message = "Tính toán khấu hao hàng tháng thành công.",
                    Data = new
                    {
                        NguyenGia = request.NguyenGia,
                        SoThangKhauHao = request.SoThangKhauHao,
                        SoTienKhauHaoHangThang = soTienKhauHaoHangThang
                    }
                });
            }
            catch (ArgumentException ex)
            {
                // Trả về mã lỗi HTTP 400 BadRequest kèm thông báo lỗi nguyên gốc
                return BadRequest(new
                {
                    Success = false,
                    Message = ex.Message
                });
            }
            catch (Exception ex)
            {
                // Trả về mã lỗi HTTP 500 Internal Server Error nếu có lỗi không lường trước
                return StatusCode(500, new
                {
                    Success = false,
                    Message = "Đã xảy ra lỗi trong quá trình xử lý hệ thống: " + ex.Message
                });
            }
        }
    }

    /// <summary>
    /// Class DTO nhận dữ liệu yêu cầu tính khấu hao từ Client.
    /// </summary>
    public class TinhKhauHaoRequestDto
    {
        [Required(ErrorMessage = "Nguyên giá không được để trống")]
        [Range(0, 999999999999.99, ErrorMessage = "Nguyên giá phải lớn hơn hoặc bằng 0")]
        public decimal NguyenGia { get; set; }

        [Required(ErrorMessage = "Số tháng khấu hao không được để trống")]
        [Range(1, 1200, ErrorMessage = "Số tháng khấu hao phải từ 1 đến 1200 tháng")]
        public int SoThangKhauHao { get; set; }
    }
}
