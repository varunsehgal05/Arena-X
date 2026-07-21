Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;

Write-Host "Activating Chrome..."
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Seconds 1

Write-Host "Sending ENTER key..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 3
