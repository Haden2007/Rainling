package com.rainling.skypet;

import android.app.role.RoleManager;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.*;
import android.speech.RecognizerIntent;
import android.widget.Toast;
import org.json.JSONObject;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

final class SystemTasks {
    private static final String READ=android.Manifest.permission.READ_CALENDAR;
    private static final int VOICE=74;
    private static final int CALENDAR=75;
    private static Portal reader;
    private static int ticket;
    private static long from,to;
    private static final DateTimeFormatter TIME=DateTimeFormatter.ofPattern("HH:mm",Locale.ROOT);
    private static String lang(Portal p,String zh,String en){return p.prefs.getBoolean("english",false)?en:zh;}
    private static void reply(Portal p,int gen,String text){
        if(!p.validRequest(gen))return;
        if(p.dead){p.stopRequest(gen);return;}
        p.event("systemReply",gen+"|"+text);
    }
    static void handle(Portal p,int gen,String data){
        if(!p.validRequest(gen))return;
        try {
            JSONObject o=new JSONObject(data);
            String mode=o.getString("op");
            long start=o.getLong("at"),end=o.getLong("end");
            Context c=p.context;
            if("agenda".equals(mode)){
                if(end<=start||end-start>26*3600000L||Math.abs(start-System.currentTimeMillis())>3L*86400000L)throw new IllegalArgumentException();
                if(c.checkSelfPermission(READ)!=PackageManager.PERMISSION_GRANTED){
                    if(p.activity==null||!p.visible){
                        reply(p,gen,lang(p,"首次读取日历，请先在 Rainling 的「设备」点「今天的日程」授权。","First open Device in Rainling and tap Today’s agenda to grant calendar access."));
                        return;
                    }
                    reader=p;ticket=gen;from=start;to=end;
                    p.activity.requestPermissions(new String[]{READ},CALENDAR);return;
                }
                agenda(p,gen,start,end);return;
            }
            if("power".equals(mode)){
                Navigation n=Navigation.connected;
                boolean shown=n!=null&&n.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_POWER_DIALOG);
                reply(p,gen,shown?lang(p,"请在系统电源菜单确认。","Confirm in the system power menu."):
                    lang(p,"请开启 Rainling · 导航，或长按电源键打开系统电源菜单。","Enable Rainling navigation or hold the power key."));return;
            }
            int seconds=o.optInt("seconds");
            Intent i;String msg;
            ZonedDateTime local=Instant.ofEpochMilli(start).atZone(ZoneId.systemDefault());
            if("alarm".equals(mode)){
                if(start<=System.currentTimeMillis()||start-System.currentTimeMillis()>26L*3600000)throw new IllegalArgumentException();
                i=new Intent(AlarmClock.ACTION_SET_ALARM)
                    .putExtra(AlarmClock.EXTRA_HOUR,local.getHour()).putExtra(AlarmClock.EXTRA_MINUTES,local.getMinute())
                    .putExtra(AlarmClock.EXTRA_MESSAGE,"Rainling").putExtra(AlarmClock.EXTRA_SKIP_UI,false);
                if(o.optBoolean("repeat"))i.putIntegerArrayListExtra(AlarmClock.EXTRA_DAYS,new ArrayList<>(Arrays.asList(1,2,3,4,5,6,7)));
                msg=lang(p,"已请求系统时钟设置闹钟，请核对 ","Check your Clock app for ")+TIME.format(local);
            }else if("timer".equals(mode)&&seconds>0&&seconds<=86400){
                i=new Intent(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH,seconds)
                  .putExtra(AlarmClock.EXTRA_MESSAGE,"Rainling").putExtra(AlarmClock.EXTRA_SKIP_UI,false);
                msg=lang(p,"已请求系统时钟倒计时 ","Timer requested for ")+seconds+lang(p," 秒。"," seconds.");
            }else if("event".equals(mode)&&end-start==3600000L&&start>System.currentTimeMillis()){
                i=new Intent(Intent.ACTION_INSERT,CalendarContract.Events.CONTENT_URI)
                    .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME,start)
                    .putExtra(CalendarContract.EXTRA_EVENT_END_TIME,end)
                    .putExtra(CalendarContract.Events.TITLE,o.getString("title"));
                msg=lang(p,"请在系统日历核对并保存日程。","Review and save the event in Calendar.");
            }else throw new IllegalArgumentException();
            if(p.activity==null)i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if(p.validRequest(gen))c.startActivity(i);
            reply(p,gen,msg);
        }catch(Exception e){
            reply(p,gen,lang(p,"未完成。请检查时间和系统时钟或日历是否可用。","Not completed. Check the time and availability of Clock or Calendar."));
        }
    }
    static boolean permission(int code,int[] result){
        if(code!=CALENDAR)return false;
        Portal p=reader;reader=null;
        if(p!=null&&p.validRequest(ticket)){
            if(result.length>0&&result[0]==PackageManager.PERMISSION_GRANTED)agenda(p,ticket,from,to);
            else reply(p,ticket,lang(p,"未获日历授权，未读取日程。","Calendar access not granted."));
        }
        return true;
    }
    static void detach(Portal p){if(p==reader){reader=null;p.stopRequest(ticket);}}
    private static void agenda(Portal p,int gen,long start,long end){
        new Thread(()->{
            Uri.Builder uri=CalendarContract.Instances.CONTENT_URI.buildUpon();
            ContentUris.appendId(uri,start-86400000L);ContentUris.appendId(uri,end+86400000L);
            StringBuilder b=new StringBuilder();
            ZoneId zone=ZoneId.systemDefault();
            LocalDate date=Instant.ofEpochMilli(start).atZone(zone).toLocalDate();
            try(Cursor c=p.context.getContentResolver().query(uri.build(),
                new String[]{"begin","end","allDay","title"},"visible=1",null,"begin ASC")){
                if(c==null)throw new IllegalStateException();
                int count=0;
                while(count<6&&c.moveToNext()&&p.validRequest(gen)){
                    long begin=c.getLong(0),finish=c.getLong(1);
                    boolean all=c.getInt(2)!=0;
                    long l=all?date.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli():start;
                    long r=all?l+86400000L:end;
                    if(begin>=r||finish<=l)continue;
                    String title=c.getString(3);
                    if(title==null||title.trim().isEmpty())title=lang(p,"无标题","Untitled");
                    if(count++>0)b.append("\n");
                    b.append(all?lang(p,"全天","All day"):begin<start?lang(p,"进行中","Ongoing"):TIME.format(Instant.ofEpochMilli(begin).atZone(zone)))
                    .append("  ").append(title.substring(0,Math.min(title.length(),48)).replace('\n',' '));
                }
                reply(p,gen,date+"\n"+(count==0?lang(p,"没有可见日程。","No visible events."):b.toString()));
            }catch(Exception e){reply(p,gen,lang(p,"日历不可用或授权已撤回。","Calendar unavailable or permission revoked."));}
        },"rainling-local-agenda").start();
    }
    static void assistant(Main a,Portal p,boolean role){
        try{
            if(role){
                RoleManager rm=a.getSystemService(RoleManager.class);
                if(!rm.isRoleAvailable(RoleManager.ROLE_ASSISTANT))throw new IllegalStateException();
                if(!rm.isRoleHeld(RoleManager.ROLE_ASSISTANT)){a.startActivity(new Intent(android.provider.Settings.ACTION_VOICE_INPUT_SETTINGS));return;}
                Toast.makeText(a,lang(p,"Rainling 已是系统助手","Rainling is already your assistant"),Toast.LENGTH_SHORT).show();return;
            }
            Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE,p.prefs.getBoolean("english",false)?"en-US":"zh-CN")
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
            a.startActivityForResult(intent,VOICE);
        }catch(Exception e){
            Toast.makeText(a,lang(p,"系统暂不支持此入口，可使用键盘语音输入。","Unavailable. Use keyboard dictation instead."),Toast.LENGTH_LONG).show();
        }
    }
    static void voiceResult(Portal p,int code,int result,Intent i){
        if(code!=VOICE||result!=android.app.Activity.RESULT_OK||i==null)return;
        ArrayList<String> words=i.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if(words!=null&&!words.isEmpty())p.event("dictation",words.get(0));
    }
}
