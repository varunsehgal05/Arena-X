Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$signature = @"
[DllImport("user32.dll")]
public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
[DllImport("user32.dll")]
public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Utils" -Namespace "Win32" -PassThru

# Find Vercel Chrome window
$proc = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle -like "*Vercel*" }
if ($proc) {
    $hwnd = $proc.MainWindowHandle
    Write-Host "Found Chrome Handle: $hwnd"
    
    # Bring to front
    [Win32.Win32Utils]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32.Win32Utils]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 500
    
    # Move mouse and click inside Chrome window to focus it
    Write-Host "Moving mouse and clicking..."
    [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(200, 200)
    Start-Sleep -Milliseconds 200
    [Win32.Win32Utils]::mouse_event(0x02, 0, 0, 0, 0) # LEFTDOWN
    [Win32.Win32Utils]::mouse_event(0x04, 0, 0, 0, 0) # LEFTUP
    Start-Sleep -Milliseconds 500
    
    # Send F12 to open DevTools
    Write-Host "Sending F12..."
    [System.Windows.Forms.SendKeys]::SendWait("{F12}")
    Start-Sleep -Seconds 3
    
    # Send JS code
    $jsCode = "fetch('/api/v9/projects/arena-x-frontend/env').then(r=>r.json()).then(d=>console.log('ENV_DATA:',JSON.stringify(d))).catch(e=>console.error('ENV_ERR:',e))"
    Write-Host "Pasting JS..."
    [System.Windows.Forms.Clipboard]::SetText($jsCode)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 500
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Seconds 4
} else {
    Write-Host "Vercel Chrome window not found."
}

# Take screenshot
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\click_result.png")
Write-Host "Screenshot saved."
