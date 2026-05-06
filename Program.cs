using music_wedget.Models;
using music_wedget.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/nowplaying", async () =>
{
    return Results.Json(await MediaSessionService.GetNowPlayingAsync());
});

app.MapGet("/api/artwork", async () =>
{
    var bytes = await ArtworkService.GetArtworkBytesAsync();

    if (bytes is null)
    {
        return Results.NotFound();
    }

    return Results.File(bytes, ArtworkService.DetectImageContentType(bytes));
});

app.MapGet("/api/artwork-debug", async () =>
{
    return Results.Json(await ArtworkService.GetArtworkDebugAsync());
});

app.MapGet("/api/sessions", async () =>
{
    return Results.Json(await MediaSessionService.GetSessionsAsync());
});

app.MapPost("/api/playpause", async () =>
{
    return Results.Json(await MediaSessionService.TogglePlayPauseAsync());
});

app.MapPost("/api/next", async () =>
{
    return Results.Json(await MediaSessionService.NextAsync());
});

app.MapPost("/api/previous", async () =>
{
    return Results.Json(await MediaSessionService.PreviousAsync());
});

app.MapPost("/api/seek", async (SeekRequest request) =>
{
    return Results.Json(await MediaSessionService.SeekAsync(request.PositionSeconds));
});

app.MapPost("/api/shuffle", async () =>
{
    return Results.Json(await MediaSessionService.ToggleShuffleAsync());
});

app.MapPost("/api/repeat", async () =>
{
    return Results.Json(await MediaSessionService.ToggleRepeatAsync());
});

app.MapGet("/api/volume", () =>
{
    return Results.Json(AudioService.GetVolume());
});

app.MapPost("/api/volume", (VolumeRequest request) =>
{
    return Results.Json(AudioService.SetVolume(request.Volume));
});

app.MapPost("/api/open-url", (OpenUrlRequest request) =>
{
    return Results.Json(UrlOpenService.OpenAppleMusicUrl(request.Url));
});

app.MapGet("/api/artist-songs", async (string? name) =>
{
    var artistName = string.IsNullOrWhiteSpace(name) ? "" : name.Trim();
    var songs = await ITunesSearchService.SearchArtistSongsAsync(artistName);

    return Results.Json(new
    {
        ok = true,
        artist = artistName,
        songs = songs.Select(song => new
        {
            title = song.TrackName ?? "Unknown Title",
            artist = song.ArtistName ?? "",
            album = song.CollectionName ?? "",
            artwork = ITunesSearchService.LargeArtworkUrl(song.ArtworkUrl100),
            url = song.TrackViewUrl ?? ""
        })
    });
});

app.MapGet("/artist", async context =>
{
    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.SendFileAsync(Path.Combine(app.Environment.WebRootPath, "index.html"));
});

app.MapFallback(async context =>
{
    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.SendFileAsync(Path.Combine(app.Environment.WebRootPath, "index.html"));
});

app.Run();

