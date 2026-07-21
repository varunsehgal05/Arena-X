Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;

$title = "arenax-chat-prod - Project settings - General - Firebase console - Google Chrome"
Write-Host "Activating window: $title"
$success = $wshell.AppActivate($title)
Write-Host "Activation result: $success"
Start-Sleep -Seconds 2

# Take screenshot
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\test_activate.png")
Write-Host "Screenshot saved."
