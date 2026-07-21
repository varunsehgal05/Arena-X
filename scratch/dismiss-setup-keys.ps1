Add-Type -AssemblyName System.Windows.Forms
$wshell = New-Object -ComObject WScript.Shell
Write-Host "Activating Antigravity Setup window..."
$activated = $wshell.AppActivate("Antigravity Setup")
Write-Host "Activated: $activated"
Start-Sleep -Milliseconds 200
if ($activated) {
    Write-Host "Sending Enter..."
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
}
