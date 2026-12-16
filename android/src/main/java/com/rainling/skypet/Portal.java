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
    // Leave IDs stable across upgrades. 0/1 mascots, 2/3/9 novel characters.
    private static final int ROUTES=BuildConfig.PIXEL?5:2;
    private static final int MOBILE_MASK=BuildConfig.PIXEL?31:BuildConfig.MASCOTS_ONLY?3:(1<<0)|(1<<1)|(1<<2)|(1<<3)|(1<<9);
    private static boolean available(int id){
        return id>=0 && id<10 && (MOBILE_MASK&(1<<id))!=0;
    }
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
    final boolean chatOnly;
    volatile boolean visible,dead;
    Portal(Context c, Main a, Companion p){this(c,a,p,false);}
    @SuppressLint("SetJavaScriptEnabled")
    Portal(Context c, Main a, Companion p,boolean chatOnly){
        this.chatOnly=chatOnly;
        context=c;activity=a;pet=p;
        prefs=c.getSharedPreferences("pet",0);
        int previous=prefs.getInt("role",BuildConfig.PIXEL?2:0),role=available(previous)?previous:0;
        int mask=prefs.getInt("mask",0),kept=prefs.getBoolean("emptyTeam",false)?0:mask&MOBILE_MASK&~(1<<role);
        if(!prefs.contains("role")||previous!=role||mask!=kept)prefs.edit().putInt("role",role).putInt("mask",kept).apply();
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
    @JavascriptInterface public void scheduleTask(String json,int gen){
        if(json!=null&&json.length()<2048&&validRequest(gen))main.post(()->SystemTasks.handle(this,gen,json));
    }
    @JavascriptInterface public void releaseTask(int gen){
        synchronized(Portal.class){if(validRequest(gen)){busy=false;all("sync","");}}
    }
    @JavascriptInterface public void dismissIme(){
        main.post(()->{
            if(dead||!web.isAttachedToWindow())return;
            context.getSystemService(android.view.inputmethod.InputMethodManager.class)
                .hideSoftInputFromWindow(web.getWindowToken(),0);
        });
    }
    @JavascriptInterface public void voice(){
        main.post(()->{if(!dead&&web.isAttachedToWindow()&&(visible||chatOnly))PetVoice.open(this);});
    }
    @JavascriptInterface public void quickGesture(int gen,String action){
        if(gen==generation&&!dead&&action!=null&&action.matches("left|right|stride|stop|heart|wave|nod|tilt|shake|sit|nap|stretch")){
            touch();
            all("gesture",action);
        }
    }
    @JavascriptInterface public void assist(boolean role){
        main.post(()->{if(!dead&&visible&&activity!=null)SystemTasks.assistant(activity,this,role);});
    }
    void dispose(){
        SystemTasks.detach(this);
        dead=true;clients.remove(this);web.removeJavascriptInterface("Phone");web.destroy();
    }
    void event(String name,String data){
        main.post(()->{if(!dead)web.evaluateJavascript("window.receive && receive("+JSONObject.quote(name)+","+JSONObject.quote(data)+")",null);});
    }
    static void all(String name,String data){for(Portal v:clients)v.event(name,data);}
    @JavascriptInterface public boolean floating(){return pet!=null;}
    @JavascriptInterface public boolean chatOnly(){return chatOnly;}
    @JavascriptInterface public String geometry(){return pet!=null?(chatOnly?pet.chat.metrics():pet.metrics()):"";}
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
    private boolean water(){return BuildConfig.WATER_ENABLED&&Water555.enabled(context.getPackageName());}
    private final java.util.concurrent.atomic.AtomicBoolean listing=new java.util.concurrent.atomic.AtomicBoolean();
    @JavascriptInterface public boolean listWaterModels(int ticket,String entered){
        if(!water()||activity==null||dead||entered.length()>520||!listing.compareAndSet(false,true))return false;
        new Thread(()->{
            try{
                String result=Vault.models(context,prefs,entered.trim());
                if(!dead)event("waterModels",ticket+"|"+result);
            }finally{listing.set(false);}
        },"rainling-models").start();
        return true;
    }
    private boolean separate(){
        return BuildConfig.MASCOTS_ONLY&&prefs.getBoolean("perPet",false);
    }
    private String suffix(int id){
        return separate()&&id>=0&&id<ROUTES&&prefs.contains("provider"+id)?String.valueOf(id):"";
    }
    private String serviceFor(int id){
        String vendor=prefs.getString("provider"+suffix(id),"离线");
        if("Luna".equals(vendor))return vendor;
        if(!("DeepSeek".equals(vendor)||"OpenAI".equals(vendor)||Water555.NAME.equals(vendor)&&water()))return "离线";
        return prefs.contains(vendor)?vendor:"离线";
    }
    private String modelFor(int id){
        return "离线".equals(serviceFor(id))?"":prefs.getString("model"+suffix(id),"");
    }
    private void resetModels(){
        generation++;memory="{}";busy=false;active=System.currentTimeMillis();all("modelsChanged","");
    }
    @JavascriptInterface public boolean splitModels(boolean enable){
        if(activity==null||!BuildConfig.MASCOTS_ONLY)return false;
        if(enable==separate())return true;
        SharedPreferences.Editor edit=prefs.edit().putBoolean("perPet",enable);
        if(enable)for(int i=0;i<ROUTES;i++)if(!prefs.contains("provider"+i)){
            edit.putString("provider"+i,serviceFor(-1)).putString("model"+i,modelFor(-1));
        }
        if(!edit.commit())return false;
        resetModels();
        return true;
    }
    @JavascriptInterface public String state(){
        try{
            JSONObject o=new JSONObject();
            if(water())o.put("waterEnabled",true).put("waterSaved",prefs.contains(Water555.NAME))
                .put("waterModel",prefs.getString("waterModel",Water555.DEFAULT));
            JSONArray tastes=new JSONArray();
            for(int i=0;i<10;i++)tastes.put(prefs.getString("taste"+i,""));
            int actor=prefs.getInt("role",0);
            JSONArray pairs=new JSONArray();
            for(int id=0;id<ROUTES;id++)pairs.put(new JSONObject().put("provider",serviceFor(id)).put("model",modelFor(id)));
            o.put("duoRoutes",BuildConfig.MASCOTS_ONLY).put("perPet",separate()).put("routes",pairs);
            o.put("quietUntil",prefs.getLong("quietUntil",0)).put("saver",prefs.getBoolean("saver",false))
                .put("callLimit",prefs.getInt("callLimit",0)).put("hasSkin",new File(context.getFilesDir(),"skin"+actor).isFile());
            o.put("chatRounds",prefs.getInt("chatRounds",30));
            o.put("bones",prefs.getBoolean("bones",true));
            o.put("english",prefs.getBoolean("english",false));
            if(BuildConfig.MASCOTS_ONLY)o.put("showOnOpen",prefs.getBoolean("showOnOpen",true));
            o.put("manual",prefs.getBoolean("manual",false)).put("marking",Companion.live!=null&&Companion.live.marking)
                .put("landmarks",prefs.getString("landmarks","[]"));
            o.put("play",prefs.getBoolean("play",false)).put("deskReady",Desktop.connected!=null).put("density",context.getResources().getDisplayMetrics().density);
            o.put("selecting",choosing).put("continuous",prefs.getBoolean("continuous",true)).put("idle",prefs.getBoolean("idle",true));
            o.put("tastes",tastes).put("social",prefs.getBoolean("social",true))
             .put("share",prefs.getBoolean("share",true)).put("mask",prefs.getInt("mask",0)).put("emptyTeam",prefs.getBoolean("emptyTeam",false));
            o.put("uniform",prefs.getInt("uniform",0)).put("role",prefs.getInt("role",0)).put("size",prefs.getInt("size",100)).put("gap",prefs.getString("stillSeconds",String.valueOf(prefs.getInt("gap",60))))
             .put("walk",prefs.getBoolean("walk",true)).put("auto",prefs.getBoolean("auto",false))
             .put("provider",serviceFor(actor)).put("model",modelFor(actor))
             .put("deep",prefs.contains("DeepSeek")).put("open",prefs.contains("OpenAI"))
             .put("float",Companion.live!=null).put("nav",Navigation.connected!=null).put("busy",busy)
             .put("skin",!prefs.getBoolean("hiddenSkin"+actor,false)&&new File(context.getFilesDir(),"skin"+prefs.getInt("role",0)).isFile())
             .put("generation",generation).put("mem",new JSONObject(memory));
            return o.toString();
        }catch(Exception ex){return "{}";}
    }
    @JavascriptInterface public String localCopy(){
        return activity==null?"":prefs.getString("duoCopy","");
    }
    @JavascriptInterface public boolean keepCopy(String data){
        return activity!=null&&data!=null&&data.length()<=(BuildConfig.PIXEL?60000:40000)&&prefs.edit().putString("duoCopy",data).commit();
    }
    @JavascriptInterface public boolean restoreCast(String snapshot){
        if(!BuildConfig.PIXEL||activity==null||busy||snapshot==null||snapshot.length()>60000)return false;
        try{
            JSONObject data=new JSONObject(snapshot);
            JSONArray books=data.getJSONArray("books"), styles=data.getJSONArray("styles");
            int count=books.length();
            if((count!=2&&count!=3&&count!=5)||styles.length()!=count||data.getInt("version")!=1)return false;
            SharedPreferences.Editor edit=prefs.edit();
            for(int i=0;i<count;i++){
                String book=books.getString(i),taste=styles.getString(i);
                if(book.length()>8000||taste.length()>80)return false;
                edit.putString("journal"+i,book).putString("taste"+i,taste);
            }
            boolean saved=edit.commit();
            if(saved)all("sync","");
            return saved;
        }catch(JSONException invalid){return false;}
    }
    @JavascriptInterface public boolean restoreCopy(String first,String second,String a,String b){
        if(activity==null||busy||first==null||second==null||a==null||b==null||first.length()>8000||second.length()>8000||a.length()>80||b.length()>80)return false;
        boolean saved=prefs.edit().putString("journal0",first).putString("journal1",second)
            .putString("taste0",a).putString("taste1",b).commit();
        all("sync","");
        return saved;
    }
    @JavascriptInterface public void readAloud(String words){
        if(activity==null||words==null||words.length()>2000)return;
        main.post(()->{if(!dead&&visible)activity.readAloud(words,prefs.getBoolean("english",false));});
    }
    @JavascriptInterface public String journal(int id){
        return available(id)?prefs.getString("journal"+id,""):"";
    }
    @JavascriptInterface public void saveJournal(int id,String data){
        if(!available(id)||data==null||data.length()>8000)return;
        prefs.edit().putString("journal"+id,data).apply();
        main.post(()->all("sync",""));
    }
    @JavascriptInterface public void stillTime(String seconds){
        if(seconds==null||!seconds.matches("[1-9][0-9]*"))return;
        prefs.edit().putString("stillSeconds",seconds).apply();
        main.post(()->all("sync",""));
    }
    @JavascriptInterface public void change(String key,int value){
        SharedPreferences.Editor edit=prefs.edit();
        switch(key){
            case "saver":edit.putBoolean(key,value!=0);break;
            case "quietUntil":if(value!=0&&value!=25&&value!=50)return;edit.putLong(key,value==0?0:System.currentTimeMillis()+60000L*value);break;
            case "callLimit":if(value!=0&&value!=10&&value!=30&&value!=100)return;edit.putInt(key,value);break;
            case "hideSkin":edit.putBoolean("hiddenSkin"+prefs.getInt("role",0),value!=0);break;
            case "removeLeader": {
                if(activity==null||prefs.getBoolean("emptyTeam",false))return;
                int current=prefs.getInt("role",0);
                int companions=prefs.getInt("mask",0)&MOBILE_MASK&~(1<<current);
                if(companions==0){
                    if(value!=-1)return;
                    edit.putBoolean("emptyTeam",true).putInt("mask",0);
                    command("stop");
                }else{
                    if(!available(value)||(companions&(1<<value))==0)return;
                    edit.putInt("role",value).putInt("mask",companions&~(1<<value));
                    generation++;busy=false;
                }
                break;
            }
            case "mask": edit.putBoolean("emptyTeam",false).putInt(key,value&MOBILE_MASK&~(1<<prefs.getInt("role",0)));break;
            case "idle": case "showOnOpen": case "bones": case "english": case "continuous": case "social": case "share":edit.putBoolean(key,value!=0);break;
            case "role": if(!available(value))return;
                int mask=prefs.getInt("mask",0);
                if((mask&(1<<value))!=0)edit.putInt("mask",(mask&~(1<<value))|(1<<prefs.getInt("role",0)));
                edit.putBoolean("emptyTeam",false).putInt(key,value);generation++;busy=false;break;
            case "uniform": if(value<0||value>2)return;edit.putInt(key,value);break;
            case "chatRounds":if(value!=5&&value!=15&&value!=30&&value!=60)return;edit.putInt(key,value);break;
            case "size":edit.putInt(key,Math.max(60,Math.min(200,value)));break;
            case "play":
                if(activity==null||value!=0&&Desktop.connected==null&&!prefs.getBoolean("manual",false))return;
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
        return configurePet(-1,service,model,token);
    }
    @JavascriptInterface public String configurePet(int id,String service,String model,String token){
        if(id< -1||id>=ROUTES||separate()!=(id>=0))return "请重新打开设置";
        if(activity==null)return "请在首页配置";
        try{
            boolean relay=Water555.NAME.equals(service)&&water();
            if(relay){
                model=model.trim();
                if(model.isEmpty())model=Water555.DEFAULT;
                if(!Water555.validModel(model))return "请填写模型名称";
                if(!token.isEmpty())token=Water555.token(token);
            }
            if(service.equals("DeepSeek")||service.equals("OpenAI")||relay){
                if(!Water555.validModel(model.trim()))return "请填写模型名称";
                if(!token.isEmpty())Vault.save(prefs,service,token);
                if(!prefs.contains(service))return "请先输入 API Key";
                Vault.load(prefs,service);
            }else if(!service.equals("离线")&&!service.equals("Luna"))return "不支持的服务";
            String slot=id<0?"":String.valueOf(id);
            SharedPreferences.Editor choice=prefs.edit().putString("provider"+slot,service).putString("model"+slot,model.trim());
            if(relay)choice.putString("waterModel",model);
            if(!choice.commit())return "设置保存失败";
            resetModels();return "";
        }catch(Exception ex){return "密钥保存失败，请重新输入";}
    }
    @JavascriptInterface public void removeKey(String service){
        if(activity==null||(!"OpenAI".equals(service)&&!"DeepSeek".equals(service)&&!(water()&&Water555.NAME.equals(service))))return;
        SharedPreferences.Editor editor=prefs.edit().remove(service);
        for(String slot:BuildConfig.PIXEL?new String[]{"","0","1","2","3","4"}:new String[]{"","0","1"})if(service.equals(prefs.getString("provider"+slot,"")))
            editor.putString("provider"+slot,"离线").putString("model"+slot,"");
        editor.apply();resetModels();
    }
    @JavascriptInterface public void saveMarks(String data){
        if(pet==null||chatOnly||!pet.marking||data==null||data.length()>4096)return;
        prefs.edit().putString("landmarks",data).apply();
        all("sync","");
    }
    @JavascriptInterface public void command(String cmd){
        main.post(()->{
            if(dead)return;
            if("scan".equals(cmd)&&Desktop.connected!=null)Desktop.connected.resend();
            if("stop".equals(cmd))context.stopService(new Intent(context,Companion.class));
            if("bottom".equals(cmd)&&pet!=null){pet.pinned=false;pet.show("pet");pet.refresh();}
            if("main".equals(cmd)){
                try{
                    context.startActivity(new Intent(context,Main.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
                    if(pet!=null)pet.show("pet");
                }catch(RuntimeException failure){
                    android.widget.Toast.makeText(context,"Rainling · "+(prefs.getBoolean("english",false)?"Open from launcher":"请从桌面打开应用"),android.widget.Toast.LENGTH_SHORT).show();
                }
                return;
            }
            if(activity==null)return;
            if("markIcons".equals(cmd)){
                Companion target=Companion.live;
                if(target==null){activity.toggle();return;}
                target.marking=true;target.show("pet");all("sync","");
                activity.moveTaskToBack(true);return;
            }
            if("autoIcons".equals(cmd)||"clearIcons".equals(cmd)){
                if(Companion.live!=null)Companion.live.marking=false;
                SharedPreferences.Editor e=prefs.edit().putBoolean("manual",false).putBoolean("play",false);
                if("clearIcons".equals(cmd))e.remove("landmarks");
                e.apply();all("sync","");return;
            }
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
    private static long reminderDue;
    @JavascriptInterface public void reminder(int minutes){
        synchronized(Portal.class){
            if(minutes>=-1&&minutes<=999)reminderDue=minutes<=0?0:System.currentTimeMillis()+minutes*60000L;
        }
    }
    @JavascriptInterface public boolean takeReminder(){
        synchronized(Portal.class){
            if(dead||busy||reminderDue==0||System.currentTimeMillis()<reminderDue||
                (pet==null&&(Companion.live!=null||!visible)))return false;
            reminderDue=0;
            return true;
        }
    }
    @JavascriptInterface public boolean validRequest(int gen){return busy&&gen==generation;}
    @JavascriptInterface public void stopRequest(int gen){
        synchronized(Portal.class){
            if(!validRequest(gen))return;
            generation++;
            busy=false;
            all("stopped","");
        }
    }
    @JavascriptInterface public boolean acquire(int gen){
        synchronized(Portal.class){
            if(gen!=generation||busy)return false;
            busy=true;touch();all("sync","");return true;
        }
    }
    @JavascriptInterface public void gesture(int gen,String action){
        if(gen!=generation||dead||!busy||action==null)return;
        if(action.matches("left|right|stride|stop|heart|wave|nod|tilt|shake|sit|nap|stretch"))all("gesture",action);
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
        // Up to four simultaneous rigs plus their platforms and speech.
        if(pet!=null&&data.length()<=65536)main.post(()->{if(!dead)pet.partners.paint(data);});
    }
    @JavascriptInterface public void focus(int id,double nx,double ny){
        if(pet==null||id<0||id>9)return;
        main.post(()->{
            if(dead||(prefs.getInt("mask",0)&(1<<id))==0)return;
            pet.x=pet.limit(pet.partners.px(nx),pet.width-pet.side);
            pet.y=pet.limit(pet.partners.px(ny),pet.height-pet.side);
            pet.pinned=pet.y<pet.height-pet.side;
            change("role",id);
            // Queue layout behind the role sync. Sending geometry first overwrote
            // the former lead's position with the selected companion's coordinates.
            main.post(()->{
                if(!dead&&prefs.getInt("role",0)==id)pet.show("chat");
            });
        });
    }
    @JavascriptInterface public String usage(){return activity==null?"[]":UsageMeter.snapshot(context);}
    @JavascriptInterface public long callsToday(){return UsageMeter.today(context);}
    @JavascriptInterface public boolean usageProblem(){return UsageMeter.problem;}
    private String metered(String service,String body,String scene){
        String model="";
        try{model=new JSONObject(body).optString("model","");}catch(Exception ignored){}
        long started=System.currentTimeMillis();
        String result=Vault.ask(context,prefs,service,body);
        UsageMeter.record(context,service,model,scene,started,result);
        return result;
    }
    @JavascriptInterface public void meet(String body,int ticket,int actor,int gen){
        if(!available(actor)||gen!=generation)return;
        if(pet==null||dead||body.length()>20000||!prefs.getBoolean("social",true))return;
        String service=serviceFor(actor);
        new Thread(()->{
            if(gen!=generation||dead)return;
            String result=metered(service,body,"角色相遇");
            if(!dead&&gen==generation)event("socialResult",ticket+"|"+result);
        },"rainling-meet").start();
    }
    @JavascriptInterface public void request(String body,int gen,int mode){
        if(gen!=generation||!busy||body.length()>160000)return;
        String service=serviceFor(prefs.getInt("role",0));
        new Thread(()->{
            if(gen!=generation||dead)return;
            String result=metered(service,body,mode==1?"主动陪伴":mode==2?"设备操作":"手动聊天");
            if(gen!=generation)return;
            if(dead){busy=false;all("sync","");return;}
            event("response",gen+"|"+result);
        },"rainling-chat").start();
    }
}
