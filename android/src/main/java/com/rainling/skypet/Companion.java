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
    int width,height,side,extra,offset,screenHeight;
    float density;
    int x,y,anchorX,anchorY;
    int topInset;
    ChatOverlay chat;
    long lastPetDown;
    boolean pinned,held,down;
    volatile boolean marking;
    float sx,sy;
    String mode="pet";
    final Handler handler=new Handler(Looper.getMainLooper());
    final Runnable lift=()->{if(down){held=true;ui.event("hold","1");}};
    public IBinder onBind(Intent i){return null;}
    public void onCreate(){
        super.onCreate();
        if(!Settings.canDrawOverlays(this)){stopSelf();return;}
        boolean english=getSharedPreferences("pet",0).getBoolean("english",false);
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("pet",english?"Desktop pet":"桌宠在桌面",NotificationManager.IMPORTANCE_LOW));
        PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,Main.class),PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,Companion.class).setAction("stop"),PendingIntent.FLAG_IMMUTABLE);
        startForeground(18,new Notification.Builder(this,"pet").setSmallIcon(R.drawable.frost_status)
            .setLargeIcon(android.graphics.drawable.Icon.createWithResource(this,R.mipmap.frost))
            .setContentTitle("Rainling").setContentText(english?"Double-tap to chat · Hold to drag":"双击聊天 · 长按拖动").setOngoing(true)
            .setContentIntent(open).addAction(new Notification.Action.Builder(null,english?"Dismiss":"收回",stop).build()).build());
        live=this;
        wm=getSystemService(WindowManager.class);
        partners=new Partners(this);
        ui=new Portal(this,null,this);
        lp=new LayoutParams(1,1,LayoutParams.TYPE_APPLICATION_OVERLAY,0,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.TOP|Gravity.LEFT;
        lp.setFitInsetsTypes(0);
        lp.softInputMode=LayoutParams.SOFT_INPUT_ADJUST_NOTHING;
        chat=new ChatOverlay(this);
        measure();
        x=Math.round((width-side)*.7f);
        y=height-side;
        layout();
        GestureDetector gestures=new GestureDetector(this,new GestureDetector.SimpleOnGestureListener(){
            public boolean onDown(MotionEvent e){return true;}
            public boolean onSingleTapConfirmed(MotionEvent e){
                if(!held&&mode.equals("pet")){
                    if(marking)finishMarks();else ui.event("tap","");
                }return true;
            }
            public boolean onDoubleTap(MotionEvent e){if(marking)finishMarks();else show("chat");return true;}
        });
        gestures.setIsLongpressEnabled(false);
        ui.web.setOnTouchListener((v,e)->{
            int a=e.getActionMasked();
            if(a==MotionEvent.ACTION_OUTSIDE){
                if(!mode.equals("pet")&&!mode.equals("chat"))show("pet");
                return false;
            }
            if(!down&&!mode.equals("pet")&&!mode.equals("chat"))return false;
            if(a==MotionEvent.ACTION_DOWN){
                lastPetDown=SystemClock.uptimeMillis();chat.cancelOutside();
                down=true;held=false;anchorX=x;anchorY=y;sx=e.getRawX();sy=e.getRawY();
                handler.postDelayed(lift,380);ui.event("pressed","1");
                ui.event("look",(e.getX()/Math.max(1,side))+","+(e.getY()/Math.max(1,side)));
            }
            if(mode.equals("chat")&&down&&!held&&a==MotionEvent.ACTION_MOVE&&Math.hypot(e.getRawX()-sx,e.getRawY()-sy)>ViewConfiguration.get(this).getScaledTouchSlop()){
                handler.removeCallbacks(lift);lift.run();
            }
            if(!held&&!(a==MotionEvent.ACTION_UP&&e.getEventTime()-e.getDownTime()>=380))gestures.onTouchEvent(e);
            if(down&&a==MotionEvent.ACTION_MOVE&&BuildConfig.MASCOTS_ONLY){
                if(held)ui.event("pull",((e.getRawX()-sx)/Math.max(1,side))+","+((e.getRawY()-sy)/Math.max(1,side)));
                else ui.event("look",(e.getX()/Math.max(1,side))+","+(e.getY()/Math.max(1,side)));
            }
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
                    if(marking&&a==MotionEvent.ACTION_UP)ui.event("markSpot",(e.getRawX()/density)+","+(e.getRawY()/density));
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
    void finishMarks(){
        if(!marking)return;
        marking=false;pinned=false;
        boolean any=!"[]".equals(ui.prefs.getString("landmarks","[]"));
        ui.prefs.edit().putBoolean("manual",any).putBoolean("play",any).apply();
        show("pet");refresh();Portal.all("sync","");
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
        boolean small=mode.equals("pet")||mode.equals("chat"),bubble=mode.equals("bubble");
        extra=Math.min(height-side,Math.round(density*(small?0:bubble?92:312)));
        lp.width=small?side:Math.min(width,Math.round(312*density));
        lp.x=limit(x-(lp.width-side)/2,width-lp.width);
        lp.height=Math.min(height,side+extra);
        lp.y=limit(y-extra,height-lp.height);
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
        if(!which.equals("chat"))chat.hide();
        mode=which;layout();geometry();
        if(mode.equals("chat"))chat.show();
    }
    void geometry(){ui.event("geometry",metrics());}
    String metrics(){
        return mode+","+side/density+","+extra/density+","+offset/density+","+Math.max(0,width-side)/density+","+(x/(float)Math.max(1,width-side))+","+y/density+","+(height-side)/density;
    }
    void walk(double fraction){
        if(down||(!mode.equals("pet")&&!mode.equals("chat"))||!Double.isFinite(fraction)||live!=this)return;
        int next=limit((int)Math.round(fraction*(width-side)),width-side);
        if(next!=x){x=next;layout();}
    }
    void refresh(){measure();layout();geometry();chat.refresh();}
    public void onConfigurationChanged(Configuration config){super.onConfigurationChanged(config);if(ui!=null)refresh();}
    public void onDestroy(){
        live=null;if(chat!=null)chat.destroy();if(partners!=null)partners.close();handler.removeCallbacksAndMessages(null);
        if(ui!=null){if(ui.web.isAttachedToWindow())wm.removeViewImmediate(ui.web);ui.dispose();}
        Portal.all("sync","");super.onDestroy();
    }
}
