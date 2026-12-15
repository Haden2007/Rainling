package com.rainling.skypet;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

// Only aggregate counters survive the call. Never send the response to a second WebView.
final class UsageMeter {
    private static final String TABLE="rainlingUsageV1";
    static volatile boolean problem;
    private static long count(JSONObject source,String key) {
        if(source==null)return -1;
        Object v=source.opt(key);
        if(!(v instanceof Number))return -1;
        double n=((Number)v).doubleValue();
        return n>=0&&n<=100000000&&n==(long)n?(long)n:-1;
    }
    private static void add(JSONObject row,String key,long value)throws Exception{
        row.put(key,row.optLong(key,0)+value);
    }
    static synchronized void record(Context ctx,String service,String model,String scene,long started,String result) {
        if(!"DeepSeek".equals(service)&&!"OpenAI".equals(service)&&!Water555.NAME.equals(service))return;
        try {
            if(!model.matches("[a-zA-Z0-9._:/-]{1,120}")||model.matches("(?i).*sk-[a-z0-9_-]{12,}.*"))model="其他模型";
            long hour=started/3600000L;
            boolean failed=result.matches("[0-9]{1,3}");
            JSONObject response=null;
            if(!failed)try{response=new JSONObject(result);}catch(Exception ignored){}
            JSONObject usage=response==null?null:response.optJSONObject("usage");
            long input=count(usage,"prompt_tokens"),output=count(usage,"completion_tokens");
            boolean measured=input>=0&&output>=0;
            String type=response==null?"":response.optString("service_tier","");
            String tier=type.matches("default|auto|standard|")?"":"other";
            String key=hour+"|"+service+"|"+model+"|"+scene+"|"+tier;
            SharedPreferences store=ctx.getSharedPreferences(TABLE,0);
            JSONObject row=new JSONObject(store.getString(key,"{}"));
            row.put("hour",hour).put("service",service).put("model",model).put("scene",scene).put("tier",tier);
            long hit=0,unknown=0;
            if(measured){
                hit=count(usage,"prompt_cache_hit_tokens");
                if(hit<0)hit=count(usage.optJSONObject("prompt_tokens_details"),"cached_tokens");
                if(hit<0||hit>input){
                    long miss=count(usage,"prompt_cache_miss_tokens");
                    if(miss>=0&&miss<=input)hit=input-miss;
                    else{hit=0;unknown=input>0?1:0;}
                }
            }
            add(row,"calls",1);add(row,"input",measured?input:0);add(row,"output",measured?output:0);
            add(row,"cached",hit);add(row,"noCacheInfo",unknown);
            add(row,"failed",failed?1:0);add(row,"missing",!failed&&!measured?1:0);
            if(!store.edit().putString(key,row.toString()).commit())problem=true;
        }catch(Exception ignored){problem=true;}
        Portal.all("billing","");
        SharedPreferences options=ctx.getSharedPreferences("pet",0);
        int cap=options.getInt("callLimit",0);
        if(cap>0&&today(ctx)==cap){
            Context app=ctx.getApplicationContext();
            String msg=options.getBoolean("english",false)?"Daily API limit reached. Automatic chats paused.":"已达今日 API 调用预算，自动发言已暂停。";
            new android.os.Handler(android.os.Looper.getMainLooper()).post(()->android.widget.Toast.makeText(app,msg,android.widget.Toast.LENGTH_LONG).show());
        }
    }
    static synchronized long today(Context ctx){
        long day=(System.currentTimeMillis()/3600000L+8)/24,total=0;
        for(Object raw:ctx.getSharedPreferences(TABLE,0).getAll().values()){
            try{
                JSONObject row=new JSONObject((String)raw);
                if((row.getLong("hour")+8)/24==day)total+=row.optLong("calls",0);
            }catch(Exception ignored){problem=true;}
        }
        return total;
    }
    static synchronized String snapshot(Context ctx){
        JSONArray list=new JSONArray();
        for(Object raw:ctx.getSharedPreferences(TABLE,0).getAll().values()){
            try{list.put(new JSONObject((String)raw));}catch(Exception ignored){problem=true;}
        }
        return list.toString();
    }
}
