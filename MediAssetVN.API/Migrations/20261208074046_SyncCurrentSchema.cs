using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MediAssetVN.API.Migrations
{
    /// <inheritdoc />
    public partial class SyncCurrentSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ChiTietKyKhauHao_ThongTinKhauHao_ThongTinKhauHaoId",
                table: "ChiTietKyKhauHao");

            migrationBuilder.DropForeignKey(
                name: "FK_LichBaoTri_ThietBi_ThietBiId",
                table: "LichBaoTri");

            migrationBuilder.DropForeignKey(
                name: "FK_LichKiemDinh_ThietBi_ThietBiId",
                table: "LichKiemDinh");

            migrationBuilder.DropForeignKey(
                name: "FK_LichSuDanhGiaLai_ThietBi_ThietBiId",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropForeignKey(
                name: "FK_LichSuDieuChuyen_ThietBi_ThietBiId",
                table: "LichSuDieuChuyen");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuBanGiao_ThietBi_ThietBiId",
                table: "PhieuBanGiao");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuBaoHong_ThietBi_ThietBiId",
                table: "PhieuBaoHong");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuThanhLy_ThietBi_ThietBiId",
                table: "PhieuThanhLy");

            migrationBuilder.DropForeignKey(
                name: "FK_ThongTinKhauHao_ThietBi_ThietBiId",
                table: "ThongTinKhauHao");

            migrationBuilder.AddColumn<bool>(
                name: "CanHieuChuan",
                table: "ThietBi",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "CanKiemDinh",
                table: "ThietBi",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "ChuKyHieuChuanThang",
                table: "ThietBi",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "ChuKyKiemDinhThang",
                table: "ThietBi",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "MucDoRuiRo",
                table: "ThietBi",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "QuyChuanKiemDinh",
                table: "ThietBi",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BienBanBanGiaoKho",
                table: "PhieuThanhLy",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ChungTuDinhKem",
                table: "PhieuThanhLy",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DonViTiepNhanXuLy",
                table: "PhieuThanhLy",
                type: "nvarchar(250)",
                maxLength: 250,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "GhiChuXoaSo",
                table: "PhieuThanhLy",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "GiaTriThucTeThuHoi",
                table: "PhieuThanhLy",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "GiaTriUocTinhThuHoi",
                table: "PhieuThanhLy",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HoiDongXuLy",
                table: "PhieuThanhLy",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "KhoThuHoi",
                table: "PhieuThanhLy",
                type: "nvarchar(250)",
                maxLength: 250,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NgayBanGiaoKho",
                table: "PhieuThanhLy",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NgayHoanThanh",
                table: "PhieuThanhLy",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NgayPheDuyet",
                table: "PhieuThanhLy",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NgayQuyetDinh",
                table: "PhieuThanhLy",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NguoiBanGiao",
                table: "PhieuThanhLy",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NguoiKyQuyetDinh",
                table: "PhieuThanhLy",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NguoiThucHien",
                table: "PhieuThanhLy",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NguoiTiepNhanKho",
                table: "PhieuThanhLy",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NoiDungQuyetDinh",
                table: "PhieuThanhLy",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SoPhieu",
                table: "PhieuThanhLy",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SoQuyetDinh",
                table: "PhieuThanhLy",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TinhTrangKhiThuHoi",
                table: "PhieuThanhLy",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "YKienPheDuyet",
                table: "PhieuThanhLy",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BienBanDinhKem",
                table: "PhieuBaoHong",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ChiPhi",
                table: "PhieuBaoHong",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<bool>(
                name: "DaXuLy",
                table: "PhieuBaoHong",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "DanhGiaNghiemThu",
                table: "PhieuBaoHong",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DonViSuaChua",
                table: "PhieuBaoHong",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "KetQuaXuLy",
                table: "PhieuBaoHong",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LinhKienThayThe",
                table: "PhieuBaoHong",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NgayNghiemThu",
                table: "PhieuBaoHong",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NgayXuLy",
                table: "PhieuBaoHong",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NguoiNghiemThu",
                table: "PhieuBaoHong",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NguoiXuLy",
                table: "PhieuBaoHong",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SoPhieu",
                table: "PhieuBaoHong",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<Guid>(
                name: "KhoaPhongNhanId",
                table: "PhieuBanGiao",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TinhTrangBanGiao",
                table: "PhieuBanGiao",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ChenhLechGiaTri",
                table: "LichSuDanhGiaLai",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "DatAnToanBucXa",
                table: "LichSuDanhGiaLai",
                type: "bit",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "DatAnToanDien",
                table: "LichSuDanhGiaLai",
                type: "bit",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "DatDoChinhXac",
                table: "LichSuDanhGiaLai",
                type: "bit",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "GiuNguyenKhauHao",
                table: "LichSuDanhGiaLai",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "KetLuanKyThuat",
                table: "LichSuDanhGiaLai",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LoaiDanhGia",
                table: "LichSuDanhGiaLai",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "LyDoDanhGia",
                table: "LichSuDanhGiaLai",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PhanCapChatLuong",
                table: "LichSuDanhGiaLai",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SoPhieu",
                table: "LichSuDanhGiaLai",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ThanhPhanHoiDong",
                table: "LichSuDanhGiaLai",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TyLeChatLuong",
                table: "LichSuDanhGiaLai",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BienBanDinhKem",
                table: "LichKiemDinh",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ChiPhi",
                table: "LichKiemDinh",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "KiemDinhVien",
                table: "LichKiemDinh",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LoaiHinh",
                table: "LichKiemDinh",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "NoiDungKetLuan",
                table: "LichKiemDinh",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "QuyChuanApDung",
                table: "LichKiemDinh",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SoGiayChungNhan",
                table: "LichKiemDinh",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "SoDienThoai",
                table: "KhoaPhong",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20,
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "GhiChu",
                table: "KhoaPhong",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MaKhoa",
                table: "KhoaPhong",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TruongKhoa",
                table: "KhoaPhong",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ViTri",
                table: "KhoaPhong",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "HopDongBaoHanhs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SoHopDong = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TenNhaCungCap = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    SdtNCC = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    EmailNCC = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    LoaiHopDong = table.Column<int>(type: "int", nullable: false),
                    MoTa = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    NgayBatDau = table.Column<DateTime>(type: "datetime2", nullable: false),
                    NgayKetThuc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    GiaTriHopDong = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    SoLanBaoTri = table.Column<int>(type: "int", nullable: false),
                    GhiChu = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    ThietBiLienQuan = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    NgayTao = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HopDongBaoHanhs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "PhieuNhapKho",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SoPhieuNhap = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    NgayNhap = table.Column<DateTime>(type: "datetime2", nullable: false),
                    NguonNhap = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    SoHopDong = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    NhaCungCap = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    NguoiGiao = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    NguoiNhan = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    KhoaPhongId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TongGiaTri = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    SoLuongThietBi = table.Column<int>(type: "int", nullable: false),
                    GhiChu = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    BienBanNghiemThu = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    HoSoDinhKem = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DanhSachThietBiJson = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhieuNhapKho", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PhieuNhapKho_KhoaPhong_KhoaPhongId",
                        column: x => x.KhoaPhongId,
                        principalTable: "KhoaPhong",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PhieuBanGiao_KhoaPhongNhanId",
                table: "PhieuBanGiao",
                column: "KhoaPhongNhanId");

            migrationBuilder.CreateIndex(
                name: "IX_HopDongBaoHanhs_SoHopDong",
                table: "HopDongBaoHanhs",
                column: "SoHopDong",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PhieuNhapKho_KhoaPhongId",
                table: "PhieuNhapKho",
                column: "KhoaPhongId");

            migrationBuilder.CreateIndex(
                name: "IX_PhieuNhapKho_SoPhieuNhap",
                table: "PhieuNhapKho",
                column: "SoPhieuNhap",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ChiTietKyKhauHao_ThongTinKhauHao_ThongTinKhauHaoId",
                table: "ChiTietKyKhauHao",
                column: "ThongTinKhauHaoId",
                principalTable: "ThongTinKhauHao",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_LichBaoTri_ThietBi_ThietBiId",
                table: "LichBaoTri",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_LichKiemDinh_ThietBi_ThietBiId",
                table: "LichKiemDinh",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_LichSuDanhGiaLai_ThietBi_ThietBiId",
                table: "LichSuDanhGiaLai",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_LichSuDieuChuyen_ThietBi_ThietBiId",
                table: "LichSuDieuChuyen",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuBanGiao_KhoaPhong_KhoaPhongNhanId",
                table: "PhieuBanGiao",
                column: "KhoaPhongNhanId",
                principalTable: "KhoaPhong",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuBanGiao_ThietBi_ThietBiId",
                table: "PhieuBanGiao",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuBaoHong_ThietBi_ThietBiId",
                table: "PhieuBaoHong",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuThanhLy_ThietBi_ThietBiId",
                table: "PhieuThanhLy",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ThongTinKhauHao_ThietBi_ThietBiId",
                table: "ThongTinKhauHao",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ChiTietKyKhauHao_ThongTinKhauHao_ThongTinKhauHaoId",
                table: "ChiTietKyKhauHao");

            migrationBuilder.DropForeignKey(
                name: "FK_LichBaoTri_ThietBi_ThietBiId",
                table: "LichBaoTri");

            migrationBuilder.DropForeignKey(
                name: "FK_LichKiemDinh_ThietBi_ThietBiId",
                table: "LichKiemDinh");

            migrationBuilder.DropForeignKey(
                name: "FK_LichSuDanhGiaLai_ThietBi_ThietBiId",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropForeignKey(
                name: "FK_LichSuDieuChuyen_ThietBi_ThietBiId",
                table: "LichSuDieuChuyen");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuBanGiao_KhoaPhong_KhoaPhongNhanId",
                table: "PhieuBanGiao");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuBanGiao_ThietBi_ThietBiId",
                table: "PhieuBanGiao");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuBaoHong_ThietBi_ThietBiId",
                table: "PhieuBaoHong");

            migrationBuilder.DropForeignKey(
                name: "FK_PhieuThanhLy_ThietBi_ThietBiId",
                table: "PhieuThanhLy");

            migrationBuilder.DropForeignKey(
                name: "FK_ThongTinKhauHao_ThietBi_ThietBiId",
                table: "ThongTinKhauHao");

            migrationBuilder.DropTable(
                name: "HopDongBaoHanhs");

            migrationBuilder.DropTable(
                name: "PhieuNhapKho");

            migrationBuilder.DropIndex(
                name: "IX_PhieuBanGiao_KhoaPhongNhanId",
                table: "PhieuBanGiao");

            migrationBuilder.DropColumn(
                name: "CanHieuChuan",
                table: "ThietBi");

            migrationBuilder.DropColumn(
                name: "CanKiemDinh",
                table: "ThietBi");

            migrationBuilder.DropColumn(
                name: "ChuKyHieuChuanThang",
                table: "ThietBi");

            migrationBuilder.DropColumn(
                name: "ChuKyKiemDinhThang",
                table: "ThietBi");

            migrationBuilder.DropColumn(
                name: "MucDoRuiRo",
                table: "ThietBi");

            migrationBuilder.DropColumn(
                name: "QuyChuanKiemDinh",
                table: "ThietBi");

            migrationBuilder.DropColumn(
                name: "BienBanBanGiaoKho",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "ChungTuDinhKem",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "DonViTiepNhanXuLy",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "GhiChuXoaSo",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "GiaTriThucTeThuHoi",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "GiaTriUocTinhThuHoi",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "HoiDongXuLy",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "KhoThuHoi",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NgayBanGiaoKho",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NgayHoanThanh",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NgayPheDuyet",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NgayQuyetDinh",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NguoiBanGiao",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NguoiKyQuyetDinh",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NguoiThucHien",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NguoiTiepNhanKho",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "NoiDungQuyetDinh",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "SoPhieu",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "SoQuyetDinh",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "TinhTrangKhiThuHoi",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "YKienPheDuyet",
                table: "PhieuThanhLy");

            migrationBuilder.DropColumn(
                name: "BienBanDinhKem",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "ChiPhi",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "DaXuLy",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "DanhGiaNghiemThu",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "DonViSuaChua",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "KetQuaXuLy",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "LinhKienThayThe",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "NgayNghiemThu",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "NgayXuLy",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "NguoiNghiemThu",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "NguoiXuLy",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "SoPhieu",
                table: "PhieuBaoHong");

            migrationBuilder.DropColumn(
                name: "KhoaPhongNhanId",
                table: "PhieuBanGiao");

            migrationBuilder.DropColumn(
                name: "TinhTrangBanGiao",
                table: "PhieuBanGiao");

            migrationBuilder.DropColumn(
                name: "ChenhLechGiaTri",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "DatAnToanBucXa",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "DatAnToanDien",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "DatDoChinhXac",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "GiuNguyenKhauHao",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "KetLuanKyThuat",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "LoaiDanhGia",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "LyDoDanhGia",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "PhanCapChatLuong",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "SoPhieu",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "ThanhPhanHoiDong",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "TyLeChatLuong",
                table: "LichSuDanhGiaLai");

            migrationBuilder.DropColumn(
                name: "BienBanDinhKem",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "ChiPhi",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "KiemDinhVien",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "LoaiHinh",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "NoiDungKetLuan",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "QuyChuanApDung",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "SoGiayChungNhan",
                table: "LichKiemDinh");

            migrationBuilder.DropColumn(
                name: "GhiChu",
                table: "KhoaPhong");

            migrationBuilder.DropColumn(
                name: "MaKhoa",
                table: "KhoaPhong");

            migrationBuilder.DropColumn(
                name: "TruongKhoa",
                table: "KhoaPhong");

            migrationBuilder.DropColumn(
                name: "ViTri",
                table: "KhoaPhong");

            migrationBuilder.AlterColumn<string>(
                name: "SoDienThoai",
                table: "KhoaPhong",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50,
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ChiTietKyKhauHao_ThongTinKhauHao_ThongTinKhauHaoId",
                table: "ChiTietKyKhauHao",
                column: "ThongTinKhauHaoId",
                principalTable: "ThongTinKhauHao",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_LichBaoTri_ThietBi_ThietBiId",
                table: "LichBaoTri",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_LichKiemDinh_ThietBi_ThietBiId",
                table: "LichKiemDinh",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_LichSuDanhGiaLai_ThietBi_ThietBiId",
                table: "LichSuDanhGiaLai",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_LichSuDieuChuyen_ThietBi_ThietBiId",
                table: "LichSuDieuChuyen",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuBanGiao_ThietBi_ThietBiId",
                table: "PhieuBanGiao",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuBaoHong_ThietBi_ThietBiId",
                table: "PhieuBaoHong",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_PhieuThanhLy_ThietBi_ThietBiId",
                table: "PhieuThanhLy",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ThongTinKhauHao_ThietBi_ThietBiId",
                table: "ThongTinKhauHao",
                column: "ThietBiId",
                principalTable: "ThietBi",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
