using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using MediAssetVN.API.Data;
using MediAssetVN.API.Enums;
using Microsoft.EntityFrameworkCore;

namespace MediAssetVN.API.Extensions
{
    /// <summary>
    /// Các phương thức hỗ trợ kiểm soát truy cập theo vai trò, phạm vi khoa phòng (chống IDOR) và trạng thái vòng đời thiết bị.
    /// </summary>
    public static class SecurityAccessExtensions
    {
        public static bool IsDepartmentScopedRole(this ClaimsPrincipal user)
        {
            return user.IsInRole("NhanVienYTe")
                && !user.IsInRole("Admin")
                && !user.IsInRole("KySuThietBi")
                && !user.IsInRole("KeToanTaiSan");
        }

        public static async Task<Guid?> GetUserKhoaPhongIdAsync(this ClaimsPrincipal user, ApplicationDbContext context)
        {
            // Luôn ưu tiên đối chiếu DB để việc điều chuyển khoa phòng của cán bộ có hiệu lực ngay lập tức
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!string.IsNullOrWhiteSpace(userId))
            {
                return await context.Users
                    .AsNoTracking()
                    .Where(u => u.Id == userId)
                    .Select(u => u.KhoaPhongId)
                    .FirstOrDefaultAsync();
            }

            var claimVal = user.FindFirstValue("KhoaPhongId");
            return Guid.TryParse(claimVal, out var parsedFromClaim) ? parsedFromClaim : null;
        }

        public static bool IsLockedForOperationalWorkflow(this TrangThaiThietBi status)
        {
            return status == TrangThaiThietBi.ChoThuHoi
                || status == TrangThaiThietBi.ChoThanhLy
                || status == TrangThaiThietBi.DaThanhLy;
        }

        /// <summary>
        /// Xác định trạng thái an toàn hợp lệ của thiết bị dựa trên phiếu báo hỏng chưa xử lý và lịch bảo trì đang thực hiện.
        /// </summary>
        public static async Task<TrangThaiThietBi> ResolveSafeDeviceStatusAsync(
            ApplicationDbContext context,
            Guid thietBiId,
            TrangThaiThietBi fallbackStatus = TrangThaiThietBi.SanSangSuDung)
        {
            var hasOpenBreakdown = await context.PhieuBaoHongs
                .AsNoTracking()
                .AnyAsync(p => p.ThietBiId == thietBiId && !p.DaXuLy);
            if (hasOpenBreakdown)
            {
                return TrangThaiThietBi.DangSuaChua;
            }

            var hasActiveMaintenance = await context.LichBaoTris
                .AsNoTracking()
                .AnyAsync(b => b.ThietBiId == thietBiId && b.TrangThai == TrangThaiBaoTri.DangThucHien);
            if (hasActiveMaintenance)
            {
                return TrangThaiThietBi.DangBaoTri;
            }

            return fallbackStatus;
        }
    }
}
