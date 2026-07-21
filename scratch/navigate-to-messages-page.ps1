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

# 1. Activate VS Code and send ESC to dismiss any unresponsive modal
$wshell = New-Object -ComObject wscript.shell;
$wshell.AppActivate("Visual Studio Code") | Out-Null
Start-Sleep -Milliseconds 500
[System.Windows.Forms.SendKeys]::SendWait("{ESC}")
Start-Sleep -Milliseconds 500

# 2. Activate Chrome
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Seconds 1

# 3. Focus Chrome by clicking empty space
Click-At 2000 100
Start-Sleep -Milliseconds 500

# 4. Focus address bar with Ctrl+L
[System.Windows.Forms.SendKeys]::SendWait("^l")
Start-Sleep -Milliseconds 500

# 5. Type URL and hit Enter
Write-Host "Typing messages URL..."
[System.Windows.Forms.SendKeys]::SendWait("https://arena-x-frontend.vercel.app/messages{ENTER}")
Start-Sleep -Seconds 5
