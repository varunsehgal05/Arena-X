Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Threading;

public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);

    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);

    public const int MOUSEEVENTF_LEFTDOWN = 0x02;
    public const int MOUSEEVENTF_LEFTUP = 0x04;
}
"@

function Click-At($x, $y) {
    Write-Host "Clicking at X=$x, Y=$y"
    [Win32]::SetCursorPos($x, $y) | Out-Null
    Start-Sleep -Milliseconds 150
    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0)
    Start-Sleep -Milliseconds 50
    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, 0)
    Start-Sleep -Milliseconds 250
}

# 1. Activate Chrome
$wshell = New-Object -ComObject wscript.shell;
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Milliseconds 500

# 2. Switch to last tab (Firebase Console)
[System.Windows.Forms.SendKeys]::SendWait("^(9)")
Start-Sleep -Milliseconds 500

# 3. Focus content area
Click-At 1920 700
Start-Sleep -Milliseconds 500

# 4. Click input box (X=1650, Y=345), clear it, and type "arenax-chat"
Click-At 1650 345
[System.Windows.Forms.SendKeys]::SendWait("^a")
Start-Sleep -Milliseconds 100
[System.Windows.Forms.SendKeys]::SendWait("{BACKSPACE}")
Start-Sleep -Milliseconds 100
[System.Windows.Forms.SendKeys]::SendWait("arenax-chat")
Start-Sleep -Milliseconds 500

# 5. Click the terms checkbox (X=1545, Y=465)
Click-At 1545 465
Start-Sleep -Milliseconds 500

# 6. Click Continue button (X=1780, Y=595)
Click-At 1780 595
Start-Sleep -Seconds 5

Write-Host "Done!"
