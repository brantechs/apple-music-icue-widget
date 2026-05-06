using NAudio.CoreAudioApi;

namespace music_wedget.Services;

public static class AudioService
{
    public static object GetVolume()
    {
        var volume = GetMasterVolume();

        return new
        {
            ok = true,
            volume,
            volumePercent = (int)Math.Round(volume * 100)
        };
    }

    public static object SetVolume(float value)
    {
        var normalized = Math.Clamp(value, 0f, 1f);
        var ok = SetMasterVolume(normalized);

        return new
        {
            ok,
            volume = normalized,
            volumePercent = (int)Math.Round(normalized * 100)
        };
    }

    private static float GetMasterVolume()
    {
        using var deviceEnumerator = new MMDeviceEnumerator();
        using var device = deviceEnumerator.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);

        return device.AudioEndpointVolume.MasterVolumeLevelScalar;
    }

    private static bool SetMasterVolume(float value)
    {
        var normalized = Math.Clamp(value, 0f, 1f);

        using var deviceEnumerator = new MMDeviceEnumerator();
        using var device = deviceEnumerator.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);

        device.AudioEndpointVolume.MasterVolumeLevelScalar = normalized;

        return true;
    }
}
