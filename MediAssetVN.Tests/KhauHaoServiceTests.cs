using MediAssetVN.API.Services;
using Xunit;

namespace MediAssetVN.Tests
{
    public class KhauHaoServiceTests
    {
        private readonly KhauHaoService _service = new();

        [Theory]
        [InlineData(120000000, 60, 2000000)]
        [InlineData(100000000, 36, 2777777.78)]
        [InlineData(0, 12, 0)]
        public void TinhKhauHaoThang_ValidInputs_ReturnsExpectedMonthlyAmount(
            decimal nguyenGia,
            int soThangKhauHao,
            decimal expected)
        {
            var actual = _service.TinhKhauHaoThang(nguyenGia, soThangKhauHao);

            Assert.Equal(expected, actual);
        }

        [Fact]
        public void TinhKhauHaoThang_NegativeOriginalValue_ThrowsArgumentException()
        {
            Assert.Throws<ArgumentException>(() => _service.TinhKhauHaoThang(-1000m, 12));
        }

        [Theory]
        [InlineData(0)]
        [InlineData(-6)]
        public void TinhKhauHaoThang_NonPositiveMonths_ThrowsArgumentException(int soThang)
        {
            Assert.Throws<ArgumentException>(() => _service.TinhKhauHaoThang(50000000m, soThang));
        }
    }
}
