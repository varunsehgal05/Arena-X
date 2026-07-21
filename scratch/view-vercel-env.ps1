Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;

# 1. Activate Chrome
Write-Host "Activating Google Chrome..."
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Seconds 1

# 2. Open new tab
Write-Host "Opening new tab..."
[System.Windows.Forms.SendKeys]::SendWait("^t")
Start-Sleep -Milliseconds 500

# 3. Focus address bar and type URL
Write-Host "Navigating to Vercel..."
[System.Windows.Forms.SendKeys]::SendWait("^l")
Start-Sleep -Milliseconds 300
[System.Windows.Forms.SendKeys]::SendWait("https://vercel.com/arenaxgamingworld-1569s-projects/arena-x-frontend/settings/environment-variables{ENTER}")
Start-Sleep -Seconds 6

# Take screenshot
Write-Host "Taking screenshot..."
# We can use Windows built-in tools or just wait. Since the agent framework captures screenshots or we can take one.
# Let's save a screenshot. Wait, does powershell have a way to save screenshot? Yes, using drawing graphics.
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$bounds = $screen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("C:\Users\Varun\.gemini\antigravity\brain\1cf5c6a1-2743-4795-8a4b-f307052568f8\vercel_env_page.png")
Write-Host "Screenshot saved."
