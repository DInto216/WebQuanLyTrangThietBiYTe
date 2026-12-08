using System.Threading.Tasks;

namespace MediAssetVN.API.Services
{
    public interface IEmailService
    {
        Task<bool> SendPasswordResetOtpAsync(string toEmail, string hoTen, string otpCode);
        Task<bool> SendHtmlEmailAsync(string toEmail, string subject, string htmlBody);
    }
}
