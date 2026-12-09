using System.Diagnostics;
using Alpinarc.Api.Email;
using Microsoft.Extensions.Options;

namespace Alpinarc.Api.Setup;

public static class EmailExtensions
{
    extension(IServiceCollection services)
    {
        /// <summary>Registers <see cref="IEmailSender"/> for the provider in <c>Email:Provider</c>.</summary>
        public IServiceCollection AddEmail()
        {
            services.AddOptions<EmailOptions>()
                .BindConfiguration(EmailOptions.SectionName)
                .ValidateOnStartUnlessGeneratingOpenApi();

            services.AddTransient<SmtpEmailSender>();
            services.AddHttpClient<ResendEmailSender>(client =>
            {
                client.BaseAddress = ResendEmailSender.BaseAddress;
                client.Timeout = TimeSpan.FromSeconds(10);
                client.DefaultRequestHeaders.UserAgent.ParseAdd("alpinarc-api/1.0");
            });
            services.AddTransient<IEmailSender>(provider =>
                provider.GetRequiredService<IOptions<EmailOptions>>().Value.Provider switch
                {
                    EmailProvider.Smtp => provider.GetRequiredService<SmtpEmailSender>(),
                    EmailProvider.Resend => provider.GetRequiredService<ResendEmailSender>(),
                    _ => throw new UnreachableException(),
                });
            return services;
        }
    }
}
