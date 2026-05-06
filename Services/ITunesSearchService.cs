using System.Text.Json;
using music_wedget.Models;

namespace music_wedget.Services;

public static class ITunesSearchService
{
    private static readonly HttpClient Http = new();

    public static async Task<List<ITunesTrack>> SearchArtistSongsAsync(string artist)
    {
        if (string.IsNullOrWhiteSpace(artist))
        {
            return [];
        }

        var term = Uri.EscapeDataString(artist);
        var url = $"https://itunes.apple.com/search?country=JP&media=music&entity=song&limit=25&term={term}";

        using var response = await Http.GetAsync(url);

        if (!response.IsSuccessStatusCode)
        {
            return [];
        }

        using var stream = await response.Content.ReadAsStreamAsync();

        var data = await JsonSerializer.DeserializeAsync<ITunesSearchResponse>(stream);

        return data?.Results
            .Where(x => string.Equals(x.ArtistName, artist, StringComparison.OrdinalIgnoreCase))
            .ToList()
            ?? [];
    }

    public static string LargeArtworkUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return "";
        }

        return url
            .Replace("100x100bb.jpg", "300x300bb.jpg")
            .Replace("100x100bb.png", "300x300bb.png");
    }
}
