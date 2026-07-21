$signature = @"
[DllImport("user32.dll")]
public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Utils" -Namespace "Win32" -PassThru

$proc = Get-Process | Where-Object { $_.MainWindowTitle -like "*Google Chrome*" }
# Find the specific window we had active
$targetProc = $null
foreach ($p in $proc) {
    if ($p.MainWindowTitle -like "*GitHub*") {
        $targetProc = $p
        break
    }
}
if (-not $targetProc) {
    $targetProc = Get-Process | Where-Object { $_.MainWindowTitle -like "*Firebase console*" }
}

if ($targetProc) {
    $hwnd = $targetProc.MainWindowHandle
    [Win32.Win32Utils]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 100
    [Win32.Win32Utils]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 200
    
    Add-Type -AssemblyName System.Windows.Forms
    
    # 1. Open new tab
    Write-Host "Opening new tab..."
    [System.Windows.Forms.SendKeys]::SendWait("^t")
    Start-Sleep -Seconds 1
    
    # 2. Type Vercel URL
    Write-Host "Navigating to Vercel env settings..."
    [System.Windows.Forms.SendKeys]::SendWait("https://vercel.com/arenaxgamingworld-1569s-projects/arena-x-frontend/settings/environment-variables{ENTER}")
    Start-Sleep -Seconds 6
}

# Take screenshot
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\vercel_env_opened.png")
Write-Host "Screenshot saved."
