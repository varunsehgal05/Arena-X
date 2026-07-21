Add-Type @"
using System;
using System.Runtime.InteropServices;

public class Win32 {
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("user32.dll")]
    public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);

    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }
}
"@

# Find the Chrome window by title
$windows = Get-Process | Where-Object { $_.MainWindowTitle -like "*Create project - Firebase console*" }
if ($windows -eq $null -or $windows.Count -eq 0) {
    Write-Host "Window not found by process search. Trying FindWindow..."
    # Fallback to general search
    $windows = Get-Process | Where-Object { $_.MainWindowTitle -like "*Firebase*" }
}

if ($windows -ne $null -and $windows.Count -gt 0) {
    $hwnd = $windows[0].MainWindowHandle
    Write-Host "Found Window Handle: $hwnd"
    Write-Host "Title: $($windows[0].MainWindowTitle)"
    
    $rect = New-Object Win32+RECT
    if ([Win32]::GetWindowRect($hwnd, [ref]$rect)) {
        Write-Host "Coordinates: Left=$($rect.Left), Top=$($rect.Top), Right=$($rect.Right), Bottom=$($rect.Bottom)"
        $width = $rect.Right - $rect.Left
        $height = $rect.Bottom - $rect.Top
        Write-Host "Width=$width, Height=$height"
    } else {
        Write-Host "Failed to get window rect"
    }
} else {
    Write-Host "Window not found!"
}
