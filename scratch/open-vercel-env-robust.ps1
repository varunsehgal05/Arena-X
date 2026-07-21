$signature = @"
[DllImport("user32.dll")]
public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Utils" -Namespace "Win32" -PassThru

# Get all chrome processes with main window title
$chromeProcs = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle }

foreach ($p in $chromeProcs) {
    Write-Host "Found Chrome window: $($p.MainWindowTitle) (Handle: $($p.MainWindowHandle))"
    # Target the window that is NOT Claude (so it's the user's workspace/firebase browser window)
    if ($p.MainWindowTitle -notlike "*Claude*") {
        Write-Host "Activating: $($p.MainWindowTitle)"
        [Win32.Win32Utils]::ShowWindow($p.MainWindowHandle, 9) | Out-Null
        Start-Sleep -Milliseconds 100
        [Win32.Win32Utils]::SetForegroundWindow($p.MainWindowHandle) | Out-Null
        Start-Sleep -Milliseconds 500
        
        # Send Ctrl+T, wait, send URL, wait
        Add-Type -AssemblyName System.Windows.Forms
        Write-Host "Sending Ctrl+T..."
        [System.Windows.Forms.SendKeys]::SendWait("^t")
        Start-Sleep -Seconds 1
        
        Write-Host "Typing Vercel URL..."
        [System.Windows.Forms.SendKeys]::SendWait("https://vercel.com/arenaxgamingworld-1569s-projects/arena-x-frontend/settings/environment-variables{ENTER}")
        Start-Sleep -Seconds 6
        break
    }
}

# Take screenshot
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\vercel_env_opened.png")
Write-Host "Screenshot saved."
