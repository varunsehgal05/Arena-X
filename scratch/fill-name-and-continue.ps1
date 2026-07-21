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
    Start-Sleep -Milliseconds 250
    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0)
    Start-Sleep -Milliseconds 100
    [Win32]::mouse_event([Win32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, 0)
    Start-Sleep -Milliseconds 250
}

# 1. Activate Chrome
$wshell = New-Object -ComObject wscript.shell;
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Seconds 1

# 2. Force focus on Chrome window
Click-At 2000 100
Start-Sleep -Milliseconds 500

# 3. Click the project name input
Click-At 1650 345
Start-Sleep -Milliseconds 500

# 4. Clear it and type name
Write-Host "Typing project name..."
[System.Windows.Forms.SendKeys]::SendWait("^a")
Start-Sleep -Milliseconds 100
[System.Windows.Forms.SendKeys]::SendWait("{BACKSPACE}")
Start-Sleep -Milliseconds 100
[System.Windows.Forms.SendKeys]::SendWait("arenax-chat-room")
Start-Sleep -Milliseconds 500

# 5. Click the terms checkbox
Click-At 1560 465
Start-Sleep -Milliseconds 500

# 6. Click the Continue button
Click-At 1780 595
Start-Sleep -Seconds 4
