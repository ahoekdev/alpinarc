using System.ComponentModel.DataAnnotations;

namespace Alpinarc.Api.Accounts;

// Request and response shapes for the account endpoints. Email addresses are trimmed when the
// JSON is read, before validation. Passwords are taken as they are.
//
// New passwords are 12 to 128 characters with no composition rules. The attributes put the
// limits in the OpenAPI document (and the generated Zod schemas); Identity checks the minimum too.

public sealed class RegisterRequest
{
    [Required]
    [EmailAddress]
    [MaxLength(256)]
    public required string Email { get; init => field = value?.Trim()!; }

    [Required]
    [MinLength(12)]
    [MaxLength(128)]
    public required string Password { get; init; }
}

public sealed class ConfirmEmailRequest
{
    public required Guid UserId { get; init; }

    [Required]
    public required string Code { get; init; }
}

/// <summary>For the endpoints that only take an address: resend confirmation and forgot password.</summary>
public sealed class EmailRequest
{
    [Required]
    [EmailAddress]
    [MaxLength(256)]
    public required string Email { get; init => field = value?.Trim()!; }
}

public sealed class LoginRequest
{
    [Required]
    [MaxLength(256)]
    public required string Email { get; init => field = value?.Trim()!; }

    [Required]
    [MaxLength(128)]
    public required string Password { get; init; }
}

public sealed class ResetPasswordRequest
{
    public required Guid UserId { get; init; }

    [Required]
    public required string Code { get; init; }

    [Required]
    [MinLength(12)]
    [MaxLength(128)]
    public required string NewPassword { get; init; }
}

public sealed class DeleteAccountRequest
{
    [Required]
    [MaxLength(128)]
    public required string Password { get; init; }
}

public sealed record CurrentUserResponse(string Email, bool IsAdmin);
