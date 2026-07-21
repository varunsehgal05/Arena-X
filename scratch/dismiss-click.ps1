$signature = @"
[DllImport("user32.dll")]
public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
[DllImport("user32.dll")]
public static extern bool SetCursorPos(int X, int Y);
[DllImport("user32.dll")]
public static extern bool GetCursorPos(out System.Drawing.Point lpPoint);
"@
Add-Type -MemberDefinition $signature -Name "Win32Mouse" -Namespace "Win32" -PassThru
Add-Type -AssemblyName System.Drawing

# Move mouse to the center of Keep Waiting button
Write-Host "Moving mouse to 1215, 495..."
[Win32.Win32Mouse]::SetCursorPos(1215, 495) | Out-Null
Start-Sleep -Milliseconds 200

# Get current pos to verify
$pos = New-Object System.Drawing.Point
[Win32.Win32Mouse]::GetCursorPos([ref]$pos) | Out-Null
Write-Host "Current Mouse Position: $($pos.X), $($pos.Y)"

# Click with delay
Write-Host "Clicking..."
[Win32.Win32Mouse]::mouse_event(0x02, 0, 0, 0, 0) # LEFTDOWN
Start-Sleep -Milliseconds 100
[Win32.Win32Mouse]::mouse_event(0x04, 0, 0, 0, 0) # LEFTUP
Start-Sleep -Seconds 1
