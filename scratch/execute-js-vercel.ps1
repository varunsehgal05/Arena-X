$signature = @"
using System;
using System.Runtime.InteropServices;
public struct POINT {
    public int X;
    public int Y;
}
public class Win32 {
    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

$proc = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle -like "*Vercel*" }
if ($proc) {
    $hwnd = $proc.MainWindowHandle
    Write-Host "Found Vercel Chrome Window: $($proc.MainWindowTitle) (Handle: $hwnd)"
    
    # Restore and show
    [Win32]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32]::ShowWindow($hwnd, 5) | Out-Null
    Start-Sleep -Milliseconds 100
    
    # Position Chrome to cover the whole screen (0, 0, 1920, 1080)
    # HWND_TOP = 0, SWP_SHOWWINDOW = 0x0040
    [Win32]::SetWindowPos($hwnd, [IntPtr]::Zero, 0, 0, 1920, 1080, 0x0040) | Out-Null
    Start-Sleep -Milliseconds 200
    
    # Set foreground
    [Win32]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 500
    
    # Move mouse to (200, 200) and click to focus Chrome
    Write-Host "Focusing Chrome..."
    [Win32]::SetCursorPos(200, 200) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32]::mouse_event(0x02, 0, 0, 0, 0) # LEFTDOWN
    Start-Sleep -Milliseconds 500
    [Win32]::mouse_event(0x04, 0, 0, 0, 0) # LEFTUP
    Start-Sleep -Seconds 1
    
    # Press F12 to open DevTools
    Write-Host "Opening DevTools..."
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.SendKeys]::SendWait("{F12}")
    Start-Sleep -Seconds 3
    
    # Paste JS code
    $jsCode = "fetch('/api/v9/projects/arena-x-frontend/env').then(r=>r.json()).then(d=>console.log('ENV_DATA:',JSON.stringify(d))).catch(e=>console.error('ENV_ERR:',e))"
    Write-Host "Pasting JS..."
    [System.Windows.Forms.Clipboard]::SetText($jsCode)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 500
    
    # Press Enter
    Write-Host "Executing..."
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Seconds 4
} else {
    Write-Host "Vercel Chrome window not found."
}

# Take screenshot
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\js_result.png")
Write-Host "Screenshot saved."
