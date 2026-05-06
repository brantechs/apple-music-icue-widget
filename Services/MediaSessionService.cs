using Windows.Media;
using Windows.Media.Control;

namespace music_wedget.Services;

public static class MediaSessionService
{
    public static async Task<GlobalSystemMediaTransportControlsSession?> GetTargetSessionAsync()
    {
        var manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();

        return manager.GetSessions()
            .FirstOrDefault(session =>
                session.SourceAppUserModelId.Contains("AppleInc.AppleMusicWin", StringComparison.OrdinalIgnoreCase));
    }

    public static async Task<object> GetNowPlayingAsync()
    {
        try
        {
            var session = await GetTargetSessionAsync();

            if (session is null)
            {
                return new
                {
                    hasSession = false
                };
            }

            var properties = await session.TryGetMediaPropertiesAsync();
            var playbackInfo = session.GetPlaybackInfo();
            var controls = playbackInfo.Controls;
            var timeline = session.GetTimelineProperties();

            var positionSeconds = timeline.Position.TotalSeconds;
            var endSeconds = timeline.EndTime.TotalSeconds;

            var progressPercent = endSeconds > 0
                ? Math.Clamp(positionSeconds / endSeconds * 100, 0, 100)
                : 0;

            return new
            {
                hasSession = true,
                source = session.SourceAppUserModelId,
                title = properties.Title,
                artist = NormalizeArtist(properties.Artist),
                rawArtist = properties.Artist,
                album = properties.AlbumTitle,
                hasArtwork = properties.Thumbnail is not null,

                playbackStatus = playbackInfo.PlaybackStatus.ToString(),
                isShuffleActive = playbackInfo.IsShuffleActive == true,
                autoRepeatMode = playbackInfo.AutoRepeatMode.ToString(),

                canShuffle = controls.IsShuffleEnabled == true,
                canRepeat = controls.IsRepeatEnabled == true,
                canPrevious = controls.IsPreviousEnabled == true,
                canNext = controls.IsNextEnabled == true,
                canPlayPause = controls.IsPlayPauseToggleEnabled == true,
                canSeek = controls.IsPlaybackPositionEnabled == true,

                positionSeconds,
                endSeconds,
                positionText = FormatDuration(positionSeconds),
                endText = FormatDuration(endSeconds),
                progressPercent
            };
        }
        catch (Exception ex)
        {
            return new
            {
                hasSession = false,
                error = true,
                message = ex.Message
            };
        }
    }

    public static async Task<object> GetSessionsAsync()
    {
        var manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();

        return manager.GetSessions().Select(session => new
        {
            source = session.SourceAppUserModelId,
            playbackStatus = session.GetPlaybackInfo().PlaybackStatus.ToString()
        }).ToList();
    }

    public static async Task<object> TogglePlayPauseAsync()
    {
        var session = await GetTargetSessionAsync();

        if (session is null)
        {
            return new { ok = false, reason = "session is null" };
        }

        var result = await session.TryTogglePlayPauseAsync();

        return new { ok = result };
    }

    public static async Task<object> NextAsync()
    {
        var session = await GetTargetSessionAsync();

        if (session is null)
        {
            return new { ok = false, reason = "session is null" };
        }

        var result = await session.TrySkipNextAsync();

        return new { ok = result };
    }

    public static async Task<object> PreviousAsync()
    {
        var session = await GetTargetSessionAsync();

        if (session is null)
        {
            return new { ok = false, reason = "session is null" };
        }

        var result = await session.TrySkipPreviousAsync();

        return new { ok = result };
    }

public static async Task<object> SeekAsync(double positionSeconds)
{
    var session = await GetTargetSessionAsync();

    if (session is null)
    {
        return new { ok = false, reason = "session is null" };
    }

    var info = session.GetPlaybackInfo();

    if (info.Controls.IsPlaybackPositionEnabled != true)
    {
        return new
        {
            ok = false,
            reason = "seek not supported by GSMTC"
        };
    }

    var timeline = session.GetTimelineProperties();

    var startSeconds = timeline.StartTime.TotalSeconds;
    var endSeconds = timeline.EndTime.TotalSeconds;

    var clampedSeconds = endSeconds > startSeconds
        ? Math.Clamp(positionSeconds, startSeconds, endSeconds)
        : Math.Max(0, positionSeconds);

    var ticks = TimeSpan.FromSeconds(clampedSeconds).Ticks;

    var result = await session.TryChangePlaybackPositionAsync(ticks);

    return new
    {
        ok = result,
        positionSeconds = clampedSeconds
    };
}

    public static async Task<object> ToggleShuffleAsync()
    {
        var session = await GetTargetSessionAsync();

        if (session is null)
        {
            return new { ok = false, reason = "session is null" };
        }

        var info = session.GetPlaybackInfo();

        if (info.Controls.IsShuffleEnabled != true)
        {
            return new
            {
                ok = false,
                reason = "shuffle not supported by GSMTC"
            };
        }

        var currentShuffle = info.IsShuffleActive == true;
        var nextShuffle = !currentShuffle;

        var result = await session.TryChangeShuffleActiveAsync(nextShuffle);

        return new
        {
            ok = result,
            isShuffleActive = nextShuffle
        };
    }

    public static async Task<object> ToggleRepeatAsync()
    {
        var session = await GetTargetSessionAsync();

        if (session is null)
        {
            return new { ok = false, reason = "session is null" };
        }

        var info = session.GetPlaybackInfo();

        if (info.Controls.IsRepeatEnabled != true)
        {
            return new
            {
                ok = false,
                reason = "repeat not supported by GSMTC"
            };
        }

        var nextMode = info.AutoRepeatMode switch
        {
            MediaPlaybackAutoRepeatMode.None => MediaPlaybackAutoRepeatMode.List,
            MediaPlaybackAutoRepeatMode.List => MediaPlaybackAutoRepeatMode.Track,
            _ => MediaPlaybackAutoRepeatMode.None
        };

        var result = await session.TryChangeAutoRepeatModeAsync(nextMode);

        return new
        {
            ok = result,
            autoRepeatMode = nextMode.ToString()
        };
    }

    public static string NormalizeArtist(string? rawArtist)
    {
        if (string.IsNullOrWhiteSpace(rawArtist))
        {
            return "";
        }

        var artist = rawArtist.Trim();

        if (artist.Contains(" — "))
        {
            artist = artist.Split(" — ", 2)[0].Trim();
        }

        return artist;
    }

    public static string FormatDuration(double seconds)
    {
        if (seconds <= 0 || double.IsNaN(seconds))
        {
            return "0:00";
        }

        var time = TimeSpan.FromSeconds(seconds);
        return $"{(int)time.TotalMinutes}:{time.Seconds:00}";
    }
}
