$signature = @"
[DllImport("user32.dll")]
public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Utils" -Namespace "Win32" -PassThru

# Find the Chrome process with the Firebase console title
$proc = Get-Process | Where-Object { $_.MainWindowTitle -like "*Firebase console*" }
if ($proc) {
    $hwnd = $proc.MainWindowHandle
    Write-Host "Found Chrome Window with Handle: $hwnd, Title: $($proc.MainWindowTitle)"
    
    # 9 = SW_RESTORE (Activates and displays the window. If the window is minimized or maximized, the system restores it to its original size and position.)
    [Win32.Win32Utils]::ShowWindow($hwnd, 9) | Out-Null
    Start-Sleep -Milliseconds 200
    $success = [Win32.Win32Utils]::SetForegroundWindow($hwnd)
    Write-Host "SetForegroundWindow result: $success"
} else {
    Write-Host "Firebase console Chrome window not found."
}

Start-Sleep -Seconds 2

# Take screenshot to verify
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\test_force_activate.png")
Write-Host "Screenshot saved."
