Add-Type -AssemblyName System.Windows.Forms
Write-Host "Sending ESC to dismiss dialog..."
[System.Windows.Forms.SendKeys]::SendWait("{ESC}")
Start-Sleep -Seconds 1
Write-Host "Sending ENTER to dismiss dialog..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
