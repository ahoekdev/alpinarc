using System.Diagnostics.CodeAnalysis;
using System.Net;
using System.Net.Http.Json;
using Alpinarc.Api.Accounts;
using Alpinarc.Api.Email;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Kind = Alpinarc.Api.Tests.FakeEmailSender.Kind;

namespace Alpinarc.Api.Tests;

// The database is shared by every test in the run, so each test registers its own addresses.
[Collection(ApiCollection.Name)]
public class AccountEndpointTests(ApiFactory factory)
{
    private const HttpStatusCode Locked = (HttpStatusCode)423;

    [Fact]
    public async Task Register_Confirm_Login_Me()
    {
        using var client = factory.CreateHttpsClient();
        var email = TestAccounts.UniqueEmail();

        var register = await client.PostAsJsonAsync(
            "/account/register", new { email, password = TestAccounts.Password }, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, register.StatusCode);

        var sent = Assert.Single(factory.Emails.SentTo(email));
        Assert.Equal(Kind.EmailConfirmation, sent.Kind);
        Assert.Equal("https://web.alpinarc.test/confirm-email", sent.Link.GetLeftPart(UriPartial.Path));
        Assert.DoesNotContain("alpinarc.test", sent.Link.Query, StringComparison.Ordinal);

        var (userId, code) = sent.UserIdAndCode;
        var confirm = await client.PostAsJsonAsync("/account/confirm-email", new { userId, code }, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, confirm.StatusCode);

        var login = await Login(client, email, TestAccounts.Password);
        Assert.Equal(HttpStatusCode.NoContent, login.StatusCode);
        var cookie = Assert.Single(login.Headers.GetValues("Set-Cookie"));
        Assert.StartsWith("alpinarc.session=", cookie, StringComparison.Ordinal);
        Assert.Contains("expires=", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("secure", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);

        var me = await client.GetFromJsonAsync<CurrentUserResponse>("/account/me", TestRun.Token);
        Assert.Equal(new CurrentUserResponse(email, IsAdmin: false), me);
    }

    [Fact]
    public async Task Me_WhenSignedOut_Returns401()
    {
        using var client = factory.CreateHttpsClient();

        var response = await client.GetAsync("/account/me", TestRun.Token);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Logout_EndsTheSession()
    {
        var clientSession = await factory.SignedIn();
        using var client = clientSession.Client;

        var logout = await client.PostAsync("/account/logout", null, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var me = await client.GetAsync("/account/me", TestRun.Token);
        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);
    }

    [Fact]
    public async Task Login_BeforeConfirming_Returns403()
    {
        using var client = factory.CreateHttpsClient();
        var email = TestAccounts.UniqueEmail();
        await client.PostAsJsonAsync("/account/register", new { email, password = TestAccounts.Password }, TestRun.Token);

        var login = await Login(client, email, TestAccounts.Password);

        Assert.Equal(HttpStatusCode.Forbidden, login.StatusCode);
        var problem = await login.Content.ReadFromJsonAsync<ProblemDetails>(TestRun.Token);
        Assert.Equal("Confirm your email address before signing in.", problem?.Title);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Login_WithWrongEmailOrPassword_Returns401WithTheSameMessage(bool knownEmail)
    {
        using var client = factory.CreateHttpsClient();
        var email = knownEmail ? await factory.RegisterConfirmed(client) : TestAccounts.UniqueEmail();

        var login = await Login(client, email, "not the password at all");

        Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);
        var problem = await login.Content.ReadFromJsonAsync<ProblemDetails>(TestRun.Token);
        Assert.Equal("Invalid email or password.", problem?.Title);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsErrorUnderEmail()
    {
        using var client = factory.CreateHttpsClient();
        var email = await factory.RegisterConfirmed(client);

        var response = await client.PostAsJsonAsync(
            "/account/register", new { email = email.ToUpperInvariant(), password = TestAccounts.Password }, TestRun.Token);

        var errors = await AssertValidationProblem(response);
        Assert.Equal(["This email is already registered."], errors["email"]);
    }

    [Theory]
    [InlineData(12, HttpStatusCode.NoContent)]
    [InlineData(128, HttpStatusCode.NoContent)]
    [InlineData(11, HttpStatusCode.BadRequest)]
    [InlineData(129, HttpStatusCode.BadRequest)]
    public async Task Register_PasswordLength(int length, HttpStatusCode expected)
    {
        using var client = factory.CreateHttpsClient();
        // Lowercase letters only: no digit, uppercase letter or symbol is required.
        var password = new string('a', length);

        var response = await client.PostAsJsonAsync(
            "/account/register", new { email = TestAccounts.UniqueEmail(), password }, TestRun.Token);

        Assert.Equal(expected, response.StatusCode);
        if (expected == HttpStatusCode.BadRequest)
        {
            var errors = await AssertValidationProblem(response);
            Assert.True(errors.ContainsKey("password"));
        }
    }

    [Fact]
    public async Task ConfirmEmail_WithAnInvalidCode_Returns400()
    {
        using var client = factory.CreateHttpsClient();
        var email = TestAccounts.UniqueEmail();
        await client.PostAsJsonAsync("/account/register", new { email, password = TestAccounts.Password }, TestRun.Token);
        var (userId, _) = factory.Emails.LastSentTo(email, Kind.EmailConfirmation).UserIdAndCode;

        foreach (var code in new[] { "not-base64!", "aW52YWxpZA" })
        {
            var response = await client.PostAsJsonAsync("/account/confirm-email", new { userId, code }, TestRun.Token);
            var errors = await AssertValidationProblem(response);
            Assert.Equal(["This link is invalid or has expired."], errors["code"]);
        }
    }

    [Fact]
    public async Task Lockout_AfterFiveWrongPasswords()
    {
        using var client = factory.CreateHttpsClient();
        var email = await factory.RegisterConfirmed(client);

        for (var i = 0; i < 4; i++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, email, "wrong password!")).StatusCode);
        }
        Assert.Equal(Locked, (await Login(client, email, "wrong password!")).StatusCode);

        // Locked out, even with the right password.
        var login = await Login(client, email, TestAccounts.Password);
        Assert.Equal(Locked, login.StatusCode);
        var problem = await login.Content.ReadFromJsonAsync<ProblemDetails>(TestRun.Token);
        Assert.Equal("Too many failed attempts. Try again in a few minutes.", problem?.Title);
    }

    [Theory]
    [InlineData("/account/forgot-password")]
    [InlineData("/account/resend-confirmation")]
    public async Task UnknownAddress_Returns204_AndSendsNothing(string path)
    {
        using var client = factory.CreateHttpsClient();
        var email = TestAccounts.UniqueEmail();

        var response = await client.PostAsJsonAsync(path, new { email }, TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Empty(factory.Emails.SentTo(email));
    }

    [Fact]
    public async Task ResendConfirmation_SendsOnlyForAnUnconfirmedAccount()
    {
        using var client = factory.CreateHttpsClient();
        var unconfirmed = TestAccounts.UniqueEmail();
        await client.PostAsJsonAsync("/account/register", new { email = unconfirmed, password = TestAccounts.Password }, TestRun.Token);
        var confirmed = await factory.RegisterConfirmed(client);

        await client.PostAsJsonAsync("/account/resend-confirmation", new { email = unconfirmed }, TestRun.Token);
        var response = await client.PostAsJsonAsync("/account/resend-confirmation", new { email = confirmed }, TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(2, factory.Emails.SentTo(unconfirmed).Count);
        Assert.Single(factory.Emails.SentTo(confirmed));
    }

    [Fact]
    public async Task ForgotPassword_ForAnUnconfirmedAccount_SendsNothing()
    {
        using var client = factory.CreateHttpsClient();
        var email = TestAccounts.UniqueEmail();
        await client.PostAsJsonAsync("/account/register", new { email, password = TestAccounts.Password }, TestRun.Token);

        var response = await client.PostAsJsonAsync("/account/forgot-password", new { email }, TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.DoesNotContain(factory.Emails.SentTo(email), sent => sent.Kind == Kind.PasswordReset);
    }

    [Fact]
    public async Task ResetPassword_ChangesThePassword_AndEndsOtherSessions()
    {
        // Identity rechecks the security stamp every 30 minutes; here on every request.
        using var api = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero)));
        var signedInSession = await api.SignedIn();
        using var signedIn = signedInSession.Client;
        var email = signedInSession.Email;
        using var client = api.CreateHttpsClient();

        var forgot = await client.PostAsJsonAsync("/account/forgot-password", new { email }, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, forgot.StatusCode);
        var sent = api.Emails.LastSentTo(email, Kind.PasswordReset);
        Assert.Equal("https://web.alpinarc.test/reset-password", sent.Link.GetLeftPart(UriPartial.Path));

        var (userId, code) = sent.UserIdAndCode;
        const string newPassword = "a brand new password";
        var reset = await client.PostAsJsonAsync(
            "/account/reset-password", new { userId, code, newPassword }, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await signedIn.GetAsync("/account/me", TestRun.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, email, TestAccounts.Password)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Login(client, email, newPassword)).StatusCode);

        // The code works once: the reset changed the security stamp it was made with.
        var again = await client.PostAsJsonAsync(
            "/account/reset-password", new { userId, code, newPassword = "yet another password" }, TestRun.Token);
        Assert.Equal(["This link is invalid or has expired."], (await AssertValidationProblem(again))["code"]);
    }

    [Fact]
    public async Task ResetPassword_TooShort_ReturnsErrorUnderNewPassword()
    {
        var signedInSession = await factory.SignedIn();
        using var signedIn = signedInSession.Client;
        var email = signedInSession.Email;
        await signedIn.PostAsJsonAsync("/account/forgot-password", new { email }, TestRun.Token);
        var (userId, code) = factory.Emails.LastSentTo(email, Kind.PasswordReset).UserIdAndCode;

        var reset = await signedIn.PostAsJsonAsync(
            "/account/reset-password", new { userId, code, newPassword = "short" }, TestRun.Token);

        Assert.True((await AssertValidationProblem(reset)).ContainsKey("newPassword"));
    }

    [Fact]
    public async Task IsAdmin_OnlyForConfiguredAddresses()
    {
        // The configured address in another case: addresses are compared ignoring case.
        var adminSession = await factory.SignedIn(ApiFactory.OtherAdminEmail.ToUpperInvariant());
        using var admin = adminSession.Client;
        var userSession = await factory.SignedIn();
        using var user = userSession.Client;

        Assert.True((await admin.GetFromJsonAsync<CurrentUserResponse>("/account/me", TestRun.Token))!.IsAdmin);
        Assert.False((await user.GetFromJsonAsync<CurrentUserResponse>("/account/me", TestRun.Token))!.IsAdmin);
    }

    [Fact]
    public async Task Delete_RemovesTheAccount()
    {
        var clientSession = await factory.SignedIn();
        using var client = clientSession.Client;
        var email = clientSession.Email;

        var wrong = await client.PostAsJsonAsync("/account/delete", new { password = "not my password" }, TestRun.Token);
        Assert.Equal(["The password is incorrect."], (await AssertValidationProblem(wrong))["password"]);

        var delete = await client.PostAsJsonAsync("/account/delete", new { password = TestAccounts.Password }, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/account/me", TestRun.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, email, TestAccounts.Password)).StatusCode);
    }

    [Fact]
    public async Task Delete_WithWrongPasswords_LocksTheAccount()
    {
        var clientSession = await factory.SignedIn();
        using var client = clientSession.Client;

        for (var i = 0; i < 5; i++)
        {
            var wrong = await client.PostAsJsonAsync("/account/delete", new { password = "not my password" }, TestRun.Token);
            Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);
        }

        using var other = factory.CreateHttpsClient();
        Assert.Equal(Locked, (await Login(other, clientSession.Email, TestAccounts.Password)).StatusCode);
    }

    [Fact]
    public async Task Delete_WhenSignedOut_Returns401()
    {
        using var client = factory.CreateHttpsClient();

        var response = await client.PostAsJsonAsync("/account/delete", new { password = TestAccounts.Password }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Register_WhenTheSenderThrows_StillReturns204()
    {
        using var api = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.AddSingleton<IEmailSender, ThrowingEmailSender>()));
        using var client = api.CreateHttpsClient();

        var response = await client.PostAsJsonAsync(
            "/account/register", new { email = TestAccounts.UniqueEmail(), password = TestAccounts.Password }, TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task ResetPassword_LiftsALockout()
    {
        using var client = factory.CreateHttpsClient();
        var email = await factory.RegisterConfirmed(client);
        for (var i = 0; i < 5; i++)
        {
            await Login(client, email, "wrong password!");
        }
        Assert.Equal(Locked, (await Login(client, email, TestAccounts.Password)).StatusCode);
        await client.PostAsJsonAsync("/account/forgot-password", new { email }, TestRun.Token);
        var (userId, code) = factory.Emails.LastSentTo(email, Kind.PasswordReset).UserIdAndCode;

        var reset = await client.PostAsJsonAsync(
            "/account/reset-password", new { userId, code, newPassword = "a brand new password" }, TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Login(client, email, "a brand new password")).StatusCode);
    }

    [Theory]
    [InlineData("/account/confirm-email")]
    [InlineData("/account/reset-password")]
    public async Task UnknownUserId_Returns400(string path)
    {
        using var client = factory.CreateHttpsClient();

        var response = await client.PostAsJsonAsync(
            path, new { userId = Guid.NewGuid(), code = "aW52YWxpZA", newPassword = "a brand new password" }, TestRun.Token);

        Assert.Equal(["This link is invalid or has expired."], (await AssertValidationProblem(response))["code"]);
    }

    [SuppressMessage("Performance", "CA1812:Avoid uninstantiated internal classes", Justification = "Created by DI.")]
    private sealed class ThrowingEmailSender : IEmailSender
    {
        public Task SendEmailConfirmationAsync(string email, string confirmationLink, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("The mail server is down.");

        public Task SendPasswordResetAsync(string email, string resetLink, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("The mail server is down.");
    }

    private static Task<HttpResponseMessage> Login(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/account/login", new { email, password }, TestRun.Token);

    private static async Task<IDictionary<string, string[]>> AssertValidationProblem(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(TestRun.Token);
        Assert.NotNull(problem);
        return problem.Errors;
    }
}
