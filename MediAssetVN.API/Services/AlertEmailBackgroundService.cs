using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MediAssetVN.API.Services
{
    /// <summary>
    /// Dịch vụ chạy nền tự động kiểm tra và gửi email tổng hợp cảnh báo thiết bị y tế định kỳ.
    /// </summary>
    public class AlertEmailBackgroundService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AlertEmailBackgroundService> _logger;

        public AlertEmailBackgroundService(
            IServiceScopeFactory scopeFactory,
            IConfiguration configuration,
            ILogger<AlertEmailBackgroundService> logger)
        {
            _scopeFactory = scopeFactory;
            _configuration = configuration;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var enabled = bool.TryParse(_configuration["EmailSettings:EnableAutoAlertEmail"], out var parsed) && parsed;
            if (!enabled)
            {
                _logger.LogInformation("Tự động gửi email cảnh báo định kỳ đang tắt.");
                return;
            }

            var intervalHours = int.TryParse(_configuration["EmailSettings:AutoAlertIntervalHours"], out var hrs) && hrs > 0 ? hrs : 24;
            using var timer = new PeriodicTimer(TimeSpan.FromHours(intervalHours));

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await timer.WaitForNextTickAsync(stoppingToken);
                    using var scope = _scopeFactory.CreateScope();
                    var alertService = scope.ServiceProvider.GetRequiredService<IAlertEmailService>();
                    var result = await alertService.SendAlertDigestAsync();
                    _logger.LogInformation("Kết quả gửi email cảnh báo định kỳ: {Message}", result.Message);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Lỗi khi chạy tác vụ tự động gửi email cảnh báo.");
                }
            }
        }
    }
}
