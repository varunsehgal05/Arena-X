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

$procChromeVercel = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle -like "*Vercel*" }
if ($procChromeVercel) {
    $hwnd = $procChromeVercel[0].MainWindowHandle
    Write-Host "Activating Chrome (Handle: $hwnd)"
    [Win32]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32]::ShowWindow($hwnd, 5) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 500
    
    Add-Type -AssemblyName System.Windows.Forms
    
    # Type "allow pasting" and press Enter
    Write-Host "Typing 'allow pasting'..."
    [System.Windows.Forms.SendKeys]::SendWait("allow pasting{ENTER}")
    Start-Sleep -Seconds 1
    
    # Copy JS code to clipboard and paste it
    $jsCode = "fetch('/api/v9/projects/arena-x-frontend/env').then(r=>r.json()).then(d=>console.log('ENV_DATA:',JSON.stringify(d))).catch(e=>console.error('ENV_ERR:',e))"
    Write-Host "Pasting JS code..."
    [System.Windows.Forms.Clipboard]::SetText($jsCode)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 500
    
    # Press Enter
    Write-Host "Executing JS..."
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Seconds 3
} else {
    Write-Host "Chrome window not found."
}

# Take screenshot
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\console_input_result.png")
Write-Host "Screenshot saved."
