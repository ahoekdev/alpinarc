namespace Alpinarc.Api.Email;

/// <summary>Writes the account emails; a subclass delivers them.</summary>
public abstract class EmailSender : IEmailSender
{
    public Task SendEmailConfirmationAsync(string email, string confirmationLink, CancellationToken cancellationToken) =>
        SendAsync(EmailMessage.EmailConfirmation(email, confirmationLink), cancellationToken);

    public Task SendPasswordResetAsync(string email, string resetLink, CancellationToken cancellationToken) =>
        SendAsync(EmailMessage.PasswordReset(email, resetLink), cancellationToken);

    protected abstract Task SendAsync(EmailMessage message, CancellationToken cancellationToken);
}
