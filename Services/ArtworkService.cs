using Windows.Media.Control;
using Windows.Storage.Streams;

namespace music_wedget.Services;

public static class ArtworkService
{
    public static async Task<byte[]?> GetArtworkBytesAsync()
    {
        var session = await MediaSessionService.GetTargetSessionAsync();

        if (session is null)
        {
            return null;
        }

        var properties = await session.TryGetMediaPropertiesAsync();

        return await ReadThumbnailBytesAsync(properties);
    }

    public static async Task<object> GetArtworkDebugAsync()
    {
        try
        {
            var session = await MediaSessionService.GetTargetSessionAsync();

            if (session is null)
            {
                return new
                {
                    ok = false,
                    reason = "session is null"
                };
            }

            var properties = await session.TryGetMediaPropertiesAsync();

            if (properties.Thumbnail is null)
            {
                return new
                {
                    ok = false,
                    reason = "properties.Thumbnail is null",
                    title = properties.Title,
                    artist = properties.Artist,
                    album = properties.AlbumTitle
                };
            }

            using var stream = await properties.Thumbnail.OpenReadAsync();

            return new
            {
                ok = true,
                title = properties.Title,
                artist = properties.Artist,
                album = properties.AlbumTitle,
                streamSize = stream.Size,
                contentType = stream.ContentType
            };
        }
        catch (Exception ex)
        {
            return new
            {
                ok = false,
                reason = "exception",
                message = ex.Message,
                type = ex.GetType().FullName
            };
        }
    }

    public static string DetectImageContentType(byte[] bytes)
    {
        if (bytes.Length >= 4 &&
            bytes[0] == 0x89 &&
            bytes[1] == 0x50 &&
            bytes[2] == 0x4E &&
            bytes[3] == 0x47)
        {
            return "image/png";
        }

        if (bytes.Length >= 3 &&
            bytes[0] == 0xFF &&
            bytes[1] == 0xD8 &&
            bytes[2] == 0xFF)
        {
            return "image/jpeg";
        }

        if (bytes.Length >= 6 &&
            bytes[0] == 0x47 &&
            bytes[1] == 0x49 &&
            bytes[2] == 0x46)
        {
            return "image/gif";
        }

        return "image/jpeg";
    }

    private static async Task<byte[]?> ReadThumbnailBytesAsync(GlobalSystemMediaTransportControlsSessionMediaProperties properties)
    {
        if (properties.Thumbnail is null)
        {
            return null;
        }

        using var stream = await properties.Thumbnail.OpenReadAsync();

        if (stream.Size == 0 || stream.Size > int.MaxValue)
        {
            return null;
        }

        var size = (uint)stream.Size;
        var bytes = new byte[(int)stream.Size];

        using var inputStream = stream.GetInputStreamAt(0);
        using var reader = new DataReader(inputStream);

        await reader.LoadAsync(size);
        reader.ReadBytes(bytes);

        return bytes;
    }
}
