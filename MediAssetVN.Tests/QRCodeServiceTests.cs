using MediAssetVN.API.Services;
using Xunit;

namespace MediAssetVN.Tests
{
    public class QRCodeServiceTests
    {
        private readonly QRCodeService _service = new();

        [Fact]
        public void GenerateQRCodeBase64_ValidPayload_ReturnsPngDataUrl()
        {
            var result = _service.GenerateQRCodeBase64("MED-TB-0001");

            Assert.StartsWith("data:image/png;base64,", result);
            var base64Part = result.Substring("data:image/png;base64,".Length);
            var decodedBytes = Convert.FromBase64String(base64Part);
            Assert.NotEmpty(decodedBytes);
        }

        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        public void GenerateQRCodeBase64_EmptyPayload_ThrowsArgumentException(string payload)
        {
            Assert.Throws<ArgumentException>(() => _service.GenerateQRCodeBase64(payload));
        }
    }
}
