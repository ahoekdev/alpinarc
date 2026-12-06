using Microsoft.Extensions.Options;

namespace Alpinarc.Api.Tests;

// Misconfiguration stops the app at startup, so a broken deploy never goes live.
[Collection(ApiCollection.Name)]
public class StartupValidationTests(ApiFactory factory)
{
    [Fact]
    public void MissingConnectionString_FailsAtStartup()
    {
        using var misconfigured = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Alpinarc", ""));

        var exception = Assert.Throws<OptionsValidationException>(() => misconfigured.CreateClient());
        Assert.Contains("Alpinarc", exception.Message);
    }
}
