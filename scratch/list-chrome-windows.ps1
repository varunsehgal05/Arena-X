$signature = @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class Win32 {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static extern bool IsWindowVisible(IntPtr hWnd);
}
"@
Add-Type -TypeDefinition $signature -PassThru | Out-Null

$windows = New-Object System.Collections.Generic.List[PSObject]

[Win32]::EnumWindows({
    param($hwnd, $lparam)
    
    $sbTitle = New-Object System.Text.StringBuilder(1024)
    [Win32]::GetWindowText($hwnd, $sbTitle, 1024) | Out-Null
    $title = $sbTitle.ToString()
    
    $sbClass = New-Object System.Text.StringBuilder(1024)
    [Win32]::GetClassName($hwnd, $sbClass, 1024) | Out-Null
    $className = $sbClass.ToString()
    
    $visible = [Win32]::IsWindowVisible($hwnd)
    
    if ($className -like "*Chrome*" -and $visible) {
        $windows.Add([PSCustomObject]@{
            Handle = $hwnd
            Title = $title
            Class = $className
        })
    }
    return $true
}, [IntPtr]::Zero) | Out-Null

$windows | Format-Table -AutoSize
