Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;
Write-Host "Activating Chrome..."
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Milliseconds 500

# Refresh page
Write-Host "Refreshing page..."
[System.Windows.Forms.SendKeys]::SendWait("^{r}")
Start-Sleep -Seconds 5

# Send text "arenax-chat"
Write-Host "Sending text..."
[System.Windows.Forms.SendKeys]::SendWait("arenax-chat")
Start-Sleep -Seconds 1
