$signature = @"
[DllImport("user32.dll")]
public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
[DllImport("user32.dll")]
public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Utils" -Namespace "Win32" -PassThru

# Find Vercel Chrome window
$proc = Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle -like "*Vercel*" }
if ($proc) {
    $hwnd = $proc.MainWindowHandle
    Write-Host "Found Chrome Handle: $hwnd"
    
    # 9 = SW_RESTORE, 5 = SW_SHOW
    [Win32.Win32Utils]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 200
    [Win32.Win32Utils]::ShowWindow($hwnd, 5) | Out-Null
    Start-Sleep -Milliseconds 200
    
    # Set window position: X=0, Y=0, Width=1920, Height=1080 (maximize/fill screen)
    # HWND_TOP = 0
    # SWP_SHOWWINDOW = 0x0040
    [Win32.Win32Utils]::SetWindowPos($hwnd, [IntPtr]::Zero, 0, 0, 1920, 1080, 0x0040) | Out-Null
    Start-Sleep -Milliseconds 200
    
    [Win32.Win32Utils]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 500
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
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\test_force_show.png")
Write-Host "Screenshot saved."
