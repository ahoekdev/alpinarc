using System.Diagnostics.CodeAnalysis;
using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Text.Json;
using Alpinarc.Api.Accounts;
using Alpinarc.Api.Email;
using Microsoft.Extensions.Options;

namespace Alpinarc.Api.Tests;

// Plain unit tests: no API, no database.
public class EmailTests
{
    [Fact]
    public void EmailMessage_EncodesTheLinkInHtml_ButNotInText()
    {
        const string link = "https://web.alpinarc.test/confirm-email?userId=1&code=\"><script>";

        var message = EmailMessage.EmailConfirmation("a@alpinarc.test", link);

        Assert.Contains(link, message.Text, StringComparison.Ordinal);
        Assert.DoesNotContain("<script>", message.Html, StringComparison.Ordinal);
        Assert.Contains("userId=1&amp;code=", message.Html, StringComparison.Ordinal);
    }

    [Fact]
    public async Task ResendEmailSender_PostsTheEmailWithTheApiKey()
    {
        using var handler = new StubHandler(HttpStatusCode.OK, "{}");
        var sender = CreateResendSender(handler);

        await sender.SendPasswordResetAsync("a@alpinarc.test", "https://web.alpinarc.test/x", TestRun.Token);

        Assert.Equal(HttpMethod.Post, handler.Request!.Method);
        Assert.Equal("https://api.resend.com/emails", handler.Request.RequestUri!.ToString());
        Assert.Equal("Bearer re_key", handler.Request.Headers.Authorization!.ToString());
        using var body = JsonDocument.Parse(handler.Body!);
        Assert.Equal("Alpinarc <noreply@alpinarc.test>", body.RootElement.GetProperty("from").GetString());
        Assert.Equal(["a@alpinarc.test"], body.RootElement.GetProperty("to").EnumerateArray().Select(to => to.GetString()));
        Assert.Equal("Reset your Alpinarc password", body.RootElement.GetProperty("subject").GetString());
        Assert.Contains("https://web.alpinarc.test/x", body.RootElement.GetProperty("text").GetString(), StringComparison.Ordinal);
        Assert.Contains("https://web.alpinarc.test/x", body.RootElement.GetProperty("html").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task ResendEmailSender_WhenResendRefuses_ThrowsWithTheStatusAndBody()
    {
        using var handler = new StubHandler(HttpStatusCode.Forbidden, "domain not verified");
        var sender = CreateResendSender(handler);

        var exception = await Assert.ThrowsAsync<HttpRequestException>(() =>
            sender.SendEmailConfirmationAsync("a@alpinarc.test", "https://web.alpinarc.test/x", TestRun.Token));

        Assert.Equal(HttpStatusCode.Forbidden, exception.StatusCode);
        Assert.Contains("domain not verified", exception.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("")]
    [InlineData("  ")]
    public void EmailOptions_SmtpWithoutAHost_IsInvalid(string host)
    {
        var options = new EmailOptions
        {
            Provider = EmailProvider.Smtp,
            From = "noreply@alpinarc.test",
            Smtp = new EmailOptions.SmtpSettings { Host = host },
        };

        Assert.Contains(Validate(options), result => result.ErrorMessage!.Contains("Email:Smtp:Host", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData("")]
    [InlineData("  ")]
    public void EmailOptions_ResendWithoutAnApiKey_IsInvalid(string apiKey)
    {
        var options = new EmailOptions
        {
            Provider = EmailProvider.Resend,
            From = "noreply@alpinarc.test",
            Resend = new EmailOptions.ResendSettings { ApiKey = apiKey },
        };

        Assert.Contains(Validate(options), result => result.ErrorMessage!.Contains("Email:Resend:ApiKey", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData(null, "noreply@alpinarc.test")]
    [InlineData(EmailProvider.Smtp, "")]
    [InlineData(EmailProvider.Smtp, "not an address")]
    public void EmailOptions_MissingProviderOrBadFrom_IsInvalid(EmailProvider? provider, string from)
    {
        var options = new EmailOptions
        {
            Provider = provider,
            From = from,
            Smtp = new EmailOptions.SmtpSettings { Host = "localhost" },
        };

        Assert.NotEmpty(Validate(options));
    }

    [Fact]
    public void EmailOptions_ValidSettings_AreAccepted() =>
        Assert.Empty(Validate(new EmailOptions
        {
            Provider = EmailProvider.Resend,
            From = "Alpinarc <noreply@alpinarc.test>",
            Resend = new EmailOptions.ResendSettings { ApiKey = "re_key" },
        }));

    [Fact]
    public void AuthOptions_RejectsAnInvalidAdminEmail_AndMatchesIgnoringCase()
    {
        Assert.Single(Validate(new AuthOptions { AdminEmails = ["admin@alpinarc.test", "not an address"] }));

        var options = new AuthOptions { AdminEmails = ["Admin@Alpinarc.test"] };
        Assert.Empty(Validate(options));
        Assert.True(options.IsAdmin("ADMIN@alpinarc.test"));
        Assert.False(options.IsAdmin("other@alpinarc.test"));
        Assert.False(options.IsAdmin(null));
    }

    private static List<ValidationResult> Validate(object options)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(options, new ValidationContext(options), results, validateAllProperties: true);
        return results;
    }

    // The sender owns the HttpClient; the handler is disposed by each test.
    [SuppressMessage("Reliability", "CA2000:Dispose objects before losing scope", Justification = "The sender takes the client.")]
    private static ResendEmailSender CreateResendSender(StubHandler handler) => new(
        new HttpClient(handler) { BaseAddress = ResendEmailSender.BaseAddress },
        Options.Create(new EmailOptions
        {
            Provider = EmailProvider.Resend,
            From = "Alpinarc <noreply@alpinarc.test>",
            Resend = new EmailOptions.ResendSettings { ApiKey = "re_key" },
        }));

    private sealed class StubHandler(HttpStatusCode status, string responseBody) : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }

        public string? Body { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Request = request;
            Body = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(status) { Content = new StringContent(responseBody) };
        }
    }
}
