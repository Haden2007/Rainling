import {createCanvas,Path2D} from '@napi-rs/canvas'
import {cells} from './cells21.mjs'
import {blink,models} from './rig21.mjs'
const effects=['#48b4ff','#aa6be2','#eaac37','#6fbd92','#71bbeb','#ff6534','#e9b556','#c985ed','#6de2ff','#54c4ff','#5bc9ff','#88ddf8']
const {sin,cos,PI}=Math
const shine=new Path2D('M0 -1 Q.18 -.15 1 0 Q.18 .14 0 1 Q-.15 .13 -1 0 Q-.16 -.16 0 -1')
const heart=new Path2D('M0 15C-28 -2 -11 -23 0 -11C11 -23 28 -2 0 15')
export function gesture(id,row,k){
 const slot=[0,1,1,2,3,4,5,6,7,8][row]
 const {c,mid,top,foot,min,max}=cells[id][slot]
 const out=createCanvas(256,256),g=out.getContext('2d')
 const a=k/8*2*PI,v=sin(a),pulse=.5-.5*cos(a),tint=effects[id]
 const nap=row===6,held=row===8,jump=row===7,cheer=row===7||row===5
 const height=nap?184:held?190:jump?209:models[id].short?237:232
 const scale=Math.min(height/(foot-top),(held?211:243)/(max-min))
 const lift=held?26+5*cos(2*a):jump?35*pulse:row===5?5*pulse:0
 const center=128+(held?8*v:0)
 const group=fn=>{g.save();fn();g.restore()}
 const turn=(x,y,r)=>{g.translate(x,y);g.rotate(r);g.translate(-x,-y)}
 const star=(x,y,r,col)=>group(()=>{g.translate(x,y);g.scale(r,r);g.fillStyle=col;g.fill(shine)})
 function patch(path,away=false){
  group(()=>{g.clip(new Path2D((away?'M0 0H418V418H0Z ':'')+path),'evenodd');g.drawImage(c,0,0)})
 }
 group(()=>{
   g.translate(center,254-lift);g.scale(scale,scale)
   if(held)turn(0,-height/scale,.094*v)
   if(jump)turn(0,-170,.056*v)
   if(row===4||row===9)turn(0,0,(row===4?.031:.019)*v)
   g.translate(-mid,-foot)
   if(row===3){
     const [x,y]=models[id].hand
     const right=[1,7,8,11].includes(id)
     const path=right?'M'+(x-29)+' '+(y-50)+'h86v54l-49 13h-27Z':'M'+(x-51)+' '+(y-54)+'h81l-6 62h-41Z'
     patch(path,true)
     turn(x,y,.18*sin(2*a));patch(path)
   }else if(held){
     const hip=foot-(foot-top)*.27
     g.save();g.beginPath();g.rect(0,0,418,hip+4);g.clip();g.drawImage(c,0,0);g.restore()
     for(let j=0;j<2;j++)group(()=>{
       turn(mid+(j?1:-1)*49,hip,(j?-1:1)*.082*sin(2*a+j*.7))
       g.beginPath();g.rect(j?mid:0,hip-4,j?418-mid:mid,418-hip+4);g.clip();g.drawImage(c,0,0)
     })
   }else if(row===0||nap){
     const neck=top+(foot-top)*(nap?.6:models[id].short?.51:.4)
     g.save();g.beginPath();g.rect(0,neck-7,418,430-neck);g.clip();g.drawImage(c,0,0);g.restore()
     g.translate(0,(nap?4:3)*pulse);turn(mid,neck,.012*v)
     g.beginPath();g.rect(0,0,418,neck+2);g.clip();g.drawImage(c,0,0)
     if(!nap&&k===7)blink(g,id)
   }else if(row===9&&id===2){
     const path='M75 187H159V289H75Z'
     patch(path,true);turn(121,187,.19*sin(a));patch(path)
   }else if(row===9&&[0,9,10,11].includes(id)){
     // Wrist pivots respect the braid, cuff and the side that holds the grass.
     const items={0:[288,198,'M261 179L298 165L293 60H406V225L285 218Z'],9:[153,195,'M40 50H129L129 151L164 196L139 218H42Z'],10:[291,190,'M278 180L313 134L284 41H403V202L280 222Z']}
     if(id===11){
       const ice='M7 31H117L129 154L155 170L97 185H9Z',fire='M285 29H406V176H302L278 153L306 127Z'
       patch(ice+' '+fire,true)
       for(const [n,area] of [ice,fire].entries())group(()=>{turn(n?292:125,164,(n?-1:1)*.058*v);patch(area)})
     }else{
       const [x,y,path]=items[id]
       patch(path,true);turn(x,y,(id===9?1:-1)*.09*pulse);patch(path)
     }
   }else g.drawImage(c,0,0)
 })
 if(nap)for(let j=0;j<3;j++)group(()=>{
   g.translate(159+20*j,58-15*j+4*sin(j+a));g.rotate(.12);g.font='bold '+(12+4*j)+'px sans-serif'
   g.strokeStyle='#fffdf8';g.lineWidth=3;g.strokeText('Z',0,0);g.fillStyle='#685f9e';g.fillText('Z',0,0)
 })
 if(row===4)group(()=>{
   g.translate(202+6*v,72-pulse*26);g.scale(.68+.32*pulse,.68+.32*pulse)
   g.fillStyle='#f9608b';g.fill(heart);g.strokeStyle='white';g.lineWidth=1.3;g.stroke(heart)
 })
 if(cheer||row===9)for(let j=0;j<7;j++){
   const x=128+(j%2?1:-1)*(85+15*sin(a+j*2.2)),y=201-((j*29+k*10)%164)
   if(id===8&&row===9){
     g.beginPath();g.arc(x,y,5+3*cos(a+j),0,PI*2);g.fillStyle='#89dcff99';g.fill()
     g.strokeStyle='white';g.lineWidth=1.25;g.stroke()
   }else star(x,y,4+3*sin(a+j),id===11&&j%2===0?'#ff914d':j%2?tint:'#ffd06e')
 }
 if(row===9&&[0,9,10,11,1,5,7].includes(id))for(let j=0;j<6;j++){
   const x=id===11?j%2?55:198:id===9||id===1?68:id===7?126:187
   const t=(j/6+k/8)%1
   star(x+14*sin(t*PI*3+j),97-69*t,8*sin(PI*t),id===11&&j%2===0?'#ff934a':tint)
 }
 return out
}
