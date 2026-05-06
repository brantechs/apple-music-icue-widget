using System.Diagnostics;

namespace music_wedget.Services;

public static class UrlOpenService
{
    public static object OpenAppleMusicUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return new
            {
                ok = false,
                message = "url is empty"
            };
        }

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri))
        {
            return new
            {
                ok = false,
                message = "invalid url"
            };
        }

        if (uri.Scheme != Uri.UriSchemeHttps ||
            !uri.Host.EndsWith("music.apple.com", StringComparison.OrdinalIgnoreCase))
        {
            return new
            {
                ok = false,
                message = "only music.apple.com is allowed"
            };
        }

        Process.Start(new ProcessStartInfo
        {
            FileName = uri.ToString(),
            UseShellExecute = true
        });

        return new
        {
            ok = true,
            url = uri.ToString()
        };
    }
}
