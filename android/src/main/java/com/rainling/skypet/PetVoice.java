package com.rainling.skypet;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.speech.*;
import android.view.*;
import android.widget.*;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.Locale;

// A foreground, non-exported dialog owns each one-shot recognition session.
// Return only to the initiating editor and never replay a result after a role switch.
public final class PetVoice extends Activity {
    private static final int MIC=41,SYSTEM=42;
    private static WeakReference<Portal> owner=new WeakReference<>(null);
    private static int ticket;
    private int id,gen,serial;
    private Portal source;
    private boolean en,external,requesting,started,delivered;
    private TextView hint;
    private Button retry,system;
    private SpeechRecognizer recognizer;
    private final Runnable timeout=()->error(en?"Timed out. Try again.":"没有听清，请再试一次。");
    private final Runnable grantTimeout=()->{
        requesting=false;
        error(en?"Microphone access required.":"请在系统设置中允许麦克风权限。");
    };

    static boolean active(){return owner.get()!=null;}
    static void open(Portal p){
        if(active())return;
        owner=new WeakReference<>(p);
        int token=++ticket;
        if(p.pet!=null)p.pet.chat.voiceDialog(true);
        try{
            Intent i=new Intent(p.context,PetVoice.class).putExtra("id",token).putExtra("generation",Portal.generation);
            if(p.activity==null)i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            p.context.startActivity(i);
            // Some vendors silently suppress launches from overlays.
            Portal.main.postDelayed(()->{
                if(ticket==token&&owner.get()==p&&!launched){
                    release(p);
                    p.event("voiceUnavailable","");
                }
            },3000);
        }catch(RuntimeException e){release(p);p.event("voiceUnavailable","");}
    }
    private static boolean launched;
    private static void release(Portal p){
        if(owner.get()!=p)return;
        owner.clear();launched=false;
        if(!p.dead&&p.pet!=null)p.pet.chat.voiceDialog(false);
    }
    private boolean valid(){
        return !delivered&&!isFinishing()&&source!=null&&!source.dead&&ticket==id&&gen==Portal.generation;
    }
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private Button button(LinearLayout parent,String label,Runnable action){
        Button b=new Button(this);
        b.setAllCaps(false);b.setTextSize(14);b.setTextColor(Color.rgb(74,51,133));
        b.setMinWidth(0);b.setMinimumWidth(0);b.setPadding(0,0,0,0);
        b.setText(label);b.setOnClickListener(v->action.run());
        GradientDrawable bg=new GradientDrawable();bg.setColor(Color.rgb(240,236,255));bg.setCornerRadius(dp(15));b.setBackground(bg);
        boolean row=parent.getOrientation()==LinearLayout.HORIZONTAL;
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(row?0:-1,dp(44),row?1:0);
        lp.setMargins(dp(3),dp(3),dp(3),dp(3));parent.addView(b,lp);return b;
    }
    private void row(LinearLayout box,String[] cn,String[] english){
        LinearLayout line=new LinearLayout(this);box.addView(line);
        for(int n=0;n<cn.length;n++){
            String label=en?english[n]:cn[n];
            button(line,label,()->deliver(label));
        }
    }
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        id=getIntent().getIntExtra("id",-1);gen=getIntent().getIntExtra("generation",-1);
        source=owner.get();
        if(!valid()||saved!=null){finish();return;}
        launched=true;
        en=source.prefs.getBoolean("english",false);
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(17),dp(21),dp(17),dp(15));
        TextView title=new TextView(this);title.setText(en?"Pet commands":"桌宠口令");title.setTextSize(20);
        title.setTextColor(Color.rgb(48,37,76));title.setGravity(Gravity.CENTER);box.addView(title);
        hint=new TextView(this);hint.setTextSize(14);hint.setGravity(Gravity.CENTER);
        hint.setPadding(dp(4),dp(10),dp(4),dp(14));hint.setTextColor(Color.rgb(89,79,117));box.addView(hint);
        row(box,new String[]{"往左走","停下","往右走"},new String[]{"Left","Stop","Right"});
        row(box,new String[]{"比心","挥手","歪头"},new String[]{"Heart","Wave","Tilt"});
        retry=button(box,en?"Try again":"再试一次",this::listen);
        system=button(box,en?"System dictation · may use network":"系统语音输入 · 可能联网",this::systemInput);
        retry.setVisibility(View.GONE);system.setVisibility(View.GONE);
        Button cancel=button(box,en?"Cancel":"取消",this::finish);cancel.setBackgroundColor(Color.TRANSPARENT);
        ScrollView scroll=new ScrollView(this);scroll.addView(box);setContentView(scroll);
        Window w=getWindow();GradientDrawable bg=new GradientDrawable();bg.setColor(Color.WHITE);bg.setCornerRadius(dp(24));
        w.setBackgroundDrawable(bg);w.setLayout(Math.min(dp(334),getResources().getDisplayMetrics().widthPixels-dp(32)),WindowManager.LayoutParams.WRAP_CONTENT);
        setFinishOnTouchOutside(true);
    }
    private Intent language(String action){
        return new Intent(action).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE,en?"en-US":"zh-CN")
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
    }
    private boolean offline(){
        try{return Build.VERSION.SDK_INT>=31&&SpeechRecognizer.isOnDeviceRecognitionAvailable(this);}
        catch(RuntimeException e){return false;}
    }
    private void error(String text){
        stopListening();
        if(isFinishing()||hint==null)return;
        hint.setText(text);retry.setVisibility(offline()?View.VISIBLE:View.GONE);
        system.setVisibility(language(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).resolveActivity(getPackageManager())==null?View.GONE:View.VISIBLE);
    }
    private void systemInput(){
        stopListening();
        try{external=true;startActivityForResult(language(RecognizerIntent.ACTION_RECOGNIZE_SPEECH),SYSTEM);}
        catch(RuntimeException e){external=false;error(en?"Use keyboard dictation.":"请使用键盘语音输入。");}
    }
    private void deliver(String words){
        if(valid()&&words!=null&&!words.trim().isEmpty()){
            delivered=true;
            source.event("petVoice",words.trim());
        }
        finish();
    }
    private void result(ArrayList<String> list){
        if(list==null||list.isEmpty()||list.get(0).trim().isEmpty())timeout.run();
        else deliver(list.get(0));
    }
    @Override protected void onActivityResult(int code,int status,Intent data){
        super.onActivityResult(code,status,data);
        if(code==SYSTEM){
            external=false;
            if(status==RESULT_OK&&data!=null)result(data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS));
            else finish();
        }
    }
    private void listen(){
        if(!valid()){finish();return;}
        stopListening();
        retry.setVisibility(View.GONE);system.setVisibility(View.GONE);
        if(!offline()){
            error(en?"Offline recognition unavailable. Tap a command or use keyboard dictation.":"系统没有离线语音服务。可直接点动作，或使用输入法语音。");return;
        }
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
            hint.setText(en?"Allow microphone access for this command.":"请允许麦克风权限，仅听这一次口令。");
            requesting=true;Portal.main.postDelayed(grantTimeout,20000);
            requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},MIC);return;
        }
        final int turn=serial;
        hint.setText(en?"Starting offline recognition…":"正在启动离线识别…");
        Portal.main.postDelayed(timeout,8000);
        try{
            recognizer=SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            recognizer.setRecognitionListener(new RecognitionListener(){
                boolean current(){return turn==serial&&valid();}
                public void onReadyForSpeech(Bundle info){
                    if(!current())return;
                    hint.setText(en?"Say “walk left” or “heart”":"请说「往左走」或「比心」");
                    Portal.main.removeCallbacks(timeout);Portal.main.postDelayed(timeout,10000);
                }
                public void onBeginningOfSpeech(){}
                public void onEndOfSpeech(){}
                public void onRmsChanged(float v){}
                public void onBufferReceived(byte[] bytes){}
                public void onEvent(int i,Bundle b){}
                public void onResults(Bundle b){if(current())result(b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION));}
                public void onPartialResults(Bundle b){
                    if(!current())return;
                    ArrayList<String> list=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if(list!=null&&!list.isEmpty())hint.setText(list.get(0));
                }
                public void onError(int code){
                    if(!current())return;
                    if(code==7||code==6)timeout.run();
                    else error(en?"Offline voice unavailable. Check your language pack.":"离线语音不可用，请检查系统语音包或使用下方动作。");
                }
            });
            recognizer.startListening(language(RecognizerIntent.ACTION_RECOGNIZE_SPEECH));
        }catch(RuntimeException e){error(en?"Offline recognition failed.":"无法启动离线语音识别。");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(code,permissions,grants);
        if(code!=MIC||!requesting)return;
        requesting=false;Portal.main.removeCallbacks(grantTimeout);
        if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)listen();
        else error(en?"Microphone access denied. You can tap an action.":"未允许麦克风，可直接点动作。");
    }
    private void stopListening(){
        serial++;Portal.main.removeCallbacks(timeout);
        SpeechRecognizer old=recognizer;recognizer=null;
        if(old!=null){try{old.cancel();}finally{old.destroy();}}
    }
    @Override protected void onResume(){
        super.onResume();
        if(!started&&valid()){started=true;listen();}
    }
    @Override protected void onPause(){
        stopListening();
        if(!external&&!requesting&&!isFinishing())finish();
        super.onPause();
    }
    @Override protected void onDestroy(){
        Portal.main.removeCallbacks(grantTimeout);stopListening();
        if(source!=null&&ticket==id)release(source);
        super.onDestroy();
    }
}
