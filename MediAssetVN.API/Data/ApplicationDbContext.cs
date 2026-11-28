using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using MediAssetVN.API.Models;

namespace MediAssetVN.API.Data
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<KhoaPhong> KhoaPhongs { get; set; } = null!;
        public DbSet<ThietBi> ThietBis { get; set; } = null!;
        public DbSet<LichBaoTri> LichBaoTris { get; set; } = null!;
        public DbSet<LichKiemDinh> LichKiemDinhs { get; set; } = null!;
        public DbSet<PhieuBaoHong> PhieuBaoHongs { get; set; } = null!;

        // Đợt 2: Cụm Luân chuyển
        public DbSet<PhieuBanGiao> PhieuBanGiaos { get; set; } = null!;
        public DbSet<LichSuDieuChuyen> LichSuDieuChuyens { get; set; } = null!;
        public DbSet<PhieuThanhLy> PhieuThanhLys { get; set; } = null!;

        // Đợt 3: Cụm Tài chính - Kế toán
        public DbSet<ThongTinKhauHao> ThongTinKhauHaos { get; set; } = null!;
        public DbSet<ChiTietKyKhauHao> ChiTietKyKhauHaos { get; set; } = null!;
        public DbSet<LichSuDanhGiaLai> LichSuDanhGiaLais { get; set; } = null!;
        public DbSet<HopDongBaoHanh> HopDongBaoHanhs { get; set; } = null!;

        // Đợt 4: Cụm Tiếp nhận & Nhập kho Thiết bị y tế
        public DbSet<PhieuNhapKho> PhieuNhapKhos { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Mối quan hệ giữa ApplicationUser và KhoaPhong
            modelBuilder.Entity<ApplicationUser>()
                .HasOne(u => u.KhoaPhong)
                .WithMany(k => k.ApplicationUsers)
                .HasForeignKey(u => u.KhoaPhongId)
                .OnDelete(DeleteBehavior.Restrict);

            // Cấu hình chỉ mục duy nhất cho Mã định danh và Số serial
            modelBuilder.Entity<ThietBi>()
                .HasIndex(t => t.MaDinhDanh)
                .IsUnique();

            modelBuilder.Entity<ThietBi>()
                .HasIndex(t => t.SoSerial)
                .IsUnique();

            // Mối quan hệ 1 - N giữa KhoaPhong và ThietBi
            modelBuilder.Entity<ThietBi>()
                .HasOne(t => t.KhoaPhong)
                .WithMany(k => k.ThietBis)
                .HasForeignKey(t => t.KhoaPhongId)
                .OnDelete(DeleteBehavior.Restrict);

            // Mối quan hệ 1 - N giữa ThietBi và LichBaoTri
            modelBuilder.Entity<LichBaoTri>()
                .HasOne(l => l.ThietBi)
                .WithMany(t => t.LichBaoTris)
                .HasForeignKey(l => l.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Mối quan hệ 1 - N giữa ThietBi và LichKiemDinh
            modelBuilder.Entity<LichKiemDinh>()
                .HasOne(l => l.ThietBi)
                .WithMany(t => t.LichKiemDinhs)
                .HasForeignKey(l => l.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Mối quan hệ 1 - N giữa ThietBi và PhieuBaoHong
            modelBuilder.Entity<PhieuBaoHong>()
                .HasOne(p => p.ThietBi)
                .WithMany(t => t.PhieuBaoHongs)
                .HasForeignKey(p => p.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Mối quan hệ 1 - N giữa ThietBi và PhieuBanGiao
            modelBuilder.Entity<PhieuBanGiao>()
                .HasOne(p => p.ThietBi)
                .WithMany(t => t.PhieuBanGiaos)
                .HasForeignKey(p => p.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Mối quan hệ giữa ThietBi, KhoaPhongCu, KhoaPhongMoi và LichSuDieuChuyen
            modelBuilder.Entity<LichSuDieuChuyen>()
                .HasOne(l => l.ThietBi)
                .WithMany(t => t.LichSuDieuChuyens)
                .HasForeignKey(l => l.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Tránh xung đột khóa ngoại (Multiple Cascade Paths) cho LichSuDieuChuyen
            modelBuilder.Entity<LichSuDieuChuyen>()
                .HasOne(l => l.KhoaPhongCu)
                .WithMany(k => k.LichSuDieuChuyenCus)
                .HasForeignKey(l => l.KhoaPhongCuId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<LichSuDieuChuyen>()
                .HasOne(l => l.KhoaPhongMoi)
                .WithMany(k => k.LichSuDieuChuyenMois)
                .HasForeignKey(l => l.KhoaPhongMoiId)
                .OnDelete(DeleteBehavior.Restrict);

            // Mối quan hệ 1 - N giữa ThietBi và PhieuThanhLy
            modelBuilder.Entity<PhieuThanhLy>()
                .HasOne(p => p.ThietBi)
                .WithMany(t => t.PhieuThanhLys)
                .HasForeignKey(p => p.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Cụm Tài chính - Kế toán:

            // Mối quan hệ 1 - 1 giữa ThietBi và ThongTinKhauHao
            modelBuilder.Entity<ThongTinKhauHao>()
                .HasIndex(k => k.ThietBiId)
                .IsUnique();

            modelBuilder.Entity<ThongTinKhauHao>()
                .HasOne(k => k.ThietBi)
                .WithOne(t => t.ThongTinKhauHao)
                .HasForeignKey<ThongTinKhauHao>(k => k.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Mối quan hệ 1 - N giữa ThongTinKhauHao và ChiTietKyKhauHao
            modelBuilder.Entity<ChiTietKyKhauHao>()
                .HasOne(c => c.ThongTinKhauHao)
                .WithMany(k => k.ChiTietKyKhauHaos)
                .HasForeignKey(c => c.ThongTinKhauHaoId)
                .OnDelete(DeleteBehavior.Cascade);

            // Mối quan hệ 1 - N giữa ThietBi và LichSuDanhGiaLai
            modelBuilder.Entity<LichSuDanhGiaLai>()
                .HasOne(l => l.ThietBi)
                .WithMany(t => t.LichSuDanhGiaLais)
                .HasForeignKey(l => l.ThietBiId)
                .OnDelete(DeleteBehavior.Cascade);

            // Cấu hình Precision cho các trường Decimal tránh cảnh báo Data Truncation
            modelBuilder.Entity<PhieuNhapKho>()
                .Property(p => p.TongGiaTri)
                .HasPrecision(18, 2);

            modelBuilder.Entity<PhieuBaoHong>()
                .Property(p => p.ChiPhi)
                .HasPrecision(18, 2);

            modelBuilder.Entity<LichKiemDinh>()
                .Property(l => l.ChiPhi)
                .HasPrecision(18, 2);

            modelBuilder.Entity<HopDongBaoHanh>()
                .Property(h => h.GiaTriHopDong)
                .HasPrecision(18, 2);

            modelBuilder.Entity<LichSuDanhGiaLai>(entity =>
            {
                entity.Property(e => e.GiaTriTaiChinhCu).HasPrecision(18, 2);
                entity.Property(e => e.GiaTriTaiChinhMoi).HasPrecision(18, 2);
                entity.Property(e => e.ChenhLechGiaTri).HasPrecision(18, 2);
            });

            modelBuilder.Entity<PhieuThanhLy>(entity =>
            {
                entity.Property(e => e.GiaTriUocTinhThuHoi).HasPrecision(18, 2);
                entity.Property(e => e.GiaTriThucTeThuHoi).HasPrecision(18, 2);
            });
        }
    }
}
