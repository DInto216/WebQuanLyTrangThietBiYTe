using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MediAssetVN.API.Migrations
{
    /// <inheritdoc />
    public partial class AddPhase3TaiChinh : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "LichSuDanhGiaLai",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NgayDanhGia = table.Column<DateTime>(type: "datetime2", nullable: false),
                    GiaTriTaiChinhCu = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    GiaTriTaiChinhMoi = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    NguoiDanhGia = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    BienBanDinhKem = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    GhiChu = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LichSuDanhGiaLai", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LichSuDanhGiaLai_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ThongTinKhauHao",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThietBiId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NguyenGia = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    ThoiGianKhauHaoThang = table.Column<int>(type: "int", nullable: false),
                    ThoiDiemBatDau = table.Column<DateTime>(type: "datetime2", nullable: false),
                    GiaTriDaKhauHaoLuyKe = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    GiaTriConLai = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    TrangThai = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ThongTinKhauHao", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ThongTinKhauHao_ThietBi_ThietBiId",
                        column: x => x.ThietBiId,
                        principalTable: "ThietBi",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ChiTietKyKhauHao",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ThongTinKhauHaoId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    KyKhauHao = table.Column<string>(type: "nvarchar(7)", maxLength: 7, nullable: false),
                    SoTienKhauHao = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    NgayThucHien = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ChiTietKyKhauHao", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ChiTietKyKhauHao_ThongTinKhauHao_ThongTinKhauHaoId",
                        column: x => x.ThongTinKhauHaoId,
                        principalTable: "ThongTinKhauHao",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ChiTietKyKhauHao_ThongTinKhauHaoId",
                table: "ChiTietKyKhauHao",
                column: "ThongTinKhauHaoId");

            migrationBuilder.CreateIndex(
                name: "IX_LichSuDanhGiaLai_ThietBiId",
                table: "LichSuDanhGiaLai",
                column: "ThietBiId");

            migrationBuilder.CreateIndex(
                name: "IX_ThongTinKhauHao_ThietBiId",
                table: "ThongTinKhauHao",
                column: "ThietBiId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ChiTietKyKhauHao");

            migrationBuilder.DropTable(
                name: "LichSuDanhGiaLai");

            migrationBuilder.DropTable(
                name: "ThongTinKhauHao");
        }
    }
}
