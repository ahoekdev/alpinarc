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

        var exception = Assert.Throws<OptionsValidationException>(misconfigured.CreateClient);
        Assert.Contains("Alpinarc", exception.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("Web:BaseUrl", "", "BaseUrl")]
    [InlineData("Web:BaseUrl", "not a url", "BaseUrl")]
    [InlineData("Email:From", "", "From")]
    [InlineData("Email:From", "not an address", "Email:From")]
    [InlineData("Email:Provider", "Resend", "Email:Resend:ApiKey")]
    [InlineData("Auth:AdminEmails:0", "not an address", "Auth:AdminEmails")]
    public void InvalidAccountSettings_FailAtStartup(string key, string value, string expectedInMessage)
    {
        using var misconfigured = factory.WithWebHostBuilder(builder => builder.UseSetting(key, value));

        var exception = Assert.Throws<OptionsValidationException>(misconfigured.CreateClient);
        Assert.Contains(expectedInMessage, exception.Message, StringComparison.Ordinal);
    }
}
