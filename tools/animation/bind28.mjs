// Assemble runtime attachments from the project's own source layers and
// derive the same pivots/contact curves for ArkTS, WebView and Android Canvas.
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import {cells,bare,duoBuild} from './cells21.mjs'
import {cast} from './cast28.mjs'
import {models,blink,lid,monocle,walkSkin} from './rig21.mjs'
import {waveSplit} from './wave21.mjs'
const sheet=()=>createCanvas(418,418)
function layer(fn){const c=sheet();fn(c.getContext('2d'));return c}
const clip=(g,p)=>g.clip(new Path2D(p))
const patch=(img,p)=>layer(g=>{clip(g,p);g.drawImage(img,0,0)})
function remove(img,...paths){
 return layer(g=>{g.drawImage(img,0,0);g.globalCompositeOperation='destination-out'
 for(const p of paths)g.fill(new Path2D(p))})
}
// A narrow overlap under the moving cut prevents background slivers when
// a cloak or a wing bends away from its resting silhouette.
function overlap(g,image,path,width){
 const strip=layer(c=>{
   c.lineWidth=width;c.lineJoin='round';c.stroke(new Path2D(path))
   c.globalCompositeOperation='source-in';c.drawImage(image,0,0)
 })
 g.drawImage(strip,0,0)
}
function disk(g,x,y,w,h,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
}
function ellipse(x,y,w,h){return 'M'+(x-w)+' '+y+'a'+w+' '+h+' 0 1 0 '+2*w+' 0a'+w+' '+h+' 0 1 0 '+(-2*w)+' 0Z'}
const data=[]
const row=a=>JSON.stringify(a)
for(const [id,m] of models.entries()){
 const a=cast[id],art=cells[id],front=art[0].c,side=art[1].c
 const [hx,hy]=m.hip,[kx,ky,ax,ay,tilt,mask]=m.leg
 const [sx,sy,swing,near]=m.arm,[fx,fy,farSwing,far]=m.far
 const shoe=layer(g=>{
   g.beginPath();g.rect(0,ay-(m.short||m.skirt?17:12),418,418);g.clip()
   clip(g,mask);g.drawImage(side,0,0)
 })
 const pixels=shoe.getContext('2d').getImageData(0,0,418,418).data
 const sole=[]
 for(let n=0;n<=16;n++){
   let bottom=0,r=-tilt-.20+n*.025
   for(let p=3;p<pixels.length;p+=4)if(pixels[p]>128)bottom=Math.max(bottom,((p>>2)%418-ax)*Math.sin(r)+((p/1672|0)-ay)*Math.cos(r))
   sole.push(Math.round(bottom*10)/10)
 }
 const scale=377/(art[1].foot-art[1].top)
 const origin=id===0?211:id===11?171:Math.max(205,Math.ceil((hx-art[1].min)*scale+12))
 const walk=[hx,hy,kx,ky,ax,ay,tilt,art[1].foot,art[1].top,origin,m.skirt?9:m.short?14:id===11?12:18]
 const walkTop=[sx,sy,swing,fx,fy,farSwing,...(a?.profile.slice(0,2)||[0,0]),...(a?.trail.slice(0,2)||[0,0])]
 const hand=waveSplit(art[2].c,id)
 const wave=[hand.x+hand.px,hand.y+hand.py,art[2].foot,art[2].top,art[2].mid,...(a?.face.slice(4)||[0,0])]
 const face=a?[...a.face.slice(0,4),art[0].foot,art[0].top,...a.detail.slice(0,2),...a.arms.slice(0,4),art[0].mid]:[]
 const hold=a?[art[7].mid,art[7].foot,art[7].top,...a.drag]:[]
 data.push('  new RigData('+[walk,sole,walkTop,face,wave,hold].map(row).join(',')+')')
 if(!a||duoBuild&&id!==7&&id!==8)continue
 const parts=[]
 const [nx,ny,mx,my,wx,wy]=a.face
 const [x,y,u,v,w,h]=m.front
 const eyes=ellipse(x,y+1,w*.72,h*.81)+' '+ellipse(u,v+1,w*.72,h*.81)
 const smile=id===1||id===3||m.short
 const mouth=ellipse(mx,my,id===5?17:smile?10:14,smile?4:9)
 const lip=ellipse(wx,wy,id===5?18:15,id===7||id===8?11:10)
 const arms=a.arms.slice(4),detail=a.detail[2],trail=a.trail[2],profile=a.profile[2]
 const head=patch(remove(front,detail),a.neck)
 const neckBase=remove(front,a.neck,detail,...arms)
 const sleeve=arms.map(p=>patch(front,p))
 const coat=layer(g=>{
   disk(g,nx,ny+3,11,10,'#f4c5ac')
   g.drawImage(neckBase,0,0)
   overlap(g,front,detail,17)
   // Overlap shoulder seams with an inset sample of the original sleeve.
   for(let j=0;j<2;j++){
     g.save();clip(g,arms[j]);g.drawImage(sleeve[j],j?-3:3,0);g.restore()
   }
 })
 const open=layer(g=>{g.drawImage(head,0,0);g.fillStyle='#fff8ef';g.fill(new Path2D(eyes))
   g.fillStyle='#ffe6d9';g.fill(new Path2D(mouth))})
 const closed=layer(g=>{g.drawImage(open,0,0);blink(g,id)})
 parts.push(coat,open,closed)
 const torso=layer(g=>{
   disk(g,a.profile[0],a.profile[1]+1,11,10,'#f4c6af')
   g.drawImage(remove(patch(side,m.hem),profile,near,far,trail),0,0)
   overlap(g,patch(side,m.hem),trail,20)
   g.save();clip(g,near);clip(g,m.hem)
   disk(g,hx-3,sy+32,m.short?36:31,53,m.colors[0])
   const lining={1:'#c6b1de',3:'#96aa83',4:'#382b32',5:'#682933',6:'#332b3a',7:'#b890d7',8:'#2d469c'}[id]
   if(lining)disk(g,sx-27,sy+39,36,35,lining)
   g.restore()
   if(id===4||id===5){
     g.save();clip(g,far);g.fillStyle=id===4?'#362833':'#711f28'
     g.fill(new Path2D(id===4?'M92 269L181 198L196 215L124 308L94 300Z':'M98 240L181 190L194 245L94 287Z'));g.restore()
   }
 })
 function cap(img,shut){
   return layer(g=>{
     g.drawImage(patch(remove(img,trail),profile),0,0)
     if(shut){lid(g,...m.eye);if(id===6&&img!==bare)monocle(g,245,123,10,15)}
   })
 }
 parts.push(torso,cap(side,false),cap(side,true),patch(side,near),patch(side,far))
 const bone=(x,y,u,v,lo,hi,upper)=>layer(g=>{
   const radius=m.short?18:id===1?16:id===10?24:19,L=Math.hypot(v-y,u-x)
   g.translate(x,y);g.lineWidth=m.skirt?20:m.short?31:26;g.strokeStyle=m.colors[1];g.lineCap='round'
   g.beginPath();g.moveTo(0,0);g.lineTo(0,L);g.stroke()
   if(m.skirt||m.short&&upper)return
   g.beginPath();g.roundRect(-radius,-9,2*radius,L+17,8);g.clip()
   g.rotate(Math.PI/2-Math.atan2(v-y,u-x));g.translate(-x,-y)
   g.beginPath();g.rect(0,lo,418,hi-lo);g.clip();clip(g,mask);g.drawImage(side,0,0)
 })
 const legs=[bone(hx,hy,kx,ky,hy-6,ky+10,true),bone(kx,ky,ax,ay,ky-12,ay+6,false),shoe]
 parts.push(...legs,...legs.map(img=>layer(g=>{g.filter='brightness(0.81)';g.drawImage(img,0,0)})))
 const drag=art[7].c
 const core=layer(g=>{
   for(let j=0;j<4;j++)disk(g,a.drag[j*2],a.drag[j*2+1],14,13,m.colors[j<2?0:1])
   g.drawImage(remove(drag,...a.cuts),0,0)
   for(const path of a.cuts)overlap(g,drag,path,14)
 })
 parts.push(core,...a.cuts.map(p=>patch(drag,p)))
 const waveBase=layer(g=>{g.drawImage(hand.base,0,0);g.fillStyle='#ffe3d4';g.fill(new Path2D(lip))})
 parts.push(waveBase,layer(g=>g.drawImage(hand.palm,hand.x,hand.y)),patch(front,eyes),
   smile?layer(g=>{disk(g,mx,my,6,4.7,'#89374b');disk(g,mx,my+1.6,4.8,2.1,'#ec8c89')}):patch(front,mouth),
   patch(front,detail),patch(side,trail),...sleeve)
 if(id===6)parts.push(cap(bare,false),cap(bare,true))
 parts[30]=patch(hand.base,lip)
 if(duoBuild){
   // Intact painted keys, with hidden regions and crossing strands undisturbed.
   parts[31]=art[5].c
   parts[32]=art[7].c
   for(let k=0;k<6;k++){
     parts[33+2*k]=walkSkin(id,k,false)
     parts[34+2*k]=walkSkin(id,k,true)
   }
 }
 const size=288,atlas=createCanvas(size*5,size*(duoBuild?9:7)),g=atlas.getContext('2d')
 parts.forEach((p,i)=>g.drawImage(p,i%5*size,Math.floor(i/5)*size,size,size))
 writeFileSync((duoBuild?'duo/':'../../entry/src/main/resources/base/media/')+'bones_'+id+'.png',atlas.toBuffer('image/png'))
}
if(!duoBuild)writeFileSync('../../entry/src/main/ets/core/RigData.ts',`// Generated by tools/animation/bind28.mjs from the 418 px source cells.
export class RigData {
  leg:number[]
  sole:number[]
  upper:number[]
  face:number[]
  wave:number[]
  drag:number[]
  constructor(leg:number[],sole:number[],upper:number[],face:number[],wave:number[],drag:number[]){
    this.leg=leg;this.sole=sole;this.upper=upper;this.face=face;this.wave=wave;this.drag=drag
  }
}
export const rigData:RigData[]=[
${data.join(',\n')}
]
`)
console.log('Generated '+Object.keys(cast).length+' additional sheets and '+data.length+' joint tables')
