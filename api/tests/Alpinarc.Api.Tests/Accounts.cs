using System.Net.Http.Json;
using Alpinarc.Api.Email;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace Alpinarc.Api.Tests;

/// <summary>Helpers for tests that need an account.</summary>
internal static class Accounts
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
            var login = await client.PostAsJsonAsync("/account/login", new { email, password = Password }, TestRun.Token);
            login.EnsureSuccessStatusCode();
            return (client, email);
        }
    }
}
