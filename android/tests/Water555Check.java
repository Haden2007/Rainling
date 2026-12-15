package com.rainling.skypet;

import org.json.JSONArray;
import org.json.JSONObject;

// Run with Android's org.json on a local Android 11+ emulator. No network or user credentials.
public final class Water555Check {
    static void expect(boolean value){if(!value)throw new AssertionError();}
    static JSONObject message(String role,String content)throws Exception{
        return new JSONObject().put("role",role).put("content",content);
    }
    static String content(String raw)throws Exception{
        return new JSONObject(raw).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content");
    }
    public static void main(String[] args)throws Exception{
        expect(Water555.enabled("com.rainling.skypet"));
        expect(Water555.enabled("com.rainling.skypet.personal"));
        expect(Water555.enabled("com.rainling.skypet.duo"));
        expect(Water555.enabled("com.rainling.skypet.duo.standard"));
        expect(!Water555.enabled("com.rainling.skypet.other"));
        expect(!Water555.validModel("cgk_v1_"+"1234567890123456"));
        expect(Water555.token("Bearer sample-credential").equals("sample-credential"));
        expect(Water555.validModel("gpt-6-luna"));
        expect(!Water555.validModel("model\nname"));
        JSONObject prompt=new JSONObject().put("model",Water555.DEFAULT).put("messages",new JSONArray()
            .put(message("system","角色偏好")).put(message("user","你好")).put(message("assistant","早安"))
            .put(message("user","散步吗？")));
        JSONObject request=new JSONObject(Water555.request(prompt.toString()));
        expect(request.getString("instructions").equals("角色偏好"));
        expect(request.getString("model").equals("gpt-6-luna")&&!request.getBoolean("store")&&request.getBoolean("stream"));
        expect(request.getJSONArray("input").getJSONObject(1).getString("role").equals("assistant"));
        expect(request.getJSONArray("input").length()==3&&!request.has("messages"));
        JSONObject text=new JSONObject().put("type","output_text").put("text","[wave]走吧！");
        JSONObject msg=new JSONObject().put("type","message").put("content",new JSONArray().put(text));
        JSONObject usage=new JSONObject().put("input_tokens",55).put("output_tokens",12)
            .put("input_tokens_details",new JSONObject().put("cached_tokens",33));
        JSONObject answer=new JSONObject().put("status","completed").put("output",new JSONArray().put(msg)).put("usage",usage);
        String sse="event: response.output_text.delta\r\ndata: "+new JSONObject().put("type","response.output_text.delta")
            .put("delta","[wave]走吧！")+"\r\n\r\n";
        String finish="data: "+new JSONObject().put("type","response.completed").put("response",answer)+"\n\n";
        for(String raw:new String[]{answer.toString(),sse+finish}){
            String data=Water555.normalize(raw);
            expect(content(data).equals("[wave]走吧！"));
            JSONObject metered=new JSONObject(data).getJSONObject("usage");
            expect(metered.getInt("prompt_tokens")==55&&metered.getInt("completion_tokens")==12);
            expect(metered.getJSONObject("prompt_tokens_details").getInt("cached_tokens")==33);
        }
        expect(content(Water555.normalize(sse+"data: [DONE]\n")).equals("[wave]走吧！"));
        expect(Water555.normalize(sse).equals("502"));
        expect(Water555.normalize("401").equals("401"));
        expect(Water555.normalize("data: {\"type\":\"response.failed\"}\n").equals("502"));
        String list=Water555.models("{\"data\":[{\"id\":\"gpt-6-luna\"},{\"id\":\"gpt-6-luna\"},{\"id\":\"gpt-6-astra\"}]}");
        expect(new JSONArray(list).length()==2);
        System.out.println("PASS Water555: provider access, model list, token format, persona, history, SSE, JSON, usage and errors");
    }
}
