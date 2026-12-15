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
        HttpsURLConnection http=null;
        try{
            if(provider.equals("Luna"))return luna(ctx,body);
            String url=provider.equals("DeepSeek")?"https://api.deepseek.com/chat/completions":
                provider.equals("OpenAI")?"https://api.openai.com/v1/chat/completions":null;
            if(url==null)return "0";
            http=(HttpsURLConnection)new URL(url).openConnection();
            http.setRequestMethod("POST");http.setDoOutput(true);http.setUseCaches(false);
            http.setInstanceFollowRedirects(false);http.setConnectTimeout(12000);http.setReadTimeout(50000);
            http.setRequestProperty("Content-Type","application/json");
            http.setRequestProperty("Authorization","Bearer "+load(prefs,provider));
            try(OutputStream stream=http.getOutputStream()){stream.write(body.getBytes(StandardCharsets.UTF_8));}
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
