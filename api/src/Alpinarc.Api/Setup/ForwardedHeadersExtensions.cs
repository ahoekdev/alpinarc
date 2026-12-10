using System.Net;
using IPNetwork = System.Net.IPNetwork;

namespace Alpinarc.Api.Setup;

public static class ForwardedHeadersExtensions
{
    /// <summary>
    /// The private address ranges the web service can call the API from: Railway's private network
    /// (IPv6 in the fd00::/8 range, IPv4 in environments created after October 2025, which Railway
    /// doesn't document a range for) and loopback for local development.
    /// </summary>
    private static readonly IPNetwork[] _privateNetworks =
    [
        IPNetwork.Parse("127.0.0.0/8"),
        IPNetwork.Parse("::1/128"),
        IPNetwork.Parse("fd00::/8"),
        IPNetwork.Parse("10.0.0.0/8"),
        IPNetwork.Parse("172.16.0.0/12"),
        IPNetwork.Parse("192.168.0.0/16"),
        IPNetwork.Parse("100.64.0.0/10"),
    ];

    extension(IApplicationBuilder app)
    {
        /// <summary>
        /// The API has no public domain: requests reach it from Railway's edge through the web app's
        /// /api rewrite over the private network, and Next's rewrite passes the edge's
        /// X-Forwarded-For and X-Forwarded-Proto on unchanged. Railway's edge replaces any
        /// X-Forwarded-For the client sent with "client IP, edge address", where the edge address
        /// changes per request (checked on production on 2026-12-06). So the client IP is the first
        /// entry, and both headers are only read when the request comes from a private address.
        /// If Railway ever starts appending to a client's header instead, the first entry could be
        /// spoofed.
        /// ASP.NET's UseForwardedHeaders can't do this: it reads entries from the right and only
        /// steps past addresses it knows as proxies, and the edge addresses are public and change.
        /// X-Forwarded-Proto makes the request count as HTTPS again, so URLs the API generates
        /// (such as the Location header after a create) use https.
        /// </summary>
        public IApplicationBuilder UseRailwayForwardedHeaders() => app.Use((context, next) =>
        {
            if (IsFromPrivateNetwork(context.Connection.RemoteIpAddress))
            {
                ApplyForwardedHeaders(context);
            }
            return next(context);
        });
    }

    private static bool IsFromPrivateNetwork(IPAddress? sender)
    {
        if (sender is null)
        {
            return false;
        }
        var address = sender.IsIPv4MappedToIPv6 ? sender.MapToIPv4() : sender;
        return _privateNetworks.Any(network => network.Contains(address));
    }

    private static void ApplyForwardedHeaders(HttpContext context)
    {
        var headers = context.Request.Headers;

        // Several X-Forwarded-For headers are joined with commas, so this is the very first entry.
        // An entry may carry a port (IPEndPoint parses "203.0.113.7" and "203.0.113.7:4711").
        var clientEntry = FirstEntry(headers["X-Forwarded-For"].ToString());
        if (IPEndPoint.TryParse(clientEntry, out var client))
        {
            context.Connection.RemoteIpAddress = client.Address;
        }

        // Deliberately lowercase: the scheme is compared against "http" and "https", not normalized for storage.
#pragma warning disable CA1308
        var scheme = FirstEntry(headers["X-Forwarded-Proto"].ToString()).ToLowerInvariant();
#pragma warning restore CA1308
        if (scheme is "http" or "https")
        {
            context.Request.Scheme = scheme;
        }
    }

    private static string FirstEntry(string headerValue) => headerValue.Split(',')[0].Trim();
}
