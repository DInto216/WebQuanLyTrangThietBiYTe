using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace MediAssetVN.API.Services
{
    /// <summary>
    /// Dịch vụ gửi email qua giao thức SMTP phục vụ khôi phục mật khẩu tài khoản cán bộ.
    /// </summary>
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<bool> SendPasswordResetOtpAsync(string toEmail, string hoTen, string otpCode)
        {
            var smtpHost = _configuration["EmailSettings:SmtpHost"];
            var senderEmail = _configuration["EmailSettings:SenderEmail"];
            var senderPassword = _configuration["EmailSettings:SenderPassword"];
            var senderName = _configuration["EmailSettings:SenderName"] ?? "MediAssetVN";

            if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(senderEmail) || string.IsNullOrWhiteSpace(senderPassword))
            {
                _logger.LogInformation("Chưa cấu hình máy chủ SMTP trong EmailSettings. Bỏ qua gửi email thực tế cho {Email}.", toEmail);
                return false;
            }

            var port = int.TryParse(_configuration["EmailSettings:SmtpPort"], out var parsedPort) ? parsedPort : 587;
            var enableSsl = !bool.TryParse(_configuration["EmailSettings:EnableSsl"], out var parsedSsl) || parsedSsl;

            using var client = new SmtpClient(smtpHost, port)
            {
                EnableSsl = enableSsl,
                UseDefaultCredentials = false,
                Credentials = new NetworkCredential(senderEmail, senderPassword)
            };

            var safeName = WebUtility.HtmlEncode(hoTen);
            var safeCode = WebUtility.HtmlEncode(otpCode);

            using var mail = new MailMessage
            {
                From = new MailAddress(senderEmail, senderName),
                Subject = "[MediAssetVN] Mã xác thực đặt lại mật khẩu tài khoản",
                IsBodyHtml = true,
                Body = $@"
                    <div style='font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;'>
                        <div style='background: #0f4c81; color: #ffffff; padding: 18px 24px;'>
                            <h2 style='margin: 0; font-size: 18px;'>MediAssetVN - Khôi phục mật khẩu</h2>
                        </div>
                        <div style='padding: 24px; color: #1e293b; line-height: 1.6;'>
                            <p>Xin chào <strong>{safeName}</strong>,</p>
                            <p>Hệ thống tiếp nhận yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng sử dụng mã xác thực 6 chữ số bên dưới:</p>
                            <div style='margin: 20px 0; padding: 14px; text-align: center; background: #f0f9ff; border: 1px dashed #0284c7; border-radius: 8px; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0f4c81;'>
                                {safeCode}
                            </div>
                            <p style='font-size: 13px; color: #64748b;'>Mã xác thực có hiệu lực trong vòng <strong>10 phút</strong> và tối đa 5 lần nhập thử. Nếu không phải bạn thực hiện yêu cầu này, vui lòng bỏ qua email.</p>
                        </div>
                    </div>"
            };

            mail.To.Add(toEmail);
            await client.SendMailAsync(mail);
            return true;
        }
    }
}
