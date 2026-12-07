namespace Alpinarc.Api.Accounts;

/// <summary>Role names for <c>[Authorize(Roles = ...)]</c>.</summary>
public static class Roles
{
    /// <summary>Given to the addresses in <c>Auth:AdminEmails</c>, see <see cref="AdminClaimsPrincipalFactory"/>.</summary>
    public const string Admin = "Admin";
}
