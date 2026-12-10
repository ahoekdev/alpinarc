using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Alpinarc.Api.Setup;

/// <summary>Names of the rate-limiting policies, for <see cref="EnableRateLimitingAttribute"/>.</summary>
public static class RateLimitPolicies
{
    /// <summary>Write endpoints (admin-only), limited per minute, shared by all callers, by <c>RateLimiting:WritesPerMinute</c>.</summary>
    public const string Writes = "writes";

    /// <summary>Password checks (login, delete account), per client IP by <c>RateLimiting:LoginsPerMinute</c>.</summary>
    public const string Login = "login";

    /// <summary>
    /// Account endpoints that send email or take a code from one (register, confirm email, resend
    /// confirmation, forgot and reset password), per client IP by <c>RateLimiting:AccountEmailsPerMinute</c>.
    /// </summary>
    public const string AccountEmails = "account-emails";

    extension(IServiceCollection services)
    {
        /// <summary>
        /// The write endpoints are admin-only, but share one global fixed-window limit across
        /// all callers. The auth endpoints are limited per client: RemoteIpAddress is the
        /// real client IP (see <see cref="ForwardedHeadersExtensions"/>).
        /// Rejected requests get a 429, which UseStatusCodePages turns into ProblemDetails.
        /// </summary>
        public IServiceCollection AddApiRateLimiting(IConfiguration configuration)
        {
            var writesPerMinute = configuration.GetValue<int>("RateLimiting:WritesPerMinute");
            var loginsPerMinute = configuration.GetValue<int>("RateLimiting:LoginsPerMinute");
            var accountEmailsPerMinute = configuration.GetValue<int>("RateLimiting:AccountEmailsPerMinute");
            return services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
                options.AddFixedWindowLimiter(Writes, limiter =>
                {
                    limiter.PermitLimit = writesPerMinute;
                    limiter.Window = TimeSpan.FromMinutes(1);
                });
                options.AddPolicy(Login, context => PerClientIp(context, loginsPerMinute));
                options.AddPolicy(AccountEmails, context => PerClientIp(context, accountEmailsPerMinute));
            });
        }
    }

    private static RateLimitPartition<string> PerClientIp(HttpContext context, int permitsPerMinute) =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitsPerMinute,
                Window = TimeSpan.FromMinutes(1),
            });
}
