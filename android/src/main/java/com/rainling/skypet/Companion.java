package com.rainling.skypet;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.view.WindowManager.LayoutParams;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebView;

public class Companion extends Service {
    static volatile Companion live;
    WindowManager wm;
    LayoutParams lp;
    Portal ui;
    Partners partners;
    int width,height,side,extra,offset,screenHeight,keyboard;
    float density;
    int x,y,anchorX,anchorY;
    int chatWidth,chatHeight,topInset,grip,gripId,startWidth,startHeight,startLeft;
    float gripX,gripY;
    boolean pinned,held,down;
    float sx,sy;
    String mode="pet";
    final Handler handler=new Handler(Looper.getMainLooper());
    final Runnable lift=()->{if(down){held=true;ui.event("hold","1");}};
    public IBinder onBind(Intent i){return null;}
    public void onCreate(){
        super.onCreate();
        if(!Settings.canDrawOverlays(this)){stopSelf();return;}
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("pet","桌宠在桌面",NotificationManager.IMPORTANCE_LOW));
        PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,Main.class),PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,Companion.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE);
        startForeground(18,new Notification.Builder(this,"pet").setSmallIcon(R.drawable.frost_status)
            .setLargeIcon(android.graphics.drawable.Icon.createWithResource(this,R.drawable.frost))
            .setContentTitle("Rainling").setContentText("双击聊天 · 长按拖动").setOngoing(true)
            .setContentIntent(open).addAction(new Notification.Action.Builder(null,"收回",stop).build()).build());
        live=this;
        wm=getSystemService(WindowManager.class);
        partners=new Partners(this);
        ui=new Portal(this,null,this);
        lp=new LayoutParams(1,1,LayoutParams.TYPE_APPLICATION_OVERLAY,0,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.TOP|Gravity.LEFT;
        lp.setFitInsetsTypes(0);
        lp.softInputMode=LayoutParams.SOFT_INPUT_ADJUST_NOTHING;
        ui.web.setOnApplyWindowInsetsListener((v,insets)->{
            boolean shown=insets.isVisible(WindowInsets.Type.ime());
            handler.post(()->{
                if(live!=this)return;
                int next=shown?wm.getCurrentWindowMetrics().getWindowInsets().getInsets(WindowInsets.Type.ime()).bottom:0;
                if(shown&&next==0)next=Math.round(screenHeight*.44f);
                if(keyboard!=next){finishResize();keyboard=next;layout();geometry();}
            });
            return WindowInsets.CONSUMED;
        });
        chatWidth=getSharedPreferences("pet",0).getInt("chatWidth",344);
        chatHeight=getSharedPreferences("pet",0).getInt("chatHeight",274);
        measure();
        x=Math.round((width-side)*.7f);
        y=height-side;
        layout();
        GestureDetector gestures=new GestureDetector(this,new GestureDetector.SimpleOnGestureListener(){
            public boolean onDown(MotionEvent e){return true;}
            public boolean onSingleTapConfirmed(MotionEvent e){
                if(!held&&mode.equals("pet"))ui.event("tap","");return true;
            }
            public boolean onDoubleTap(MotionEvent e){show("chat");return true;}
        });
        gestures.setIsLongpressEnabled(false);
        ui.web.setOnTouchListener((v,e)->{
            int a=e.getActionMasked();
            if(a==MotionEvent.ACTION_OUTSIDE){
                if(!mode.equals("pet"))show("pet");
                return false;
            }
            if(!down&&mode.equals("chat")&&resizeTouch(e))return true;
            if(!down&&!mode.equals("pet"))return false;
            if(a==MotionEvent.ACTION_DOWN){
                down=true;held=false;anchorX=x;anchorY=y;sx=e.getRawX();sy=e.getRawY();
                handler.postDelayed(lift,380);ui.event("pressed","1");
            }
            if(!held&&!(a==MotionEvent.ACTION_UP&&e.getEventTime()-e.getDownTime()>=380))gestures.onTouchEvent(e);
            if(held&&a==MotionEvent.ACTION_MOVE){
                x=limit(anchorX+Math.round(e.getRawX()-sx),width-side);
                y=limit(anchorY+Math.round(e.getRawY()-sy),height-side);
                pinned=y<height-side;layout();
            }
            if(a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL){
                boolean drag=held;
                handler.removeCallbacks(lift);held=false;down=false;
                if(drag){
                    MotionEvent cancel=MotionEvent.obtain(e);
                    cancel.setAction(MotionEvent.ACTION_CANCEL);gestures.onTouchEvent(cancel);cancel.recycle();
                    ui.event("hold","0");
                }
                ui.event("pressed","0");geometry();
            }
            return true;
        });
        try{wm.addView(ui.web,lp);Portal.all("sync","");}catch(RuntimeException ex){stopSelf();}
    }
    public int onStartCommand(Intent intent,int flags,int startId){
        if(intent!=null&&"stop".equals(intent.getAction()))stopSelf();
        return START_NOT_STICKY;
    }
    int limit(int n,int max){return Math.max(0,Math.min(n,max));}
    // Use display coordinates because the overlay itself moves under the pointer.
    boolean resizeTouch(MotionEvent e){
        int action=e.getActionMasked();
        if(action==MotionEvent.ACTION_DOWN){
            if(e.getY()>=44*density)return false;
            grip=e.getX()<50*density?-1:e.getX()>lp.width-50*density?1:0;
            if(grip==0)return false;
            gripId=e.getPointerId(0);
            gripX=e.getRawX();gripY=e.getRawY();
            startWidth=lp.width;startHeight=extra;startLeft=lp.x;
            return true;
        }
        if(grip==0)return false;
        int i=e.findPointerIndex(gripId);
        if(action==MotionEvent.ACTION_CANCEL||i<0){finishResize();return true;}
        if(action==MotionEvent.ACTION_POINTER_UP&&e.getActionIndex()!=i)return true;
        int dx=Math.round(e.getRawX(i)-gripX),dy=Math.round(e.getRawY(i)-gripY);
        int w=Math.min(width,Math.max(Math.round(268*density),startWidth+grip*dx));
        int h=Math.min(maxChatHeight(),Math.max(Math.round(190*density),startHeight-dy));
        if(lp.width!=w||extra!=h){
            lp.width=w;
            extra=h;
            lp.x=Math.max(x+side-w,Math.min(x,limit(startLeft+(grip<0?startWidth-w:0),width-w)));
            layout();geometry();
        }
        if(action==MotionEvent.ACTION_UP||action==MotionEvent.ACTION_POINTER_UP)finishResize();
        return true;
    }
    void finishResize(){
        if(grip==0)return;
        grip=0;
        if(startWidth!=lp.width)chatWidth=Math.round(lp.width/density);
        if(startHeight!=extra)chatHeight=Math.round(extra/density);
        getSharedPreferences("pet",0).edit().putInt("chatWidth",chatWidth).putInt("chatHeight",chatHeight).apply();
    }
    int availableHeight(){return Math.min(height,screenHeight-keyboard);}
    int maxChatHeight(){
        int space=availableHeight()-topInset;
        // In landscape a tall keyboard may cover the pet. Prioritize the input field.
        return Math.max(1,Math.min(space,Math.max(Math.round(190*density),space-side)));
    }
    void measure(){
        WindowMetrics m=wm.getCurrentWindowMetrics();
        Rect bounds=m.getBounds();
        density=getResources().getDisplayMetrics().density;
        width=bounds.width();
        screenHeight=bounds.height();
        topInset=Math.max(Math.round(8*density),m.getWindowInsets().getInsetsIgnoringVisibility(
            WindowInsets.Type.statusBars()|WindowInsets.Type.displayCutout()).top);
        height=screenHeight-m.getWindowInsets().getInsetsIgnoringVisibility(WindowInsets.Type.navigationBars()).bottom;
        int old=side;
        side=Math.min(Math.min(width,height),Math.round(108*density*getSharedPreferences("pet",0).getInt("size",100)/100f));
        x=limit(x+(old-side)/2,width-side);
        y=pinned?limit(y+old-side,height-side):height-side;
    }
    void layout(){
        boolean small=mode.equals("pet"),bubble=mode.equals("bubble");
        boolean chat=mode.equals("chat");
        if(grip==0){
            extra=chat?Math.min(maxChatHeight(),Math.round(density*Math.max(190,chatHeight))):
                Math.min(height-side,Math.round(density*(small?0:bubble?92:312)));
            lp.width=small?side:Math.min(width,Math.round((chat?Math.max(268,chatWidth):312)*density));
            lp.x=limit(x-(lp.width-side)/2,width-lp.width);
        }
        lp.height=Math.min(height,side+extra);
        int available=chat?availableHeight():height;
        lp.y=Math.max(chat?topInset:0,limit(y-extra,available-lp.height));
        offset=x-lp.x;
        lp.flags=LayoutParams.FLAG_LAYOUT_IN_SCREEN|LayoutParams.FLAG_NOT_TOUCH_MODAL|LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH|
            ((small||bubble)?LayoutParams.FLAG_NOT_FOCUSABLE:0);
        if(ui.web.isAttachedToWindow())wm.updateViewLayout(ui.web,lp);
    }
    void show(String which){
        if(!which.equals("pet")&&!which.equals("chat")&&!which.equals("bubble")&&!which.equals("calc"))return;
        if(which.equals("bubble")&&(!mode.equals("pet")||down))return;
        if(which.equals("pet")){
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(ui.web.getWindowToken(),0);
            ui.web.clearFocus();
        }
        finishResize();mode=which;layout();geometry();
        if(mode.equals("chat"))ui.web.requestFocus();
    }
    void geometry(){ui.event("geometry",metrics());}
    String metrics(){
        return mode+","+side/density+","+extra/density+","+offset/density+","+Math.max(0,width-side)/density+","+(x/(float)Math.max(1,width-side))+","+y/density+","+(height-side)/density;
    }
    void walk(double fraction){
        if(down||!mode.equals("pet")||!Double.isFinite(fraction)||live!=this)return;
        int next=limit((int)Math.round(fraction*(width-side)),width-side);
        if(next!=x){x=next;layout();}
    }
    void refresh(){finishResize();measure();layout();geometry();}
    public void onConfigurationChanged(Configuration config){super.onConfigurationChanged(config);if(ui!=null)refresh();}
    public void onDestroy(){
        live=null;if(partners!=null)partners.close();handler.removeCallbacksAndMessages(null);
        if(ui!=null){if(ui.web.isAttachedToWindow())wm.removeViewImmediate(ui.web);ui.dispose();}
        Portal.all("sync","");super.onDestroy();
    }
}
