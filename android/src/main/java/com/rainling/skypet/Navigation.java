package com.rainling.skypet;

import android.accessibilityservice.*;
import android.view.accessibility.AccessibilityEvent;
import android.graphics.*;
import android.view.WindowManager;

public class Navigation extends AccessibilityService {
    static volatile Navigation connected;
    protected void onServiceConnected(){connected=this;Portal.all("sync","");}
    public void onDestroy(){if(connected==this)connected=null;Portal.all("sync","");super.onDestroy();}
    public void onAccessibilityEvent(AccessibilityEvent event){}
    public void onInterrupt(){}
    boolean navigate(String step){
        if("back".equals(step))return performGlobalAction(GLOBAL_ACTION_BACK);
        if("home".equals(step))return performGlobalAction(GLOBAL_ACTION_HOME);
        if(!"up".equals(step)&&!"down".equals(step))return false;
        Rect r=getSystemService(WindowManager.class).getCurrentWindowMetrics().getBounds();
        Path path=new Path();
        float top=r.height()*.24f, bottom=r.height()*.68f, x=r.width()*.40f;
        boolean down="down".equals(step);
        path.moveTo(x,down?bottom:top);path.lineTo(x,down?top:bottom);
        return dispatchGesture(new GestureDescription.Builder().addStroke(
            new GestureDescription.StrokeDescription(path,0,410)).build(),null,null);
    }
}
