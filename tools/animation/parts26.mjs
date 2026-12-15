import {detail} from './detail27.mjs'
// Bind the existing 418px source cells once. No motion is baked into these textures.
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {cells} from './cells21.mjs'
import {models,blink,lid} from './rig21.mjs'
import {waveSplit} from './wave21.mjs'
import {writeFileSync} from 'node:fs'
const size=320, sheet=()=>createCanvas(418,418)
function layer(draw){
  const result=sheet()
  draw(result.getContext('2d'))
  return result
}
const clip=(g,d)=>g.clip(new Path2D(d))
const patch=(img,path)=>layer(g=>{clip(g,path);g.drawImage(img,0,0)})
function without(img,paths){
  return layer(g=>{
    g.drawImage(img,0,0)
    g.globalCompositeOperation='destination-out'
    for(const p of paths)g.fill(new Path2D(p))
  })
}
function disk(g,x,y,w,h,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
}
for(const id of [0,11]){
 const girl=id===11,m=models[id],art=cells[id],parts=[]
 const front=art[0].c
 const hair=girl?'M0 0H418V186H280L269 211L256 225L251 176L239 172L225 174L215 180L211 222L195 177L184 152L164 163L131 177H0Z':
 'M0 0H418V196H275L263 158L250 151Q227 179 199 155L184 150L167 161H0Z'
 const head=patch(front,hair)
 parts.push(layer(g=>{
   if(girl){disk(g,186,176,18,22,'#3d3042');disk(g,260,172,11,14,'#342837')}
   disk(g,girl?233:224,girl?170:157,13,11,'#f2c4b2')
   g.drawImage(without(front,[hair]),0,0)
 }),head,layer(g=>{g.drawImage(head,0,0);blink(g,id)}))
 const side=art[1].c,[hx,hy]=m.hip,[kx,ky,ax,ay,tilt,mask]=m.leg
 const near=m.arm[3],far=m.far[3]
 const profile=girl?'M0 0H418V174H243L232 172L224 165L216 165L211 163L201 171L174 150L136 152L70 167H0Z':
 'M0 0H418V173H248L239 144L201 147L169 160L149 205H0Z'
 const cap=patch(side,profile)
 // 3 torso, 4/5 head, 6/7 sleeves. Preserve original lining behind the shoulder.
 parts.push(layer(g=>{
    const torso=without(patch(side,m.hem),[near,far,profile])
    if(girl){disk(g,137,141,20,30,'#41354f');disk(g,230,165,12,17,'#ffcbbd')}
    else disk(g,218,148,17,12,'#fdc5ac')
    g.drawImage(torso,0,0)
    g.save();clip(g,m.hem);clip(g,near)
    disk(g,hx-3,m.arm[1]+32,girl?31:23,53,m.colors[0])
    if(girl){
      g.fillStyle='#efe9ea';g.fill(new Path2D('M143 307L209 243L235 234L191 306Z'))
    }else{
      g.fillStyle='#f0ac25';g.fill(new Path2D('M224 188L236 191L241 246L227 252Z'))
      g.strokeStyle='#452730';g.lineWidth=2;g.stroke(new Path2D('M237 192L243 250'))
    }
    g.restore()
 }),cap,layer(g=>{g.drawImage(cap,0,0);lid(g,...m.eye)}),patch(side,near),patch(side,far))
 // Vertically aligned thigh and shin textures. Bleed over the joints.
 const limb=(x,y,u,v,lo,hi)=>layer(g=>{
   const radius=girl?16:19,L=Math.hypot(v-y,u-x)
   g.translate(x,y)
   g.lineWidth=girl?23:27;g.strokeStyle=m.colors[1];g.lineCap='round'
   g.beginPath();g.moveTo(0,0);g.lineTo(0,L);g.stroke()
   g.beginPath();g.roundRect(-radius,-9,2*radius,L+17,8);g.clip()
   g.rotate(Math.PI/2-Math.atan2(v-y,u-x));g.translate(-x,-y)
   g.beginPath();g.rect(0,lo,418,hi-lo);g.clip();clip(g,mask);g.drawImage(side,0,0)
 })
 const shoe=layer(g=>{g.beginPath();g.rect(0,ay-12,418,418);g.clip();clip(g,mask);g.drawImage(side,0,0)})
 const legs=[limb(hx,hy,kx,ky,hy-6,ky+10),limb(kx,ky,ax,ay,ky-12,ay+6),shoe]
 parts.push(...legs,...legs.map(img=>layer(g=>{g.filter='brightness(0.81)';g.drawImage(img,0,0)})))
 const pixels=shoe.getContext('2d').getImageData(0,0,418,418).data
 const sole=[]
 for(let n=0;n<=16;n++){
   let bottom=0,r=-tilt-.20+n*.025
   for(let p=3;p<pixels.length;p+=4)if(pixels[p]>128)bottom=Math.max(bottom,((p>>2)%418-ax)*Math.sin(r)+((p/1672|0)-ay)*Math.cos(r))
   sole.push(Math.round(bottom*10)/10)
 }
 const hold=art[7].c
 const limbs=girl?[
  'M28 204L108 199L137 195L162 182L174 199L153 221Q147 252 126 262L41 253Z',
  'M245 201L259 179L274 196L379 217V274L275 270L262 241Z',
  'M110 400L139 329L154 320Q168 268 197 294L173 342L176 418H110Z',
  'M204 293L232 298L230 333L203 418H167L173 371L198 338Z'
 ]:[
  'M20 115L88 115L119 149L153 158L176 179L181 207L90 220H24Z',
  'M250 179L284 158L308 150L340 116H410V231L247 201Z',
  'M40 274L133 294L167 258L193 262L200 290L145 374H65Z',
  'M224 262L246 260L289 297L330 248H360V364H259L219 290Z'
 ]
 parts.push(layer(g=>{
   if(!girl){
     disk(g,211,280,42,18,'#35323e');disk(g,177,185,11,13,'#e1d7d5');disk(g,250,185,11,13,'#e1d7d5')
   }else{
     g.fillStyle='#3c354b';g.fill(new Path2D('M71 196Q73 209 93 213L108 210L121 206L122 192L106 189L83 190Z'))
     disk(g,186,299,17,13,'#c5bcc4');disk(g,214,307,17,10,'#ccbdc3')
   }
   g.drawImage(without(hold,limbs),0,0)
 }),...limbs.map(p=>patch(hold,p)))
 const hand=waveSplit(art[2].c,id)
 parts.push(hand.base,layer(g=>g.drawImage(hand.palm,hand.x,hand.y)))
 detail(girl,front,side,parts,{layer,patch,without,clip,disk})
 const atlas=createCanvas(size*5,size*7),g=atlas.getContext('2d')
 parts.forEach((p,i)=>g.drawImage(p,i%5*size,Math.floor(i/5)*size,size,size))
 writeFileSync('../../entry/src/main/resources/base/media/bones_'+id+'.png',atlas.toBuffer('image/png'))
 console.log(id,sole.join(','),Object.values(art[2]).slice(1),hand.x+hand.px,hand.y+hand.py)
}
