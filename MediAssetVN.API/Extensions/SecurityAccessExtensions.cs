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
            var claimVal = user.FindFirstValue("KhoaPhongId");
            if (Guid.TryParse(claimVal, out var parsedFromClaim))
            {
                return parsedFromClaim;
            }

            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrWhiteSpace(userId))
            {
                return null;
            }

            return await context.Users
                .AsNoTracking()
                .Where(u => u.Id == userId)
                .Select(u => u.KhoaPhongId)
                .FirstOrDefaultAsync();
        }

        public static bool IsLockedForOperationalWorkflow(this TrangThaiThietBi status)
        {
            return status == TrangThaiThietBi.ChoThuHoi
                || status == TrangThaiThietBi.ChoThanhLy
                || status == TrangThaiThietBi.DaThanhLy;
        }
    }
}
