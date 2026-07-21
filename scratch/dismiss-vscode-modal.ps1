Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;

Write-Host "Activating VS Code..."
$wshell.AppActivate("Visual Studio Code") | Out-Null
Start-Sleep -Milliseconds 500

Write-Host "Sending ESC to dismiss modal..."
[System.Windows.Forms.SendKeys]::SendWait("{ESC}")
Start-Sleep -Milliseconds 500

Write-Host "Sending ENTER to dismiss modal..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 1
