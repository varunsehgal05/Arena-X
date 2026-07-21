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

# 2. Click the center of the card content area to navigate
Click-At 1726 525
Start-Sleep -Seconds 4

# 3. Type project name
Write-Host "Typing project name..."
[System.Windows.Forms.SendKeys]::SendWait("arenax-chat-room")
Start-Sleep -Milliseconds 500

# 4. Press Tab to go to Organization selection
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 5. Press Tab to go to Checkbox
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 6. Press Space to check the terms checkbox
Write-Host "Checking terms checkbox..."
[System.Windows.Forms.SendKeys]::SendWait(" ")
Start-Sleep -Milliseconds 500

# 7. Press Tab to go to Join program toggle
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 8. Press Tab to go to Continue button
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 9. Press Enter to submit
Write-Host "Submitting..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 5
