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
    boolean pending;
    int skinSlot;
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        setContentView(frame);
        frame.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets pad=insets.getInsets(WindowInsets.Type.systemBars() |
                WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
            return WindowInsets.CONSUMED;
        });
        ui=new Portal(this,this,null);
        if(android.os.Build.VERSION.SDK_INT>=33){
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        frame.addView(ui.web);
        if(android.os.Build.VERSION.SDK_INT>=33 && !getSharedPreferences("pet",0).getBoolean("asked",false)){
            getSharedPreferences("pet",0).edit().putBoolean("asked",true).apply();
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},4);
        }
    }
    void toggle(){
        if(Companion.live!=null){stopService(new Intent(this,Companion.class));return;}
        if(!Settings.canDrawOverlays(this)){
            pending=true;
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));
        }else startForegroundService(new Intent(this,Companion.class));
    }
    protected void onResume(){
        super.onResume();
        if(pending){pending=false;if(Settings.canDrawOverlays(this))toggle();}
        if(ui!=null){ui.visible=true;ui.event("sync","");}
    }
    protected void onPause(){if(ui!=null){ui.visible=false;ui.selecting(false);}super.onPause();}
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
            Portal.all("skin","");
        }catch(Exception e){tmp.delete();Toast.makeText(this,"请选择 1536×1872 或 1536×2288 的 PNG / WebP 图集",Toast.LENGTH_LONG).show();}
    }
}
