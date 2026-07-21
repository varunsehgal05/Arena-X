$signature = @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

$x = 1610
$y = 595
Write-Host "Moving mouse to $x, $y..."
[Win32]::SetCursorPos($x, $y) | Out-Null
Start-Sleep -Milliseconds 100

# MOUSEEVENTF_LEFTDOWN = 0x02
# MOUSEEVENTF_LEFTUP = 0x04
Write-Host "Clicking..."
[Win32]::mouse_event(0x02, 0, 0, 0, 0)
Start-Sleep -Milliseconds 50
[Win32]::mouse_event(0x04, 0, 0, 0, 0)
