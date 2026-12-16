package com.rainling.skypet;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import android.graphics.BitmapFactory;
import java.io.*;

public class Main extends Activity {
    Portal ui;
    boolean pending,awaitingDesktop;
    private boolean opening,askingNotifications;
    private int desktopAttempt;
    void requestDesktop(){
        if(isFinishing()||isDestroyed())return;
        if(Desktop.connected!=null){ui.change("play",1);return;}
        boolean english=ui.prefs.getBoolean("english",false);
        new AlertDialog.Builder(this)
            .setTitle(english?"Enable icon play?":"开启桌面互动？")
            .setMessage(english?"Rainling uses Home screen icon and folder positions for climbing, jumping and swinging. Positions stay on your device. Enable only Rainling · 桌面互动 under Accessibility. Walking and chatting do not require this permission.":"桌宠需要识别桌面图标和文件夹的位置，才能攀爬、跳跃和荡秋千。位置仅在本机处理。\n\n请在无障碍设置中只开启「Rainling · 桌面互动」。普通散步和聊天无需开启。")
            .setNegativeButton(english?"Cancel":"取消",null)
            .setPositiveButton(english?"Settings":"去设置",(dialog,which)->{
                try{
                    awaitingDesktop=true;
                    startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
                }catch(ActivityNotFoundException e){
                    awaitingDesktop=false;
                    Toast.makeText(this,english?"Open Accessibility in system settings":"请手动打开系统无障碍设置",Toast.LENGTH_SHORT).show();
                }
            }).show();
    }
    // The service may bind shortly after the activity comes back from Settings.
    private void finishDesktop(int attempt,int retries){
        if(attempt!=desktopAttempt||isFinishing()||isDestroyed())return;
        if(Desktop.connected!=null){ui.change("play",1);return;}
        if(retries>0)Portal.main.postDelayed(()->finishDesktop(attempt,retries-1),150);
        else Toast.makeText(this,ui.prefs.getBoolean("english",false)?"Icon play is off. Walking and chatting are still available.":"未开启桌面互动，仍可正常散步和聊天",Toast.LENGTH_SHORT).show();
    }
    protected void onSaveInstanceState(Bundle out){
        out.putBoolean("awaitingDesktop",awaitingDesktop);
        out.putBoolean("pendingOverlay",pending);
        out.putBoolean("opening",opening);
        super.onSaveInstanceState(out);
    }
    private android.speech.tts.TextToSpeech voice;
    private int voiceSession;
    private void silence(){
        voiceSession++;
        if(voice!=null){voice.stop();voice.shutdown();voice=null;}
    }
    void readAloud(String words,boolean english){
        silence();
        if(words.trim().isEmpty())return;
        if(getPackageManager().queryIntentServices(new Intent(android.speech.tts.TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE),0).isEmpty()){
            Toast.makeText(this,english?"Install an offline text-to-speech engine first":"系统没有朗读引擎，请先安装离线语音服务",Toast.LENGTH_LONG).show();
            return;
        }
        int session=voiceSession;
        voice=new android.speech.tts.TextToSpeech(this,status->new android.os.Handler(android.os.Looper.getMainLooper()).post(()->{
            if(session!=voiceSession||voice==null)return;
            try{
                if(status==0&&voice.setLanguage(english?java.util.Locale.US:java.util.Locale.SIMPLIFIED_CHINESE)>=0){
                    android.speech.tts.Voice chosen=voice.getVoice();
                    if(chosen!=null&&!chosen.isNetworkConnectionRequired()&&voice.speak(words,android.speech.tts.TextToSpeech.QUEUE_FLUSH,null,"read")==0)return;
                }
            }catch(Exception ignored){}
            silence();
            android.widget.Toast.makeText(this,english?"Install an offline system voice first":"请先安装对应语言的离线语音包",android.widget.Toast.LENGTH_LONG).show();
        }));
    }
    int skinSlot;
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        pending=state!=null&&state.getBoolean("pendingOverlay");
        opening=BuildConfig.MASCOTS_ONLY&&(state==null||state.getBoolean("opening"));
        awaitingDesktop=state!=null&&state.getBoolean("awaitingDesktop");
        FrameLayout frame = new FrameLayout(this);
        setContentView(frame);
        frame.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets pad=insets.getInsets(WindowInsets.Type.systemBars() |
                WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
            return WindowInsets.CONSUMED;
        });
        Vault.installDefault(this,getSharedPreferences("pet",0));
        ui=new Portal(this,this,null);
        if(android.os.Build.VERSION.SDK_INT>=33){
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        frame.addView(ui.web);
        if(state==null)showAssistant(getIntent());
        if(android.os.Build.VERSION.SDK_INT>=33 && !getSharedPreferences("pet",0).getBoolean("asked",false)){
            getSharedPreferences("pet",0).edit().putBoolean("asked",true).apply();
            askingNotifications=true;
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},4);
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(SystemTasks.permission(code,results))return;
        if(code==4){
            askingNotifications=false;
            if(ui!=null&&ui.visible)showOnOpen();
        }
    }
    @Override protected void onRestart(){
        super.onRestart();
        if(BuildConfig.MASCOTS_ONLY&&!pending&&!awaitingDesktop)opening=true;
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        showAssistant(intent);
        if(BuildConfig.MASCOTS_ONLY&&Intent.ACTION_MAIN.equals(intent.getAction())&&!pending)opening=true;
    }
    private void showAssistant(Intent i){
        if(!Intent.ACTION_ASSIST.equals(i.getAction()))return;
        boolean en=ui.prefs.getBoolean("english",false);
        new android.app.AlertDialog.Builder(this).setTitle("Rainling")
            .setMessage(en?"Use system voice input for a clock, calendar or other command?":"使用系统语音输入日历、闹钟或其他指令？")
            .setPositiveButton(en?"Speak":"说话",(d,w)->SystemTasks.assistant(this,ui,false))
            .setNegativeButton(en?"Type":"打字",null).show();
    }
    private void showOnOpen(){
        if(!opening||askingNotifications||isFinishing()||isDestroyed())return;
        opening=false;
        if(pending||Companion.live!=null||ui.prefs.getBoolean("emptyTeam",false)||!ui.prefs.getBoolean("showOnOpen",true))return;
        if(Settings.canDrawOverlays(this)){startPet();return;}
        if(ui.prefs.getBoolean("overlayExplained",false))return;
        boolean english=ui.prefs.getBoolean("english",false);
        new AlertDialog.Builder(this)
            .setTitle(english?"Show pets over other apps?":"让桌宠在桌面上散步？")
            .setMessage(english?"Allow Rainling to display over other apps, then return here to show your pets. You can also do this later from the home page.":"请在系统设置中为 Rainling 允许「显示在其他应用上层」或「悬浮窗」，返回后桌宠会自动出现。也可以稍后在首页点「放到桌面散步」。")
            .setNegativeButton(english?"Not now":"暂不",null)
            .setPositiveButton(english?"Settings":"去设置",(dialog,which)->requestOverlay())
            .show();
        ui.prefs.edit().putBoolean("overlayExplained",true).apply();
    }
    private void requestOverlay(){
        pending=true;
        try{
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));
        }catch(ActivityNotFoundException|SecurityException e){
            pending=false;
            Toast.makeText(this,ui.prefs.getBoolean("english",false)?"Allow Rainling to display over other apps in Settings":"请在系统设置中允许 Rainling 显示悬浮窗",Toast.LENGTH_LONG).show();
        }
    }
    private void startPet(){
        if(ui.prefs.getBoolean("emptyTeam",false))ui.prefs.edit().putBoolean("emptyTeam",false).apply();
        if(Companion.live==null)startForegroundService(new Intent(this,Companion.class));
    }
    void toggle(){
        if(Companion.live!=null){stopService(new Intent(this,Companion.class));return;}
        if(Settings.canDrawOverlays(this))startPet();else requestOverlay();
    }
    protected void onResume(){
        super.onResume();
        if(awaitingDesktop){awaitingDesktop=false;finishDesktop(++desktopAttempt,10);}
        if(pending){
            pending=false;
            opening=false;
            if(Settings.canDrawOverlays(this))startPet();
        }else showOnOpen();
        if(ui!=null){ui.visible=true;ui.event("sync","");}
    }
    protected void onPause(){silence();desktopAttempt++;if(ui!=null){ui.visible=false;ui.selecting(false);}super.onPause();}
    public void onBackPressed(){back();}
    private void back(){ui.web.evaluateJavascript("window.goBack && goBack()",r->{if(!"true".equals(r))moveTaskToBack(true);});}
    protected void onDestroy(){if(ui!=null)ui.dispose();super.onDestroy();}
    void pick(int slot){
        if(slot<0||slot>1)return;
        skinSlot=slot;
        startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),3);
    }
    protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        SystemTasks.voiceResult(ui,request,result,data);
        if(request!=3||result!=RESULT_OK||data==null||data.getData()==null)return;
        File tmp=new File(getCacheDir(),"skin.tmp");
        try(InputStream in=getContentResolver().openInputStream(data.getData());FileOutputStream out=new FileOutputStream(tmp)){
            byte[] buf=new byte[32768];int n,total=0;
            while((n=in.read(buf))>0){total+=n;if(total>12000000)throw new IOException();out.write(buf,0,n);}
            BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;
            BitmapFactory.decodeFile(tmp.getPath(),opt);
            if(opt.outWidth!=1536||(opt.outHeight!=1872&&opt.outHeight!=2288)||
                !("image/png".equals(opt.outMimeType)||"image/webp".equals(opt.outMimeType)))throw new IOException();
            if(!tmp.renameTo(new File(getFilesDir(),"skin"+skinSlot)))throw new IOException();
            getSharedPreferences("pet",0).edit().remove("hiddenSkin"+skinSlot).apply();
            Portal.all("skin","");
        }catch(Exception e){tmp.delete();Toast.makeText(this,ui.prefs.getBoolean("english",false)?"Choose a 1536×1872 or 1536×2288 PNG / WebP sprite sheet":"请选择 1536×1872 或 1536×2288 的 PNG / WebP 图集",Toast.LENGTH_LONG).show();}
    }
}
