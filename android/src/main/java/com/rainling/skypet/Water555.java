package com.rainling.skypet;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.IOException;
import java.util.LinkedHashSet;
import java.util.Set;

// Fixed OpenAI Responses gateway. No account cookies, endpoint overrides or tool calls.
final class Water555 {
    static final String NAME="Water555", BASE="https://ai.water555.com/v1/", DEFAULT="gpt-6-luna";
    static boolean enabled(String appId){return "com.rainling.skypet".equals(appId)||
        "com.rainling.skypet.personal".equals(appId)||"com.rainling.skypet.duo".equals(appId)||"com.rainling.skypet.duo.standard".equals(appId)||
        "com.rainling.skypet.pixel".equals(appId)||"com.rainling.skypet.pixel.standard".equals(appId);}
    static String token(String value)throws IOException{
        String key=value.trim().replaceFirst("(?i)^Bearer\\s+","").trim();
        if(!key.matches("[!-~]{12,512}"))throw new IOException();
        return key;
    }
    static boolean validModel(String id){
        return id.matches("[a-zA-Z0-9][a-zA-Z0-9._:/+@-]{0,119}")&&!id.matches("(?i).*(?:sk-|cgk_)[a-z0-9_-]{10,}.*");
    }
    static String models(String raw)throws Exception{
        if(raw.matches("[0-9]{1,3}"))return raw;
        JSONArray data=new JSONObject(raw).getJSONArray("data");
        Set<String> ids=new LinkedHashSet<>();
        for(int i=0;i<data.length()&&ids.size()<1000;i++){
            JSONObject model=data.optJSONObject(i);
            String id=model==null?data.optString(i,""):model.optString("id","");
            if(validModel(id))ids.add(id);
        }
        return new JSONArray(ids).toString();
    }
    static String request(String raw)throws Exception{
        JSONObject source=new JSONObject(raw);
        String model=source.getString("model");
        if(!validModel(model))throw new IOException();
        JSONArray messages=source.getJSONArray("messages"),input=new JSONArray();
        StringBuilder instructions=new StringBuilder();
        for(int i=0;i<messages.length();i++){
            JSONObject message=messages.getJSONObject(i);
            String role=message.getString("role"),text=message.getString("content");
            if("system".equals(role)||"developer".equals(role)){
                if(instructions.length()>0)instructions.append("\n\n");
                instructions.append(text);
            }else if("user".equals(role)||"assistant".equals(role)){
                input.put(new JSONObject().put("role",role).put("content",text));
            }
        }
        if(input.length()==0)throw new IOException();
        return new JSONObject().put("model",model).put("instructions",instructions.toString())
            .put("input",input).put("store",false).put("stream",true).toString();
    }
    private static String output(JSONObject response){
        String direct=response.optString("output_text","");
        if(!direct.isEmpty())return direct;
        StringBuilder text=new StringBuilder();
        JSONArray items=response.optJSONArray("output");
        if(items!=null)for(int i=0;i<items.length();i++){
            JSONObject item=items.optJSONObject(i);
            if(item==null||!"message".equals(item.optString("type")))continue;
            JSONArray parts=item.optJSONArray("content");
            if(parts==null)continue;
            for(int j=0;j<parts.length();j++){
                JSONObject part=parts.optJSONObject(j);
                if(part==null)continue;
                String type=part.optString("type");
                if("output_text".equals(type))text.append(part.optString("text",""));
                if("refusal".equals(type))text.append(part.optString("refusal",""));
            }
        }
        return text.toString();
    }
    // Preserve the existing chat and usage contracts. Ignore internal reasoning and tools.
    static String normalize(String raw)throws Exception{
        if(raw.matches("[0-9]{1,3}"))return raw;
        JSONObject response=null;
        StringBuilder deltas=new StringBuilder(),doneText=new StringBuilder();
        if(raw.trim().startsWith("{"))response=new JSONObject(raw);
        else{
            boolean finished=false;
            for(String line:raw.split("\n")){
                if(!line.startsWith("data:"))continue;
                String data=line.substring(5).trim();
                if(data.isEmpty())continue;
                if("[DONE]".equals(data)){finished=true;break;}
                JSONObject event=new JSONObject(data);
                switch(event.optString("type")){
                    case "response.output_text.delta": deltas.append(event.optString("delta",""));break;
                    case "response.output_text.done": doneText.append(event.optString("text",""));break;
                    case "response.completed": response=event.optJSONObject("response");finished=true;break;
                    case "response.incomplete": case "response.failed": case "error": return "502";
                }
            }
            if(!finished)return "502";
        }
        if(response==null)response=new JSONObject();
        if(!response.isNull("error")||!"completed".equals(response.optString("status","completed")))return "502";
        String answer=output(response);
        if(answer.isEmpty())answer=doneText.length()>0?doneText.toString():deltas.toString();
        if(answer.trim().isEmpty())return "502";
        JSONObject message=new JSONObject().put("role","assistant").put("content",answer);
        JSONObject result=new JSONObject().put("choices",new JSONArray().put(new JSONObject().put("message",message)));
        JSONObject u=response.optJSONObject("usage");
        if(u!=null){
            JSONObject usage=new JSONObject().put("prompt_tokens",u.opt("input_tokens"))
                .put("completion_tokens",u.opt("output_tokens")).put("prompt_tokens_details",u.opt("input_tokens_details"));
            result.put("usage",usage);
        }
        return result.toString();
    }
}