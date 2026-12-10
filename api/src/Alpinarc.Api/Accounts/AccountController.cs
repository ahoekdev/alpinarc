using System.Text;
using Alpinarc.Api.Email;
using Alpinarc.Api.Setup;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace Alpinarc.Api.Accounts;

/// <summary>
/// Sign-up, login and the rest of the account lifecycle, on Identity's UserManager and
/// SignInManager. Every endpoint takes and returns JSON, and none of them is a GET that changes
/// state: together with the SameSite=Lax cookie, that is the CSRF protection.
///
/// Account enumeration is only partly closed: login answers the same for an unknown address and a
/// wrong password (but skips the password hash for an unknown address, so its timing can tell the
/// two apart), and resend confirmation and forgot password always answer 204. But register says
/// "already registered", an unconfirmed or locked account answers 403 or 423 without needing the
/// password, and emails are sent inline, so response times can differ.
/// </summary>
[ApiController]
[Route("account")]
[Produces("application/json")]
public sealed partial class AccountController(
    UserManager<User> userManager,
    SignInManager<User> signInManager,
    IEmailSender emailSender,
    IOptions<WebOptions> webOptions,
    ILogger<AccountController> logger) : ControllerBase
{
    private const string AlreadyRegistered = "This email is already registered.";
    private const string InvalidLink = "This link is invalid or has expired.";

    [HttpPost("register")]
    [EndpointName("Register")]
    [EnableRateLimiting(RateLimitPolicies.AccountEmails)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Register(RegisterRequest request, CancellationToken cancellationToken)
    {
        var user = new User { UserName = request.Email, Email = request.Email };
        IdentityResult result;
        try
        {
            result = await userManager.CreateAsync(user, request.Password);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
        })
        {
            // Two registrations for one address raced past Identity's duplicate check.
            ModelState.AddModelError("email", AlreadyRegistered);
            return ValidationProblem();
        }
        if (!result.Succeeded)
        {
            AddErrors(result, passwordKey: "password");
            return ValidationProblem();
        }

        await SendEmailConfirmation(user, cancellationToken);
        return NoContent();
    }

    [HttpPost("confirm-email")]
    [EndpointName("ConfirmEmail")]
    [EnableRateLimiting(RateLimitPolicies.AccountEmails)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ConfirmEmail(ConfirmEmailRequest request)
    {
        if (await FindUserForLink(request.UserId, request.Code) is not ({ } user, { } code))
        {
            return InvalidLinkProblem();
        }

        var result = await userManager.ConfirmEmailAsync(user, code);
        return result.Succeeded ? NoContent() : InvalidLinkProblem();
    }

    /// <summary>Sends a new confirmation email, but only for an unconfirmed account. Always 204.</summary>
    [HttpPost("resend-confirmation")]
    [EndpointName("ResendConfirmation")]
    [EnableRateLimiting(RateLimitPolicies.AccountEmails)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ResendConfirmation(EmailRequest request, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is { EmailConfirmed: false })
        {
            await SendEmailConfirmation(user, cancellationToken);
        }
        return NoContent();
    }

    /// <summary>
    /// Signs in with a persistent session cookie. 401 for a wrong email or password, 403 while the
    /// email isn't confirmed, 423 while the account is locked out after too many wrong passwords.
    /// </summary>
    [HttpPost("login")]
    [EndpointName("Login")]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status423Locked)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is null)
        {
            return InvalidLoginProblem();
        }

        // Identity checks a confirmed email and lockout before the password.
        var result = await signInManager.PasswordSignInAsync(
            user, request.Password, isPersistent: true, lockoutOnFailure: true);
        return result switch
        {
            { Succeeded: true } => NoContent(),
            { IsLockedOut: true } => Problem(
                statusCode: StatusCodes.Status423Locked,
                title: "Too many failed attempts. Try again in a few minutes."),
            { IsNotAllowed: true } => Problem(
                statusCode: StatusCodes.Status403Forbidden,
                title: "Confirm your email address before signing in."),
            _ => InvalidLoginProblem(),
        };
    }

    // A cross-site forced sign-out is accepted: it is only a nuisance.
    [HttpPost("logout")]
    [EndpointName("Logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout()
    {
        await signInManager.SignOutAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    [EndpointName("GetCurrentUser")]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CurrentUserResponse>> Me()
    {
        // The cookie can outlive the account (deleted from another session).
        var user = await userManager.GetUserAsync(User);
        return user is null
            ? Unauthorized()
            : new CurrentUserResponse(user.Email!, User.IsInRole(Roles.Admin));
    }

    /// <summary>Sends a password-reset email, but only for a confirmed account. Always 204.</summary>
    [HttpPost("forgot-password")]
    [EndpointName("ForgotPassword")]
    [EnableRateLimiting(RateLimitPolicies.AccountEmails)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ForgotPassword(EmailRequest request, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is { EmailConfirmed: true })
        {
            var token = await userManager.GeneratePasswordResetTokenAsync(user);
            await TrySend(
                ct => emailSender.SendPasswordResetAsync(user.Email!, Link("reset-password", user, token), ct),
                cancellationToken);
        }
        return NoContent();
    }

    /// <summary>
    /// Sets a new password from the emailed code. That also changes the security stamp, which
    /// ends the account's other sessions, and lifts a lockout.
    /// </summary>
    [HttpPost("reset-password")]
    [EndpointName("ResetPassword")]
    [EnableRateLimiting(RateLimitPolicies.AccountEmails)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        if (await FindUserForLink(request.UserId, request.Code) is not ({ } user, { } code))
        {
            return InvalidLinkProblem();
        }

        var result = await userManager.ResetPasswordAsync(user, code, request.NewPassword);
        if (!result.Succeeded)
        {
            AddErrors(result, passwordKey: "newPassword");
            return ValidationProblem();
        }

        await userManager.ResetAccessFailedCountAsync(user);
        await userManager.SetLockoutEndDateAsync(user, null);
        return NoContent();
    }

    /// <summary>Deletes the signed-in account after checking its password, and ends the session.</summary>
    [Authorize]
    [HttpPost("delete")]
    [EndpointName("DeleteAccount")]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Delete(DeleteAccountRequest request)
    {
        var user = await userManager.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }
        if (!(await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true)).Succeeded)
        {
            ModelState.AddModelError("password", "The password is incorrect.");
            return ValidationProblem();
        }

        var result = await userManager.DeleteAsync(user);
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                $"Deleting user {user.Id} failed: {string.Join(" ", result.Errors.Select(e => e.Description))}");
        }
        await signInManager.SignOutAsync();
        return NoContent();
    }

    private async Task SendEmailConfirmation(User user, CancellationToken cancellationToken)
    {
        var token = await userManager.GenerateEmailConfirmationTokenAsync(user);
        await TrySend(
            ct => emailSender.SendEmailConfirmationAsync(user.Email!, Link("confirm-email", user, token), ct),
            cancellationToken);
    }

    /// <summary>
    /// A failed send is logged, not returned: an error would tell an anonymous caller that the
    /// address has an account. The user can ask for the email again.
    /// </summary>
    private async Task TrySend(Func<CancellationToken, Task> send, CancellationToken cancellationToken)
    {
        try
        {
            await send(cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            LogSendFailed(logger, exception);
        }
    }

    /// <summary>
    /// A link to a web page, with the user ID (not the email address, so no personal data goes in
    /// the URL) and the token, Base64Url-encoded.
    /// </summary>
    private string Link(string page, User user, string token) =>
        QueryHelpers.AddQueryString(
            $"{webOptions.Value.BaseUrl.TrimEnd('/')}/{page}",
            new Dictionary<string, string?>
            {
                ["userId"] = user.Id.ToString(),
                ["code"] = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token)),
            });

    /// <summary>The user and decoded token of an emailed link, or null if either is invalid.</summary>
    private async Task<(User User, string Code)?> FindUserForLink(Guid userId, string encodedCode) =>
        await userManager.FindByIdAsync(userId.ToString()) is { } user && DecodeCode(encodedCode) is { } code
            ? (user, code)
            : null;

    private static string? DecodeCode(string code)
    {
        try
        {
            return Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(code));
        }
        catch (FormatException)
        {
            return null;
        }
    }

    /// <summary>Adds Identity's errors to the model state, keyed by the request's JSON property.</summary>
    private void AddErrors(IdentityResult result, string passwordKey)
    {
        foreach (var error in result.Errors)
        {
            var (key, message) = error.Code switch
            {
                nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName)
                    => ("email", AlreadyRegistered),
                nameof(IdentityErrorDescriber.InvalidEmail) or nameof(IdentityErrorDescriber.InvalidUserName)
                    => ("email", "Enter a valid email address."),
                nameof(IdentityErrorDescriber.InvalidToken) => ("code", InvalidLink),
                _ when error.Code.StartsWith("Password", StringComparison.Ordinal) => (passwordKey, error.Description),
                _ => ("", error.Description),
            };
            // The user name is the email, so a taken address is reported twice.
            if (ModelState[key]?.Errors.Any(e => e.ErrorMessage == message) != true)
            {
                ModelState.AddModelError(key, message);
            }
        }
    }

    private ActionResult InvalidLinkProblem()
    {
        ModelState.AddModelError("code", InvalidLink);
        return ValidationProblem();
    }

    private ObjectResult InvalidLoginProblem() =>
        Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Invalid email or password.");

    [LoggerMessage(Level = LogLevel.Error, Message = "Sending an account email failed")]
    private static partial void LogSendFailed(ILogger logger, Exception exception);
}
