using System.Collections.Concurrent;
using System.Web;
using Alpinarc.Api.Email;

namespace Alpinarc.Api.Tests;

/// <summary>Collects the emails the API sends, so a test can follow their links.</summary>
public sealed class FakeEmailSender : IEmailSender
{
    public enum Kind
    {
        EmailConfirmation,
        PasswordReset,
    }

    public sealed record SentEmail(string To, Kind Kind, Uri Link)
    {
        /// <summary>The query string's <c>userId</c> and <c>code</c>, as the web page would read them.</summary>
        public (Guid UserId, string Code) UserIdAndCode
        {
            get
            {
                var query = HttpUtility.ParseQueryString(Link.Query);
                return (Guid.Parse(query["userId"]!), query["code"]!);
            }
        }
    }

    private readonly ConcurrentQueue<SentEmail> _sent = new();

    public IReadOnlyList<SentEmail> SentTo(string email) =>
        [.. _sent.Where(sent => string.Equals(sent.To, email, StringComparison.OrdinalIgnoreCase))];

    public SentEmail LastSentTo(string email, Kind kind) => SentTo(email).Last(sent => sent.Kind == kind);

    public Task SendEmailConfirmationAsync(string email, string confirmationLink, CancellationToken cancellationToken)
    {
        _sent.Enqueue(new SentEmail(email, Kind.EmailConfirmation, new Uri(confirmationLink)));
        return Task.CompletedTask;
    }

    public Task SendPasswordResetAsync(string email, string resetLink, CancellationToken cancellationToken)
    {
        _sent.Enqueue(new SentEmail(email, Kind.PasswordReset, new Uri(resetLink)));
        return Task.CompletedTask;
    }
}
