using System.ComponentModel.DataAnnotations;
using System.Net.Mail;

namespace Alpinarc.Api.Email;

public enum EmailProvider
{
    /// <summary>Plain SMTP without TLS or credentials: Mailpit in development.</summary>
    Smtp,

    /// <summary>Resend's HTTP API, in production (Railway blocks outbound SMTP below the Pro plan).</summary>
    Resend,
}

/// <summary>The <c>Email</c> section, validated at startup.</summary>
public sealed class EmailOptions : IValidatableObject
{
    public const string SectionName = "Email";

    [Required]
    public EmailProvider? Provider { get; init; }

    /// <summary>The sender, such as <c>Alpinarc &lt;noreply@example.com&gt;</c>.</summary>
    [Required]
    public string From { get; init; } = "";

    public SmtpSettings Smtp { get; init; } = new();

    public ResendSettings Resend { get; init; } = new();

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (From.Length > 0 && !MailAddress.TryCreate(From, out _))
        {
            yield return new ValidationResult(
                $"Email:From '{From}' isn't an email address.", [nameof(From)]);
        }
        if (Provider == EmailProvider.Smtp && string.IsNullOrWhiteSpace(Smtp.Host))
        {
            yield return new ValidationResult(
                "Email:Smtp:Host is required when Email:Provider is Smtp.", [nameof(Smtp)]);
        }
        if (Provider == EmailProvider.Resend && string.IsNullOrWhiteSpace(Resend.ApiKey))
        {
            yield return new ValidationResult(
                "Email:Resend:ApiKey is required when Email:Provider is Resend.", [nameof(Resend)]);
        }
    }

    public sealed class SmtpSettings
    {
        public string Host { get; init; } = "";

        public int Port { get; init; } = 25;
    }

    public sealed class ResendSettings
    {
        public string ApiKey { get; init; } = "";
    }
}
