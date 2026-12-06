using System.Text.Encodings.Web;

namespace Alpinarc.Api.Email;

/// <summary>An email with a plain-text and an HTML body.</summary>
public sealed record EmailMessage(string To, string Subject, string Text, string Html)
{
    public static EmailMessage EmailConfirmation(string to, string link) => WithLink(
        to,
        subject: "Confirm your email address for Alpinarc",
        intro: "Thanks for signing up for Alpinarc. Confirm your email address to sign in:",
        linkText: "Confirm email address",
        link,
        outro: "If you didn't sign up, you can ignore this email.");

    public static EmailMessage PasswordReset(string to, string link) => WithLink(
        to,
        subject: "Reset your Alpinarc password",
        intro: "Someone asked to reset the password of your Alpinarc account. Choose a new password here:",
        linkText: "Reset password",
        link,
        outro: "If that wasn't you, you can ignore this email: your password stays the same.");

    private static EmailMessage WithLink(
        string to, string subject, string intro, string linkText, string link, string outro)
    {
        var text = $"{intro}\n\n{link}\n\n{outro}\n";
        var html = HtmlEncoder.Default;
        var htmlBody = $"""
            <p>{html.Encode(intro)}</p>
            <p><a href="{html.Encode(link)}">{html.Encode(linkText)}</a></p>
            <p>{html.Encode(outro)}</p>
            """;
        return new EmailMessage(to, subject, text, htmlBody);
    }
}
