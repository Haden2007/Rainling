import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import {fileURLToPath} from 'node:url'
import {eyelid} from './side.mjs'
const dir=fileURLToPath(new URL('.',import.meta.url))
const sheets=await Promise.all(['art/boy20','art/suit1','art/suit2','art/wave19','art/held19','art/rest19','art/extra19',...['dragon','dragon_steps','whale','whale_steps'].map(a=>'../../entry/src/main/resources/base/media/'+a),'art/moon20'].map(a=>loadImage(dir+a+'.png')))
const {sin,cos,PI}=Math
const eyes=[[[198,122],[244,119]],[[208,111],[255,104]],[[186,105],[229,99]],[[207,129],[251,128]]]
const wrists=[[180,179],[165,176],[142,166],[165,182],[134,193],[238,188],[156,189],[116,169],[184,193]]
const effects=['#61cce7','#b283ed','#eeb652','#74c998','#76bfe0','#ef6c4c','#f1bf6b','#ffd275','#79e7ff']
const poses=new Map()
function source(sheet,slot){
 const key=sheet*10+slot
 if(poses.has(key))return poses.get(key)
 const img=sheets[sheet],l=img.width/3
 const c=createCanvas(l,l),g=c.getContext('2d')
 g.drawImage(img,(slot%3)*l,Math.floor(slot/3)*l,l,l,0,0,l,l)
 const data=g.getImageData(0,0,l,l).data
 let top=l,foot=0,x0=l,x1=0
 for(let y=0;y<l;y++)for(let x=0;x<l;x++)if(data[(y*l+x)*4+3]>164){
   top=Math.min(y,top);foot=Math.max(y,foot);x0=Math.min(x0,x);x1=Math.max(x,x1)
 }
 const p={c,mid:(x0+x1)/2,top,foot,l}
 poses.set(key,p);return p
}
export function gesture(id,row,k){
 const w=id===0||id>=9, suit=id===0?0:id-8, duo=id===7||id===8
 const cell=id===6?0:id
 let sheet,slot
 if(w){sheet=id===11?11:suit;slot=[0,1,1,2,3,4,5,6,7,8][row]}
 else if(duo){
   sheet=id===7?7:9;slot=0
   if(row===3)slot=2
   if(row===4||row===5||row===7){sheet++;slot=row===4?0:2}
   if(row===6){sheet=id===7?6:10;slot=id===7?2:1}
   if(row===8||row===9){sheet=6;slot=(id-7)*3+(row===9?1:0)}
 }else if(row===3){sheet=3;slot=cell}
 else if(row===6){sheet=id===2?6:5;slot=id===2?5:cell}
 else if(row===8){sheet=4;slot=cell}
 else return null
 const {c,mid,top,foot,l}=source(sheet,slot)
 const out=createCanvas(256,256),g=out.getContext('2d')
 const a=k/8*2*PI,v=sin(a),b=cos(a),pulse=.5-.5*b
 const nap=row===6,held=row===8,jump=row===7,cheer=row===7||row===5
 const height=nap?(duo?182:165):held?190:jump?206:duo?240:234
 const scale=height/(foot-top),lift=held?25+6*cos(2*a):jump?38*pulse:row===5?6*pulse:0
 const center=128+(held?9*v:0)
 const group=fn=>{g.save();fn();g.restore()}
 const turn=(x,y,r)=>{g.translate(x,y);g.rotate(r);g.translate(-x,-y)}
 const star=(x,y,r,color)=>group(()=>{
   g.translate(x,y);g.scale(r,r);g.fillStyle=color
   g.fill(new Path2D('M0 -1 Q.18 -.15 1 0 Q.18 .14 0 1 Q-.15 .13 -1 0 Q-.16 -.16 0 -1'))
 })
 const patch=(path,outer=false)=>group(()=>{
   g.clip(new Path2D((outer?'M0 0H600V600H0Z ':'')+path),'evenodd');g.drawImage(c,0,0)
 })
 const tint=effects[w?0:id]
 group(()=>{
   g.translate(center,254-lift);g.scale(scale,scale)
   if(held)turn(0,-height/scale,.118*v)
   if(jump)turn(0,-170,.061*v)
   if(row===4||row===9)turn(0,0,(row===4?.029:.018)*v)
   g.translate(-mid,-foot)
   const breath=(nap?4:row===0?3:2)*pulse
   if(duo&&row===0&&k===7){
     const shut=source(sheet,1)
     g.drawImage(shut.c,mid-shut.mid,foot-shut.foot)
   }else if(row===3&&!duo){
     const [x,y]=id===11?[277,180]:wrists[w?suit:3+cell]
     const path='M'+(x-61)+' '+(y-62)+'h99l-20 66h-32Z'
     patch(path,true)
     turn(x,y,.28*sin(2*a)-.06);patch(path)
   }else if(held){
     // The lower legs swing from the hips while shoulders follow the pickup point.
     const h=foot-(foot-top)*.29
     g.save();g.beginPath();g.rect(0,0,l,h+5);g.clip();g.drawImage(c,0,0);g.restore()
     for(let j=0;j<2;j++)group(()=>{
       turn(mid+(j?1:-1)*l*.12,h,(j?-1:1)*.085*sin(2*a+j*.7))
       g.beginPath();g.rect(j?mid:0,h-4,j?l-mid:mid,l-h+4);g.clip();g.drawImage(c,0,0)
     })
   }else if(row===0||nap){
     const neck=top+(foot-top)*(nap?.57:duo?.51:.37)
     g.save();g.beginPath();g.rect(0,neck-6,l,l-neck+6);g.clip();g.drawImage(c,0,0);g.restore()
     g.translate(0,breath);turn(mid,neck,.014*v)
     g.beginPath();g.rect(0,0,l,neck+2);g.clip();g.drawImage(c,0,0)
     if(row===0&&k===7){
       if(w)for(const [x,y] of eyes[suit])eyelid(g,x,y,10,10,-.13)
     }
   }else if(row===9&&w&&id!==11){
     // The open hand lifts the grass. Each uniform has its own sleeve and wrist.
     const pivot=[[272,199],[162,197],[248,200]][suit]
     const path=['M256 165L288 124L261 69L406 22L408 205L315 219L276 226Z','M56 83L131 65L159 133L180 185L165 224H44Z','M248 164L281 131L258 45L415 12L413 211L279 222L251 201Z'][suit]
     patch(path,true);turn(...pivot,(suit===1?1:-1)*.13*pulse);patch(path)
   }else g.drawImage(c,0,0)
 })
 if(nap)for(let j=0;j<3;j++)group(()=>{
   g.translate(159+20*j,67-17*j+5*sin(j+a));g.rotate(.12);g.font='bold '+(12+4*j)+'px sans-serif'
   g.strokeStyle='#fffdf8';g.lineWidth=3;g.strokeText('Z',0,0);g.fillStyle='#685f9e';g.fillText('Z',0,0)
 })
 if(row===4)group(()=>{
   g.translate(193+6*v,78-pulse*27);g.scale(.62+.38*pulse,.62+.38*pulse)
   const p=new Path2D('M0 15C-28 -2 -11 -23 0 -11C11 -23 28 -2 0 15')
   g.fillStyle='#fa6589';g.fill(p);g.strokeStyle='white';g.lineWidth=2;g.stroke(p)
 })
 if(cheer||row===9)for(let j=0;j<8;j++){
   const x=128+(j%2?1:-1)*(76+22*sin(a+j*2.2)), y=202-((j*29+k*10)%160)
   if(id===8&&row===9){
     g.beginPath();g.arc(x,y,5+3*cos(a+j),0,PI*2);g.fillStyle='#89dcff9c';g.fill()
     g.strokeStyle='white';g.lineWidth=1.25;g.stroke()
   }else star(x,y,5+4*sin(a+j),j%2?tint:'#ffc66e')
 }
 if(w&&row===9){
   for(let j=0;j<6;j++){
     const x=id===11?j%2?55:198:suit===1?68:184
     const t=(j/6+k/8)%1
     star(x+19*sin(t*PI*3+j),89-68*t,9*sin(PI*t),id===11&&j%2===0?'#ff914d':'#75deff')
   }
 }
 return out
}
