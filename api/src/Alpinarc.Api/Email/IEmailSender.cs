namespace Alpinarc.Api.Email;

/// <summary>Sends the account emails. The tests swap in a fake that collects them.</summary>
public interface IEmailSender
{
    Task SendEmailConfirmationAsync(string email, string confirmationLink, CancellationToken cancellationToken);

    Task SendPasswordResetAsync(string email, string resetLink, CancellationToken cancellationToken);
}
