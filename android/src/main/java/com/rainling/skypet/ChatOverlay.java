package com.rainling.skypet;

import android.graphics.PixelFormat;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.WindowInsets;
import android.view.WindowManager.LayoutParams;
import android.view.inputmethod.InputMethodManager;

// Keep the chat and pet in separate touch regions, so the gap remains usable.
final class ChatOverlay {
    final Companion host;
    private Portal portal;
    private final LayoutParams box=new LayoutParams(1,1,LayoutParams.TYPE_APPLICATION_OVERLAY,
        LayoutParams.FLAG_LAYOUT_IN_SCREEN|LayoutParams.FLAG_NOT_TOUCH_MODAL|LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
        PixelFormat.TRANSLUCENT);
    private int preferredWidth,preferredHeight,keyboard,left,top;
    private int grip,pointer,startX,startY,startW,startH;
    private float rawX,rawY;
    private final Runnable close;
    ChatOverlay(Companion owner){
        host=owner;
        close=()->{if(open()&&!host.down)host.show("pet");};
        box.gravity=Gravity.TOP|Gravity.LEFT;
        box.setFitInsetsTypes(0);
        box.softInputMode=LayoutParams.SOFT_INPUT_ADJUST_NOTHING;
        preferredWidth=host.getSharedPreferences("pet",0).getInt("chatWidth",344);
        preferredHeight=host.getSharedPreferences("pet",0).getInt("chatHeight",274);
    }
    void voiceDialog(boolean active){
        cancelOutside();
        if(open()&&portal!=null)portal.web.setVisibility(active?android.view.View.INVISIBLE:android.view.View.VISIBLE);
    }
    private boolean open(){return host.mode.equals("chat")&&Companion.live==host;}
    void cancelOutside(){host.handler.removeCallbacks(close);}
    private int px(int value){return Math.round(host.density*value);}
    private int bottom(){return Math.min(host.height,host.screenHeight-keyboard);}
    private int maxH(){return Math.max(1,bottom()-host.topInset);}
    private void place(int x,int y,int w,int h){
        box.width=Math.min(host.width,Math.max(px(268),w));
        box.height=Math.min(maxH(),Math.max(px(190),h));
        box.x=host.limit(x,host.width-box.width);
        box.y=host.topInset+host.limit(y-host.topInset,maxH()-box.height);
        if(portal!=null&&portal.web.isAttachedToWindow()){
            host.wm.updateViewLayout(portal.web,box);
            portal.event("geometry",metrics());
        }
    }
    String metrics(){return "chat,"+host.side/host.density+","+box.height/host.density+",0,0,0,0,0";}
    void refresh(){if(open())place(left,top,px(preferredWidth),px(preferredHeight));}
    void show(){
        cancelOutside();
        if(portal!=null&&portal.web.isAttachedToWindow())return;
        int w=Math.min(host.width,px(preferredWidth)),h=Math.min(maxH(),px(preferredHeight));
        left=host.x+(host.side-w)/2;
        top=host.y-h;
        if(top<host.topInset&&host.y+host.side+h<=bottom())top=host.y+host.side;
        place(left,top,w,h);
        left=box.x;top=box.y;
        if(portal==null){
            portal=new Portal(host,null,host,true);
            portal.web.setOnTouchListener((v,e)->touch(e));
            portal.web.setOnApplyWindowInsetsListener((v,insets)->{
                int next=insets.getInsets(WindowInsets.Type.ime()).bottom;
                if(insets.isVisible(WindowInsets.Type.ime())&&next==0)
                    next=host.wm.getCurrentWindowMetrics().getWindowInsets().getInsets(WindowInsets.Type.ime()).bottom;
                final int ime=next;
                host.handler.post(()->{if(open()&&keyboard!=ime){finish();keyboard=ime;refresh();}});
                return WindowInsets.CONSUMED;
            });
        }
        portal.web.setVisibility(android.view.View.VISIBLE);
        host.wm.addView(portal.web,box);
        portal.event("geometry",metrics());
        portal.event("sync","");
        portal.web.requestFocus();
    }
    void hide(){
        cancelOutside();finish();keyboard=0;
        if(portal==null||!portal.web.isAttachedToWindow())return;
        host.getSystemService(InputMethodManager.class).hideSoftInputFromWindow(portal.web.getWindowToken(),0);
        portal.web.clearFocus();
        host.wm.removeViewImmediate(portal.web);
    }
    void destroy(){hide();if(portal!=null)portal.dispose();}
    private void finish(){
        if(grip==1||grip==-1){
            if(startW!=box.width)preferredWidth=Math.round(box.width/host.density);
            if(startH!=box.height)preferredHeight=Math.round(box.height/host.density);
            host.getSharedPreferences("pet",0).edit().putInt("chatWidth",preferredWidth).putInt("chatHeight",preferredHeight).apply();
        }
        grip=0;
    }
    private boolean touch(MotionEvent e){
        int a=e.getActionMasked();
        if(a==MotionEvent.ACTION_OUTSIDE){
            if(!PetVoice.active()&&!host.down&&android.os.SystemClock.uptimeMillis()-host.lastPetDown>90){
                cancelOutside();host.handler.postDelayed(close,100);
            }
            return false;
        }
        if(a==MotionEvent.ACTION_DOWN){
            cancelOutside();
            if(e.getY()>=px(44))return false;
            grip=e.getX()<px(47)?-1:e.getX()>box.width-px(47)?1:2;
            pointer=e.getPointerId(0);rawX=e.getRawX();rawY=e.getRawY();
            startX=box.x;startY=box.y;startW=box.width;startH=box.height;
            return true;
        }
        if(grip==0)return false;
        int i=e.findPointerIndex(pointer);
        if(a==MotionEvent.ACTION_CANCEL||i<0){finish();return true;}
        if(a==MotionEvent.ACTION_POINTER_UP&&e.getActionIndex()!=i)return true;
        int dx=Math.round(e.getRawX(i)-rawX),dy=Math.round(e.getRawY(i)-rawY);
        if(grip==2)place(startX+dx,startY+dy,startW,startH);
        else{
            int w=Math.min(grip<0?startX+startW:host.width-startX,Math.max(px(268),startW+grip*dx));
            int h=Math.min(startY+startH-host.topInset,Math.max(px(190),startH-dy));
            place(grip<0?startX+startW-w:startX,startY+startH-h,w,h);
        }
        left=box.x;top=box.y;
        if(a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_POINTER_UP)finish();
        return true;
    }
}
