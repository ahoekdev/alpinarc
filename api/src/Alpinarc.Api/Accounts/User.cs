using Microsoft.AspNetCore.Identity;

namespace Alpinarc.Api.Accounts;

/// <summary>
/// An account. Postgres generates the id with uuidv7(), like the other entities' ids. The user
/// name is the email address: Identity needs one, and nobody signs in with anything else.
/// </summary>
public sealed class User : IdentityUser<Guid>;
