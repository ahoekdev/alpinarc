using System.ComponentModel.DataAnnotations;

namespace Alpinarc.Api.Setup;

/// <summary>The <c>Web</c> section: where the web app is, for the links in emails. Validated at startup.</summary>
public sealed class WebOptions
{
    public const string SectionName = "Web";

    /// <summary>The web app's public address, such as <c>https://alpinarc.up.railway.app</c>.</summary>
    [Required]
    [Url]
    public string BaseUrl { get; init; } = "";
}
