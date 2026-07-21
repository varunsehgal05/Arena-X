Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;
Write-Host "Activating Chrome..."
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Milliseconds 500

Write-Host "Switching to Tab 5..."
[System.Windows.Forms.SendKeys]::SendWait("^5")
Start-Sleep -Seconds 2
