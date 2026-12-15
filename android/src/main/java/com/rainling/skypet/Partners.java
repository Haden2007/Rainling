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
        boolean bridge;
        float dy,sag;
        Ladder(){super(host);ink.setStrokeCap(Paint.Cap.ROUND);}
        void drawAt(JSONArray a)throws JSONException{
            int x=px(a.getDouble(0)),y=px(a.getDouble(1)),w=px(a.getDouble(2)),h=px(a.getDouble(3));
            boolean bend=a.optInt(4)==1;
            float rise=(float)a.optDouble(5,0)*host.density,depth=(float)a.optDouble(6,0)*host.density;
            if(box.width==w&&box.height==h&&box.x==x&&box.y==y&&bridge==bend&&dy==rise&&sag==depth)return;
            bridge=bend;dy=rise;sag=depth;invalidate();
            box.x=x;box.y=y;box.width=w;box.height=h;
            if(isAttachedToWindow())host.wm.updateViewLayout(this,box);else host.wm.addView(this,box);
        }
        protected void onDraw(Canvas c){
            float w=getWidth(),h=getHeight();
            if(w<1)return;
            if(bridge){
                float base=5*host.density+Math.max(0,-dy);
                Path arc=new Path();arc.moveTo(0,base);
                arc.quadTo(w*.5f,base+dy*.5f+2*sag,w,base+dy);
                ink.setStyle(Paint.Style.STROKE);
                ink.setColor(0xff533b65);ink.setStrokeWidth(4*host.density);c.drawPath(arc,ink);
                ink.setColor(0xfffce3a1);ink.setStrokeWidth(1.9f*host.density);c.drawPath(arc,ink);
                ink.setStyle(Paint.Style.FILL);
                for(int n=2;n<24;n+=4){
                    float t=n/24f,y=base+dy*t+4*sag*t*(1-t)+2*host.density;
                    ink.setColor(0xff533b65);c.drawCircle(w*t,y,3.4f*host.density,ink);
                    ink.setColor(n%8==2?0xff63c6ab:0xfff29396);c.drawCircle(w*t,y,2.3f*host.density,ink);
                    ink.setColor(0xfffff7dc);c.drawCircle(w*t-host.density,y-host.density,.85f*host.density,ink);
                }
                return;
            }
            for(int n=0;n<2;n++){
                ink.setColor(n==0?0xff533b65:0xfffce3a1);
                ink.setStrokeWidth(w*(n==0?.068f:.034f));
                c.drawLine(w*.07f,0,w*.07f,h,ink);c.drawLine(w*.93f,0,w*.93f,h,ink);
            }
            for(int n=0;n<96;n++){
                float y=w*(.23f+n*.45f);
                if(y>h)break;
                ink.setColor(0xff533b65);ink.setStrokeWidth(w*.103f);c.drawLine(.05f*w,y,.95f*w,y,ink);
                ink.setColor(0xffb97560);ink.setStrokeWidth(w*.06f);c.drawLine(.05f*w,y,.95f*w,y,ink);
                ink.setColor(0xfffce3a1);ink.setStrokeWidth(w*.031f);c.drawLine(.14f*w,y-.012f*w,.86f*w,y-.012f*w,ink);
                for(int k=0;k<2;k++){
                    float x=(k==0?.07f:.93f)*w;
                    ink.setColor(0xff533b65);c.drawCircle(x,y,.066f*w,ink);
                    ink.setColor(0xfffce3a1);c.drawCircle(x,y,.041f*w,ink);
                }
                float x=n%2==0?.07f:.93f,d=n%2==0?1:-1;
                ink.setColor(0xff247b77);ink.setStrokeWidth(.078f*w);c.drawLine(x*w,y-.065f*w,(x+.14f*d)*w,y-.153f*w,ink);
                ink.setColor(0xff63c6ab);ink.setStrokeWidth(.05f*w);c.drawLine(x*w,y-.073f*w,(x+.12f*d)*w,y-.16f*w,ink);
            }
        }
    }
    String last="";
    // One low-resolution sheet covers the first frame when the WebView lead
    // becomes a native companion. Decode off the UI thread, never per frame.
    int standbySlot=-1;
    Bitmap standby;
    void prepareLead(int atlas){
        if(atlas<0||atlas>=12||atlas==standbySlot)return;
        standbySlot=atlas;
        standby=null;
        Sprite current=null;
        for(Sprite p:pets.values())if(p.slot==atlas){current=p;break;}
        if(current!=null&&current.sheet!=null){standby=current.sheet;return;}
        decoder.execute(()->{
            try(InputStream stream=host.getAssets().open("guest_"+atlas+".webp")){
                BitmapFactory.Options opt=new BitmapFactory.Options();opt.inSampleSize=4;
                Bitmap image=BitmapFactory.decodeStream(stream,null,opt);
                host.handler.post(()->{
                    if(standbySlot==atlas&&Companion.live==host)standby=image;
                });
            }catch(Exception ignored){}
        });
    }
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
        Bitmap sheet,parts;
        final PortraitMesh portrait=new PortraitMesh();
        JSONArray bones,pendingBones;
        final RectF bound=new RectF();
        int requestedParts=-1;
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
            if(a==MotionEvent.ACTION_DOWN){startX=e.getRawX();startY=e.getRawY();drag=false;emit("down",e.getX(),e.getY());}
            gestures.onTouchEvent(e);
            if(drag&&a==MotionEvent.ACTION_MOVE)emit("drag",e.getRawX()-startX,e.getRawY()-startY);
            if(a==MotionEvent.ACTION_CANCEL||a==MotionEvent.ACTION_UP){drag=false;emit("up",0,0);}
            return true;
        }
        void render(int x,int y,int size,int f,int atlas,float tilt,boolean seat,JSONArray pose){
            boolean refresh=bones!=null&&bones.length()>0;
            // A sprite-only action can arrive before the sheet finishes decoding.
            // Hold the last drawable rig until the fallback is ready.
            if(sheet!=null||slot!=atlas||pose!=null&&pose.length()>0)bones=pose;
            pendingBones=pose;
            if(refresh||pose!=null&&pose.length()>0)invalidate();
            if(slot!=atlas){parts=null;requestedParts=-1;}
            if(pose!=null&&pose.length()>0&&requestedParts!=atlas&&(atlas>=0&&atlas<12)){
                requestedParts=atlas;
                decoder.execute(()->{
                    try(InputStream stream=host.getAssets().open("bones_"+atlas+".png")){
                        BitmapFactory.Options opts=new BitmapFactory.Options();
                        opts.inSampleSize=2;
                        Bitmap image=BitmapFactory.decodeStream(stream,null,opts);
                        host.handler.post(()->{if(slot==atlas&&pets.get(id)==this){parts=image;invalidate();}});
                    }catch(Exception ignored){}
                });
            }
            if(angle!=tilt||swing!=seat){angle=tilt;swing=seat;invalidate();}
            if(slot!=atlas){
                slot=atlas;
                if(standbySlot==atlas&&standby!=null)sheet=standby;
                decoder.execute(()->{
                    try(InputStream stream=host.getAssets().open("guest_"+atlas+".webp")){
                        BitmapFactory.Options opt=new BitmapFactory.Options();opt.inSampleSize=2;
                        Bitmap b=BitmapFactory.decodeStream(stream,null,opt);
                        host.handler.post(()->{
                            if(b==null||slot!=atlas||pets.get(id)!=this)return;
                            sheet=b;bones=pendingBones;invalidate();
                        });
                    }catch(Exception ignored){}
                });
            }
            if(f>=0&&f<128&&frame!=f){frame=f;invalidate();}
            if(box.x!=x||box.y!=y||box.width!=size){
                box.x=x;box.y=y;box.width=box.height=size;
                if(isAttachedToWindow())host.wm.updateViewLayout(this,box);else host.wm.addView(this,box);
            }
        }
        boolean drawRig(Canvas c){
            if(parts==null||bones==null||bones.length()==0)return false;
            int save=c.save(),d=parts.getWidth()/5;
            try{
                c.scale(getWidth()/418f,getHeight()/418f);
                boolean joined=portrait.draw(c,parts,bones,paint);
                for(int j=0;j<bones.length();j++){
                    JSONArray node=bones.getJSONArray(j);
                    int i=node.getInt(0),x=i%5*d,y=i/5*d;
                    if(joined&&(i!=21&&i!=22))continue;
                    float u=(float)node.getDouble(6),v=(float)node.getDouble(7);
                    src.set(x,y,x+d,y+d);bound.set(-u,-v,418-u,418-v);
                    c.save();
                    c.translate((float)node.getDouble(1),(float)node.getDouble(2));
                    c.rotate((float)Math.toDegrees(node.getDouble(3)));
                    c.scale((float)node.getDouble(4),(float)node.getDouble(5));
                    c.drawBitmap(parts,src,bound,paint);
                    c.restore();
                }
                return true;
            }catch(JSONException ignored){return false;}
            finally{c.restoreToCount(save);}
        }
        @Override protected void onDraw(Canvas c){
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
            if(!drawRig(c)&&sheet!=null&&frame>=0){
                int s=sheet.getWidth()/8,x=frame%8*s,y=frame/8*s;
                src.set(x,y,x+s,y+s);dst.set(0,0,getWidth(),getHeight());
                c.drawBitmap(sheet,src,dst,paint);
            }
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
                p.render(px(a.getDouble(1)),px(a.getDouble(2)),host.side,a.getInt(3),a.getInt(4),(float)a.optDouble(5,0),a.optBoolean(6),a.optJSONArray(7));
            }
            int promoted=data.optInt("retain",-1);
            if(promoted>=0)keep.add(promoted);
            if(actors.length()>0)prepareLead(data.optInt("leadAtlas",-1));
            else{standbySlot=-1;standby=null;}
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
