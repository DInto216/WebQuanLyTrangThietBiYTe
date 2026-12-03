using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MediAssetVN.API.Enums;
using MediAssetVN.API.Models;

namespace MediAssetVN.API.Data
{
    public static class DbInitializer
    {
        public static void Initialize(ApplicationDbContext context)
        {
            // Đảm bảo database đã được tạo và apply các migrations
            context.Database.EnsureCreated();

            // Đảm bảo bảng PhieuNhapKho tồn tại trong cơ sở dữ liệu
            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='PhieuNhapKho' and xtype='U')
                    BEGIN
                        CREATE TABLE [PhieuNhapKho] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [SoPhieuNhap] nvarchar(50) NOT NULL,
                            [NgayNhap] datetime2 NOT NULL,
                            [NguonNhap] nvarchar(200) NOT NULL,
                            [SoHopDong] nvarchar(100) NULL,
                            [NhaCungCap] nvarchar(200) NOT NULL,
                            [NguoiGiao] nvarchar(150) NULL,
                            [NguoiNhan] nvarchar(150) NOT NULL,
                            [KhoaPhongId] uniqueidentifier NOT NULL,
                            [TongGiaTri] decimal(18,2) NOT NULL,
                            [SoLuongThietBi] int NOT NULL,
                            [GhiChu] nvarchar(max) NULL,
                            [BienBanNghiemThu] nvarchar(max) NULL,
                            [HoSoDinhKem] nvarchar(max) NULL,
                            [DanhSachThietBiJson] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuNhapKho]') AND name = 'HoSoDinhKem')
                        BEGIN
                            ALTER TABLE [PhieuNhapKho] ADD [HoSoDinhKem] NVARCHAR(MAX) NULL;
                        END
                    END
                ");
            }
            catch { }

            // Đảm bảo bảng PhieuBanGiao có đủ cột phục vụ nghiệp vụ Bàn giao và đưa vào sử dụng
            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBanGiao]') AND name = 'TinhTrangBanGiao')
                    BEGIN
                        ALTER TABLE [PhieuBanGiao] ADD [TinhTrangBanGiao] NVARCHAR(500) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBanGiao]') AND name = 'KhoaPhongNhanId')
                    BEGIN
                        ALTER TABLE [PhieuBanGiao] ADD [KhoaPhongNhanId] UNIQUEIDENTIFIER NULL;
                    END
                ");
            }
            catch { }

            // Đảm bảo bảng PhieuBaoHong có đủ cột phục vụ nghiệp vụ Sửa chữa và Nghiệm thu
            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'SoPhieu')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [SoPhieu] NVARCHAR(50) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'DonViSuaChua')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [DonViSuaChua] NVARCHAR(200) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'LinhKienThayThe')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [LinhKienThayThe] NVARCHAR(1000) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'ChiPhi')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [ChiPhi] DECIMAL(18,2) NOT NULL DEFAULT 0;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'NguoiNghiemThu')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [NguoiNghiemThu] NVARCHAR(150) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'NgayNghiemThu')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [NgayNghiemThu] DATETIME2 NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'DanhGiaNghiemThu')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [DanhGiaNghiemThu] NVARCHAR(1000) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuBaoHong]') AND name = 'BienBanDinhKem')
                    BEGIN
                        ALTER TABLE [PhieuBaoHong] ADD [BienBanDinhKem] NVARCHAR(MAX) NULL;
                    END
                ");
            }
            catch { }


            // Đảm bảo bảng LichSuDanhGiaLai có đủ cấu trúc phục vụ tách biệt Đánh giá kỹ thuật và Đánh giá tài sản
            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LichSuDanhGiaLai')
                    BEGIN
                        CREATE TABLE [LichSuDanhGiaLai] (
                            [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                            [SoPhieu] NVARCHAR(50) NULL,
                            [ThietBiId] UNIQUEIDENTIFIER NOT NULL,
                            [NgayDanhGia] DATETIME2 NOT NULL,
                            [LoaiDanhGia] INT NOT NULL DEFAULT 0,
                            [TyLeChatLuong] INT NULL,
                            [PhanCapChatLuong] INT NULL,
                            [DatAnToanDien] BIT NULL,
                            [DatDoChinhXac] BIT NULL,
                            [DatAnToanBucXa] BIT NULL,
                            [KetLuanKyThuat] NVARCHAR(500) NULL,
                            [GiaTriTaiChinhCu] DECIMAL(18,2) NOT NULL DEFAULT 0,
                            [GiaTriTaiChinhMoi] DECIMAL(18,2) NOT NULL DEFAULT 0,
                            [ChenhLechGiaTri] DECIMAL(18,2) NULL,
                            [LyDoDanhGia] NVARCHAR(300) NULL,
                            [GiuNguyenKhauHao] BIT NOT NULL DEFAULT 1,
                            [NguoiDanhGia] NVARCHAR(150) NULL,
                            [ThanhPhanHoiDong] NVARCHAR(500) NULL,
                            [BienBanDinhKem] NVARCHAR(MAX) NULL,
                            [GhiChu] NVARCHAR(1000) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'SoPhieu')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [SoPhieu] NVARCHAR(50) NULL;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'LoaiDanhGia')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [LoaiDanhGia] INT NOT NULL DEFAULT 0;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'TyLeChatLuong')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [TyLeChatLuong] INT NULL;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'PhanCapChatLuong')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [PhanCapChatLuong] INT NULL;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'DatAnToanDien')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [DatAnToanDien] BIT NULL DEFAULT 1;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'DatDoChinhXac')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [DatDoChinhXac] BIT NULL DEFAULT 1;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'DatAnToanBucXa')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [DatAnToanBucXa] BIT NULL DEFAULT 1;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'KetLuanKyThuat')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [KetLuanKyThuat] NVARCHAR(500) NULL;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'ChenhLechGiaTri')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [ChenhLechGiaTri] DECIMAL(18,2) NULL;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'LyDoDanhGia')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [LyDoDanhGia] NVARCHAR(300) NULL;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'GiuNguyenKhauHao')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [GiuNguyenKhauHao] BIT NOT NULL DEFAULT 1;
                        END
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichSuDanhGiaLai]') AND name = 'ThanhPhanHoiDong')
                        BEGIN
                            ALTER TABLE [LichSuDanhGiaLai] ADD [ThanhPhanHoiDong] NVARCHAR(500) NULL;
                        END
                    END

                    -- Đảm bảo bảng PhieuThanhLy có đầy đủ các cột phục vụ quy trình 5 bước thu hồi, thanh lý
                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'PhieuThanhLy')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'SoPhieu')
                            ALTER TABLE [PhieuThanhLy] ADD [SoPhieu] NVARCHAR(50) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NgayPheDuyet')
                            ALTER TABLE [PhieuThanhLy] ADD [NgayPheDuyet] DATETIME2 NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'YKienPheDuyet')
                            ALTER TABLE [PhieuThanhLy] ADD [YKienPheDuyet] NVARCHAR(1000) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NgayBanGiaoKho')
                            ALTER TABLE [PhieuThanhLy] ADD [NgayBanGiaoKho] DATETIME2 NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NguoiBanGiao')
                            ALTER TABLE [PhieuThanhLy] ADD [NguoiBanGiao] NVARCHAR(150) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NguoiTiepNhanKho')
                            ALTER TABLE [PhieuThanhLy] ADD [NguoiTiepNhanKho] NVARCHAR(150) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'KhoThuHoi')
                            ALTER TABLE [PhieuThanhLy] ADD [KhoThuHoi] NVARCHAR(250) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'TinhTrangKhiThuHoi')
                            ALTER TABLE [PhieuThanhLy] ADD [TinhTrangKhiThuHoi] NVARCHAR(1000) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'BienBanBanGiaoKho')
                            ALTER TABLE [PhieuThanhLy] ADD [BienBanBanGiaoKho] NVARCHAR(MAX) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'SoQuyetDinh')
                            ALTER TABLE [PhieuThanhLy] ADD [SoQuyetDinh] NVARCHAR(100) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NgayQuyetDinh')
                            ALTER TABLE [PhieuThanhLy] ADD [NgayQuyetDinh] DATETIME2 NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NguoiKyQuyetDinh')
                            ALTER TABLE [PhieuThanhLy] ADD [NguoiKyQuyetDinh] NVARCHAR(150) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'HoiDongXuLy')
                            ALTER TABLE [PhieuThanhLy] ADD [HoiDongXuLy] NVARCHAR(300) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'GiaTriUocTinhThuHoi')
                            ALTER TABLE [PhieuThanhLy] ADD [GiaTriUocTinhThuHoi] DECIMAL(18,2) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NoiDungQuyetDinh')
                            ALTER TABLE [PhieuThanhLy] ADD [NoiDungQuyetDinh] NVARCHAR(1000) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NgayHoanThanh')
                            ALTER TABLE [PhieuThanhLy] ADD [NgayHoanThanh] DATETIME2 NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'NguoiThucHien')
                            ALTER TABLE [PhieuThanhLy] ADD [NguoiThucHien] NVARCHAR(150) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'GiaTriThucTeThuHoi')
                            ALTER TABLE [PhieuThanhLy] ADD [GiaTriThucTeThuHoi] DECIMAL(18,2) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'DonViTiepNhanXuLy')
                            ALTER TABLE [PhieuThanhLy] ADD [DonViTiepNhanXuLy] NVARCHAR(250) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'ChungTuDinhKem')
                            ALTER TABLE [PhieuThanhLy] ADD [ChungTuDinhKem] NVARCHAR(MAX) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[PhieuThanhLy]') AND name = 'GhiChuXoaSo')
                            ALTER TABLE [PhieuThanhLy] ADD [GhiChuXoaSo] NVARCHAR(1000) NULL;
                    END

                    -- Đảm bảo bảng KhoaPhong có các cột thông tin mở rộng
                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'KhoaPhong')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[KhoaPhong]') AND name = 'MaKhoa')
                            ALTER TABLE [KhoaPhong] ADD [MaKhoa] NVARCHAR(50) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[KhoaPhong]') AND name = 'TruongKhoa')
                            ALTER TABLE [KhoaPhong] ADD [TruongKhoa] NVARCHAR(150) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[KhoaPhong]') AND name = 'ViTri')
                            ALTER TABLE [KhoaPhong] ADD [ViTri] NVARCHAR(200) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[KhoaPhong]') AND name = 'GhiChu')
                            ALTER TABLE [KhoaPhong] ADD [GhiChu] NVARCHAR(500) NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'ThietBi')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[ThietBi]') AND name = 'CanKiemDinh')
                            ALTER TABLE [ThietBi] ADD [CanKiemDinh] BIT NOT NULL DEFAULT 0;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[ThietBi]') AND name = 'CanHieuChuan')
                            ALTER TABLE [ThietBi] ADD [CanHieuChuan] BIT NOT NULL DEFAULT 0;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[ThietBi]') AND name = 'ChuKyKiemDinhThang')
                            ALTER TABLE [ThietBi] ADD [ChuKyKiemDinhThang] INT NOT NULL DEFAULT 12;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[ThietBi]') AND name = 'ChuKyHieuChuanThang')
                            ALTER TABLE [ThietBi] ADD [ChuKyHieuChuanThang] INT NOT NULL DEFAULT 12;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[ThietBi]') AND name = 'QuyChuanKiemDinh')
                            ALTER TABLE [ThietBi] ADD [QuyChuanKiemDinh] NVARCHAR(200) NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'LichKiemDinh')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'LoaiHinh')
                            ALTER TABLE [LichKiemDinh] ADD [LoaiHinh] INT NOT NULL DEFAULT 0;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'SoGiayChungNhan')
                            ALTER TABLE [LichKiemDinh] ADD [SoGiayChungNhan] NVARCHAR(100) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'KiemDinhVien')
                            ALTER TABLE [LichKiemDinh] ADD [KiemDinhVien] NVARCHAR(150) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'ChiPhi')
                            ALTER TABLE [LichKiemDinh] ADD [ChiPhi] DECIMAL(18,2) NOT NULL DEFAULT 0;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'QuyChuanApDung')
                            ALTER TABLE [LichKiemDinh] ADD [QuyChuanApDung] NVARCHAR(200) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'NoiDungKetLuan')
                            ALTER TABLE [LichKiemDinh] ADD [NoiDungKetLuan] NVARCHAR(1000) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[LichKiemDinh]') AND name = 'BienBanDinhKem')
                            ALTER TABLE [LichKiemDinh] ADD [BienBanDinhKem] NVARCHAR(MAX) NULL;
                    END
                ");
            }
            catch { }

            // Đảm bảo các thiết bị hiện hữu đều có đầy đủ thông tin kiểm định/hiệu chuẩn và hồ sơ đính kèm
            try
            {
                var existingDevices = context.ThietBis.ToList();
                bool hasChanges = false;
                foreach (var tb in existingDevices)
                {
                    if (string.IsNullOrWhiteSpace(tb.HoSoDinhKem) || !tb.HoSoDinhKem.TrimStart().StartsWith("["))
                    {
                        tb.HoSoDinhKem = BuildSampleAttachmentsJson(tb.MaDinhDanh, tb.TenThietBi, tb.Model, tb.HangSanXuat, tb.NgayMua);
                        hasChanges = true;
                    }

                    // Tự động phân loại nhu cầu kiểm định/hiệu chuẩn theo Nghị định 98/2021 và Thông tư 05/2022
                    var tenLower = (tb.TenThietBi + " " + tb.MaDinhDanh).ToLower();
                    if (tenLower.Contains("xq") || tenLower.Contains("x-quang") || tenLower.Contains("ct") || tenLower.Contains("mri") ||
                        tenLower.Contains("thở") || tenLower.Contains("ventilator") || tenLower.Contains("sốc tim") || tenLower.Contains("defibrillator") ||
                        tenLower.Contains("dao mổ") || tenLower.Contains("cautery"))
                    {
                        if (!tb.CanKiemDinh || !tb.CanHieuChuan)
                        {
                            tb.CanKiemDinh = true;
                            tb.CanHieuChuan = true;
                            tb.ChuKyKiemDinhThang = 12;
                            tb.ChuKyHieuChuanThang = 12;
                            tb.QuyChuanKiemDinh = "QCVN 02:2019/BYT và Thông tư 05/2022/TT-BYT";
                            hasChanges = true;
                        }
                    }
                    else if (tenLower.Contains("monitor") || tenLower.Contains("theo dõi") || tenLower.Contains("điện tim") || tenLower.Contains("ecg") || tenLower.Contains("huyết áp"))
                    {
                        if (!tb.CanHieuChuan)
                        {
                            tb.CanKiemDinh = false;
                            tb.CanHieuChuan = true;
                            tb.ChuKyHieuChuanThang = 12;
                            tb.QuyChuanKiemDinh = "ĐLVN 330:2016";
                            hasChanges = true;
                        }
                    }
                    else if (tenLower.Contains("siêu âm") || tenLower.Contains("ultrasound"))
                    {
                        if (!tb.CanKiemDinh)
                        {
                            tb.CanKiemDinh = true;
                            tb.CanHieuChuan = false;
                            tb.ChuKyKiemDinhThang = 24;
                            tb.QuyChuanKiemDinh = "TCVN 7303-1:2009 / IEC 60601-1";
                            hasChanges = true;
                        }
                    }
                }
                if (hasChanges)
                {
                    context.SaveChanges();
                }
            }
            catch { }

            // 1. Khởi tạo danh mục Khoa / Phòng nếu chưa có
            if (!context.KhoaPhongs.Any())
            {
                var khoaPhongs = new List<KhoaPhong>
                {
                    new KhoaPhong
                    {
                        Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                        TenKhoa = "Khoa Chẩn đoán hình ảnh",
                        SoDienThoai = "024-3825-1101"
                    },
                    new KhoaPhong
                    {
                        Id = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                        TenKhoa = "Khoa Cấp cứu",
                        SoDienThoai = "024-3825-1102"
                    },
                    new KhoaPhong
                    {
                        Id = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                        TenKhoa = "Khoa Hồi sức tích cực (ICU)",
                        SoDienThoai = "024-3825-1103"
                    },
                    new KhoaPhong
                    {
                        Id = Guid.Parse("44444444-4444-4444-4444-444444444444"),
                        TenKhoa = "Khoa Xét nghiệm",
                        SoDienThoai = "024-3825-1104"
                    },
                    new KhoaPhong
                    {
                        Id = Guid.Parse("55555555-5555-5555-5555-555555555555"),
                        TenKhoa = "Khoa Phẫu thuật - Gây mê hồi sức",
                        SoDienThoai = "024-3825-1105"
                    },
                    new KhoaPhong
                    {
                        Id = Guid.Parse("66666666-6666-6666-6666-666666666666"),
                        TenKhoa = "Khoa Tim mạch can thiệp",
                        SoDienThoai = "024-3825-1106"
                    },
                    new KhoaPhong
                    {
                        Id = Guid.Parse("77777777-7777-7777-7777-777777777777"),
                        TenKhoa = "Phòng Vật tư - TTBYT (Kho tổng thiết bị)",
                        SoDienThoai = "024-3825-1100"
                    }
                };

                context.KhoaPhongs.AddRange(khoaPhongs);
                context.SaveChanges();
            }
            else
            {
                // Đảm bảo có Kho tổng thiết bị
                var khoTong = context.KhoaPhongs.FirstOrDefault(k => k.TenKhoa.Contains("Kho") || k.TenKhoa.Contains("Vật tư"));
                if (khoTong == null)
                {
                    khoTong = new KhoaPhong
                    {
                        Id = Guid.Parse("77777777-7777-7777-7777-777777777777"),
                        TenKhoa = "Phòng Vật tư - TTBYT (Kho tổng thiết bị)",
                        SoDienThoai = "024-3825-1100"
                    };
                    context.KhoaPhongs.Add(khoTong);
                    context.SaveChanges();
                }

                // Cập nhật mã khoa, trưởng khoa, vị trí cho các khoa hiện có nếu đang trống
                try
                {
                    var existingKps = context.KhoaPhongs.ToList();
                    bool kpChanged = false;
                    foreach (var kp in existingKps)
                    {
                        if (string.IsNullOrWhiteSpace(kp.MaKhoa))
                        {
                            if (kp.TenKhoa.Contains("Chẩn đoán hình ảnh")) { kp.MaKhoa = "K-CDHA"; kp.TruongKhoa = "BS.CKII. Phạm Văn Nam"; kp.ViTri = "Tầng 1 - Nhà B"; }
                            else if (kp.TenKhoa.Contains("Cấp cứu")) { kp.MaKhoa = "K-CC"; kp.TruongKhoa = "BS.CKI. Nguyễn Minh Tuấn"; kp.ViTri = "Tầng 1 - Khu Cấp cứu"; }
                            else if (kp.TenKhoa.Contains("Hồi sức") || kp.TenKhoa.Contains("ICU")) { kp.MaKhoa = "K-ICU"; kp.TruongKhoa = "ThS.BS. Đỗ Quang Huy"; kp.ViTri = "Tầng 3 - Nhà A"; }
                            else if (kp.TenKhoa.Contains("Xét nghiệm")) { kp.MaKhoa = "K-XN"; kp.TruongKhoa = "TS.BS. Hoàng Thị Mai"; kp.ViTri = "Tầng 2 - Nhà C"; }
                            else if (kp.TenKhoa.Contains("Phẫu thuật") || kp.TenKhoa.Contains("Gây mê")) { kp.MaKhoa = "K-PTGM"; kp.TruongKhoa = "BS.CKII. Lê Văn Dũng"; kp.ViTri = "Tầng 4 - Khu Phẫu thuật"; }
                            else if (kp.TenKhoa.Contains("Tim mạch")) { kp.MaKhoa = "K-TM"; kp.TruongKhoa = "PGS.TS. Trần Quốc Hùng"; kp.ViTri = "Tầng 2 - Nhà A"; }
                            else if (kp.TenKhoa.Contains("Vật tư") || kp.TenKhoa.Contains("Kho")) { kp.MaKhoa = "P-VTTB"; kp.TruongKhoa = "ThS. Trần Quang Minh"; kp.ViTri = "Tầng 1 - Khu Kỹ thuật"; }
                            else { kp.MaKhoa = $"KP-{existingKps.IndexOf(kp) + 1:D2}"; kp.ViTri = "Khu điều trị lâm sàng"; }
                            kpChanged = true;
                        }
                    }
                    if (kpChanged)
                    {
                        context.SaveChanges();
                    }
                }
                catch { }
            }

            // 2. Khởi tạo danh mục Thiết bị y tế mẫu nếu chưa có
            if (!context.ThietBis.Any())
            {
                var thietBis = new List<ThietBi>
                {
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-XQ-2026-001",
                        TenThietBi = "Hệ thống chụp X-Quang kỹ thuật số",
                        SoSerial = "SN-XQ-88992",
                        Model = "Multix Impact",
                        HangSanXuat = "Siemens Healthineers (Đức)",
                        NgayMua = new DateTime(2023, 5, 12),
                        NgayLapDat = new DateTime(2023, 5, 20),
                        KhoaPhongId = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                        TrangThai = TrangThaiThietBi.SanSangSuDung,
                        MucDoRuiRo = MucDoRuiRo.LoaiC,
                        HoSoDinhKem = "CO/CQ, Biên bản nghiệm thu lắp đặt số 01/BB-XQ"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-SA-2026-005",
                        TenThietBi = "Máy siêu âm Doppler màu 4D chuyên tim",
                        SoSerial = "SN-US-44210",
                        Model = "Voluson E10",
                        HangSanXuat = "GE Healthcare (Mỹ)",
                        NgayMua = new DateTime(2024, 2, 10),
                        NgayLapDat = new DateTime(2024, 2, 18),
                        KhoaPhongId = Guid.Parse("66666666-6666-6666-6666-666666666666"),
                        TrangThai = TrangThaiThietBi.DangSuDung,
                        MucDoRuiRo = MucDoRuiRo.LoaiB,
                        HoSoDinhKem = "Biên bản bàn giao và đào tạo vận hành"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-NT-2026-012",
                        TenThietBi = "Máy theo dõi bệnh nhân Monitor 5 thông số",
                        SoSerial = "SN-MN-33129",
                        Model = "BeneVision N15",
                        HangSanXuat = "Mindray",
                        NgayMua = new DateTime(2023, 9, 15),
                        NgayLapDat = new DateTime(2023, 9, 22),
                        KhoaPhongId = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                        TrangThai = TrangThaiThietBi.DangBaoTri,
                        MucDoRuiRo = MucDoRuiRo.LoaiC,
                        HoSoDinhKem = "Hồ sơ bảo dưỡng định kỳ Q3/2026"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-MS-2026-008",
                        TenThietBi = "Máy thở chức năng cao xâm nhập và không xâm nhập",
                        SoSerial = "SN-VT-77180",
                        Model = "Savina 300",
                        HangSanXuat = "Dräger (Đức)",
                        NgayMua = new DateTime(2022, 11, 01),
                        NgayLapDat = new DateTime(2022, 11, 10),
                        KhoaPhongId = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                        TrangThai = TrangThaiThietBi.DangSuaChua,
                        MucDoRuiRo = MucDoRuiRo.LoaiD,
                        HoSoDinhKem = "Phiếu báo hỏng cảm biến lưu lượng khí thở"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-XN-2026-020",
                        TenThietBi = "Hệ thống phân tích sinh hóa tự động công suất lớn",
                        SoSerial = "SN-CH-99015",
                        Model = "Cobas c501",
                        HangSanXuat = "Roche Diagnostics (Thụy Sĩ)",
                        NgayMua = new DateTime(2024, 6, 05),
                        NgayLapDat = new DateTime(2024, 6, 15),
                        KhoaPhongId = Guid.Parse("44444444-4444-4444-4444-444444444444"),
                        TrangThai = TrangThaiThietBi.SanSangSuDung,
                        MucDoRuiRo = MucDoRuiRo.LoaiB,
                        HoSoDinhKem = "Chứng nhận kiểm định hiệu chuẩn đo lường đạt tiêu chuẩn"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-PT-2026-003",
                        TenThietBi = "Dao mổ điện cao tần đa năng kèm hàn mạch",
                        SoSerial = "SN-ES-12093",
                        Model = "ForceTriad",
                        HangSanXuat = "Medtronic (Mỹ)",
                        NgayMua = new DateTime(2023, 1, 10),
                        NgayLapDat = new DateTime(2023, 1, 20),
                        KhoaPhongId = Guid.Parse("55555555-5555-5555-5555-555555555555"),
                        TrangThai = TrangThaiThietBi.DangSuDung,
                        MucDoRuiRo = MucDoRuiRo.LoaiC,
                        HoSoDinhKem = "Hồ sơ kỹ thuật phòng mổ vô trùng"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-ST-2026-015",
                        TenThietBi = "Máy phá rung tim (sốc tim) kèm tạo nhịp ngoài",
                        SoSerial = "SN-DF-55102",
                        Model = "R Series Plus",
                        HangSanXuat = "Zoll Medical (Mỹ)",
                        NgayMua = new DateTime(2023, 8, 14),
                        NgayLapDat = new DateTime(2023, 8, 22),
                        KhoaPhongId = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                        TrangThai = TrangThaiThietBi.SanSangSuDung,
                        MucDoRuiRo = MucDoRuiRo.LoaiD,
                        HoSoDinhKem = "Biên bản kiểm định định kỳ an toàn sốc điện"
                    },
                    new ThietBi
                    {
                        Id = Guid.NewGuid(),
                        MaDinhDanh = "TB-GB-2026-030",
                        TenThietBi = "Giường cấp cứu hồi sức đa năng 5 chức năng",
                        SoSerial = "SN-BD-11029",
                        Model = "SV2 Medical Bed",
                        HangSanXuat = "Stryker (Mỹ)",
                        NgayMua = new DateTime(2024, 3, 01),
                        NgayLapDat = new DateTime(2024, 3, 10),
                        KhoaPhongId = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                        TrangThai = TrangThaiThietBi.SanSangSuDung,
                        MucDoRuiRo = MucDoRuiRo.LoaiA,
                        HoSoDinhKem = "Chứng nhận chất lượng hợp quy trang thiết bị y tế loại A"
                    }
                };

                context.ThietBis.AddRange(thietBis);
                context.SaveChanges();
            }

            // 3. Khởi tạo Lịch bảo trì mẫu nếu chưa có
            if (!context.LichBaoTris.Any() && context.ThietBis.Any())
            {
                var thietBiList = context.ThietBis.ToList();
                var tb1 = thietBiList[0];
                var tb2 = thietBiList.Count > 2 ? thietBiList[2] : thietBiList[0];

                context.LichBaoTris.AddRange(
                    new LichBaoTri
                    {
                        Id = Guid.NewGuid(),
                        ThietBiId = tb1.Id,
                        NgayBaoTriDuKien = DateTime.UtcNow.AddDays(7),
                        NguoiThucHien = "Kỹ sư Trần Văn Hùng",
                        TrangThai = TrangThaiBaoTri.LenLich,
                        GhiChu = "Bảo dưỡng định kỳ 6 tháng: Tra dầu ray trượt, kiểm tra an toàn điện môi"
                    },
                    new LichBaoTri
                    {
                        Id = Guid.NewGuid(),
                        ThietBiId = tb2.Id,
                        NgayBaoTriDuKien = DateTime.UtcNow.AddDays(-2),
                        NguoiThucHien = "Kỹ sư Lê Hoàng Nam",
                        TrangThai = TrangThaiBaoTri.DangThucHien,
                        GhiChu = "Kiểm tra điện cực đo ECG, hiệu chuẩn bộ lọc nhiễu tín hiệu tim"
                    }
                );
                context.SaveChanges();
            }

            // 4. Khởi tạo Lịch kiểm định mẫu nếu chưa có
            if (!context.LichKiemDinhs.Any() && context.ThietBis.Any())
            {
                var thietBiList = context.ThietBis.ToList();
                var tbXQ = thietBiList.FirstOrDefault(t => t.MaDinhDanh.Contains("XQ")) ?? thietBiList[0];
                var tbSA = thietBiList.FirstOrDefault(t => t.MaDinhDanh.Contains("SA")) ?? thietBiList[0];
                var tbMS = thietBiList.FirstOrDefault(t => t.MaDinhDanh.Contains("MS")) ?? (thietBiList.Count > 1 ? thietBiList[1] : thietBiList[0]);

                context.LichKiemDinhs.AddRange(
                    new LichKiemDinh
                    {
                        Id = Guid.NewGuid(),
                        ThietBiId = tbXQ.Id,
                        LoaiHinh = LoaiHinhKiemDinh.KiemDinh,
                        SoGiayChungNhan = "GCKD-ATBX-2026/088",
                        NgayKiemDinh = DateTime.UtcNow.AddMonths(-11),
                        NgayHetHan = DateTime.UtcNow.AddDays(14), // Sắp hết hạn trong 14 ngày
                        DonViKiemDinh = "Trung tâm Kỹ thuật Tiêu chuẩn Đo lường Chất lượng 1 (Quatest 1)",
                        KiemDinhVien = "KS. Phan Trọng Tín (Thẻ KĐV: ATBX-0914)",
                        KetQua = KetQuaKiemDinh.Dat,
                        ChiPhi = 8500000m,
                        QuyChuanApDung = "QCVN 02:2019/BYT - Quy chuẩn quốc gia an toàn bức xạ X-quang",
                        NoiDungKetLuan = "Độ rò rỉ chùm tia buồng che < 0.1 mGy/h, điện áp đỉnh sai số +1.2%. ĐẠT CHUẨN AN TOÀN.",
                        BienBanDinhKem = "/uploads/samples/GCN_KiemDinh_XQuang.pdf"
                    },
                    new LichKiemDinh
                    {
                        Id = Guid.NewGuid(),
                        ThietBiId = tbMS.Id,
                        LoaiHinh = LoaiHinhKiemDinh.HieuChuan,
                        SoGiayChungNhan = "GCHC-DLVN-2026/142",
                        NgayKiemDinh = DateTime.UtcNow.AddMonths(-5),
                        NgayHetHan = DateTime.UtcNow.AddMonths(1), // Còn hạn 1 tháng
                        DonViKiemDinh = "Viện Trang thiết bị và Công trình Y tế",
                        KiemDinhVien = "ThS. Đỗ Hoàng Long (Chuyên viên đo lường)",
                        KetQua = KetQuaKiemDinh.Dat,
                        ChiPhi = 6200000m,
                        QuyChuanApDung = "ĐLVN IEC 60601-2-12: Phương pháp hiệu chuẩn máy giúp thở y tế",
                        NoiDungKetLuan = "Thể tích khí lưu thông VT sai số +2.1%, nồng độ Oxy sai lệch 0.5% O2. ĐẠT CHUẨN ĐO LƯỜNG.",
                        BienBanDinhKem = "/uploads/samples/GCN_HieuChuan_MayTho.pdf"
                    },
                    new LichKiemDinh
                    {
                        Id = Guid.NewGuid(),
                        ThietBiId = tbSA.Id,
                        LoaiHinh = LoaiHinhKiemDinh.KiemDinh,
                        SoGiayChungNhan = "GCKD-SA-2025/031",
                        NgayKiemDinh = DateTime.UtcNow.AddMonths(-6),
                        NgayHetHan = DateTime.UtcNow.AddMonths(18), // Còn hạn 18 tháng
                        DonViKiemDinh = "Viện Trang thiết bị và Công trình Y tế",
                        KiemDinhVien = "KS. Vũ Đình Khang",
                        KetQua = KetQuaKiemDinh.Dat,
                        ChiPhi = 4500000m,
                        QuyChuanApDung = "TCVN 7303-1:2009 / IEC 60601-1",
                        NoiDungKetLuan = "An toàn điện môi và dòng rò bệnh nhân < 10uA. ĐẠT YÊU CẦU.",
                        BienBanDinhKem = "/uploads/samples/GCN_KiemDinh_SieuAm.pdf"
                    }
                );
                context.SaveChanges();
            }

            // 5. Khởi tạo Phiếu báo hỏng và Sửa chữa thiết bị mẫu nếu chưa có
            if (!context.PhieuBaoHongs.Any() && context.ThietBis.Any())
            {
                var thietBiList = context.ThietBis.ToList();
                var tbMS = thietBiList.FirstOrDefault(t => t.MaDinhDanh == "TB-MS-2026-008") ?? thietBiList[0];
                var tbNT = thietBiList.FirstOrDefault(t => t.MaDinhDanh == "TB-NT-2026-012") ?? (thietBiList.Count > 1 ? thietBiList[1] : thietBiList[0]);
                var tbSA = thietBiList.FirstOrDefault(t => t.MaDinhDanh == "TB-SA-2026-005") ?? (thietBiList.Count > 2 ? thietBiList[2] : thietBiList[0]);

                var listPBH = new List<PhieuBaoHong>
                {
                    new PhieuBaoHong
                    {
                        Id = Guid.NewGuid(),
                        SoPhieu = "PBH-2026-001",
                        ThietBiId = tbMS.Id,
                        NgayBao = DateTime.UtcNow.AddDays(-2),
                        NguoiBao = "BS. Nguyễn Minh Tuấn (Khoa Cấp cứu)",
                        MoTaLoi = "Cảm biến đo áp lực và lưu lượng khí thở báo lỗi Sensor Failure (Mã lỗi E-402), không thể kích hoạt chế độ thở CPAP.",
                        MucDoUuTien = MucDoUuTien.KhanCap,
                        DonViSuaChua = "Trung tâm Kỹ thuật Y tế Dräger Vietnam",
                        ThoiGianNgungHoatDong = 24,
                        LinhKienThayThe = "01 Cảm biến oxy O2 Sensor Oxydig; 01 Màng van thở ra Expiratory Valve Unit",
                        ChiPhi = 18500000m,
                        DaXuLy = false,
                        BienBanDinhKem = "/uploads/samples/BienBan_SuaChua_NghiemThu.pdf"
                    },
                    new PhieuBaoHong
                    {
                        Id = Guid.NewGuid(),
                        SoPhieu = "PBH-2026-002",
                        ThietBiId = tbNT.Id,
                        NgayBao = DateTime.UtcNow.AddDays(-7),
                        NguoiBao = "ĐD. Đặng Thu Thảo (Khoa Hồi sức tích cực)",
                        MoTaLoi = "Cáp đo SpO2 chập chờn tín hiệu ngắt quãng, bơm khí đo huyết áp tự động NIBP xả áp chậm gây sai số.",
                        MucDoUuTien = MucDoUuTien.Cao,
                        DonViSuaChua = "Phòng Kỹ thuật và Vật tư - Bệnh viện MediAsset (Nội bộ)",
                        ThoiGianNgungHoatDong = 12,
                        LinhKienThayThe = "01 Dây cáp cảm biến SpO2 Mindray người lớn; 01 Bộ van xả khí NIBP Solenoid Valve",
                        ChiPhi = 4200000m,
                        DaXuLy = true,
                        NgayXuLy = DateTime.UtcNow.AddDays(-5),
                        NguoiXuLy = "KS. Nguyễn Văn Kỹ (Kỹ sư TTBYT)",
                        KetQuaXuLy = "Thay mới cáp SpO2 chính hãng, vệ sinh hiệu chỉnh cụm bơm và van áp suất NIBP, chạy test 24h ổn định.",
                        NguoiNghiemThu = "ThS.BS. Phạm Hoàng Long (Phó trưởng khoa Hồi sức)",
                        NgayNghiemThu = DateTime.UtcNow.AddDays(-5),
                        DanhGiaNghiemThu = "Nghiệm thu đạt chuẩn kỹ thuật, máy đo các chỉ số sinh tồn chính xác, đủ điều kiện đưa vào theo dõi bệnh nhân nặng.",
                        BienBanDinhKem = "/uploads/samples/BienBan_SuaChua_NghiemThu.pdf"
                    },
                    new PhieuBaoHong
                    {
                        Id = Guid.NewGuid(),
                        SoPhieu = "PBH-2026-003",
                        ThietBiId = tbSA.Id,
                        NgayBao = DateTime.UtcNow.AddDays(-15),
                        NguoiBao = "ThS.BS. Đỗ Mỹ Linh (Khoa Tim mạch)",
                        MoTaLoi = "Màn hình hiển thị nhiễu sọc ngang khi cắm đầu dò 4D Matrix, nghi hỏng cáp tín hiệu cổng Probe Connector 1.",
                        MucDoUuTien = MucDoUuTien.TrungBinh,
                        DonViSuaChua = "Công ty CP Dịch vụ Kỹ thuật Y tế GE Healthcare Vietnam",
                        ThoiGianNgungHoatDong = 48,
                        LinhKienThayThe = "01 Bo mạch tiền khuếch đại Pre-Amplifier Board; 01 Cáp tín hiệu đầu dò Matrix 4D",
                        ChiPhi = 32000000m,
                        DaXuLy = true,
                        NgayXuLy = DateTime.UtcNow.AddDays(-12),
                        NguoiXuLy = "KS. Lê Hồng Quang (Chuyên gia GE Healthcare)",
                        KetQuaXuLy = "Thay thế bo mạch xử lý ảnh và cáp tín hiệu, căn chỉnh màu sắc và độ phân giải siêu âm Doppler đạt chuẩn DICOM.",
                        NguoiNghiemThu = "ThS. Trần Quang Minh (Trưởng phòng VT-TTBYT)",
                        NgayNghiemThu = DateTime.UtcNow.AddDays(-12),
                        DanhGiaNghiemThu = "Chất lượng hình ảnh siêu âm 4D sắc nét, không còn nhiễu, nghiệm thu đạt tiêu chuẩn lâm sàng.",
                        BienBanDinhKem = "/uploads/samples/BienBan_SuaChua_NghiemThu.pdf"
                    }
                };

                context.PhieuBaoHongs.AddRange(listPBH);
                context.SaveChanges();
            }
            else
            {
                // Cập nhật số phiếu và thông tin còn thiếu cho các phiếu hiện có
                var existingPBH = context.PhieuBaoHongs.ToList();
                bool updated = false;
                int counter = 1;
                foreach (var p in existingPBH)
                {
                    if (string.IsNullOrWhiteSpace(p.SoPhieu))
                    {
                        p.SoPhieu = $"PBH-2026-{counter:D3}";
                        updated = true;
                    }
                    if (string.IsNullOrWhiteSpace(p.DonViSuaChua))
                    {
                        p.DonViSuaChua = p.DaXuLy ? "Kỹ sư phòng Vật tư - TTBYT (Nội bộ)" : "Trung tâm Dịch vụ Kỹ thuật Y tế Dräger Vietnam";
                        updated = true;
                    }
                    if (p.ChiPhi == 0)
                    {
                        p.ChiPhi = p.DaXuLy ? 4500000m : 18500000m;
                        updated = true;
                    }
                    if (string.IsNullOrWhiteSpace(p.LinhKienThayThe))
                    {
                        p.LinhKienThayThe = "Cảm biến đo áp lực, màng van xả khí, phụ tùng tiêu chuẩn theo hãng";
                        updated = true;
                    }
                    counter++;
                }
                if (updated)
                {
                    context.SaveChanges();
                }
            }

            // 6. Khởi tạo Hợp đồng bảo hành và dịch vụ kỹ thuật mẫu nếu chưa có
            if (!context.HopDongBaoHanhs.Any())
            {
                context.HopDongBaoHanhs.AddRange(
                    new HopDongBaoHanh
                    {
                        Id = Guid.NewGuid(),
                        SoHopDong = "HD-BH-2024-001",
                        TenNhaCungCap = "Công ty TNHH Siemens Healthineers Việt Nam",
                        SdtNCC = "028.3836.7890",
                        EmailNCC = "service@siemens-hv.com.vn",
                        LoaiHopDong = 0,
                        MoTa = "Bảo hành toàn diện hệ thống máy chụp cắt lớp CT-Scan 64 dãy",
                        NgayBatDau = DateTime.UtcNow.AddMonths(-6),
                        NgayKetThuc = DateTime.UtcNow.AddMonths(6),
                        GiaTriHopDong = 180000000m,
                        SoLanBaoTri = 4,
                        ThietBiLienQuan = "TB-MED-2024-001",
                        GhiChu = "Bao gồm phụ tùng thay thế chính hãng và kỹ thuật viên trực hỗ trợ 24/7."
                    },
                    new HopDongBaoHanh
                    {
                        Id = Guid.NewGuid(),
                        SoHopDong = "HD-BT-2024-012",
                        TenNhaCungCap = "Công ty CP Thiết bị Y tế Hà Nội",
                        SdtNCC = "024.3825.1100",
                        EmailNCC = "hotline@ttbyt-hn.vn",
                        LoaiHopDong = 1,
                        MoTa = "Bảo trì kỹ thuật định kỳ hệ thống máy X-quang kỹ thuật số",
                        NgayBatDau = DateTime.UtcNow.AddMonths(-4),
                        NgayKetThuc = DateTime.UtcNow.AddDays(20), // Sắp hết hạn (<= 30 ngày)
                        GiaTriHopDong = 45000000m,
                        SoLanBaoTri = 12,
                        ThietBiLienQuan = "TB-MED-2024-002",
                        GhiChu = "Bảo trì mỗi tháng 1 lần, xuất biên bản kỹ thuật sau mỗi lần kiểm tra."
                    },
                    new HopDongBaoHanh
                    {
                        Id = Guid.NewGuid(),
                        SoHopDong = "HD-DV-2023-045",
                        TenNhaCungCap = "GE Healthcare Vietnam Co., Ltd",
                        SdtNCC = "028.3520.6900",
                        EmailNCC = "vn.services@gehealthcare.com",
                        LoaiHopDong = 2,
                        MoTa = "Hợp đồng dịch vụ bảo dưỡng toàn diện máy cộng hưởng từ MRI 3.0 Tesla",
                        NgayBatDau = DateTime.UtcNow.AddMonths(-18),
                        NgayKetThuc = DateTime.UtcNow.AddMonths(-2), // Đã hết hạn
                        GiaTriHopDong = 520000000m,
                        SoLanBaoTri = 6,
                        ThietBiLienQuan = "TB-MED-2024-007",
                        GhiChu = "Full service contract - bao gồm phần mềm AI và nâng cấp linh kiện."
                    },
                    new HopDongBaoHanh
                    {
                        Id = Guid.NewGuid(),
                        SoHopDong = "HD-BH-2024-089",
                        TenNhaCungCap = "Philips Healthcare Vietnam",
                        SdtNCC = "028.3825.8800",
                        EmailNCC = "philips.services@vn.philips.com",
                        LoaiHopDong = 0,
                        MoTa = "Bảo hành máy siêu âm tim màu 4D Epiq Elite",
                        NgayBatDau = DateTime.UtcNow.AddMonths(-3),
                        NgayKetThuc = DateTime.UtcNow.AddMonths(21),
                        GiaTriHopDong = 95000000m,
                        SoLanBaoTri = 2,
                        ThietBiLienQuan = "TB-MED-2024-003",
                        GhiChu = "2 năm bảo hành toàn diện, cấp máy tương đương sử dụng tạm thời khi sự cố lớn."
                    },
                    new HopDongBaoHanh
                    {
                        Id = Guid.NewGuid(),
                        SoHopDong = "HD-SC-2024-003",
                        TenNhaCungCap = "Công ty CP Dịch vụ Y tế MEDITEC",
                        SdtNCC = "024.3551.2200",
                        EmailNCC = "repair@meditec.vn",
                        LoaiHopDong = 4,
                        MoTa = "Hợp đồng sửa chữa đột xuất thiết bị điện tử y sinh khoa Cấp cứu và ICU",
                        NgayBatDau = DateTime.UtcNow.AddMonths(-5),
                        NgayKetThuc = DateTime.UtcNow.AddMonths(7),
                        GiaTriHopDong = 30000000m,
                        SoLanBaoTri = 0,
                        ThietBiLienQuan = "TB-MED-2024-004, TB-MED-2024-006",
                        GhiChu = "Ứng trực 4h phản hồi cho thiết bị cấp cứu và thở hồi sức."
                    }
                );
                context.SaveChanges();
            }
        }

        public static async Task SeedIdentityAsync(UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager, ApplicationDbContext context)
        {
            // 1. Khởi tạo các Vai trò (Roles) trong bệnh viện
            string[] roles = new[] { "Admin", "KySuThietBi", "NhanVienYTe", "KeToanTaiSan" };
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                    await roleManager.CreateAsync(new IdentityRole(role));
                }
            }

            // Đồng bộ tên cán bộ Kiều Đức Anh cho toàn bộ tài khoản nhân sự
            try
            {
                await context.Database.ExecuteSqlRawAsync("UPDATE [AspNetUsers] SET [HoTen] = N'Kiều Đức Anh'");
            }
            catch { }

            // 2. Khởi tạo tài khoản Quản trị viên (Admin)
            var adminEmail = "admin@mediasset.vn";
            var existingAdmin = await userManager.FindByEmailAsync(adminEmail);
            if (existingAdmin == null)
            {
                var adminUser = new ApplicationUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    HoTen = "Kiều Đức Anh",
                    EmailConfirmed = true,
                    PhoneNumber = "024.3825.1100"
                };

                var result = await userManager.CreateAsync(adminUser, "Admin@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(adminUser, "Admin");
                }
            }
            else if (existingAdmin.HoTen != "Kiều Đức Anh")
            {
                existingAdmin.HoTen = "Kiều Đức Anh";
                await userManager.UpdateAsync(existingAdmin);
            }

            // 3. Khởi tạo Kỹ sư Thiết bị y tế (Kiều Đức Anh)
            var kySuEmail = "ky.nguyen@mediasset.vn";
            var existingKySu = await userManager.FindByEmailAsync(kySuEmail);
            if (existingKySu == null)
            {
                var kySuUser = new ApplicationUser
                {
                    UserName = kySuEmail,
                    Email = kySuEmail,
                    HoTen = "Kiều Đức Anh",
                    EmailConfirmed = true,
                    PhoneNumber = "0912.345.678"
                };

                var result = await userManager.CreateAsync(kySuUser, "Kysu@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(kySuUser, "KySuThietBi");
                }
            }
            else if (existingKySu.HoTen != "Kiều Đức Anh")
            {
                existingKySu.HoTen = "Kiều Đức Anh";
                await userManager.UpdateAsync(existingKySu);
            }

            // 4. Khởi tạo Bác sĩ / Cán bộ Khoa Cấp cứu (Kiều Đức Anh)
            var bsEmail = "phuc.tran@mediasset.vn";
            var existingBs = await userManager.FindByEmailAsync(bsEmail);
            if (existingBs == null)
            {
                var capCuuKhoa = context.KhoaPhongs.FirstOrDefault(k => k.TenKhoa.Contains("Cấp cứu"));
                var bsUser = new ApplicationUser
                {
                    UserName = bsEmail,
                    Email = bsEmail,
                    HoTen = "Kiều Đức Anh",
                    EmailConfirmed = true,
                    PhoneNumber = "0988.765.432",
                    KhoaPhongId = capCuuKhoa?.Id
                };

                var result = await userManager.CreateAsync(bsUser, "Bacsi@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(bsUser, "NhanVienYTe");
                }
            }
            else if (existingBs.HoTen != "Kiều Đức Anh")
            {
                existingBs.HoTen = "Kiều Đức Anh";
                await userManager.UpdateAsync(existingBs);
            }

            // 5. Khởi tạo Kế toán Quản trị Tài sản (Kiều Đức Anh)
            var ktEmail = "mai.le@mediasset.vn";
            var existingKt = await userManager.FindByEmailAsync(ktEmail);
            if (existingKt == null)
            {
                var ktUser = new ApplicationUser
                {
                    UserName = ktEmail,
                    Email = ktEmail,
                    HoTen = "Kiều Đức Anh",
                    EmailConfirmed = true,
                    PhoneNumber = "0903.112.334"
                };

                var result = await userManager.CreateAsync(ktUser, "Ketoan@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(ktUser, "KeToanTaiSan");
                }
            }
            else if (existingKt.HoTen != "Kiều Đức Anh")
            {
                existingKt.HoTen = "Kiều Đức Anh";
                await userManager.UpdateAsync(existingKt);
            }

            // 6. Khởi tạo danh mục Phiếu Nhập Kho mẫu nếu chưa có
            try
            {
                if (!context.PhieuNhapKhos.Any())
                {
                    var khoTong = context.KhoaPhongs.FirstOrDefault(k => k.TenKhoa.Contains("Kho") || k.TenKhoa.Contains("Vật tư"))
                        ?? context.KhoaPhongs.First();

                    var listPNK = new List<PhieuNhapKho>
                    {
                        new PhieuNhapKho
                        {
                            Id = Guid.NewGuid(),
                            SoPhieuNhap = "PNK-2024-001",
                            NgayNhap = new DateTime(2024, 6, 5),
                            NguonNhap = "Mua sắm mới theo Hợp đồng gói thầu tập trung",
                            SoHopDong = "HĐ-2024/ROCHE-01",
                            NhaCungCap = "Roche Diagnostics Vietnam",
                            NguoiGiao = "Nguyễn Văn Hùng (Kỹ sư ứng dụng Roche)",
                            NguoiNhan = "KS. Trần Quang Minh (Phòng Vật tư TTBYT)",
                            KhoaPhongId = khoTong.Id,
                            TongGiaTri = 850000000m,
                            SoLuongThietBi = 1,
                            GhiChu = "Tiếp nhận và nghiệm thu kỹ thuật máy xét nghiệm Cobas c501",
                            BienBanNghiemThu = "Đạt tiêu chuẩn kỹ thuật nhà sản xuất và quy định an toàn Bộ Y Tế",
                            DanhSachThietBiJson = "[{\"maDinhDanh\":\"TB-XN-2026-020\",\"tenThietBi\":\"Hệ thống phân tích sinh hóa tự động công suất lớn\",\"model\":\"Cobas c501\",\"soSerial\":\"SN-CH-99015\",\"hangSanXuat\":\"Roche Diagnostics (Thụy Sĩ)\",\"nguyenGia\":850000000,\"mucDoRuiRoText\":\"Loại B (Rủi ro TB thấp)\"}]"
                        },
                        new PhieuNhapKho
                        {
                            Id = Guid.NewGuid(),
                            SoPhieuNhap = "PNK-2024-002",
                            NgayNhap = new DateTime(2024, 8, 14),
                            NguonNhap = "Dự án Nâng cao năng lực Cấp cứu và Chống sốc Tim",
                            SoHopDong = "HĐ-2024/ZOLL-MED",
                            NhaCungCap = "Zoll Medical Corporation",
                            NguoiGiao = "Đỗ Quốc Bảo (Chuyên viên kỹ thuật)",
                            NguoiNhan = "KS. Nguyễn Văn Kỹ (Kỹ sư TTBYT)",
                            KhoaPhongId = khoTong.Id,
                            TongGiaTri = 450000000m,
                            SoLuongThietBi = 1,
                            GhiChu = "Nhập kho máy sốc tim R Series Plus",
                            BienBanNghiemThu = "Đã kiểm định an toàn phóng điện năng lượng cao, bàn giao sách HDSD tiếng Việt",
                            DanhSachThietBiJson = "[{\"maDinhDanh\":\"TB-ST-2026-015\",\"tenThietBi\":\"Máy phá rung tim (sốc tim) kèm tạo nhịp ngoài\",\"model\":\"R Series Plus\",\"soSerial\":\"SN-DF-55102\",\"hangSanXuat\":\"Zoll Medical (Mỹ)\",\"nguyenGia\":450000000,\"mucDoRuiRoText\":\"Loại D (Rủi ro cao)\"}]"
                        },
                        new PhieuNhapKho
                        {
                            Id = Guid.NewGuid(),
                            SoPhieuNhap = "PNK-2024-003",
                            NgayNhap = new DateTime(2024, 2, 10),
                            NguonNhap = "Gói thầu thiết bị Chẩn đoán hình ảnh kỹ thuật số",
                            SoHopDong = "HĐ-2024/GE-HEALTH-05",
                            NhaCungCap = "GE Healthcare Vietnam",
                            NguoiGiao = "Phạm Hoàng Long (Kỹ sư GE)",
                            NguoiNhan = "ThS. Trần Quang Minh (Trưởng phòng VT-TTBYT)",
                            KhoaPhongId = khoTong.Id,
                            TongGiaTri = 1250000000m,
                            SoLuongThietBi = 1,
                            GhiChu = "Nhập máy siêu âm Voluson E10 công nghệ 4D Matrix",
                            BienBanNghiemThu = "Bàn giao kèm 3 đầu dò chuyên dụng, kiểm tra chất lượng hình ảnh đạt chuẩn lâm sàng",
                            DanhSachThietBiJson = "[{\"maDinhDanh\":\"TB-SA-2026-005\",\"tenThietBi\":\"Máy siêu âm Doppler màu 4D chuyên tim\",\"model\":\"Voluson E10\",\"soSerial\":\"SN-US-44210\",\"hangSanXuat\":\"GE Healthcare (Mỹ)\",\"nguyenGia\":1250000000,\"mucDoRuiRoText\":\"Loại B (Rủi ro TB thấp)\"}]"
                        }
                    };
                    context.PhieuNhapKhos.AddRange(listPNK);
                    context.SaveChanges();
                }

                // 7. Khởi tạo danh mục Phiếu Bàn Giao và Đưa vào sử dụng mẫu nếu chưa có
                if (!context.PhieuBanGiaos.Any() && context.ThietBis.Any())
                {
                    var allDevices = context.ThietBis.ToList();
                    var tb1 = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-XQ-2026-001") ?? allDevices[0];
                    var tb2 = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-SA-2026-005") ?? allDevices.Skip(1).FirstOrDefault() ?? allDevices[0];
                    var tb3 = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-NT-2026-012") ?? allDevices.Skip(2).FirstOrDefault() ?? allDevices[0];

                    var listBG = new List<PhieuBanGiao>
                    {
                        new PhieuBanGiao
                        {
                            Id = Guid.NewGuid(),
                            ThietBiId = tb1.Id,
                            NguoiBanGiao = "KS. Nguyễn Văn Kỹ (Phòng Vật tư - TTBYT)",
                            NguoiNhan = "BS.CKII. Hoàng Mạnh Hùng (Trưởng khoa CĐHA)",
                            KhoaPhongNhanId = tb1.KhoaPhongId,
                            ViTriBanGiao = "Phòng chụp X-Quang kỹ thuật số số 02 - Tầng 1 Nhà A",
                            NgayBanGiao = new DateTime(2023, 5, 20),
                            TinhTrangBanGiao = "Thiết bị mới 100%, kết nối trạm PACS hoàn tất, đã hoàn thành đào tạo kỹ thuật viên và đưa vào phục vụ người bệnh.",
                            BienBanDinhKem = "/uploads/samples/BienBan_BanGiao_NghiemThu.pdf"
                        },
                        new PhieuBanGiao
                        {
                            Id = Guid.NewGuid(),
                            ThietBiId = tb2.Id,
                            NguoiBanGiao = "KS. Nguyễn Văn Kỹ (Phòng Vật tư - TTBYT)",
                            NguoiNhan = "ThS.BS. Đỗ Mỹ Linh (Khoa Tim mạch)",
                            KhoaPhongNhanId = tb2.KhoaPhongId,
                            ViTriBanGiao = "Phòng Thăm dò chức năng Tim mạch - Tầng 3 Nhà B",
                            NgayBanGiao = new DateTime(2024, 2, 18),
                            TinhTrangBanGiao = "Đầy đủ 3 đầu dò chuyên dụng, kiểm tra chất lượng hình ảnh Doppler 4D chuẩn lâm sàng, bàn giao đưa vào khám bệnh.",
                            BienBanDinhKem = "/uploads/samples/BienBan_BanGiao_NghiemThu.pdf"
                        },
                        new PhieuBanGiao
                        {
                            Id = Guid.NewGuid(),
                            ThietBiId = tb3.Id,
                            NguoiBanGiao = "KS. Nguyễn Văn Kỹ (Phòng Vật tư - TTBYT)",
                            NguoiNhan = "ĐD. Đặng Thu Thảo (Điều dưỡng trưởng Khoa ICU)",
                            KhoaPhongNhanId = tb3.KhoaPhongId,
                            ViTriBanGiao = "Buồng Hồi sức tích cực - Giường bệnh số 05",
                            NgayBanGiao = new DateTime(2023, 9, 22),
                            TinhTrangBanGiao = "Hoàn tất lắp đặt đầu giường bệnh, cài đặt ngưỡng cảnh báo sinh tồn SpO2, ECG, NIBP, đưa vào theo dõi bệnh nhân nặng.",
                            BienBanDinhKem = "/uploads/samples/BienBan_BanGiao_NghiemThu.pdf"
                        }
                    };

                    context.PhieuBanGiaos.AddRange(listBG);
                    context.SaveChanges();
                }

                // 8. Khởi tạo dữ liệu mẫu Lịch sử Điều chuyển nội bộ nếu chưa có
                if (!context.LichSuDieuChuyens.Any() && context.ThietBis.Any())
                {
                    var allDevices = context.ThietBis.ToList();
                    var allKhoas = context.KhoaPhongs.ToList();

                    var tbXQ = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-XQ-2026-001") ?? allDevices[0];
                    var tbSA = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-SA-2026-005") ?? (allDevices.Count > 1 ? allDevices[1] : allDevices[0]);
                    var tbMS = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-MS-2026-008") ?? (allDevices.Count > 2 ? allDevices[2] : allDevices[0]);

                    var khoaCDHA = allKhoas.FirstOrDefault(k => k.Id == Guid.Parse("11111111-1111-1111-1111-111111111111")) ?? allKhoas[0];
                    var khoaICU = allKhoas.FirstOrDefault(k => k.Id == Guid.Parse("33333333-3333-3333-3333-333333333333")) ?? allKhoas[1];
                    var khoaTimMach = allKhoas.FirstOrDefault(k => k.Id == Guid.Parse("66666666-6666-6666-6666-666666666666")) ?? allKhoas[2];
                    var khoaPT = allKhoas.FirstOrDefault(k => k.Id == Guid.Parse("55555555-5555-5555-5555-555555555555")) ?? allKhoas[3];
                    var khoaTong = allKhoas.FirstOrDefault(k => k.TenKhoa.Contains("Kho") || k.TenKhoa.Contains("Vật tư")) ?? allKhoas.Last();

                    var listDC = new List<LichSuDieuChuyen>
                    {
                        new LichSuDieuChuyen
                        {
                            Id = Guid.NewGuid(),
                            ThietBiId = tbXQ.Id,
                            KhoaPhongCuId = khoaTong.Id,
                            KhoaPhongMoiId = khoaCDHA.Id,
                            NguoiPheDuyet = "ThS. Trần Quang Minh (Trưởng phòng VT-TTBYT)",
                            NgayChuyen = new DateTime(2023, 5, 20),
                            TinhTrangKhiChuyen = "Thiết bị mới xuất kho, kiểm tra an toàn điện đạt chuẩn, bàn giao đầy đủ phụ kiện và tài liệu kỹ thuật HDSD.",
                            BienBanDinhKem = "/uploads/samples/BienBan_DieuChuyen_NoiBo.pdf"
                        },
                        new LichSuDieuChuyen
                        {
                            Id = Guid.NewGuid(),
                            ThietBiId = tbSA.Id,
                            KhoaPhongCuId = khoaCDHA.Id,
                            KhoaPhongMoiId = khoaTimMach.Id,
                            NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng (Giám đốc Bệnh viện)",
                            NgayChuyen = new DateTime(2024, 3, 10),
                            TinhTrangKhiChuyen = "Điều chuyển theo nhu cầu lâm sàng khoa Tim mạch. Thiết bị hoạt động tốt, kèm theo 3 đầu dò và hướng dẫn vận hành đầy đủ.",
                            BienBanDinhKem = "/uploads/samples/BienBan_DieuChuyen_NoiBo.pdf"
                        },
                        new LichSuDieuChuyen
                        {
                            Id = Guid.NewGuid(),
                            ThietBiId = tbMS.Id,
                            KhoaPhongCuId = khoaICU.Id,
                            KhoaPhongMoiId = khoaPT.Id,
                            NguoiPheDuyet = "ThS. Trần Quang Minh (Trưởng phòng VT-TTBYT)",
                            NgayChuyen = new DateTime(2024, 11, 15),
                            TinhTrangKhiChuyen = "Điều chuyển phục vụ gây mê phẫu thuật. Máy thở đã được đại tu định kỳ, kiểm tra an toàn đạt, bàn giao kèm log bảo dưỡng.",
                            BienBanDinhKem = "/uploads/samples/BienBan_DieuChuyen_NoiBo.pdf"
                        }
                    };

                    context.LichSuDieuChuyens.AddRange(listDC);
                    context.SaveChanges();
                }

                // 9. Khởi tạo dữ liệu mẫu Đánh giá lại trang thiết bị y tế (Tách riêng Kỹ thuật và Giá trị tài sản)
                if (!context.LichSuDanhGiaLais.Any() && context.ThietBis.Any())
                {
                    var allDevices = context.ThietBis.ToList();
                    var tbXQ = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-XQ-2026-001") ?? allDevices[0];
                    var tbSA = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-SA-2026-005") ?? (allDevices.Count > 1 ? allDevices[1] : allDevices[0]);
                    var tbMS = allDevices.FirstOrDefault(t => t.MaDinhDanh == "TB-MS-2026-008") ?? (allDevices.Count > 2 ? allDevices[2] : allDevices[0]);

                    var listDGL = new List<LichSuDanhGiaLai>
                    {
                        // Phiếu 1: Đánh giá tình trạng kỹ thuật Máy X-quang KTS
                        new LichSuDanhGiaLai
                        {
                            Id = Guid.NewGuid(),
                            SoPhieu = "DGL-KT-2026-001",
                            ThietBiId = tbXQ.Id,
                            NgayDanhGia = new DateTime(2026, 2, 10),
                            LoaiDanhGia = LoaiDanhGiaLai.DanhGiaKyThuat,
                            TyLeChatLuong = 85,
                            PhanCapChatLuong = 1, // Cấp 1
                            DatAnToanDien = true,
                            DatDoChinhXac = true,
                            DatAnToanBucXa = true,
                            KetLuanKyThuat = "Thiết bị vận hành tốt, cảm biến tấm nhận ảnh phẳng và bóng phát tia hoạt động ổn định, đạt an toàn bức xạ theo QCVN 11:2018/BYT. Đủ điều kiện an toàn sử dụng phục vụ chẩn đoán lâm sàng.",
                            NguoiDanhGia = "KS. Nguyễn Văn Kỹ (Chủ trì kỹ thuật)",
                            ThanhPhanHoiDong = "ThS. Trần Quang Minh (Trưởng phòng VTTBYT), KS. Nguyễn Văn Kỹ (Kỹ sư thiết bị), BSCKII. Lê Hoàng Nam (Trưởng khoa CĐHA)",
                            BienBanDinhKem = "/uploads/samples/BienBan_DanhGiaLai_Mau.pdf",
                            GhiChu = "Định kỳ đánh giá lại tình trạng kỹ thuật sau mỗi 12 tháng vận hành."
                        },
                        // Phiếu 2: Đánh giá tình trạng kỹ thuật Máy thở Savina 300
                        new LichSuDanhGiaLai
                        {
                            Id = Guid.NewGuid(),
                            SoPhieu = "DGL-KT-2026-002",
                            ThietBiId = tbMS.Id,
                            NgayDanhGia = new DateTime(2026, 3, 05),
                            LoaiDanhGia = LoaiDanhGiaLai.DanhGiaKyThuat,
                            TyLeChatLuong = 60,
                            PhanCapChatLuong = 3, // Cấp 3: Xuống cấp cần đại tu
                            DatAnToanDien = true,
                            DatDoChinhXac = false,
                            DatAnToanBucXa = true,
                            KetLuanKyThuat = "Cụm van xả thở ra và cảm biến lưu lượng bị lão hóa gây sai số áp lực PEEP. Yêu cầu lập kế hoạch bảo dưỡng lớn, thay thế linh kiện chính hãng trước khi tái cấp phép sử dụng cho bệnh nhân ICU.",
                            NguoiDanhGia = "KS. Nguyễn Văn Kỹ",
                            ThanhPhanHoiDong = "ThS. Trần Quang Minh (Trưởng phòng VTTBYT), BS. Nguyễn Minh Tuấn (Khoa Cấp cứu)",
                            BienBanDinhKem = "/uploads/samples/BienBan_DanhGiaLai_Mau.pdf",
                            GhiChu = "Đang chuyển trạng thái chờ đại tu nâng cấp."
                        },
                        // Phiếu 3: Đánh giá lại GIÁ TRỊ TÀI SẢN Máy siêu âm Voluson E10 (Theo Thông tư 45, không tự động đổi năm khấu hao)
                        new LichSuDanhGiaLai
                        {
                            Id = Guid.NewGuid(),
                            SoPhieu = "DGL-TC-2026-001",
                            ThietBiId = tbSA.Id,
                            NgayDanhGia = new DateTime(2026, 1, 15),
                            LoaiDanhGia = LoaiDanhGiaLai.DanhGiaGiaTri,
                            GiaTriTaiChinhCu = 1600000000m,
                            GiaTriTaiChinhMoi = 1350000000m,
                            ChenhLechGiaTri = -250000000m,
                            LyDoDanhGia = "Kiểm kê đánh giá lại giá trị tài sản cố định theo giá thị trường hiện hành cuối năm (Thông tư 45/2013/TT-BTC).",
                            GiuNguyenKhauHao = true, // KHÔNG tự động thay đổi số năm khấu hao
                            NguoiDanhGia = "CN. Phạm Thanh Thảo (Kế toán trưởng)",
                            ThanhPhanHoiDong = "PGS.TS. Lê Đình Hoàng (Chủ tịch Hội đồng/Giám đốc), CN. Phạm Thanh Thảo (Kế toán trưởng), ThS. Trần Quang Minh (Trưởng phòng VTTBYT)",
                            BienBanDinhKem = "/uploads/samples/BienBan_DanhGiaLai_Mau.pdf",
                            GhiChu = "Ghi nhận giảm giá trị tài sản 250 triệu VNĐ vào quỹ hao mòn tài sản viện, giữ nguyên chu kỳ trích khấu hao 60 tháng ban đầu theo quy định."
                        },
                        // Phiếu 4: Đánh giá lại GIÁ TRỊ TÀI SẢN sau khi nâng cấp bóng phát tia
                        new LichSuDanhGiaLai
                        {
                            Id = Guid.NewGuid(),
                            SoPhieu = "DGL-TC-2026-002",
                            ThietBiId = tbXQ.Id,
                            NgayDanhGia = new DateTime(2026, 2, 20),
                            LoaiDanhGia = LoaiDanhGiaLai.DanhGiaGiaTri,
                            GiaTriTaiChinhCu = 850000000m,
                            GiaTriTaiChinhMoi = 970000000m,
                            ChenhLechGiaTri = 120000000m,
                            LyDoDanhGia = "Đánh giá tăng nguyên giá tài sản sau khi đầu tư nâng cấp cụm đầu dò nhận ảnh kỹ thuật số độ phân giải cao.",
                            GiuNguyenKhauHao = true, // Giữ nguyên số năm khấu hao
                            NguoiDanhGia = "CN. Phạm Thanh Thảo (Kế toán trưởng)",
                            ThanhPhanHoiDong = "PGS.TS. Lê Đình Hoàng (Giám đốc), CN. Phạm Thanh Thảo (Kế toán trưởng), ThS. Trần Quang Minh (Trưởng phòng VTTBYT)",
                            BienBanDinhKem = "/uploads/samples/BienBan_DanhGiaLai_Mau.pdf",
                            GhiChu = "Tăng nguyên giá thêm 120.000.000 VNĐ từ nguồn Quỹ phát triển hoạt động sự nghiệp, giữ nguyên thời gian trích khấu hao danh mục."
                        }
                    };

                    context.LichSuDanhGiaLais.AddRange(listDGL);
                    context.SaveChanges();
                }

                // Khởi tạo dữ liệu mẫu Quy trình 5 bước Thu hồi và Thanh lý nếu chưa có
                if (!context.PhieuThanhLys.Any())
                {
                    var allDevices = context.ThietBis.ToList();
                    if (allDevices.Count >= 4)
                    {
                        var dev1 = allDevices[2];
                        var dev2 = allDevices[3];
                        var dev3 = allDevices.FirstOrDefault(d => d.TrangThai == TrangThaiThietBi.DangSuaChua || d.TrangThai == TrangThaiThietBi.DangBaoTri) ?? allDevices[1];
                        var dev4 = allDevices.Last();

                        var listTL = new List<PhieuThanhLy>
                        {
                            // Hồ sơ 1: BƯỚC 1 - Đề xuất thanh lý (Chờ duyệt)
                            new PhieuThanhLy
                            {
                                Id = Guid.NewGuid(),
                                SoPhieu = "TL-2026-001",
                                ThietBiId = dev1.Id,
                                NgayDeXuat = DateTime.Now.AddDays(-12),
                                NguoiDeXuat = "KS. Nguyễn Văn Kỹ (Phòng VTTBYT)",
                                LyDoThanhLy = "Thiết bị vận hành trên 10 năm, hư hỏng bo mạch chính không thể phục hồi, linh kiện phụ tùng hãng đã ngừng sản xuất (EOL).",
                                HinhThucXuLy = HinhThucThanhLy.Ban,
                                TrangThai = TrangThaiThanhLy.ChoDuyet
                            },
                            // Hồ sơ 2: BƯỚC 2 - Đã phê duyệt đề xuất (Chờ bàn giao kho)
                            new PhieuThanhLy
                            {
                                Id = Guid.NewGuid(),
                                SoPhieu = "TL-2026-002",
                                ThietBiId = dev2.Id,
                                NgayDeXuat = DateTime.Now.AddDays(-20),
                                NguoiDeXuat = "KS. Trần Quốc Tuấn",
                                LyDoThanhLy = "Máy đo điện tim hỏng cụm vi mạch khuếch đại điện tim, chi phí thay thế vượt quá 70% giá trị tài sản mới.",
                                HinhThucXuLy = HinhThucThanhLy.TanDungLinhKien,
                                TrangThai = TrangThaiThanhLy.DaPheDuyet,
                                NgayPheDuyet = DateTime.Now.AddDays(-15),
                                NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng (Giám đốc Bệnh viện)",
                                YKienPheDuyet = "Đồng ý đề xuất thanh lý, giao Phòng VTTBYT phối hợp Khoa tiếp nhận bàn giao về kho tập trung để hội đồng đánh giá rã xác tận dụng phụ tùng."
                            },
                            // Hồ sơ 3: BƯỚC 3 - Đã bàn giao về kho thu hồi (Thiết bị chuyển Chờ thu hồi, KHÓA sử dụng)
                            new PhieuThanhLy
                            {
                                Id = Guid.NewGuid(),
                                SoPhieu = "TL-2026-003",
                                ThietBiId = dev3.Id,
                                NgayDeXuat = DateTime.Now.AddDays(-30),
                                NguoiDeXuat = "CN. Lê Minh Hoàng (Khoa Hồi sức)",
                                LyDoThanhLy = "Máy sốc tim bị rò điện cao áp ở bản cực sốc, không đạt tiêu chuẩn an toàn người bệnh theo kiểm định Viện Trang thiết bị y tế.",
                                HinhThucXuLy = HinhThucThanhLy.TieuHuy,
                                TrangThai = TrangThaiThanhLy.DaBanGiaoKho,
                                NgayPheDuyet = DateTime.Now.AddDays(-26),
                                NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng (Giám đốc BV)",
                                YKienPheDuyet = "Nhất trí chủ trương thu hồi khẩn cấp, đưa về kho cách ly niêm phong an toàn.",
                                NgayBanGiaoKho = DateTime.Now.AddDays(-20),
                                NguoiBanGiao = "CN. Lê Minh Hoàng (Khoa Hồi sức)",
                                NguoiTiepNhanKho = "ThS. Đỗ Hoàng Long (Thủ kho VTTBYT)",
                                KhoThuHoi = "Kho tài sản thu hồi cách ly tầng 1 - Khu Kỹ thuật",
                                TinhTrangKhiThuHoi = "Đã ngắt nguồn điện, tháo dỡ phụ kiện, dán tem NIÊM PHONG CẤM SỬ DỤNG số NP-0492/2026.",
                                BienBanBanGiaoKho = "/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf"
                            },
                            // Hồ sơ 4: BƯỚC 4 - Đã có quyết định xử lý (Bán đấu giá tài sản công)
                            new PhieuThanhLy
                            {
                                Id = Guid.NewGuid(),
                                SoPhieu = "TL-2026-004",
                                ThietBiId = dev4.Id,
                                NgayDeXuat = DateTime.Now.AddDays(-45),
                                NguoiDeXuat = "KS. Nguyễn Văn Kỹ",
                                LyDoThanhLy = "Hệ thống chụp X-Quang thế hệ cũ bóng phát tia bị suy giảm cường độ phát xạ, không còn linh kiện bóng thay thế.",
                                HinhThucXuLy = HinhThucThanhLy.Ban,
                                TrangThai = TrangThaiThanhLy.DaCoQuyetDinh,
                                NgayPheDuyet = DateTime.Now.AddDays(-40),
                                NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng",
                                YKienPheDuyet = "Chấp thuận thanh lý theo hình thức bán đấu giá tài sản công thu nộp ngân sách.",
                                NgayBanGiaoKho = DateTime.Now.AddDays(-35),
                                NguoiBanGiao = "BS. Phạm Văn Nam (Trưởng khoa CĐHA)",
                                NguoiTiepNhanKho = "ThS. Đỗ Hoàng Long (Thủ kho)",
                                KhoThuHoi = "Kho thiết bị thanh lý Bệnh viện",
                                TinhTrangKhiThuHoi = "Đã tháo dỡ an toàn, chì cản xạ nguyên vẹn, niêm phong kho bảo quản.",
                                BienBanBanGiaoKho = "/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf",
                                SoQuyetDinh = "142/QĐ-BV-TBYT",
                                NgayQuyetDinh = DateTime.Now.AddDays(-10),
                                NguoiKyQuyetDinh = "PGS.TS. Lê Đình Hoàng (Giám đốc BV)",
                                HoiDongXuLy = "Hội đồng xử lý tài sản công BV gồm Ban Giám đốc, Phòng Tài chính - Kế toán, Phòng VTTBYT, Thanh tra nhân dân",
                                GiaTriUocTinhThuHoi = 45000000m,
                                NoiDungQuyetDinh = "Ban hành Quyết định phê duyệt phương án bán đấu giá công khai phế liệu và kim loại màu thu hồi, giá khởi điểm 45.000.000 VNĐ."
                            }
                        };

                        // Khóa thiết bị của phiếu 3 thành ChoThuHoi
                        dev3.TrangThai = TrangThaiThietBi.ChoThuHoi;
                        // Khóa thiết bị của phiếu 4 thành ChoThanhLy
                        dev4.TrangThai = TrangThaiThietBi.ChoThanhLy;

                        // Tạo thêm 1 thiết bị đã thanh lý và xóa sổ hoàn tất (BƯỚC 5)
                        var devThanhLy = new ThietBi
                        {
                            Id = Guid.NewGuid(),
                            MaDinhDanh = "TB-TL-2015-099",
                            TenThietBi = "Máy ly tâm lạnh để bàn phòng xét nghiệm (Đã thanh lý)",
                            SoSerial = "SN-CENT-00192",
                            Model = "Rotofix 32A",
                            HangSanXuat = "Hettich (Đức)",
                            NgayMua = new DateTime(2015, 3, 10),
                            NgayLapDat = new DateTime(2015, 3, 15),
                            KhoaPhongId = allDevices[0].KhoaPhongId,
                            TrangThai = TrangThaiThietBi.DaThanhLy, // ĐÃ THANH LÝ
                            MucDoRuiRo = MucDoRuiRo.LoaiB,
                            HoSoDinhKem = "Hồ sơ lưu trữ tài sản đã xóa sổ kế toán"
                        };
                        context.ThietBis.Add(devThanhLy);

                        var phieu5 = new PhieuThanhLy
                        {
                            Id = Guid.NewGuid(),
                            SoPhieu = "TL-2025-088",
                            ThietBiId = devThanhLy.Id,
                            NgayDeXuat = new DateTime(2025, 10, 10),
                            NguoiDeXuat = "KS. Nguyễn Văn Kỹ",
                            LyDoThanhLy = "Hỏng rotor và motor quay chính sau 10 năm khai thác liên tục, hết niên hạn sử dụng.",
                            HinhThucXuLy = HinhThucThanhLy.TieuHuy,
                            TrangThai = TrangThaiThanhLy.HoanThanh,
                            NgayPheDuyet = new DateTime(2025, 10, 15),
                            NguoiPheDuyet = "PGS.TS. Lê Đình Hoàng",
                            YKienPheDuyet = "Phê duyệt xử lý tiêu hủy theo quy chuẩn rác thải kỹ thuật y tế.",
                            NgayBanGiaoKho = new DateTime(2025, 10, 20),
                            NguoiBanGiao = "KTV. Lê Thị Mai",
                            NguoiTiepNhanKho = "ThS. Đỗ Hoàng Long",
                            KhoThuHoi = "Kho tập kết vật tư hư hỏng",
                            TinhTrangKhiThuHoi = "Đã ngắt điện, tách rời buồng quay.",
                            BienBanBanGiaoKho = "/uploads/samples/BienBan_BanGiao_KhoThuHoi.pdf",
                            SoQuyetDinh = "328/QĐ-BV-TBYT",
                            NgayQuyetDinh = new DateTime(2025, 11, 01),
                            NguoiKyQuyetDinh = "PGS.TS. Lê Đình Hoàng",
                            HoiDongXuLy = "Hội đồng thanh lý Bệnh viện và Sở Y tế",
                            GiaTriUocTinhThuHoi = 5000000m,
                            NoiDungQuyetDinh = "Tiêu hủy an toàn môi trường và thu hồi xác kim loại phế liệu.",
                            NgayHoanThanh = new DateTime(2025, 11, 20),
                            NguoiThucHien = "CN. Phạm Thanh Thảo (Kế toán tài sản)",
                            GiaTriThucTeThuHoi = 5200000m,
                            DonViTiepNhanXuLy = "Công ty CP Môi trường Đô thị và Xử lý chất thải y tế URENCO",
                            ChungTuDinhKem = "[{\"ten\":\"BienBan_TieuHuy_URENCO.pdf\",\"url\":\"/uploads/samples/BienBan_TieuHuy.pdf\"},{\"ten\":\"HoaDon_ThanhLy_00912.pdf\",\"url\":\"/uploads/samples/HoaDon_ThanhLy.pdf\"},{\"ten\":\"GiayNopTien_KhoBac_NganSach.pdf\",\"url\":\"/uploads/samples/GiayNopTien.pdf\"}]",
                            GhiChuXoaSo = "Đã nộp 5.200.000 VNĐ vào tài khoản tạm giữ Kho bạc Nhà nước, kế toán đã thực hiện bút toán xóa sổ tài sản cố định số thẻ TSCĐ-00192."
                        };
                        listTL.Add(phieu5);

                        context.PhieuThanhLys.AddRange(listTL);
                        context.SaveChanges();
                    }
                }

            }
            catch { }
        }

        public static string BuildSampleAttachmentsJson(string maDinhDanh, string tenThietBi, string model, string hangSanXuat, DateTime ngayMua)
        {
            var list = new[]
            {
                new
                {
                    id = Guid.NewGuid().ToString(),
                    loaiTaiLieu = "HoaDon",
                    tenTaiLieu = $"Hóa đơn GTGT mua sắm {tenThietBi} ({hangSanXuat})",
                    fileName = "HoaDon_GTGT_004821.pdf",
                    fileUrl = "/uploads/samples/HoaDon_GTGT_004821.pdf",
                    fileSize = "1.2 MB",
                    ngayDinhKem = ngayMua.ToString("dd/MM/yyyy")
                },
                new
                {
                    id = Guid.NewGuid().ToString(),
                    loaiTaiLieu = "BienBanBanGiao",
                    tenTaiLieu = "Biên bản nghiệm thu kỹ thuật và bàn giao sử dụng số 01/BB-BG",
                    fileName = "BienBan_BanGiao_NghiemThu.pdf",
                    fileUrl = "/uploads/samples/BienBan_BanGiao_NghiemThu.pdf",
                    fileSize = "2.4 MB",
                    ngayDinhKem = ngayMua.AddDays(7).ToString("dd/MM/yyyy")
                },
                new
                {
                    id = Guid.NewGuid().ToString(),
                    loaiTaiLieu = "HuongDanSuDung",
                    tenTaiLieu = $"Tài liệu hướng dẫn vận hành và an toàn Model {model}",
                    fileName = "HDSD_QuyTrinh_VanHanh.pdf",
                    fileUrl = "/uploads/samples/HDSD_QuyTrinh_VanHanh.pdf",
                    fileSize = "4.8 MB",
                    ngayDinhKem = ngayMua.AddDays(7).ToString("dd/MM/yyyy")
                },
                new
                {
                    id = Guid.NewGuid().ToString(),
                    loaiTaiLieu = "HoSoBaoHanh",
                    tenTaiLieu = $"Hồ sơ cam kết bảo hành chính hãng 24 tháng ({hangSanXuat})",
                    fileName = "ChungNhan_BaoHanh_ChinhHang.pdf",
                    fileUrl = "/uploads/samples/ChungNhan_BaoHanh_ChinhHang.pdf",
                    fileSize = "950 KB",
                    ngayDinhKem = ngayMua.ToString("dd/MM/yyyy")
                }
            };
            return System.Text.Json.JsonSerializer.Serialize(list);
        }
    }
}
