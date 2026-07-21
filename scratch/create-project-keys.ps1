Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject wscript.shell;
Write-Host "Activating Chrome..."
$wshell.AppActivate("Google Chrome") | Out-Null
Start-Sleep -Milliseconds 500

# 1. Refresh page
Write-Host "Refreshing page..."
[System.Windows.Forms.SendKeys]::SendWait("^{r}")
Start-Sleep -Seconds 5

# 2. Type project name
Write-Host "Typing project name..."
[System.Windows.Forms.SendKeys]::SendWait("arenax-chat-room")
Start-Sleep -Milliseconds 500

# 3. Press Tab to go to Organization selection
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 4. Press Tab to go to Checkbox
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 5. Press Space to check the terms checkbox
Write-Host "Checking terms checkbox..."
[System.Windows.Forms.SendKeys]::SendWait(" ")
Start-Sleep -Milliseconds 500

# 6. Press Tab to go to Join program toggle
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 7. Press Tab to go to Continue button
[System.Windows.Forms.SendKeys]::SendWait("{TAB}")
Start-Sleep -Milliseconds 200

# 8. Press Enter to submit
Write-Host "Submitting..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 4
