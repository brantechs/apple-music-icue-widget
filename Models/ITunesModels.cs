using System.Text.Json.Serialization;

namespace music_wedget.Models;

public record ITunesSearchResponse(
    [property: JsonPropertyName("resultCount")] int ResultCount,
    [property: JsonPropertyName("results")] List<ITunesTrack> Results
);

public record ITunesTrack(
    [property: JsonPropertyName("trackName")] string? TrackName,
    [property: JsonPropertyName("artistName")] string? ArtistName,
    [property: JsonPropertyName("collectionName")] string? CollectionName,
    [property: JsonPropertyName("artworkUrl100")] string? ArtworkUrl100,
    [property: JsonPropertyName("trackViewUrl")] string? TrackViewUrl
);
