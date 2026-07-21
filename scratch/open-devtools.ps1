Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;

# 1. Activate VS Code and send ESC to dismiss any unresponsive modal
$wshell.AppActivate("Visual Studio Code") | Out-Null
Start-Sleep -Milliseconds 500
[System.Windows.Forms.SendKeys]::SendWait("{ESC}")
Start-Sleep -Milliseconds 500

# 2. Activate Chrome
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Seconds 1

# 3. Press F12 to open DevTools
Write-Host "Opening DevTools..."
[System.Windows.Forms.SendKeys]::SendWait("{F12}")
Start-Sleep -Seconds 2
