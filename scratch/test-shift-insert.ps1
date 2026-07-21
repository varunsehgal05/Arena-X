$signature = @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

$hwnd = [IntPtr]1638530
Write-Host "Activating Chrome window..."
[Win32]::ShowWindow($hwnd, 9) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::ShowWindow($hwnd, 5) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::SetForegroundWindow($hwnd) | Out-Null
Start-Sleep -Milliseconds 500

Add-Type -AssemblyName System.Windows.Forms

# Click console prompt
Write-Host "Clicking console prompt..."
[Win32]::SetCursorPos(250, 355) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::mouse_event(0x02, 0, 0, 0, 0)
Start-Sleep -Milliseconds 50
[Win32]::mouse_event(0x04, 0, 0, 0, 0)
Start-Sleep -Milliseconds 500

# Set clipboard to a simple test command: console.log("HELLO FROM CLIPBOARD");
[System.Windows.Forms.Clipboard]::SetText('console.log("HELLO FROM CLIPBOARD");')
Start-Sleep -Milliseconds 200

# Clear input
Write-Host "Clearing input..."
[System.Windows.Forms.SendKeys]::SendWait("^a")
Start-Sleep -Milliseconds 100
[System.Windows.Forms.SendKeys]::SendWait("{DELETE}")
Start-Sleep -Milliseconds 100

# Paste using Shift+Insert
Write-Host "Pasting via Shift+Insert..."
[System.Windows.Forms.SendKeys]::SendWait("+{INSERT}")
Start-Sleep -Milliseconds 500

# Press Enter
Write-Host "Pressing Enter..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 3
