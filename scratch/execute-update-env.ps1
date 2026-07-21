$signature = @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

$hwnd = [IntPtr]1638530
Write-Host "Activating Chrome window 1638530..."
[Win32]::ShowWindow($hwnd, 9) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::ShowWindow($hwnd, 5) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::SetForegroundWindow($hwnd) | Out-Null
Start-Sleep -Milliseconds 500

Add-Type -AssemblyName System.Windows.Forms

# Open DevTools Console (using Ctrl+Shift+J to ensure focus is in console)
Write-Host "Opening/Focusing DevTools Console..."
[System.Windows.Forms.SendKeys]::SendWait("^+j")
Start-Sleep -Seconds 2

# Type `"allow pasting"` (with quotes) and press Enter
Write-Host "Sending '\"allow pasting\"'..."
[System.Windows.Forms.SendKeys]::SendWait('"allow pasting"{ENTER}')
Start-Sleep -Seconds 1.5

# Prepare update script
$jsCode = @"
(async () => {
  const targets = {
    NEXT_PUBLIC_FIREBASE_API_KEY: 'AIzaSyDkSWTPU3wNacLAf7_VcJ63ITC7-Y9FxQY',
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'arenax-chat-prod-e120b.firebaseapp.com',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'arenax-chat-prod-e120b',
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: 'arenax-chat-prod-e120b.firebasestorage.app',
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '862864570459',
    NEXT_PUBLIC_FIREBASE_APP_ID: '1:862864570459:web:19dfa55510e270a53b677e',
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: ''
  };
  try {
    const resList = await fetch('/api/v9/projects/arena-x-frontend/env');
    if (!resList.ok) {
      console.error('Failed to fetch env list', resList.status);
      return;
    }
    const data = await resList.json();
    console.log('Existing env list:', data);
    const existingMap = {};
    if (data && data.envs) {
      data.envs.forEach(env => {
        existingMap[env.key] = env;
      });
    }
    
    for (const [key, value] of Object.entries(targets)) {
      const existing = existingMap[key];
      if (existing) {
        console.log('Updating ' + key + '...');
        const res = await fetch('/api/v9/projects/arena-x-frontend/env/' + existing.id, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value, target: ['production', 'preview', 'development'] })
        });
        console.log('Updated ' + key + ':', res.status);
      } else {
        console.log('Creating ' + key + '...');
        const res = await fetch('/api/v9/projects/arena-x-frontend/env', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key,
            value,
            type: 'plain',
            target: ['production', 'preview', 'development']
          })
        });
        console.log('Created ' + key + ':', res.status);
      }
    }
    console.log('ALL DONE! RELOADING PAGE...');
    setTimeout(() => location.reload(), 1000);
  } catch(e) {
    console.error('Error:', e);
  }
})();
"@

Write-Host "Pasting and executing update script..."
[System.Windows.Forms.Clipboard]::SetText($jsCode)
[System.Windows.Forms.SendKeys]::SendWait("^v")
Start-Sleep -Milliseconds 500
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 5
