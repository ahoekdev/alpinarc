using System.Net.Http.Headers;
using Microsoft.Extensions.Options;

namespace Alpinarc.Api.Email;

/// <summary>
/// Sends through Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email),
/// without the SDK. Resend rejects requests without a User-Agent with a 403.
/// </summary>
public sealed class ResendEmailSender(HttpClient http, IOptions<EmailOptions> options) : EmailSender
{
    public static readonly Uri BaseAddress = new("https://api.resend.com/");

    protected override async Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        var settings = options.Value;
        using var request = new HttpRequestMessage(HttpMethod.Post, "emails")
        {
            Content = JsonContent.Create(new
            {
                from = settings.From,
                to = new[] { message.To },
                subject = message.Subject,
                text = message.Text,
                html = message.Html,
            }),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.Resend.ApiKey);

        using var response = await http.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            // Resend's error body says what was wrong (such as an unverified sender domain).
            var body = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new HttpRequestException(
                $"Resend answered {(int)response.StatusCode}: {body}", null, response.StatusCode);
        }
    }
}
