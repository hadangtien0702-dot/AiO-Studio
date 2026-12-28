# Tay may cho bai do chay tren MAN THAT (do-boc-nem-that.cjs): doc lenh tung dong tu stdin, lam bang chuot / phim that cua Windows, in "ok ..." sau moi lenh.
#   i                     -> ok <giay may nghi> <x> <y>
#   m x y                 -> dat con tro
#   p x0 y0 x1 y1 ms      -> di tu diem nay toi diem kia trong ms, khoang 125 lan nhich moi giay (nhu chuot thuong)
#   d | u                 -> nhan / nha chuot trai
#   k vk [vk...]          -> nhan to hop phim (ma phim ao, thap phan) roi nha
#   q                     -> thoat
# Con tro bi nguoi khac nhich trong luc di -> "bi-nhich", bai do phai dung ngay: nguoi dung da ngoi vao may.
Add-Type @"
using System; using System.Diagnostics; using System.Runtime.InteropServices; using System.Threading;
public class Tay {
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] public struct L { public uint s; public uint t; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte sc, uint f, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref L l);
  [DllImport("winmm.dll")] public static extern uint timeBeginPeriod(uint ms);
  public static void Dat(int x, int y) { SetCursorPos(x, y); mouse_event(1, 0, 0, 0, UIntPtr.Zero); }
  public static void Nut(bool xuong) { mouse_event(xuong ? 2u : 4u, 0, 0, 0, UIntPtr.Zero); }
  public static void Phim(string[] v) { foreach (var x in v) { keybd_event(byte.Parse(x), 0, 0, UIntPtr.Zero); Thread.Sleep(12); } for (int i = v.Length - 1; i >= 0; i--) { keybd_event(byte.Parse(v[i]), 0, 2, UIntPtr.Zero); Thread.Sleep(8); } }
  public static bool Di(double x0, double y0, double x1, double y1, double ms) {
    var w = Stopwatch.StartNew(); bool sach = true; int px = (int)Math.Round(x0), py = (int)Math.Round(y0); Dat(px, py);
    while (true) {
      double t = w.Elapsed.TotalMilliseconds; double k = ms <= 0 ? 1 : Math.Min(1, t / ms);
      P p; GetCursorPos(out p); if (Math.Abs(p.X - px) > 6 || Math.Abs(p.Y - py) > 6) sach = false;
      px = (int)Math.Round(x0 + (x1 - x0) * k); py = (int)Math.Round(y0 + (y1 - y0) * k); Dat(px, py);
      if (k >= 1) return sach; double hen = t + 8; while (w.Elapsed.TotalMilliseconds < hen) Thread.Sleep(1);
    }
  }
}
"@
[void][Tay]::SetProcessDPIAware(); [void][Tay]::timeBeginPeriod(1)
[Console]::Out.WriteLine('san-sang'); [Console]::Out.Flush()
while ($null -ne ($d = [Console]::In.ReadLine())) {
  $a = $d.Trim().Split(' '); $kq = 'ok'
  switch ($a[0]) {
    'i' { $l = New-Object Tay+L; $l.s = 8; [void][Tay]::GetLastInputInfo([ref]$l); $p = New-Object Tay+P; [void][Tay]::GetCursorPos([ref]$p); $kq = 'ok ' + [int](([uint32][Environment]::TickCount - $l.t) / 1000) + ' ' + $p.X + ' ' + $p.Y }
    'm' { [Tay]::Dat([int]$a[1], [int]$a[2]) }
    'p' { if (-not [Tay]::Di([double]$a[1], [double]$a[2], [double]$a[3], [double]$a[4], [double]$a[5])) { $kq = 'bi-nhich' } }
    'd' { [Tay]::Nut($true) }
    'u' { [Tay]::Nut($false) }
    'k' { [Tay]::Phim($a[1..($a.Length - 1)]) }
    'q' { exit 0 }
  }
  [Console]::Out.WriteLine($kq); [Console]::Out.Flush()
}
