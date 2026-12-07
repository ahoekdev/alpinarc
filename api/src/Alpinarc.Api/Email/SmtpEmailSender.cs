using System.Net.Mail;
using System.Net.Mime;
using Microsoft.Extensions.Options;

namespace Alpinarc.Api.Email;

/// <summary>Sends over plain SMTP, without TLS or credentials. Meant for Mailpit in development.</summary>
public sealed class SmtpEmailSender(IOptions<EmailOptions> options) : EmailSender
{
    protected override async Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        var settings = options.Value;
        using var mail = new MailMessage(settings.From, message.To)
        {
            Subject = message.Subject,
            Body = message.Text,
        };
        mail.AlternateViews.Add(
            AlternateView.CreateAlternateViewFromString(message.Html, null, MediaTypeNames.Text.Html));

        using var client = new SmtpClient(settings.Smtp.Host, settings.Smtp.Port);
        await client.SendMailAsync(mail, cancellationToken);
    }
}
