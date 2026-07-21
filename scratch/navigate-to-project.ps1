Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;

Write-Host "Activating Chrome..."
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Seconds 1

Write-Host "Focusing address bar with Ctrl+L..."
[System.Windows.Forms.SendKeys]::SendWait("^l")
Start-Sleep -Milliseconds 500

Write-Host "Typing URL..."
[System.Windows.Forms.SendKeys]::SendWait("https://vercel.com/arenaxgamingworld-1569s-projects/arena-x-frontend{ENTER}")
Start-Sleep -Seconds 4
