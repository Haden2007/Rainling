package com.rainling.skypet;

import android.accessibilityservice.AccessibilityService;
import android.app.KeyguardManager;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.graphics.Rect;
import android.os.*;
import android.view.accessibility.*;
import org.json.JSONArray;
import java.util.ArrayDeque;

// Separate opt-in service, with no gesture capability. Never export captions or application IDs.
public final class Desktop extends AccessibilityService {
    static volatile Desktop connected;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final Runnable sample=this::scan;
    private String home="";
    private long lastHome;
    private Companion previous;
    private String sent="";
    public void onAccessibilityEvent(AccessibilityEvent ignored){}
    public void onInterrupt(){publish(Companion.live,"[]");}
    protected void onServiceConnected(){
        connected=this;Portal.all("sync","");main.post(sample);
    }
    public void onDestroy(){
        main.removeCallbacks(sample);
        if(connected==this)connected=null;
        publish(Companion.live,"[]");Portal.all("sync","");super.onDestroy();
    }
    private void publish(Companion pet,String boxes){
        if(pet!=previous||!sent.equals(boxes)){
            previous=pet;sent=boxes;
            if(pet!=null)pet.ui.event("desks",boxes);
        }
    }
    private void scan(){
        if(connected!=this)return;
        Companion pet=Companion.live;
        android.content.SharedPreferences prefs=getSharedPreferences("pet",0);
        boolean enabled=pet!=null&&!pet.marking&&!prefs.getBoolean("manual",false)&&prefs.getBoolean("play",false)&&prefs.getBoolean("walk",true);
        try{
            if(!enabled||!getSystemService(PowerManager.class).isInteractive()||
               getSystemService(KeyguardManager.class).isKeyguardLocked()){publish(pet,"[]");return;}
            if(!pet.mode.equals("pet"))return;
            long now=SystemClock.elapsedRealtime();
            if(home.isEmpty()||now-lastHome>10000){
                ResolveInfo info=getPackageManager().resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME),0);
                home=info==null?"":info.activityInfo.packageName;
                lastHome=now;
            }
            AccessibilityNodeInfo root=getRootInActiveWindow();
            if(root==null||home.isEmpty()||"android".equals(home)||!home.contentEquals(String.valueOf(root.getPackageName()))){
                publish(pet,"[]");return;
            }
            JSONArray result=new JSONArray();
            ArrayDeque<AccessibilityNodeInfo> todo=new ArrayDeque<>();
            todo.add(root);
            int budget=320;
            while(!todo.isEmpty()&&budget-->0&&result.length()<80){
                AccessibilityNodeInfo node=todo.removeFirst();
                if(!node.isVisibleToUser()||!home.equals(String.valueOf(node.getPackageName())))continue;
                String id=node.getViewIdResourceName();
                if(id!=null&&(id.contains("search_container")||id.contains("overview_panel")||id.contains("apps_view")))continue;
                Rect r=new Rect();node.getBoundsInScreen(r);
                float d=pet.density,w=r.width()/d,h=r.height()/d;
                boolean folder=id!=null&&id.toLowerCase(java.util.Locale.ROOT).contains("folder");
                // Launcher3 represents a closed folder as an unnamed clickable FrameLayout.
                boolean cellFolder="android.widget.FrameLayout".equals(String.valueOf(node.getClassName()))&&
                        w>=38&&w<=106&&h>=w*.78f&&h<2.2f*w;
                if(node.isClickable()&&!node.isEditable()&&w>=27&&w<=(folder?170:112)&&h>=27&&h<=180&&
                   r.left>=0&&r.right<=pet.width&&r.top>=18*d&&r.bottom<=pet.screenHeight&&
                   (node.isLongClickable()||cellFolder||folder||"android.widget.TextView".contentEquals(String.valueOf(node.getClassName())))){
                    int size=cellFolder?Math.round(Math.min(52*d,w*d*.88f)):folder?Math.min(r.width(),r.height()):Math.round(Math.min(56*d,Math.min(r.width(),r.height())*.88f));
                    int top=r.centerY()-size/2-(h>90?Math.round((cellFolder?15:10)*d):0);
                    result.put(new JSONArray().put(r.centerX()-size/2).put(top).put(r.centerX()+size/2).put(top+size));
                    continue;
                }
                for(int j=0;j<node.getChildCount()&&todo.size()<320;j++){
                    AccessibilityNodeInfo child=node.getChild(j);
                    if(child!=null)todo.add(child);
                }
            }
            publish(pet,result.toString());
        }catch(RuntimeException ignored){publish(pet,"[]");}
        finally{if(enabled)main.postDelayed(sample,630);}
    }
    void resend(){sent="";main.removeCallbacks(sample);main.post(sample);}
}
