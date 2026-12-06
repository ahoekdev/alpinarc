using System.Net;

namespace Alpinarc.Api.Setup;

/// <summary>
/// TEMPORARY: checks on Railway that the client IP comes through the edge and Next's rewrite as
/// expected, by logging what arrived and what UseRailwayForwardedHeaders made of it. Remove once checked.
/// </summary>
public static partial class ForwardedHeadersCheck
{
    extension(WebApplication app)
    {
        /// <summary>Call before UseRailwayForwardedHeaders, so the raw headers are seen first.</summary>
        public void UseForwardedHeadersCheck()
        {
            var logger = app.Services.GetRequiredService<ILoggerFactory>()
                .CreateLogger(typeof(ForwardedHeadersCheck));
            app.Use(async (context, next) =>
            {
                var sender = context.Connection.RemoteIpAddress;
                var forwardedFor = context.Request.Headers["X-Forwarded-For"].ToString();
                var forwardedProto = context.Request.Headers["X-Forwarded-Proto"].ToString();
                await next(context);
                LogForwardedHeaders(logger, context.Request.Method, context.Request.Path, sender,
                    forwardedFor, forwardedProto, context.Connection.RemoteIpAddress, context.Request.Scheme);
            });
        }
    }

    [LoggerMessage(Level = LogLevel.Information,
        Message = "{Method} {Path}: sender {Sender}, X-Forwarded-For '{ForwardedFor}', X-Forwarded-Proto '{ForwardedProto}' -> client IP {ClientIp}, scheme {Scheme}")]
    private static partial void LogForwardedHeaders(ILogger logger, string method, PathString path,
        IPAddress? sender, string forwardedFor, string forwardedProto, IPAddress? clientIp, string scheme);
}
