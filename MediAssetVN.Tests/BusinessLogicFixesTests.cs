using MediAssetVN.API.Controllers;
using MediAssetVN.API.Data;
using MediAssetVN.API.DTOs;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace MediAssetVN.Tests
{
    public class BusinessLogicFixesTests : IDisposable
    {
        private readonly SqliteConnection _connection;
        private readonly ApplicationDbContext _context;

        public BusinessLogicFixesTests()
        {
            _connection = new SqliteConnection("DataSource=:memory:");
            _connection.Open();

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(_connection)
                .Options;

            _context = new ApplicationDbContext(options);
            _context.Database.EnsureCreated();
        }

        public void Dispose()
        {
            _context.Dispose();
            _connection.Dispose();
        }

        private sealed class FakeAlertEmailService : IAlertEmailService
        {
            public Task<AlertEmailResult> SendAlertDigestAsync(
                string? customRecipientEmail = null,
                bool includeBaoHong = true,
                bool includeBaoTri = true,
                bool includeKiemDinh = true,
                bool includeHopDong = true) => Task.FromResult(new AlertEmailResult());

            public Task SendUrgentBreakdownAlertAsync(PhieuBaoHong phieu, ThietBi thietBi) => Task.CompletedTask;
        }

        [Fact]
        public async Task CreateBanGiao_BrokenDevice_ReturnsBadRequest()
        {
            var khoa = new KhoaPhong { Id = Guid.NewGuid(), MaKhoa = "KP01", TenKhoa = "Khoa Cấp cứu" };
            var tb = new ThietBi
            {
                Id = Guid.NewGuid(),
                MaDinhDanh = "TB-001",
                TenThietBi = "Máy thở",
                SoSerial = "SN-001",
                Model = "M1",
                HangSanXuat = "Drager",
                KhoaPhongId = khoa.Id,
                TrangThai = TrangThaiThietBi.DangSuaChua,
                NgayMua = DateTime.UtcNow.AddDays(-10),
                NgayLapDat = DateTime.UtcNow.AddDays(-9),
            };
            _context.KhoaPhongs.Add(khoa);
            _context.ThietBis.Add(tb);
            await _context.SaveChangesAsync();

            var controller = new LuanChuyenController(_context);
            var res = await controller.CreateBanGiao(new CreatePhieuBanGiaoDto
            {
                ThietBiId = tb.Id,
                NguoiBanGiao = "KS. An",
                NguoiNhan = "BS. Bình",
                KhoaPhongNhanId = khoa.Id,
                NgayBanGiao = DateTime.UtcNow,
            });

            Assert.IsType<BadRequestObjectResult>(res);
        }

        [Fact]
        public async Task NghiemThuBaoHong_WithAnotherOpenBreakdown_KeepsDeviceInRepair()
        {
            var khoa = new KhoaPhong { Id = Guid.NewGuid(), MaKhoa = "KP02", TenKhoa = "Khoa Hồi sức" };
            var tb = new ThietBi
            {
                Id = Guid.NewGuid(),
                MaDinhDanh = "TB-002",
                TenThietBi = "Monitor",
                SoSerial = "SN-002",
                Model = "M2",
                HangSanXuat = "Philips",
                KhoaPhongId = khoa.Id,
                TrangThai = TrangThaiThietBi.DangSuaChua,
                NgayMua = DateTime.UtcNow.AddDays(-10),
                NgayLapDat = DateTime.UtcNow.AddDays(-9),
            };
            var p1 = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                SoPhieu = "PBH-01",
                ThietBiId = tb.Id,
                NgayBao = DateTime.UtcNow.AddDays(-2),
                NguoiBao = "ĐD. Lan",
                MoTaLoi = "Lỗi màn hình",
                DaXuLy = false,
            };
            var p2 = new PhieuBaoHong
            {
                Id = Guid.NewGuid(),
                SoPhieu = "PBH-02",
                ThietBiId = tb.Id,
                NgayBao = DateTime.UtcNow.AddDays(-1),
                NguoiBao = "ĐD. Lan",
                MoTaLoi = "Lỗi pin",
                DaXuLy = false,
            };
            _context.KhoaPhongs.Add(khoa);
            _context.ThietBis.Add(tb);
            _context.PhieuBaoHongs.AddRange(p1, p2);
            await _context.SaveChangesAsync();

            var controller = new BaoTriKiemDinhController(_context, new FakeAlertEmailService());
            var res1 = await controller.NghiemThuBaoHong(p1.Id, new NghiemThuBaoHongDto
            {
                NguoiXuLy = "KS. Minh",
                KetQuaXuLy = "Đã thay cáp màn hình",
            });
            Assert.IsType<OkObjectResult>(res1);

            var tbAfterP1 = await _context.ThietBis.FindAsync(tb.Id);
            Assert.Equal(TrangThaiThietBi.DangSuaChua, tbAfterP1!.TrangThai);

            var res2 = await controller.NghiemThuBaoHong(p2.Id, new NghiemThuBaoHongDto
            {
                NguoiXuLy = "KS. Minh",
                KetQuaXuLy = "Đã thay pin",
            });
            Assert.IsType<OkObjectResult>(res2);

            var tbAfterP2 = await _context.ThietBis.FindAsync(tb.Id);
            Assert.Equal(TrangThaiThietBi.SanSangSuDung, tbAfterP2!.TrangThai);
        }

        [Fact]
        public async Task DeleteKhoaPhong_WithHistoricalImportReceipt_ReturnsBadRequest()
        {
            var khoa = new KhoaPhong { Id = Guid.NewGuid(), MaKhoa = "KP03", TenKhoa = "Khoa Nội" };
            _context.KhoaPhongs.Add(khoa);
            _context.PhieuNhapKhos.Add(new PhieuNhapKho
            {
                Id = Guid.NewGuid(),
                SoPhieuNhap = "PNK-2026-001",
                NgayNhap = DateTime.UtcNow,
                NguonNhap = "Ngân sách",
                NhaCungCap = "MedTech",
                NguoiNhan = "KS. An",
                KhoaPhongId = khoa.Id,
                TongGiaTri = 1000000m,
                SoLuongThietBi = 1,
            });
            await _context.SaveChangesAsync();

            var controller = new KhoaPhongController(_context);
            var res = await controller.Delete(khoa.Id);

            Assert.IsType<BadRequestObjectResult>(res);
        }

        [Fact]
        public async Task TrichKhauHaoKy_PostsPeriodPreventsDuplicateAndClosesOnFullDepreciation()
        {
            var khoa = new KhoaPhong { Id = Guid.NewGuid(), MaKhoa = "KP04", TenKhoa = "Khoa Ngoại" };
            var tb = new ThietBi
            {
                Id = Guid.NewGuid(),
                MaDinhDanh = "TB-004",
                TenThietBi = "Dao mổ điện",
                SoSerial = "SN-004",
                Model = "M4",
                HangSanXuat = "Valleylab",
                KhoaPhongId = khoa.Id,
                TrangThai = TrangThaiThietBi.DangSuDung,
                NgayMua = DateTime.UtcNow.AddDays(-10),
                NgayLapDat = DateTime.UtcNow.AddDays(-9),
            };
            var kh = new ThongTinKhauHao
            {
                Id = Guid.NewGuid(),
                ThietBiId = tb.Id,
                NguyenGia = 2000000m,
                ThoiGianKhauHaoThang = 2,
                ThoiDiemBatDau = DateTime.UtcNow.AddMonths(-1),
                GiaTriDaKhauHaoLuyKe = 0,
                GiaTriConLai = 2000000m,
                TrangThai = TrangThaiKhauHao.DangKhauHao,
            };
            _context.KhoaPhongs.Add(khoa);
            _context.ThietBis.Add(tb);
            _context.ThongTinKhauHaos.Add(kh);
            await _context.SaveChangesAsync();

            var controller = new ThongTinKhauHaoController(_context, new KhauHaoService());

            var first = await controller.TrichKhauHaoKy(kh.Id, "11/2026");
            Assert.IsType<OkObjectResult>(first);

            var dup = await controller.TrichKhauHaoKy(kh.Id, "11/2026");
            Assert.IsType<BadRequestObjectResult>(dup);

            var second = await controller.TrichKhauHaoKy(kh.Id, "12/2026");
            Assert.IsType<OkObjectResult>(second);

            var updated = await _context.ThongTinKhauHaos.FindAsync(kh.Id);
            Assert.Equal(0m, updated!.GiaTriConLai);
            Assert.Equal(TrangThaiKhauHao.DaHetKhauHao, updated.TrangThai);
        }
    }
}
