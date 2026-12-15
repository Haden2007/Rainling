package com.rainling.skypet;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import org.json.JSONArray;
import org.json.JSONException;

// The secondary overlay is a native View. Mirror core/PortraitMesh.ts here
// instead of passing a thousand mesh coordinates over the JS bridge per frame.
final class PortraitMesh {
    private static final int W=16,H=32;
    private final float[] points=new float[2*(W+1)*(H+1)];
    private final Bone body=new Bone(),head=new Bone(),left=new Bone(),right=new Bone(),tips=new Bone();
    private final Bitmap[] faces=new Bitmap[4];
    private final Bone footL=new Bone(),footR=new Bone();
    private Bitmap atlas;

    private static final class Bone {
        double a,b,c,d,e,f,u,v;
        void read(JSONArray n)throws JSONException {
            double angle=n.getDouble(3),cos=Math.cos(angle),sin=Math.sin(angle);
            u=n.getDouble(6);v=n.getDouble(7);
            a=n.getDouble(4)*cos;b=-n.getDouble(5)*sin;c=n.getDouble(1)-a*u-b*v;
            d=n.getDouble(4)*sin;e=n.getDouble(5)*cos;f=n.getDouble(2)-d*u-e*v;
        }
        double x(double x,double y){return a*x+b*y+c;}
        double y(double x,double y){return d*x+e*y+f;}
    }
    private static double ramp(double v){
        double t=Math.max(0,Math.min(1,v));
        return t*t*(3-2*t);
    }
    private void deform(boolean folded){
        int index=0;
        for(int row=0;row<=H;row++){
            double y=418.0*row/H,blend=ramp((y-head.v-8)/((body.v-head.v)*.47));
            for(int col=0;col<=W;col++){
                double x=418.0*col/W,tx=body.x(x,y),ty=body.y(x,y);
                if(blend>0&&y<body.v){
                    Bone arm=x<head.u?left:right;
                    double sleeve=ramp((y-arm.v+24)/65)*ramp((body.v-y-20)/60)*ramp((Math.abs(x-head.u)-15)/32);
                    tx+=sleeve*(arm.x(x,y)-tx);
                    ty+=sleeve*(arm.y(x,y)-ty);
                    double hair=ramp((Math.abs(x-head.u)-72)/48)*ramp((body.v-y)/56)*.66;
                    tx+=hair*(tips.x(x,y)-tx);
                    ty+=hair*(tips.y(x,y)-ty);
                }
                if(folded){
                    Bone foot=x<(footL.u+footR.u)*.5?footL:footR;
                    double weight=ramp((y-foot.v+18)/60)*ramp((90-Math.abs(x-foot.u))/45);
                    tx+=weight*(foot.x(x,y)-tx);
                    ty+=weight*(foot.y(x,y)-ty);
                }
                points[index++]=(float)(head.x(x,y)*(1-blend)+tx*blend);
                points[index++]=(float)(head.y(x,y)*(1-blend)+ty*blend);
            }
        }
    }
    boolean draw(Canvas canvas,Bitmap sheet,JSONArray parts,Paint paint)throws JSONException {
        if(atlas!=sheet){java.util.Arrays.fill(faces,null);atlas=sheet;}
        int mask=0,blink=-1;
        for(int j=0;j<parts.length();j++){
            JSONArray n=parts.getJSONArray(j);
            switch(n.getInt(0)){
                case 0: body.read(n);mask|=1;break;
                case 1: case 2: head.read(n);blink=n.getInt(0)-1;break;
                case 23: tips.read(n);mask|=2;break;
                case 25: left.read(n);mask|=4;break;
                case 26: right.read(n);mask|=8;break;
            }
        }
        int key=parts.length()==7?parts.getJSONArray(0).getInt(0):0;
        boolean folded=key==31||key==32;
        if(folded){
            body.read(parts.getJSONArray(0));mask|=1;blink=key-29;
            footL.read(parts.getJSONArray(5));footR.read(parts.getJSONArray(6));
        }
        if(mask!=15||blink<0)return false;
        if(faces[blink]==null){
            int d=sheet.getWidth()/5;
            Bitmap face=Bitmap.createBitmap(d,d,Bitmap.Config.ARGB_8888);
            Canvas bind=new Canvas(face);
            Rect src=new Rect(),dst=new Rect(0,0,d,d);
            for(int j=0;j<parts.length();j++){
                int i=parts.getJSONArray(j).getInt(0);
                if(i==21||i==22||(folded&&j>0))continue;
                int x=i%5*d,y=i/5*d;
                src.set(x,y,x+d,y+d);
                bind.drawBitmap(sheet,src,dst,paint);
            }
            faces[blink]=face;
        }
        deform(folded);
        canvas.drawBitmapMesh(faces[blink],W,H,points,0,null,0,paint);
        return true;
    }
}
