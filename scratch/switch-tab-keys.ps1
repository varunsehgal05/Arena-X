Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;
Write-Host "Activating Chrome window..."
$activated = $wshell.AppActivate("Google Chrome")
Write-Host "Activation result: $activated"
Start-Sleep -Milliseconds 500

# Send Ctrl+9 to switch to the last tab
[System.Windows.Forms.SendKeys]::SendWait("^(9)")
Start-Sleep -Seconds 1
