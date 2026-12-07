# Giu chuot trai tai (x1,y1), keo toi (x2,y2) theo tung buoc, tha ra, roi tra con tro ve cho cu. Toa do = diem anh that.
# Dung: keo-xy.ps1 <x1> <y1> <x2> <y2> [so buoc]     (x2 = x1, y2 = y1 thi la mot cu BAM)
# Ma thoat: 0 = xong · 3 = con tro bi nhich di truoc khi nhan chuot, CHUA bam gi (goi lai duoc) · 4 = bi nhich giua luc keo.
# Chot 3 de cu bam khong bao gio roi vao cho khac tren man hinh cua nguoi dang ngoi may.
param([int]$x1, [int]$y1, [int]$x2, [int]$y2, [int]$buoc = 14)
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class KeoXY {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
}
"@
[void][KeoXY]::SetProcessDPIAware()
function Lech([int]$x, [int]$y) {
  $p = New-Object KeoXY+POINT; [void][KeoXY]::GetCursorPos([ref]$p)
  return ([math]::Abs($p.X - $x) -gt 3) -or ([math]::Abs($p.Y - $y) -gt 3)
}
$cu = New-Object KeoXY+POINT; [void][KeoXY]::GetCursorPos([ref]$cu)
[void][KeoXY]::SetCursorPos($x1, $y1); Start-Sleep -Milliseconds 160
if (Lech $x1 $y1) { exit 3 }
[KeoXY]::mouse_event(0x2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90
$ma = 0
for ($i = 1; $i -le $buoc; $i++) {
  $x = [int][math]::Round($x1 + ($x2 - $x1) * $i / $buoc)
  $y = [int][math]::Round($y1 + ($y2 - $y1) * $i / $buoc)
  [void][KeoXY]::SetCursorPos($x, $y)
  [KeoXY]::mouse_event(0x1, 0, 0, 0, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 28
  if (Lech $x $y) { $ma = 4 }
}
Start-Sleep -Milliseconds 140
[KeoXY]::mouse_event(0x4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 180
[void][KeoXY]::SetCursorPos($cu.X, $cu.Y)
exit $ma
