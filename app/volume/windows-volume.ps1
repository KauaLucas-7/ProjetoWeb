# DriftBoost: helper de volume do Windows.
# Lê um comando por linha no stdin e responde uma linha JSON no stdout.
#   get            -> {"ok":true,"level":0.42,"muted":false}
#   set <0..1>     -> {"ok":true}
#   mute <0|1>     -> {"ok":true}
# Nada que chega pelo stdin é executado: só esses três comandos existem.
$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int RegisterControlChangeNotify(IntPtr pNotify);
  int UnregisterControlChangeNotify(IntPtr pNotify);
  int GetChannelCount(out int pnChannelCount);
  int SetMasterVolumeLevel(float fLevelDB, ref Guid pguidEventContext);
  int SetMasterVolumeLevelScalar(float fLevel, ref Guid pguidEventContext);
  int GetMasterVolumeLevel(out float pfLevelDB);
  int GetMasterVolumeLevelScalar(out float pfLevel);
  int SetChannelVolumeLevel(uint nChannel, float fLevelDB, ref Guid pguidEventContext);
  int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, ref Guid pguidEventContext);
  int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
  int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, ref Guid pguidEventContext);
  int GetMute(out bool pbMute);
}

[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  int Activate(ref Guid id, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
}

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  int NotImpl1();
  int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppDevice);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumeratorComObject { }

public static class DriftBoostAudio {
  static IAudioEndpointVolume Endpoint() {
    var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
    IMMDevice device;
    Marshal.ThrowExceptionForHR(enumerator.GetDefaultAudioEndpoint(0 /* eRender */, 1 /* eMultimedia */, out device));
    Guid iid = typeof(IAudioEndpointVolume).GUID;
    object o;
    Marshal.ThrowExceptionForHR(device.Activate(ref iid, 23 /* CLSCTX_ALL */, IntPtr.Zero, out o));
    return (IAudioEndpointVolume)o;
  }
  public static float GetLevel() { float v; Marshal.ThrowExceptionForHR(Endpoint().GetMasterVolumeLevelScalar(out v)); return v; }
  public static bool GetMuted() { bool m; Marshal.ThrowExceptionForHR(Endpoint().GetMute(out m)); return m; }
  public static void SetLevel(float v) {
    if (v < 0f) v = 0f; if (v > 1f) v = 1f;
    Guid g = Guid.Empty;
    Marshal.ThrowExceptionForHR(Endpoint().SetMasterVolumeLevelScalar(v, ref g));
  }
  public static void SetMuted(bool m) { Guid g = Guid.Empty; Marshal.ThrowExceptionForHR(Endpoint().SetMute(m, ref g)); }
}
'@

function Write-Reply([string]$json) { [Console]::Out.WriteLine($json); [Console]::Out.Flush() }
function Clean([string]$s) { ($s -replace '[\\"]', "'") -replace '[\r\n]+', ' ' }

$inv = [Globalization.CultureInfo]::InvariantCulture
Write-Reply '{"ok":true,"ready":true}'

while ($null -ne ($line = [Console]::In.ReadLine())) {
  $parts = $line.Trim() -split '\s+'
  try {
    switch ($parts[0]) {
      'get' {
        $lvl = [DriftBoostAudio]::GetLevel().ToString('0.0000', $inv)
        $m = if ([DriftBoostAudio]::GetMuted()) { 'true' } else { 'false' }
        Write-Reply ('{"ok":true,"level":' + $lvl + ',"muted":' + $m + '}')
      }
      'set' {
        $v = 0.0
        if ($parts.Count -ne 2 -or -not [double]::TryParse($parts[1], [Globalization.NumberStyles]::Float, $inv, [ref]$v) -or [double]::IsNaN($v) -or $v -lt 0 -or $v -gt 1) {
          Write-Reply '{"ok":false,"error":"level must be 0..1"}'
        } else {
          [DriftBoostAudio]::SetLevel([float]$v)
          Write-Reply '{"ok":true}'
        }
      }
      'mute' {
        if ($parts.Count -ne 2 -or ($parts[1] -ne '0' -and $parts[1] -ne '1')) {
          Write-Reply '{"ok":false,"error":"mute takes 0 or 1"}'
        } else {
          [DriftBoostAudio]::SetMuted($parts[1] -eq '1')
          Write-Reply '{"ok":true}'
        }
      }
      default { Write-Reply '{"ok":false,"error":"unknown command"}' }
    }
  } catch {
    Write-Reply ('{"ok":false,"error":"' + (Clean $_.Exception.Message) + '"}')
  }
}
