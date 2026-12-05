using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Alpinarc.Api.Tests;

// Railway's edge terminates HTTPS, adds the client IP to X-Forwarded-For and sets X-Forwarded-Proto.
// Next's /api rewrite passes both on unchanged and calls the API over the private network.
[Collection(ApiCollection.Name)]
public class ForwardedHeadersTests(ApiFactory factory)
{
    private const string WebServiceIp = "fd12:3456::1";

    [Theory]
    [InlineData(null, "http")]
    [InlineData("https", "https")]
    public async Task Create_LocationHeader_UsesForwardedScheme(string? forwardedProto, string expectedScheme)
    {
        using var production = factory.WithWebHostBuilder(builder => builder.UseEnvironment("Production"));
        using var client = production.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Post, "/lodges")
        {
            Content = JsonContent.Create(new { name = TestNames.Unique("Forwarded Hut") }),
        };
        if (forwardedProto is not null)
        {
            request.Headers.Add("X-Forwarded-Proto", forwardedProto);
        }

        var response = await client.SendAsync(request, TestRun.Token);

        response.EnsureSuccessStatusCode();
        Assert.Equal(expectedScheme, response.Headers.Location?.Scheme);
    }

    [Theory]
    // The edge's entry is the last one; whatever the client sent comes before it.
    [InlineData("203.0.113.7", "203.0.113.7")]
    [InlineData("198.51.100.1, 203.0.113.7", "203.0.113.7")]
    [InlineData("198.51.100.1,203.0.113.7", "203.0.113.7")]
    public async Task ClientIp_IsTheEdgesEntry_NotWhatTheClientSent(string forwardedFor, string expectedIp)
    {
        var clientIp = await GetClientIp(WebServiceIp, forwardedFor);

        Assert.Equal(expectedIp, clientIp);
    }

    [Theory]
    [InlineData(WebServiceIp)]
    [InlineData("10.1.2.3")]
    [InlineData("::ffff:10.1.2.3")]
    [InlineData("127.0.0.1")]
    public async Task ForwardedFor_IsTrusted_FromThePrivateNetwork(string remoteIp)
    {
        var clientIp = await GetClientIp(remoteIp, "203.0.113.7");

        Assert.Equal("203.0.113.7", clientIp);
    }

    [Fact]
    public async Task ForwardedFor_IsIgnored_FromAPublicAddress()
    {
        var clientIp = await GetClientIp("198.51.100.1", "203.0.113.7");

        Assert.Equal("198.51.100.1", clientIp);
    }

    /// <summary>
    /// Sends a request from <paramref name="remoteIp"/> (the address the API sees the connection
    /// come from) and returns the client IP the API resolves from it and X-Forwarded-For.
    /// </summary>
    private async Task<string?> GetClientIp(string remoteIp, string forwardedFor)
    {
        using var production = factory.WithWebHostBuilder(builder => builder
            .UseEnvironment("Production")
            .ConfigureTestServices(services => services.AddTransient<IStartupFilter>(_ => new ClientIpProbe(remoteIp))));
        using var client = production.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, ClientIpProbe.Path);
        request.Headers.Add("X-Forwarded-For", forwardedFor);

        var response = await client.SendAsync(request, TestRun.Token);

        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync(TestRun.Token);
    }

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
