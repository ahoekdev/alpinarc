using Alpinarc.Api.Accounts;
using Alpinarc.Api.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;

namespace Alpinarc.Api.Setup;

public static class IdentityExtensions
{
    /// <summary>The session cookie's name.</summary>
    public const string SessionCookieName = "alpinarc.session";

    extension(IServiceCollection services)
    {
        /// <summary>
        /// ASP.NET Core Identity with a cookie session (no bearer tokens), user accounts in Postgres
        /// without role tables, and the Data Protection keys in Postgres too, so a deploy doesn't sign
        /// everyone out or invalidate the links still in inboxes.
        /// </summary>
        public IServiceCollection AddAccounts()
        {
            services.AddOptions<AuthOptions>()
                .BindConfiguration(AuthOptions.SectionName)
                .ValidateOnStartUnlessGeneratingOpenApi();
            services.AddOptions<WebOptions>()
                .BindConfiguration(WebOptions.SectionName)
                .ValidateOnStartUnlessGeneratingOpenApi();

            var dataProtection = services.AddDataProtection().SetApplicationName("alpinarc");
            // Generating the OpenAPI document starts the app without a database, and Data
            // Protection loads its keys at startup.
            if (!OptionsBuilderExtensions.IsGeneratingOpenApi)
            {
                // Keys are stored unencrypted on purpose: one service, and backups stay inside Railway; revisit if dumps leave Railway.
                dataProtection.PersistKeysToDbContext<AlpinarcDbContext>();
            }

            services.AddAuthentication(IdentityConstants.ApplicationScheme)
                .AddIdentityCookies();
            services.AddAuthorization();

            services.AddIdentityCore<User>(options =>
                {
                    options.SignIn.RequireConfirmedEmail = true;
                    options.User.RequireUniqueEmail = true;
                    // The user name is the email address, so allow every character an address can have.
                    options.User.AllowedUserNameCharacters = "";

                    // Length only, no composition rules. The 128-character maximum is on the requests.
                    options.Password.RequiredLength = 12;
                    options.Password.RequireDigit = false;
                    options.Password.RequireLowercase = false;
                    options.Password.RequireUppercase = false;
                    options.Password.RequireNonAlphanumeric = false;
                    options.Password.RequiredUniqueChars = 1;

                    options.Lockout.MaxFailedAccessAttempts = 5;
                    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
                    options.Lockout.AllowedForNewUsers = true;
                })
                .AddEntityFrameworkStores<AlpinarcDbContext>()
                .AddSignInManager()
                .AddDefaultTokenProviders()
                .AddClaimsPrincipalFactory<AdminClaimsPrincipalFactory>();

            // Sessions are always remembered: a persistent cookie with a sliding 14-day expiry.
            // Identity rechecks the security stamp every 30 minutes (its default), so a password
            // reset ends the other sessions. SameSite=Lax, JSON-only endpoints and no GET that
            // changes state protect against CSRF.
            services.ConfigureApplicationCookie(cookie =>
            {
                cookie.Cookie.Name = SessionCookieName;
                cookie.Cookie.HttpOnly = true;
                cookie.Cookie.SecurePolicy = CookieSecurePolicy.Always;
                cookie.Cookie.SameSite = SameSiteMode.Lax;
                cookie.ExpireTimeSpan = TimeSpan.FromDays(14);
                cookie.SlidingExpiration = true;
                // An API answers 401 and 403 instead of redirecting to a login page.
                cookie.Events.OnRedirectToLogin = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    return Task.CompletedTask;
                };
                cookie.Events.OnRedirectToAccessDenied = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return Task.CompletedTask;
                };
            });
            return services;
        }
    }
}
