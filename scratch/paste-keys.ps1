$signature = @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, int dwExtraInfo);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

$hwnd = [IntPtr]1638530
Write-Host "Activating Chrome window..."
[Win32]::ShowWindow($hwnd, 9) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::ShowWindow($hwnd, 5) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::SetForegroundWindow($hwnd) | Out-Null
Start-Sleep -Milliseconds 500

Add-Type -AssemblyName System.Windows.Forms

# Click the console prompt to ensure focus
Write-Host "Clicking console prompt..."
[Win32]::SetCursorPos(250, 355) | Out-Null
Start-Sleep -Milliseconds 100
[Win32]::mouse_event(0x02, 0, 0, 0, 0)
Start-Sleep -Milliseconds 50
[Win32]::mouse_event(0x04, 0, 0, 0, 0)
Start-Sleep -Milliseconds 500

# Set Clipboard Text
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
[System.Windows.Forms.Clipboard]::SetText($jsCode)
Start-Sleep -Milliseconds 200

# Simulate Ctrl+V using keybd_event
Write-Host "Sending Ctrl+V via keybd_event..."
[Win32]::keybd_event(0x11, 0, 0, 0) # Ctrl down
Start-Sleep -Milliseconds 50
[Win32]::keybd_event(0x56, 0, 0, 0) # V down
Start-Sleep -Milliseconds 50
[Win32]::keybd_event(0x56, 0, 2, 0) # V up
Start-Sleep -Milliseconds 50
[Win32]::keybd_event(0x11, 0, 2, 0) # Ctrl up
Start-Sleep -Milliseconds 500

# Send Enter
Write-Host "Pressing Enter..."
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Seconds 5
