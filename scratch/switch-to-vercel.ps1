$signature = @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

# We know Chrome's handle is 1638530
$hwnd = [IntPtr]1638530
Write-Host "Activating Chrome window 1638530..."
[Win32]::ShowWindow($hwnd, 9) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::ShowWindow($hwnd, 5) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::SetForegroundWindow($hwnd) | Out-Null
Start-Sleep -Milliseconds 500

Add-Type -AssemblyName System.Windows.Forms

# Send Ctrl+Shift+A to Search Tabs
Write-Host "Sending Ctrl+Shift+A..."
[System.Windows.Forms.SendKeys]::SendWait("^+a")
Start-Sleep -Seconds 1

# Type "vercel" and hit Enter
Write-Host "Typing 'vercel' and hitting Enter..."
[System.Windows.Forms.SendKeys]::SendWait("vercel{ENTER}")
Start-Sleep -Seconds 2

# Take screenshot
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\switch_result.png")
Write-Host "Screenshot saved."
