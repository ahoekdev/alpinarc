using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Alpinarc.Api.Tests;

[Collection(ApiCollection.Name)]
public class RateLimitingTests(ApiFactory factory)
{
    [Fact]
    public async Task Create_OverWriteLimit_Returns429ProblemDetails()
    {
        using var limited = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("RateLimiting:WritesPerMinute", "2"));
        using var client = await limited.AdminClient();

        for (var i = 0; i < 2; i++)
        {
            var allowed = await client.PostAsJsonAsync(
                "/lodges", new { name = TestNames.Unique("Rate limit hut") }, TestRun.Token);
            Assert.Equal(HttpStatusCode.Created, allowed.StatusCode);
        }

        var rejected = await client.PostAsJsonAsync(
            "/lodges", new { name = TestNames.Unique("Rate limit hut") }, TestRun.Token);

        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
        Assert.Equal("application/problem+json", rejected.Content.Headers.ContentType?.MediaType);
        var problem = await rejected.Content.ReadFromJsonAsync<ProblemDetails>(TestRun.Token);
        Assert.Equal((int)HttpStatusCode.TooManyRequests, problem?.Status);
    }

    [Fact]
    public async Task Reads_AreNotLimited()
    {
        using var limited = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("RateLimiting:WritesPerMinute", "1"));
        using var client = limited.CreateClient();

        for (var i = 0; i < 3; i++)
        {
            var response = await client.GetAsync("/lodges", TestRun.Token);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
    }

    [Fact]
    public async Task Login_OverLimit_Returns429()
    {
        using var limited = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("RateLimiting:LoginsPerMinute", "2"));
        using var client = limited.CreateHttpsClient();
        var login = new { email = Accounts.UniqueEmail(), password = Accounts.Password };

        for (var i = 0; i < 2; i++)
        {
            var allowed = await client.PostAsJsonAsync("/account/login", login, TestRun.Token);
            Assert.Equal(HttpStatusCode.Unauthorized, allowed.StatusCode);
        }

        var rejected = await client.PostAsJsonAsync("/account/login", login, TestRun.Token);
        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
    }

    [Theory]
    [InlineData("/account/register")]
    [InlineData("/account/resend-confirmation")]
    [InlineData("/account/forgot-password")]
    [InlineData("/account/reset-password")]
    public async Task AccountEmails_OverLimit_Returns429(string path)
    {
        using var limited = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("RateLimiting:AccountEmailsPerMinute", "1"));
        using var client = limited.CreateHttpsClient();

        // The body doesn't matter: the limiter runs before model validation.
        var allowed = await client.PostAsJsonAsync(path, new { }, TestRun.Token);
        Assert.NotEqual(HttpStatusCode.TooManyRequests, allowed.StatusCode);

        var rejected = await client.PostAsJsonAsync(path, new { }, TestRun.Token);
        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
    }

    [Fact]
    public async Task AuthLimits_ArePerClientIp()
    {
        // From the private network, so the API reads the client IP from X-Forwarded-For.
        using var limited = factory.WithWebHostBuilder(builder => builder
            .UseSetting("RateLimiting:LoginsPerMinute", "1")
            .ConfigureTestServices(services => services.AddTransient<IStartupFilter, FromPrivateNetwork>()));
        using var client = limited.CreateHttpsClient();

        Assert.Equal(HttpStatusCode.Unauthorized, await LoginFrom(client, "203.0.113.1"));
        Assert.Equal(HttpStatusCode.TooManyRequests, await LoginFrom(client, "203.0.113.1"));
        Assert.Equal(HttpStatusCode.Unauthorized, await LoginFrom(client, "203.0.113.2"));
    }

    private static async Task<HttpStatusCode> LoginFrom(HttpClient client, string clientIp)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/account/login")
        {
            Content = JsonContent.Create(new { email = Accounts.UniqueEmail(), password = Accounts.Password }),
        };
        request.Headers.Add("X-Forwarded-For", $"{clientIp}, 79.127.224.66");
        var response = await client.SendAsync(request, TestRun.Token);
        return response.StatusCode;
    }

    /// <summary>The test server has no connection address; this makes every request come from loopback.</summary>
    private sealed class FromPrivateNetwork : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, nextMiddleware) =>
            {
                context.Connection.RemoteIpAddress = IPAddress.Loopback;
                return nextMiddleware(context);
            });
            next(app);
        };
    }
}
