using Alpinarc.Api.Data;
using Alpinarc.Api.Email;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

namespace Alpinarc.Api.Tests;

/// <summary>
/// Runs the API in memory against a throwaway Postgres container with the migrations applied.
/// Shared by every test class in the <see cref="ApiCollection"/>, so the container starts once per test run.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // Same major version as docker-compose.yml; uuidv7() needs Postgres 18+.
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:18").Build();

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AlpinarcDbContext>();
        await db.Database.MigrateAsync();
    }

    /// <summary>The admin that <c>AdminClient()</c> signs in as, in <c>Auth:AdminEmails</c>.</summary>
    public const string AdminEmail = "admin@alpinarc.test";

    /// <summary>A second address in <c>Auth:AdminEmails</c>, for tests that register an admin themselves.</summary>
    public const string OtherAdminEmail = "other-admin@alpinarc.test";

    // Set here rather than read from appsettings.Development.json, so that tests that run the
    // API in the Production environment start too.
    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder
        .UseSetting("ConnectionStrings:Alpinarc", _postgres.GetConnectionString())
        // Every test shares these limits, so keep them out of the way. RateLimitingTests
        // sets low limits to test them.
        .UseSetting("RateLimiting:WritesPerMinute", "10000")
        .UseSetting("RateLimiting:LoginsPerMinute", "10000")
        .UseSetting("RateLimiting:AccountEmailsPerMinute", "10000")
        .UseSetting("Auth:AdminEmails:0", AdminEmail)
        .UseSetting("Auth:AdminEmails:1", OtherAdminEmail)
        .UseSetting("Web:BaseUrl", "https://web.alpinarc.test")
        .UseSetting("Email:Provider", "Smtp")
        .UseSetting("Email:From", "Alpinarc <noreply@alpinarc.test>")
        .UseSetting("Email:Smtp:Host", "localhost")
        // Each app instance (including those from WithWebHostBuilder) gets its own fake sender.
        .ConfigureTestServices(services => services.AddSingleton<IEmailSender, FakeEmailSender>());

    // xunit v3's IAsyncLifetime disposes through IAsyncDisposable, which the factory implements.
    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
        GC.SuppressFinalize(this);
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFactory>
{
    public const string Name = "Api";
}
