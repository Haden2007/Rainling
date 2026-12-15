// Only rectangles on the primary monitor. Never read window titles, file names or pixels.
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Windows.Automation;
using System.Collections.Generic;
class Bounds {
    [StructLayout(LayoutKind.Sequential)] struct Rect {public int left, top, right, bottom;}
    delegate bool Visit(IntPtr h, IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumWindows(Visit cb,IntPtr data);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr h,IntPtr after,string cls,string title);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(System.Drawing.Point point);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr hwnd,int flags);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int key,out Rect rect,int size);
    static List<string> boxes=new List<string>();
    static void Add(int x,int y,int w,int h) {
        if(x>=0 && y>=0 && w>=16 && h>=16 && boxes.Count<100)
            boxes.Add(String.Format("[{0},{1},{2},{3}]",x,y,x+w,y+h));
    }
    static void Main(string[] args) {
        SetProcessDPIAware();
        uint owner=uint.Parse(args[0]);
        IntPtr desktop=IntPtr.Zero;
        EnumWindows(delegate(IntPtr h,IntPtr data) {
            if(!IsWindowVisible(h)||IsIconic(h))return true;
            uint pid;GetWindowThreadProcessId(h,out pid);
            if(pid==owner)return true;
            var shell=FindWindowEx(h,IntPtr.Zero,"SHELLDLL_DefView",null);
            if(shell!=IntPtr.Zero) {
                desktop=FindWindowEx(shell,IntPtr.Zero,"SysListView32",null);
                return true;
            }
            Rect r;
            if(DwmGetWindowAttribute(h,9,out r,16)!=0 || r.top<15 || r.right-r.left<240 || r.bottom-r.top<140)return true;
            for(int x=r.left+45; x<r.right-24 && x<12000; x+=180) {
                if(GetAncestor(WindowFromPoint(new System.Drawing.Point(x,r.top+5)),2)==h)Add(x-24,r.top,48,48);
            }
            return true;
        },IntPtr.Zero);
        try {
            if(desktop!=IntPtr.Zero && IsWindowVisible(desktop)){
                var root=AutomationElement.FromHandle(desktop);
                var items=root.FindAll(TreeScope.Children,new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.ListItem));
                for(int i=0;i<items.Count && i<150;i++){
                    var r=items[i].Current.BoundingRectangle;
                    if(r.IsEmpty)continue;
                    int x=(int)(r.X+r.Width/2),y=(int)r.Y;
                    if(GetAncestor(WindowFromPoint(new System.Drawing.Point(x,y+12)),2)!=GetAncestor(desktop,2))continue;
                    int s=(int)Math.Min(r.Width*.7,r.Height*.72);
                    Add(x-s/2,y,s,s);
                }
            }
        }catch(Exception){}
        Console.WriteLine("["+String.Join(",",boxes)+"]");
    }
}
