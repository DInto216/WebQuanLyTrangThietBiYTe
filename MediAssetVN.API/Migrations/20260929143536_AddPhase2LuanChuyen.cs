using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MediAssetVN.API.Migrations
{
    /// <inheritdoc />
    public partial class AddPhase2LuanChuyen : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "KhoaPhong",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TenKhoa = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    SoDienThoai = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KhoaPhong", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ThietBi",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    MaDinhDanh = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SoSerial = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Model = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    HangSanXuat = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    NgayMua = table.Column<DateTime>(type: "datetime2", nullable: false),
                    NgayLapDat = table.Column<DateTime>(type: "datetime2", nullable: false),
                    KhoaPhongId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TrangThai = table.Column<int>(type: "int", nullable: false),
                    HoSoDinhKem = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ThietBi", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ThietBi_KhoaPhong_KhoaPhongId",
                        column: x => x.KhoaPhongId,
                        principalTable: "KhoaPhong",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "LichBaoTri",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NgayBaoTriDuKien = table.Column<DateTime>(type: "datetime2", nullable: false),
                    NguoiThucHien = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    TrangThai = table.Column<int>(type: "int", nullable: false),
                    GhiChu = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LichBaoTri", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LichBaoTri_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "LichKiemDinh",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NgayKiemDinh = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DonViKiemDinh = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    KetQua = table.Column<int>(type: "int", nullable: false),
                    NgayHetHan = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LichKiemDinh", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LichKiemDinh_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "LichSuDieuChuyen",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    KhoaPhongCuId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    KhoaPhongMoiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NguoiPheDuyet = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    NgayChuyen = table.Column<DateTime>(type: "datetime2", nullable: false),
                    TinhTrangKhiChuyen = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    BienBanDinhKem = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LichSuDieuChuyen", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LichSuDieuChuyen_KhoaPhong_KhoaPhongCuId",
                        column: x => x.KhoaPhongCuId,
                        principalTable: "KhoaPhong",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_LichSuDieuChuyen_KhoaPhong_KhoaPhongMoiId",
                        column: x => x.KhoaPhongMoiId,
                        principalTable: "KhoaPhong",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_LichSuDieuChuyen_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PhieuBanGiao",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NguoiBanGiao = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    NguoiNhan = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    ViTriBanGiao = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                    NgayBanGiao = table.Column<DateTime>(type: "datetime2", nullable: false),
                    BienBanDinhKem = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhieuBanGiao", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PhieuBanGiao_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PhieuBaoHong",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NgayBao = table.Column<DateTime>(type: "datetime2", nullable: false),
                    NguoiBao = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    MoTaLoi = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    MucDoUuTien = table.Column<int>(type: "int", nullable: false),
                    ThoiGianNgungHoatDong = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhieuBaoHong", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PhieuBaoHong_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PhieuThanhLy",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NgayDeXuat = table.Column<DateTime>(type: "datetime2", nullable: false),
                    NguoiDeXuat = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    LyDoThanhLy = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    HinhThucXuLy = table.Column<int>(type: "int", nullable: false),
                    NguoiPheDuyet = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    TrangThai = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhieuThanhLy", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PhieuThanhLy_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_LichBaoTri_ThietBiId",
                table: "LichBaoTri",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_LichKiemDinh_ThietBiId",
                table: "LichKiemDinh",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_LichSuDieuChuyen_KhoaPhongCuId",
                table: "LichSuDieuChuyen",
                column: "KhoaPhongCuId");

            migrationBuilder.CreateIndex(
                name: "IX_LichSuDieuChuyen_KhoaPhongMoiId",
                table: "LichSuDieuChuyen",
                column: "KhoaPhongMoiId");

            migrationBuilder.CreateIndex(
                name: "IX_LichSuDieuChuyen_ThietBiId",
                table: "LichSuDieuChuyen",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_PhieuBanGiao_ThietBiId",
                table: "PhieuBanGiao",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_PhieuBaoHong_ThietBiId",
                table: "PhieuBaoHong",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_PhieuThanhLy_ThietBiId",
                table: "PhieuThanhLy",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_ThietBi_KhoaPhongId",
                table: "ThietBi",
                column: "KhoaPhongId");

            migrationBuilder.CreateIndex(
                name: "IX_ThietBi_MaDinhDanh",
                table: "ThietBi",
                column: "MaDinhDanh",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ThietBi_SoSerial",
                table: "ThietBi",
                column: "SoSerial",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LichBaoTri");

            migrationBuilder.DropTable(
                name: "LichKiemDinh");

            migrationBuilder.DropTable(
                name: "LichSuDieuChuyen");

            migrationBuilder.DropTable(
                name: "PhieuBanGiao");

            migrationBuilder.DropTable(
                name: "PhieuBaoHong");

            migrationBuilder.DropTable(
                name: "PhieuThanhLy");

            migrationBuilder.DropTable(
                name: "ThietBi");

            migrationBuilder.DropTable(
                name: "KhoaPhong");
        }
    }
}
