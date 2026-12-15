package com.rainling.skypet;

import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.*;
import java.net.URL;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

final class Vault {
    private static final String ALIAS="cloud-pet-v1";
    static void installDefault(Context ctx,SharedPreferences prefs) {
        importOnce(ctx,prefs,"DeepSeek","rainling_default","defaultImported");
        if(Water555.enabled(ctx.getPackageName()))
            importOnce(ctx,prefs,Water555.NAME,"rainling_relay","relayImported");
    }
    private static void importOnce(Context ctx,SharedPreferences prefs,String service,String resource,String flag){
        if(prefs.getBoolean(flag,false))return;
        int res=ctx.getResources().getIdentifier(resource,"raw",ctx.getPackageName());
        if(res==0)return;
        if(prefs.contains(service)){prefs.edit().putBoolean(flag,true).apply();return;}
        byte[] tmp=new byte[256];
        try(InputStream in=ctx.getResources().openRawResource(res)){
            int n=in.read(tmp);
            if(n<23||in.read()!=-1)throw new IOException();
            String token=new String(tmp,0,n,StandardCharsets.US_ASCII);
            boolean relay=Water555.NAME.equals(service);
            if(relay)token=Water555.token(token);
            else if(!token.matches("sk-[a-zA-Z0-9_-]{20,128}"))throw new IOException();
            save(prefs,service,token);
            SharedPreferences.Editor edit=prefs.edit().putBoolean(flag,true);
            if(!relay&&!prefs.contains("provider"))edit.putString("provider","DeepSeek").putString("model","deepseek-flash");
            edit.apply();
        }catch(Exception ignored){
            android.widget.Toast.makeText(ctx,"本机密钥未导入，请检查聊天设置",android.widget.Toast.LENGTH_SHORT).show();
        }finally{java.util.Arrays.fill(tmp,(byte)0);}
    }
    static synchronized SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
        KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }
    static void save(SharedPreferences p,String provider,String token) throws Exception {
        if(token.length()<12||token.length()>512||token.matches(".*\\s.*"))throw new IOException();
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
        c.updateAAD(provider.getBytes(StandardCharsets.UTF_8));
        p.edit().putString(provider,Base64.encodeToString(c.getIV(),2)+"."+Base64.encodeToString(
            c.doFinal(token.getBytes(StandardCharsets.UTF_8)),2)).apply();
    }
    static String load(SharedPreferences p,String provider)throws Exception{
        String[] parts=p.getString(provider,"").split("\\.");
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],2)));
        c.updateAAD(provider.getBytes(StandardCharsets.UTF_8));
        return new String(c.doFinal(Base64.decode(parts[1],2)),StandardCharsets.UTF_8);
    }
    static String ask(Context ctx,SharedPreferences prefs,String provider,String body){
        try{
            if(provider.equals("Luna"))return luna(ctx,body);
            if(Water555.NAME.equals(provider)){
                if(!Water555.enabled(ctx.getPackageName()))return "403";
                String result=exchange(Water555.BASE+"responses",Water555.token(load(prefs,provider)),Water555.request(body));
                return Water555.normalize(result);
            }
            String url=provider.equals("DeepSeek")?"https://api.deepseek.com/chat/completions":
                provider.equals("OpenAI")?"https://api.openai.com/v1/chat/completions":null;
            if(url==null)return "0";
            return exchange(url,load(prefs,provider),body);
        }catch(Exception e){return "0";}
    }
    static String models(Context ctx,SharedPreferences prefs,String entered){
        if(!Water555.enabled(ctx.getPackageName()))return "403";
        try{
            String key=Water555.token(entered.isEmpty()?load(prefs,Water555.NAME):entered);
            return Water555.models(exchange(Water555.BASE+"models",key,null));
        }catch(Exception ex){return "0";}
    }
    private static String exchange(String url,String key,String body){
        HttpsURLConnection http=null;
        try{
            http=(HttpsURLConnection)new URL(url).openConnection();
            http.setRequestMethod(body==null?"GET":"POST");http.setUseCaches(false);
            http.setInstanceFollowRedirects(false);http.setConnectTimeout(12000);http.setReadTimeout(50000);
            http.setRequestProperty("Authorization","Bearer "+key);
            if(body!=null){
                http.setDoOutput(true);
                http.setRequestProperty("Content-Type","application/json");
                if(url.equals(Water555.BASE+"responses"))http.setRequestProperty("Accept","text/event-stream, application/json");
                try(OutputStream stream=http.getOutputStream()){stream.write(body.getBytes(StandardCharsets.UTF_8));}
            }
            int status=http.getResponseCode();if(status!=200)return String.valueOf(status);
            try(InputStream in=http.getInputStream();ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
                byte[] buf=new byte[8192];int n;
                while((n=in.read(buf))>0){if(bytes.size()+n>1048576)throw new IOException();bytes.write(buf,0,n);}
                return bytes.toString("UTF-8");
            }
        }catch(Exception e){return "0";}finally{if(http!=null)http.disconnect();}
    }
    static synchronized String luna(Context ctx,String body)throws Exception{
        File dir=ctx.getCacheDir(),heart=new File(dir,"luna.ready");
        if(!heart.exists()||Math.abs(System.currentTimeMillis()-heart.lastModified())>45000)return "0";
        String id=Long.toString(System.currentTimeMillis());
        File request=new File(dir,"luna.request"),response=new File(dir,"luna.response");
        JSONObject data=new JSONObject().put("id",id).put("messages",new JSONObject(body).getJSONArray("messages"));
        Files.write(request.toPath(),data.toString().getBytes(StandardCharsets.UTF_8));
        try{
            for(int i=0;i<160;i++){
                Thread.sleep(500);
                if(response.exists()&&response.length()<100000){
                    try{
                        JSONObject reply=new JSONObject(new String(Files.readAllBytes(response.toPath()),StandardCharsets.UTF_8));
                        if(id.equals(reply.getString("id")))return reply.getString("result");
                    }catch(Exception ignored){}
                }
            }
        }finally{request.delete();response.delete();}
        return "0";
    }
}
