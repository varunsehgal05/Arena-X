$signature = @"
using System.Runtime.InteropServices;
public struct POINT {
    public int X;
    public int Y;
}
public class Win32Mouse {
    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")]
    public static extern bool GetCursorPos(out POINT lpPoint);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

# Move mouse to the center of Keep Waiting button
Write-Host "Moving mouse to 1215, 495..."
[Win32Mouse]::SetCursorPos(1215, 495) | Out-Null
Start-Sleep -Milliseconds 200

# Get current pos to verify
$pos = New-Object POINT
[Win32Mouse]::GetCursorPos([ref]$pos) | Out-Null
Write-Host "Current Mouse Position: $($pos.X), $($pos.Y)"

# Click with delay
Write-Host "Clicking..."
[Win32Mouse]::mouse_event(0x02, 0, 0, 0, 0) # LEFTDOWN
Start-Sleep -Milliseconds 100
[Win32Mouse]::mouse_event(0x04, 0, 0, 0, 0) # LEFTUP
Start-Sleep -Seconds 1
