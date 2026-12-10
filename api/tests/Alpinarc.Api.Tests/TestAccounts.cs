using System.Net;
using System.Net.Http.Json;
using Alpinarc.Api.Email;
using Alpinarc.Api.Setup;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace Alpinarc.Api.Tests;

/// <summary>Helpers for tests that need an account.</summary>
internal static class TestAccounts
{
    public const string Password = "correct horse battery";

    /// <summary>Every test shares one database, so each account gets an address no other test uses.</summary>
    public static string UniqueEmail() => $"user-{Guid.NewGuid():N}@alpinarc.test";

    extension(WebApplicationFactory<Program> api)
    {
        /// <summary>
        /// A client on https: the session cookie is Secure, so the client only sends it back over
        /// https. It keeps cookies, like a browser.
        /// </summary>
        public HttpClient CreateHttpsClient() =>
            api.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });

        public FakeEmailSender Emails => (FakeEmailSender)api.Services.GetRequiredService<IEmailSender>();

        /// <summary>Registers an account and confirms it through the link in its email.</summary>
        public async Task<string> RegisterConfirmed(HttpClient client, string? email = null)
        {
            email ??= UniqueEmail();
            var register = await client.PostAsJsonAsync("/account/register", new { email, password = Password }, TestRun.Token);
            register.EnsureSuccessStatusCode();

            var (userId, code) = api.Emails.LastSentTo(email, FakeEmailSender.Kind.EmailConfirmation).UserIdAndCode;
            var confirm = await client.PostAsJsonAsync("/account/confirm-email", new { userId, code }, TestRun.Token);
            confirm.EnsureSuccessStatusCode();
            return email;
        }

        /// <summary>A client that is signed in to a new, confirmed account.</summary>
        public async Task<(HttpClient Client, string Email)> SignedIn(string? email = null)
        {
            var client = api.CreateHttpsClient();
            email = await api.RegisterConfirmed(client, email);
            await Login(client, email);
            return (client, email);
        }

        /// <summary>
        /// A client signed in as <see cref="ApiFactory.AdminEmail"/>. The account is registered the
        /// first time any test asks for it; every test shares the database, so later calls only log in.
        /// </summary>
        public async Task<HttpClient> AdminClient()
        {
            var client = api.CreateHttpsClient();
            await api.LoginAsAdmin(client);
            return client;
        }

        /// <summary>
        /// The admin's session cookie as a <c>Cookie</c> header value, for a request a client
        /// wouldn't send it on by itself, such as one over http (the cookie is Secure).
        /// </summary>
        public async Task<string> AdminCookie()
        {
            using var client = api.CreateClient(new WebApplicationFactoryClientOptions
            {
                BaseAddress = new Uri("https://localhost"),
                HandleCookies = false,
            });
            var login = await api.LoginAsAdmin(client);
            var setCookie = login.Headers.GetValues("Set-Cookie")
                .Single(cookie => cookie.StartsWith(IdentityExtensions.SessionCookieName + "=", StringComparison.Ordinal));
            return setCookie.Split(';')[0];
        }

        private async Task<HttpResponseMessage> LoginAsAdmin(HttpClient client)
        {
            var login = await PostLogin(client, ApiFactory.AdminEmail);
            if (login.StatusCode == HttpStatusCode.Unauthorized)
            {
                await api.RegisterConfirmed(client, ApiFactory.AdminEmail);
                login = await PostLogin(client, ApiFactory.AdminEmail);
            }
            login.EnsureSuccessStatusCode();
            return login;
        }
    }

    private static Task<HttpResponseMessage> PostLogin(HttpClient client, string email) =>
        client.PostAsJsonAsync("/account/login", new { email, password = Password }, TestRun.Token);

    private static async Task Login(HttpClient client, string email) =>
        (await PostLogin(client, email)).EnsureSuccessStatusCode();
}
