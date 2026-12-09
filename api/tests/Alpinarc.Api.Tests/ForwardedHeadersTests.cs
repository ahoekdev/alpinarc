using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Alpinarc.Api.Tests;

// Railway's edge terminates HTTPS, replaces any X-Forwarded-For the client sent with
// "client IP, edge address" and sets X-Forwarded-Proto. Next's /api rewrite passes both on
// unchanged and calls the API over the private network.
[Collection(ApiCollection.Name)]
public class ForwardedHeadersTests(ApiFactory factory)
{
    private const string WebServiceIp = "fd12:3456::1";
    private const string PublicIp = "198.51.100.1";

    [Theory]
    [InlineData(WebServiceIp, null, "http")]
    [InlineData(WebServiceIp, "https", "https")]
    [InlineData(WebServiceIp, "https, http", "https")]
    [InlineData(PublicIp, "https", "http")]
    public async Task Create_LocationHeader_UsesForwardedScheme(
        string remoteIp, string? forwardedProto, string expectedScheme)
    {
        using var api = FromAddress(remoteIp);
        using var client = api.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Post, "/lodges")
        {
            Content = JsonContent.Create(new { name = TestNames.Unique("Forwarded Hut") }),
        };
        // Over http, where the client wouldn't send the Secure session cookie by itself.
        request.Headers.Add("Cookie", await api.AdminCookie());
        if (forwardedProto is not null)
        {
            request.Headers.Add("X-Forwarded-Proto", forwardedProto);
        }

        var response = await client.SendAsync(request, TestRun.Token);

        response.EnsureSuccessStatusCode();
        Assert.Equal(expectedScheme, response.Headers.Location?.Scheme);
    }

    [Theory]
    // Railway's shape: the client, then an edge address that changes per request.
    [InlineData("62.251.56.8, 79.127.224.66", "62.251.56.8")]
    [InlineData("62.251.56.8,152.233.13.164", "62.251.56.8")]
    [InlineData("2001:db8::7, 79.127.224.66", "2001:db8::7")]
    [InlineData("203.0.113.7", "203.0.113.7")]
    [InlineData("203.0.113.7:4711, 79.127.224.66", "203.0.113.7")]
    public async Task ClientIp_IsTheFirstEntry(string forwardedFor, string expectedIp)
    {
        var clientIp = await GetClientIp(WebServiceIp, forwardedFor);

        Assert.Equal(expectedIp, clientIp);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("unknown, 79.127.224.66")]
    public async Task ClientIp_IsTheSender_WithoutAUsableFirstEntry(string? forwardedFor)
    {
        var clientIp = await GetClientIp(WebServiceIp, forwardedFor);

        Assert.Equal(WebServiceIp, clientIp);
    }

    [Theory]
    [InlineData(WebServiceIp)]
    [InlineData("10.1.2.3")]
    [InlineData("::ffff:10.1.2.3")]
    [InlineData("100.64.0.1")]
    [InlineData("127.0.0.1")]
    public async Task ForwardedFor_IsTrusted_FromThePrivateNetwork(string remoteIp)
    {
        var clientIp = await GetClientIp(remoteIp, "203.0.113.7, 79.127.224.66");

        Assert.Equal("203.0.113.7", clientIp);
    }

    [Fact]
    public async Task ForwardedFor_IsIgnored_FromAPublicAddress()
    {
        var clientIp = await GetClientIp(PublicIp, "203.0.113.7, 79.127.224.66");

        Assert.Equal(PublicIp, clientIp);
    }

    /// <summary>
    /// Sends a request from <paramref name="remoteIp"/> (the address the API sees the connection
    /// come from) and returns the client IP the API resolves from it and X-Forwarded-For.
    /// </summary>
    private async Task<string?> GetClientIp(string remoteIp, string? forwardedFor)
    {
        using var api = FromAddress(remoteIp);
        using var client = api.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, ClientIpProbe.Path);
        if (forwardedFor is not null)
        {
            request.Headers.Add("X-Forwarded-For", forwardedFor);
        }

        var response = await client.SendAsync(request, TestRun.Token);

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync(TestRun.Token);
    }

    /// <summary>The API in production mode, with every request coming from <paramref name="remoteIp"/>.</summary>
    private WebApplicationFactory<Program> FromAddress(string remoteIp) =>
        factory.WithWebHostBuilder(builder => builder
            .UseEnvironment("Production")
            .ConfigureTestServices(services => services.AddTransient<IStartupFilter>(_ => new ClientIpProbe(remoteIp))));

    /// <summary>
    /// The test server has no connection address, so this sets one before the app's pipeline runs,
    /// and answers <see cref="Path"/> after it with the RemoteIpAddress the app ended up with.
    /// </summary>
    private sealed class ClientIpProbe(string remoteIp) : IStartupFilter
    {
        public const string Path = "/test/client-ip";

        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, nextMiddleware) =>
            {
                context.Connection.RemoteIpAddress = IPAddress.Parse(remoteIp);
                return nextMiddleware(context);
            });
            next(app);
            app.Map(Path, probe => probe.Run(context =>
                context.Response.WriteAsync(context.Connection.RemoteIpAddress?.ToString() ?? "")));
        };
    }
}
