package com.rainling.skypet;

import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.view.WindowManager.LayoutParams;
import android.widget.TextView;
import org.json.*;
import java.util.*;
import java.io.InputStream;
import java.util.concurrent.*;

final class Partners {
    final Companion host;
    final HashMap<Integer,Sprite> pets=new HashMap<>();
    final ExecutorService decoder=Executors.newSingleThreadExecutor();
    TextView note;
    final ArrayList<Ladder> ladders=new ArrayList<>();
    final class Ladder extends View {
        final LayoutParams box=params(true);
        final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG);
        Ladder(){super(host);ink.setStrokeCap(Paint.Cap.ROUND);}
        void drawAt(JSONArray a)throws JSONException{
            int x=px(a.getDouble(0)),y=px(a.getDouble(1)),w=px(a.getDouble(2)),h=px(a.getDouble(3));
            if(box.width==w&&box.height==h&&box.x==x&&box.y==y)return;
            box.x=x;box.y=y;box.width=w;box.height=h;
            if(isAttachedToWindow())host.wm.updateViewLayout(this,box);else host.wm.addView(this,box);
        }
        protected void onDraw(Canvas c){
            float w=getWidth(),h=getHeight();
            if(w<1)return;
            for(int n=0;n<2;n++){
                ink.setColor(n==0?0xb45b4054:0xeaffd18b);
                ink.setStrokeWidth(w*(n==0?.069f:.034f));
                c.drawLine(w*.06f,0,w*.06f,h,ink);c.drawLine(w*.94f,0,w*.94f,h,ink);
                for(float y=w*.23f;y<h;y+=w*.45f)c.drawLine(w*.06f,y,w*.94f,y,ink);
            }
        }
    }
    String last="";
    Partners(Companion h){host=h;}
    LayoutParams params(boolean bubble){
        int flags=LayoutParams.FLAG_NOT_FOCUSABLE|LayoutParams.FLAG_LAYOUT_IN_SCREEN|LayoutParams.FLAG_NOT_TOUCH_MODAL;
        if(bubble)flags|=LayoutParams.FLAG_NOT_TOUCHABLE;
        LayoutParams p=new LayoutParams(1,1,LayoutParams.TYPE_APPLICATION_OVERLAY,flags,PixelFormat.TRANSLUCENT);
        p.setFitInsetsTypes(0);p.gravity=Gravity.LEFT|Gravity.TOP;
        return p;
    }
    int px(double v){return (int)Math.round(v*host.density);}
    final class Sprite extends View {
        final LayoutParams box=params(false);
        final int id;
        final Rect src=new Rect(),dst=new Rect();
        final Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG|Paint.ANTI_ALIAS_FLAG);
        Bitmap sheet;
        int slot=-1,frame=-1;
        float startX,startY,angle;
        boolean swing;
        boolean drag;
        final GestureDetector gestures;
        Sprite(int who){
            super(host);id=who;
            gestures=new GestureDetector(host,new GestureDetector.SimpleOnGestureListener(){
                public boolean onDown(MotionEvent e){return true;}
                public void onLongPress(MotionEvent e){drag=true;emit("hold",0,0);}
                public boolean onSingleTapConfirmed(MotionEvent e){emit("tap",0,0);return true;}
                public boolean onDoubleTap(MotionEvent e){emit("chat",0,0);return true;}
            });
        }
        void emit(String op,float dx,float dy){
            if(pets.get(id)==this)host.ui.event("friend",id+","+op+","+dx/host.density+","+dy/host.density);
        }
        @Override public boolean onTouchEvent(MotionEvent e){
            int a=e.getActionMasked();
            if(a==MotionEvent.ACTION_DOWN){startX=e.getRawX();startY=e.getRawY();drag=false;emit("down",0,0);}
            gestures.onTouchEvent(e);
            if(drag&&a==MotionEvent.ACTION_MOVE)emit("drag",e.getRawX()-startX,e.getRawY()-startY);
            if(a==MotionEvent.ACTION_CANCEL||a==MotionEvent.ACTION_UP){drag=false;emit("up",0,0);}
            return true;
        }
        void render(int x,int y,int size,int f,int atlas,float tilt,boolean seat){
            if(angle!=tilt||swing!=seat){angle=tilt;swing=seat;invalidate();}
            if(slot!=atlas){
                slot=atlas;
                decoder.execute(()->{
                    try(InputStream stream=host.getAssets().open("guest_"+atlas+".webp")){
                        BitmapFactory.Options opt=new BitmapFactory.Options();opt.inSampleSize=2;
                        Bitmap b=BitmapFactory.decodeStream(stream,null,opt);
                        host.handler.post(()->{if(slot==atlas&&pets.get(id)==this){sheet=b;invalidate();}});
                    }catch(Exception ignored){}
                });
            }
            if(frame!=f){frame=f;invalidate();}
            if(box.x!=x||box.y!=y||box.width!=size){
                box.x=x;box.y=y;box.width=box.height=size;
                if(isAttachedToWindow())host.wm.updateViewLayout(this,box);else host.wm.addView(this,box);
            }
        }
        @Override protected void onDraw(Canvas c){
            if(sheet==null||frame<0)return;
            int s=sheet.getWidth()/8,x=frame%8*s,y=frame/8*s;
            src.set(x,y,x+s,y+s);dst.set(0,0,getWidth(),getHeight());
            float w=getWidth();
            c.save();c.rotate(angle,w*.5f,swing?0:w*.5f);
            if(swing){
                Paint rope=new Paint(Paint.ANTI_ALIAS_FLAG);rope.setStrokeCap(Paint.Cap.ROUND);
                for(int pass=0;pass<2;pass++){
                    rope.setColor(pass==0?0xff543666:0xffffdc91);
                    rope.setStrokeWidth(w*(pass==0?.028f:.014f));
                    c.drawLine(w*.416f,0,w*.29f,w*.735f,rope);
                    c.drawLine(w*.71f,w*.735f,w*.584f,0,rope);
                    c.drawLine(w*.29f,w*.735f,w*.71f,w*.735f,rope);
                }
                c.translate(0,-w*.115f);c.scale(.74f,.74f,w*.5f,w);
            }
            c.drawBitmap(sheet,src,dst,paint);
            c.restore();
        }
    }
    void paint(String raw){
        if(Companion.live!=host)return;
        try{
            JSONObject data=new JSONObject(raw);
            JSONArray ropes=data.getJSONArray("ladders");
            while(ladders.size()>ropes.length())remove(ladders.remove(ladders.size()-1));
            for(int i=0;i<ropes.length();i++){
                if(ladders.size()<=i)ladders.add(new Ladder());
                ladders.get(i).drawAt(ropes.getJSONArray(i));
            }
            JSONArray actors=data.getJSONArray("pets");
            Set<Integer> keep=new HashSet<>();
            for(int n=0;n<actors.length();n++){
                JSONArray a=actors.getJSONArray(n);
                int id=a.getInt(0);keep.add(id);
                Sprite p=pets.get(id);
                if(p==null){p=new Sprite(id);pets.put(id,p);}
                p.render(px(a.getDouble(1)),px(a.getDouble(2)),host.side,a.getInt(3),a.getInt(4),(float)a.optDouble(5,0),a.optBoolean(6));
            }
            for(int id:new ArrayList<>(pets.keySet()))if(!keep.contains(id))remove(pets.remove(id));
            String say=data.optString("line","");
            if(!last.equals(say)){
                last=say;remove(note);note=null;
                if(!say.isEmpty()){
                    note=new TextView(host);note.setText(say);note.setTextSize(14);note.setTextColor(0xff362e4c);
                    note.setPadding(px(14),px(10),px(14),px(10));
                    GradientDrawable bg=new GradientDrawable();bg.setColor(0xfffdfaff);bg.setCornerRadius(px(16));
                    bg.setStroke(px(1),0xffded5ef);note.setBackground(bg);
                    LayoutParams p=params(true);p.width=Math.min(px(257),host.width);
                    note.measure(View.MeasureSpec.makeMeasureSpec(p.width,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(host.height,View.MeasureSpec.AT_MOST));
                    p.height=note.getMeasuredHeight();
                    p.x=host.limit(px(data.getDouble("cx"))-p.width/2,host.width-p.width);
                    int y=px(data.getDouble("cy"));
                    p.y=host.limit(y>=p.height?y-p.height:y+host.side,host.height-p.height);
                    host.wm.addView(note,p);
                }
            }
        }catch(Exception e){android.util.Log.w("Rainling","Companion view "+e.getClass().getSimpleName());}
    }
    void remove(View v){if(v!=null&&v.isAttachedToWindow())host.wm.removeViewImmediate(v);}
    void close(){
        decoder.shutdownNow();remove(note);
        for(Ladder v:ladders)remove(v);ladders.clear();
        for(Sprite p:pets.values())remove(p);
        pets.clear();
    }
}
