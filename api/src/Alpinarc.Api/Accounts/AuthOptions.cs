using System.ComponentModel.DataAnnotations;

namespace Alpinarc.Api.Accounts;

/// <summary>The <c>Auth</c> section, validated at startup.</summary>
public sealed class AuthOptions : IValidatableObject
{
    public const string SectionName = "Auth";

    /// <summary>
    /// The accounts that get the <see cref="Roles.Admin"/> role once their email is confirmed,
    /// compared ignoring case. On Railway: <c>Auth__AdminEmails__0</c>, <c>Auth__AdminEmails__1</c>, ...
    /// </summary>
    public IReadOnlyList<string> AdminEmails { get; init; } = [];

    public bool IsAdmin(string? email) =>
        email is not null && AdminEmails.Contains(email, StringComparer.OrdinalIgnoreCase);

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        var emailAddress = new EmailAddressAttribute();
        foreach (var email in AdminEmails.Where(email => !emailAddress.IsValid(email)))
        {
            yield return new ValidationResult(
                $"Auth:AdminEmails contains '{email}', which isn't an email address.", [nameof(AdminEmails)]);
        }
    }
}
