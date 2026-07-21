$signature = @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

# We already know the handles from EnumWindows output or we can find them dynamically
$procDiscord = Get-Process | Where-Object { $_.ProcessName -eq "Discord" }
$procVSCode = Get-Process | Where-Object { $_.ProcessName -eq "Code" -or $_.MainWindowTitle -like "*Antigravity*" }
$procChromeVercel = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle -like "*Vercel*" }

# Minimize Discord
foreach ($p in $procDiscord) {
    if ($p.MainWindowHandle -ne [IntPtr]::Zero) {
        Write-Host "Minimizing Discord (Handle: $($p.MainWindowHandle))"
        [Win32]::ShowWindow($p.MainWindowHandle, 6) | Out-Null # SW_MINIMIZE = 6
    }
}

# Minimize VS Code
foreach ($p in $procVSCode) {
    if ($p.MainWindowHandle -ne [IntPtr]::Zero) {
        Write-Host "Minimizing VS Code (Handle: $($p.MainWindowHandle))"
        [Win32]::ShowWindow($p.MainWindowHandle, 6) | Out-Null
    }
}

# Restore Chrome Vercel
if ($procChromeVercel) {
    $hwnd = $procChromeVercel[0].MainWindowHandle
    Write-Host "Restoring Chrome Vercel (Handle: $hwnd)"
    [Win32]::ShowWindow($hwnd, 9) | Out-Null # SW_RESTORE = 9
    Start-Sleep -Milliseconds 200
    [Win32]::ShowWindow($hwnd, 5) | Out-Null # SW_SHOW = 5
    Start-Sleep -Milliseconds 200
    [Win32]::SetForegroundWindow($hwnd) | Out-Null
}

Start-Sleep -Seconds 2

# Take screenshot
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\reveal_result.png")
Write-Host "Screenshot saved."
