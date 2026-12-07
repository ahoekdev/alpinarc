using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace Alpinarc.Api.Accounts;

/// <summary>
/// Adds the <see cref="Roles.Admin"/> role claim when the user's confirmed email is in
/// <c>Auth:AdminEmails</c>. Identity also calls this when it rechecks the security stamp
/// (every 30 minutes), so removing an address takes effect within that time.
/// </summary>
public sealed class AdminClaimsPrincipalFactory(
    UserManager<User> userManager,
    IOptions<IdentityOptions> identityOptions,
    IOptionsMonitor<AuthOptions> authOptions)
    : UserClaimsPrincipalFactory<User>(userManager, identityOptions)
{
    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(User user)
    {
        var identity = await base.GenerateClaimsAsync(user);
        if (user.EmailConfirmed && authOptions.CurrentValue.IsAdmin(user.Email))
        {
            identity.AddClaim(new Claim(Options.ClaimsIdentity.RoleClaimType, Roles.Admin));
        }
        return identity;
    }
}
