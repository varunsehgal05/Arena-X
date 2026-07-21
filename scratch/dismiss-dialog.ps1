Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$signature = @"
[DllImport("user32.dll")]
public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
"@
$type = Add-Type -MemberDefinition $signature -Name "Win32Mouse" -Namespace "Win32" -PassThru

# Click Keep Waiting (approx X=1200, Y=495)
[System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(1200, 495)
Start-Sleep -Milliseconds 200
[Win32.Win32Mouse]::mouse_event(0x02, 0, 0, 0, 0)
[Win32.Win32Mouse]::mouse_event(0x04, 0, 0, 0, 0)
Start-Sleep -Seconds 1

# Check chrome processes
Get-Process | Where-Object { $_.ProcessName -eq "chrome" -and $_.MainWindowTitle } | Select-Object Name, MainWindowTitle
