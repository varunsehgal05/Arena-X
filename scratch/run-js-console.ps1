$signature = @"
[DllImport("user32.dll")]
public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Utils" -Namespace "Win32" -PassThru

# Find the Chrome process with Vercel settings page active
$proc = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle -like "*Vercel*" }
if ($proc) {
    $hwnd = $proc.MainWindowHandle
    Write-Host "Found Chrome Window: $($proc.MainWindowTitle) (Handle: $hwnd)"
    [Win32.Win32Utils]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32.Win32Utils]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 500
    
    Add-Type -AssemblyName System.Windows.Forms
    
    # Open DevTools Console
    Write-Host "Opening DevTools Console..."
    [System.Windows.Forms.SendKeys]::SendWait("^+j")
    Start-Sleep -Seconds 2
    
    # Clear console (optional)
    # Write code to console
    $jsCode = "fetch('/api/v9/projects/arena-x-frontend/env').then(r=>r.json()).then(d=>console.log('ENV_DATA:',JSON.stringify(d))).catch(e=>console.error('ENV_ERR:',e))"
    Write-Host "Pasting JS code into console..."
    
    [System.Windows.Forms.Clipboard]::SetText($jsCode)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 500
    
    # Press Enter
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Seconds 3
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
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\console_result.png")
Write-Host "Screenshot saved."
