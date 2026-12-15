package com.rainling.skypet;

import android.annotation.SuppressLint;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.*;
import android.graphics.Color;
import android.webkit.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

final class Portal {
    private static final String BASE="https://rainling.invalid/";
    static final Set<Portal> clients=new CopyOnWriteArraySet<>();
    static final Handler main=new Handler(Looper.getMainLooper());
    static volatile String memory="{}";
    static volatile boolean busy,choosing;
    static volatile long active=System.currentTimeMillis();
    static volatile int generation;
    final Context context;
    final SharedPreferences prefs;
    final Main activity;
    final Companion pet;
    final WebView web;
    volatile boolean visible,dead;
    @SuppressLint("SetJavaScriptEnabled")
    Portal(Context c, Main a, Companion p){
        context=c;activity=a;pet=p;
        prefs=c.getSharedPreferences("pet",0);
        web=new WebView(c);
        web.setBackgroundColor(p==null?Color.rgb(247,246,252):Color.TRANSPARENT);
        web.setVerticalScrollBarEnabled(false);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setImportantForAutofill(WebView.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings ws=web.getSettings();
        ws.setAllowFileAccess(false);ws.setAllowContentAccess(false);
        ws.setJavaScriptEnabled(true);ws.setDomStorageEnabled(false);
        ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
        ws.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                Uri uri=req.getUrl();
                String path=uri.getLastPathSegment();
                if(uri.toString().startsWith(BASE)&&path!=null&&path.matches("[a-zA-Z0-9_.-]+")){
                    try{
                        if(path.matches("skin[01]")){
                            File f=new File(c.getFilesDir(),path);
                            return new WebResourceResponse("image/png",null,new FileInputStream(f));
                        }
                        String mime=path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":
                            path.endsWith(".css")?"text/css":path.endsWith(".svg")?"image/svg+xml":path.endsWith(".webp")?"image/webp":"image/png";
                        return new WebResourceResponse(mime,"UTF-8",c.getAssets().open(path));
                    }catch(Exception ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            public boolean onConsoleMessage(ConsoleMessage msg){
                if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
                    android.util.Log.e("Rainling","Page error at line "+msg.lineNumber()+" of "+msg.sourceId());
                return true;
            }
        });
        clients.add(this);
        web.addJavascriptInterface(this,"Phone");
        web.loadUrl(BASE+"index.html");
    }
    void dispose(){
        dead=true;clients.remove(this);web.removeJavascriptInterface("Phone");web.destroy();
    }
    void event(String name,String data){
        main.post(()->{if(!dead)web.evaluateJavascript("window.receive && receive("+JSONObject.quote(name)+","+JSONObject.quote(data)+")",null);});
    }
    static void all(String name,String data){for(Portal v:clients)v.event(name,data);}
    @JavascriptInterface public boolean floating(){return pet!=null;}
    @JavascriptInterface public String geometry(){return pet!=null?pet.metrics():"";}
    @JavascriptInterface public void mode(String mode){if(pet!=null)main.post(()->{if(!dead)pet.show(mode);});}
    @JavascriptInterface public void move(double value){if(pet!=null)main.post(()->pet.walk(value));}
    @JavascriptInterface public void playAt(double left,double top){
        if(pet==null||!Double.isFinite(left)||!Double.isFinite(top))return;
        main.post(()->{
            if(dead||pet!=Companion.live||pet.down||!"pet".equals(pet.mode))return;
            pet.x=pet.limit((int)Math.round(left*pet.density),pet.width-pet.side);
            pet.y=pet.limit((int)Math.round(top*pet.density),pet.height-pet.side);
            pet.layout();
        });
    }
    @JavascriptInterface public String state(){
        try{
            JSONObject o=new JSONObject();
            JSONArray tastes=new JSONArray();
            for(int i=0;i<10;i++)tastes.put(prefs.getString("taste"+i,""));
            o.put("play",prefs.getBoolean("play",false)).put("deskReady",Desktop.connected!=null).put("density",context.getResources().getDisplayMetrics().density);
            o.put("selecting",choosing).put("continuous",prefs.getBoolean("continuous",false));
            o.put("tastes",tastes).put("social",prefs.getBoolean("social",true))
             .put("share",prefs.getBoolean("share",true)).put("mask",prefs.getInt("mask",0));
            o.put("uniform",prefs.getInt("uniform",0)).put("role",prefs.getInt("role",0)).put("size",prefs.getInt("size",100)).put("gap",prefs.getInt("gap",45))
             .put("walk",prefs.getBoolean("walk",true)).put("auto",prefs.getBoolean("auto",false))
             .put("provider",prefs.getString("provider","离线")).put("model",prefs.getString("model",""))
             .put("deep",prefs.contains("DeepSeek")).put("open",prefs.contains("OpenAI"))
             .put("float",Companion.live!=null).put("nav",Navigation.connected!=null).put("busy",busy)
             .put("skin",new File(context.getFilesDir(),"skin"+prefs.getInt("role",0)).isFile())
             .put("generation",generation).put("mem",new JSONObject(memory));
            return o.toString();
        }catch(Exception ex){return "{}";}
    }
    @JavascriptInterface public void change(String key,int value){
        SharedPreferences.Editor edit=prefs.edit();
        switch(key){
            case "mask": edit.putInt(key,value&1023&~(1<<prefs.getInt("role",0)));break;
            case "continuous": case "social": case "share":edit.putBoolean(key,value!=0);break;
            case "role": if(value<0||value>9)return;
                int mask=prefs.getInt("mask",0);
                if((mask&(1<<value))!=0)edit.putInt("mask",(mask&~(1<<value))|(1<<prefs.getInt("role",0)));
                edit.putInt(key,value);generation++;busy=false;break;
            case "uniform": if(value<0||value>2)return;edit.putInt(key,value);break;
            case "size":edit.putInt(key,Math.max(60,Math.min(200,value)));break;
            case "gap":edit.putInt(key,Math.max(5,Math.min(300,value)));break;
            case "play":
                if(activity==null||value!=0&&Desktop.connected==null)return;
                edit.putBoolean(key,value!=0);break;
            case "walk":case "auto":edit.putBoolean(key,value!=0);break;
            default:return;
        }
        edit.apply();active=System.currentTimeMillis();
        main.post(()->{
            if("size".equals(key)&&Companion.live!=null)Companion.live.refresh();
            if(("play".equals(key)||"walk".equals(key))&&Desktop.connected!=null)Desktop.connected.resend();
            all("sync","");
        });
    }
    @JavascriptInterface public String configure(String service,String model,String token){
        if(activity==null)return "请在首页配置";
        try{
            if(service.equals("DeepSeek")||service.equals("OpenAI")){
                if(model.trim().isEmpty())return "请填写模型名称";
                if(!token.isEmpty())Vault.save(prefs,service,token);
                if(!prefs.contains(service))return "请先输入 API Key";
                Vault.load(prefs,service);
            }else if(!service.equals("离线")&&!service.equals("Luna"))return "不支持的服务";
            prefs.edit().putString("provider",service).putString("model",model.trim()).apply();
            generation++;memory="{}";busy=false;all("sync","");return "";
        }catch(Exception ex){return "密钥保存失败，请重新输入";}
    }
    @JavascriptInterface public void removeKey(String service){
        if(activity==null||(!"OpenAI".equals(service)&&!"DeepSeek".equals(service)))return;
        prefs.edit().remove(service).apply();
        if(service.equals(prefs.getString("provider","")))configure("离线","","");
        all("sync","");
    }
    @JavascriptInterface public void command(String cmd){
        main.post(()->{
            if(dead)return;
            if("scan".equals(cmd)&&Desktop.connected!=null)Desktop.connected.resend();
            if("stop".equals(cmd))context.stopService(new Intent(context,Companion.class));
            if("bottom".equals(cmd)&&pet!=null){pet.pinned=false;pet.show("pet");pet.refresh();}
            if("main".equals(cmd))context.startActivity(new Intent(context,Main.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            if(activity==null)return;
            if("toggle".equals(cmd))activity.toggle();
            if("desktopAccess".equals(cmd))activity.requestDesktop();
            if("access".equals(cmd))activity.startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
            int role=prefs.getInt("role",0);
            if("pick".equals(cmd))activity.pick(role);
            if("reset".equals(cmd)&&role<2){new File(context.getFilesDir(),"skin"+role).delete();all("skin","");}
        });
    }
    @JavascriptInterface public String operate(String step){
        if(step.equals("battery"))return String.valueOf(context.getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY));
        if(Arrays.asList("up","down","back","home").contains(step)){
            Navigation n=Navigation.connected;
            if(n==null)return "access";
            return n.navigate(step)?"ok":"no";
        }
        Intent intent;
        switch(step){
            case "calculator":intent=Intent.makeMainSelectorActivity(Intent.ACTION_MAIN,Intent.CATEGORY_APP_CALCULATOR);break;
            case "settings":intent=new Intent(Settings.ACTION_SETTINGS);break;
            case "browser":intent=Intent.makeMainSelectorActivity(Intent.ACTION_MAIN,Intent.CATEGORY_APP_BROWSER);break;
            case "calendar":intent=Intent.makeMainSelectorActivity(Intent.ACTION_MAIN,Intent.CATEGORY_APP_CALENDAR);break;
            case "filemanager":intent=new Intent(Intent.ACTION_VIEW).setType("vnd.android.document/directory");break;
            case "clock":intent=new Intent(AlarmClock.ACTION_SHOW_ALARMS);break;
            case "notepad":intent=new Intent("android.intent.action.CREATE_NOTE");break;
            default:return "no";
        }
        try{context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));return "ok";}
        catch(Exception e){return "no";}
    }
    @JavascriptInterface public boolean idle(){
        return (pet!=null||(Companion.live==null&&visible))&&!busy&&System.currentTimeMillis()-active>=120000;
    }
    @JavascriptInterface public void touch(){active=System.currentTimeMillis();}
    @JavascriptInterface public boolean acquire(int gen){
        synchronized(Portal.class){
            if(gen!=generation||busy)return false;
            busy=true;touch();all("sync","");return true;
        }
    }
    @JavascriptInterface public void commit(int gen,String data,String eventName){
        if(gen!=generation)return;
        memory=data;
        if("reply".equals(eventName)||"announce".equals(eventName))busy=false;
        if("clear".equals(eventName)){generation++;busy=false;}
        all(eventName,"");
    }
    @JavascriptInterface public void selecting(boolean value){
        if(activity==null||choosing==value)return;
        choosing=value;
        for(Portal v:clients)if(v.pet!=null)v.event("sync","");
    }
    @JavascriptInterface public void taste(int id,String value){
        if(id<0||id>9||value.length()>80)return;
        prefs.edit().putString("taste"+id,value).apply();all("sync","");
    }
    @JavascriptInterface public void paint(String data){
        if(pet!=null&&data.length()<6000)main.post(()->{if(!dead)pet.partners.paint(data);});
    }
    @JavascriptInterface public void focus(int id,double nx,double ny){
        if(pet==null||id<0||id>9)return;
        main.post(()->{
            if(dead||(prefs.getInt("mask",0)&(1<<id))==0)return;
            pet.x=pet.limit(pet.partners.px(nx),pet.width-pet.side);
            pet.y=pet.limit(pet.partners.px(ny),pet.height-pet.side);
            pet.pinned=pet.y<pet.height-pet.side;
            change("role",id);
            pet.show("pet");
            main.postDelayed(()->{if(!dead)pet.show("chat");},170);
        });
    }
    @JavascriptInterface public void meet(String body,int ticket){
        if(pet==null||dead||body.length()>20000||!prefs.getBoolean("social",true))return;
        String service=prefs.getString("provider","");
        new Thread(()->{
            String result=Vault.ask(context,prefs,service,body);
            if(!dead)event("socialResult",ticket+"|"+result);
        },"rainling-meet").start();
    }
    @JavascriptInterface public void request(String body,int gen){
        if(gen!=generation||!busy||body.length()>160000)return;
        String service=prefs.getString("provider","");
        new Thread(()->{
            String result=Vault.ask(context,prefs,service,body);
            if(gen!=generation)return;
            if(dead){busy=false;all("sync","");return;}
            event("response",gen+"|"+result);
        },"rainling-chat").start();
    }
}
