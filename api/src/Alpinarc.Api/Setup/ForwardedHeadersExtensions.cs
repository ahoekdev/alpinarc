using Microsoft.AspNetCore.HttpOverrides;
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

    extension(IServiceCollection services)
    {
        /// <summary>
        /// The API has no public domain: requests reach it from Railway's edge through the web app's
        /// /api rewrite over the private network. Railway's edge adds the client IP to
        /// X-Forwarded-For and sets X-Forwarded-Proto (it terminates HTTPS); Next's rewrite passes
        /// both on unchanged. So only the last X-Forwarded-For entry is read (ForwardLimit 1), and
        /// only when the request comes from a private address. Anything the client sent itself is
        /// further left and ignored, so the client IP can't be spoofed.
        /// X-Forwarded-Proto makes the request count as HTTPS again, so URLs the API generates
        /// (such as the Location header after a create) use https.
        /// </summary>
        public IServiceCollection AddRailwayForwardedHeaders() =>
            services.Configure<ForwardedHeadersOptions>(options =>
            {
                options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
                options.ForwardLimit = 1;
                options.KnownProxies.Clear();
                options.KnownIPNetworks.Clear();
                foreach (var network in _privateNetworks)
                {
                    options.KnownIPNetworks.Add(network);
                }
            });
    }
}
