Add-Type -AssemblyName System.Windows.Forms
Write-Host "Setting clipboard text..."
[System.Windows.Forms.Clipboard]::SetText("hello clipboard")
Write-Host "Getting clipboard text..."
$txt = [System.Windows.Forms.Clipboard]::GetText()
Write-Host "Result: $txt"
