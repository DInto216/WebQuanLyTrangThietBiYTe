using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MediAssetVN.API.Migrations
{
    /// <inheritdoc />
    public partial class AddTenThietBiToThietBi : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TenThietBi",
                table: "ThietBi",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TenThietBi",
                table: "ThietBi");
        }
    }
}
