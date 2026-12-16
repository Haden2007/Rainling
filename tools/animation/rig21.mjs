// The walking targets and face landmarks are measured on 418 px cells. Both
// legs use the same shoe and an ankle target measured from the actual sole.
import {createCanvas, Path2D} from '@napi-rs/canvas'
import {cells,bare} from './cells21.mjs'
const tau=2*Math.PI,{sin,cos,PI}=Math
export const models=[]
// hip, support leg, hem path, near arm, far arm, blink landmarks, sleeve and trouser colors
models[0]={
 hip:[222,261],leg:[241,316,268,373,-.38,'M203 279L228 258L283 345L346 361V415H256L209 322L193 300Z'],
 hem:'M0 0H418V270L243 270L225 283L212 280L175 350L152 340L119 325L80 349H0Z',
 arm:[213,185,-1.09,'M197 185Q207 161 235 189L251 217L314 250L309 301L269 286L220 236Z'],
 far:[198,184,.59,'M98 247L184 187L194 223L155 289H104Z'],
 eye:[251,116,10,11],front:[199,121,246,118,13,11],
 colors:['#f2eae4','#252536'] }
models[9]={
 hip:[211,269],leg:[246,323,270,385,-.27,'M190 268L236 265L293 369L338 377V416H242L199 308Z'],
 hem:'M0 0H418V277H233L215 288L168 275H0Z',
 arm:[191,185,.83,'M128 239L174 177Q208 161 206 202L169 246L147 300L99 299L111 260Z'],
 far:[227,195,-.66,'M238 202L312 252V296H259L237 257Z'],
 eye:[247,118,10,11],front:[209,124,254,120,13,11],
 colors:['#eee4d9','#332b36'] }
models[10]={
 hip:[209,268],leg:[235,319,260,376,-.3,'M196 272L229 257L285 348L342 367V413H241L192 309Z'],
 hem:'M0 0H418V270L222 271L200 281L148 281H0Z',
 arm:[204,189,.76,'M151 232L196 177Q226 176 217 211L183 254L154 295H113L111 265Z'],
 far:[236,201,-.61,'M243 207L323 233L310 290L243 267Z'],
 eye:[249,112,10,11],front:[197,121,245,117,13,11],
 colors:['#ede5e2','#26365b'] }
models[11]={
 hip:[218,306],leg:[251,342,277,378,-.19,'M231 326L256 323L295 357L344 378V417H255L231 345Z'],
 hem:'M0 0H418V323L294 325L236 333L186 327L136 321H0Z',
 arm:[216,201,.48,'M139 249L179 228L192 207Q204 165 232 197L211 231L196 286L169 283L150 303H126V278L143 269L140 264Z'],
 far:[251,213,-.32,'M264 226L335 242V300H281L260 269Z'],
 eye:[263,125,10,11],front:[208,132,253,129,12,10],
 colors:['#f9f0eb','#e3dbe5'] }
models[3]={
 hip:[224,316],leg:[270,345,306,376,-.13,'M273 347L294 335L314 354L359 368V406H302L288 379Z'],
 hem:'M0 0H418V337L316 343L282 344L273 359L231 379L166 376L135 359L53 345H0Z',
 arm:[227,177,.17,'M137 237L194 203L211 165Q246 139 239 181L206 242L151 268L133 258Z'],
 far:[253,173,-.23,'M270 178L347 212L336 253L290 240L266 219Z'],
 eye:[264,103,10,10],front:[207,103,251,98,11,10],
 colors:['#9caa89','#ebcabb'],skirt:true }
models[4]={
 hip:[212,265],leg:[239,315,278,377,-.41,'M193 274L233 255L289 342L348 355V414H265L220 333Z'],
 hem:'M0 0H418V265L243 263L231 274L181 262L121 303L111 335H0Z',
 arm:[217,189,-.79,'M198 184Q218 158 242 198L272 226L325 256L310 300L275 279L217 246L196 211Z'],
 far:[193,183,.28,'M113 268L140 230L188 185L194 224L155 253L140 286L113 279Z'],
 eye:[259,113,10,10],front:[201,115,247,104,12,9],
 colors:['#463839','#302b34'] }

models[7]={
 hip:[247,312],leg:[289,342,312,376,-.26,'M274 333L300 308L325 355L365 370V412H302L285 366Z'],
 hem:'M0 0H418V322L313 330L298 314L277 327L238 347L203 339L190 334L159 349L115 375H0Z',
 arm:[244,222,.23,'M158 275L231 225L256 228L226 295L175 307L158 291Z'],
 far:[283,239,-.35,'M292 223L367 236L355 291L289 275Z'],
 eye:[301,152,13,14],front:[231,159,287,159,15,15],
 colors:['#c5a0df','#efc6b8'],short:true }
models[8]={
 hip:[242,300],leg:[283,331,303,365,-.31,'M263 324L293 305L315 345L369 354V404H295L278 354Z'],
 hem:'M0 0H418V309L312 316L268 323L228 326L179 318L162 341L94 354H0Z',
 arm:[240,224,.42,'M167 279L205 247L232 210Q264 202 261 239L200 297L169 299Z'],
 far:[280,229,-.39,'M289 214L351 223L347 278L288 257Z'],
 eye:[286,152,14,15],front:[222,164,282,164,16,15],
 colors:['#3a5caa','#f6d1c1'],short:true }

models[1]={
 hip:[237,288],leg:[269,335,298,375,-.02,'M245 302L277 298L303 351L361 384V414H285L263 360Z'],
 hem:'M0 0H418V293L295 300L266 298L238 309L211 317L178 322L153 346L116 331L60 386H0Z',
 arm:[224,196,.26,'M149 269L204 216L215 188L247 198L210 268L170 298L148 290Z'],
 far:[261,199,-.47,'M269 207L374 243L360 274L287 266L270 246Z'],
 eye:[275,111,10,10],front:[213,122,261,117,13,10],
 colors:['#d8c8ef','#e7dded'] }

models[5]={
 hip:[225,272],leg:[252,313,287,367,-.39,'M217 279L245 263L292 345L350 351V410H276L228 321Z'],
 hem:'M0 0H418V276L255 268L237 263L213 333L184 355L145 358L109 327L109 367L0 390Z',
 arm:[225,178,-.69,'M207 181Q231 153 249 184L259 205L322 244L321 285L269 262L221 225Z'],
 far:[193,200,.25,'M118 251L178 207L184 232L151 251L143 270L116 267Z'],
 eye:[266,111,10,8],front:[184,119,230,107,12,8],
 colors:['#3b242b','#34212b'] }
models[6]={
 hip:[215,275],leg:[246,319,278,373,-.36,'M193 277L232 263L284 348L345 360V412H260L220 315Z'],
 hem:'M0 0H418V267L234 266L216 326L196 358L169 354L165 366L135 349L104 363L71 369L34 343H0Z',
 arm:[184,209,.26,'M122 248L163 219L209 216L171 276L155 274L154 294H128L130 273Z'],
 far:[245,210,-.6,'M244 207L328 247L324 294L249 266L241 249Z'],
 eye:[245,123,9,10],front:[191,134,238,126,11,9],
 colors:['#292532','#312631'] }

models[2]={
 hip:[222,278],leg:[251,324,286,380,-.39,'M199 286L244 267L306 352L353 360V411H267L218 326Z'],
 hem:'M0 0H418V277L242 277L224 270L184 351L154 351L116 331L88 359H0Z',
 arm:[208,195,.9,'M120 258L191 191Q222 173 219 205L161 271L159 288H121Z'],
 far:[253,207,-.66,'M253 207L334 249L328 303L253 266Z'],
 eye:[260,132,10,9],front:[201,137,247,127,13,10],
 colors:['#373039','#302937'] }
export function monocle(g,x,y,w,h){
 g.save()
 g.strokeStyle='#5e4126';g.lineWidth=3.8;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.stroke()
 g.strokeStyle='#efc36f';g.lineWidth=1.8;g.stroke()
 g.strokeStyle='#fff3bc';g.beginPath();g.ellipse(x,y,w,h,0,3.45,4.3);g.stroke();g.restore()
}
export function blink(g,id){
 const [x,y,u,v,w,h]=models[id].front,t=Math.atan2(v-y,u-x)
 lid(g,x,y,w,h,t);lid(g,u,v,w,h,t)
 if(id===6)monocle(g,x,y,17,16)
}

// Trajectory, contact and recovery for a 16-frame walking cycle. Body translation
// uses the same 0.40 stride as Motion.ts. The swing foot rises as the knee bends.
const feet = new Map()
function sole(id){
 if(!feet.has(id)){
  const [,,x,y,,mask]=models[id].leg
  const g=createCanvas(418,418).getContext('2d')
  g.clip(new Path2D(mask));g.drawImage(cells[id][1].c,0,0)
  const p=g.getImageData(0,0,418,418).data,pts=[]
  for(let i=0;i<418;i++)for(let j=417;j>y-8;j--)if(p[(j*418+i)*4+3]>132){pts.push([i-x,j-y]);break}
  if(!pts.length)throw Error('missing soles for '+id)
  feet.set(id,pts)
 }
 return feet.get(id)
}
export function lid(g,x,y,w,h,tilt=0){
 g.save();g.translate(x,y);g.rotate(tilt)
 g.beginPath();g.ellipse(0,0,w*1.34,h*1.32,0,0,tau)
 const grad=g.createLinearGradient(0,-h,0,h)
 grad.addColorStop(0,'#f4c9b8');grad.addColorStop(1,'#ffe4da');g.fillStyle=grad;g.fill()
 g.lineCap='round';g.lineWidth=.3*w;g.strokeStyle='#382030';g.beginPath()
 g.moveTo(-w-1,-1);g.quadraticCurveTo(0,h*.59,w,-h*.23);g.stroke();g.restore()
}
// Keep every strand on the same continuous surface as the wings and sleeves.
// Six joint samples per half-stride, shared by the rig and sprite fallback.
const walks=new Map()
export function walkSkin(id,step,shut){
 const key=id*100+step*2+Number(shut)
 if(walks.has(key))return walks.get(key)
 const dragon=id===7, r=models[id], c=createCanvas(418,418), g=c.getContext('2d')
 // Follow only the lower edge of the costume, including the entire tail.
 const hem=dragon?'M0 0H418V334H315L300 317Q282 327 277 333Q260 346 218 350L196 342L181 335L166 327L154 340L124 365L75 374H0Z':
   'M0 0H418V313L314 308Q293 318 272 317Q245 332 212 320L181 309L151 342L107 354H0Z'
 g.save();g.clip(new Path2D(hem));g.drawImage(cells[id][1].c,0,0);g.restore()
 if(shut)lid(g,...r.eye)
 const source=g.getImageData(0,0,418,418).data,out=g.createImageData(418,418)
 const k=step/5
 // Compact weights vanish with zero slope at the shoulder and the neck.
 const w=(x,y,a,b)=>Math.max(0,1-(x/a)**2-(y/b)**2)**2
 for(let y=0;y<395;y++)for(let x=0;x<416;x++){
   const near=w(x-184,y-286,74,67),far=w(x-340,y-255,57,56)
   const plume=w(x-67,y-(dragon?307:254),106,112)
   const u=x-k*(12*near-5*far),v=y-k*(8*near+12*far-8*plume)
   if(u<0||v<0||u>=417)continue
   const ix=Math.floor(u),iy=Math.floor(v),dx=u-ix,dy=v-iy
   const p=4*(iy*418+ix),q=4*(y*418+x)
   const a=(1-dx)*(1-dy)*source[p+3],b=dx*(1-dy)*source[p+7],d=(1-dx)*dy*source[p+1675],e=dx*dy*source[p+1679]
   const alpha=a+b+d+e
   if(!alpha)continue
   out.data[q+3]=alpha
   for(let i=0;i<3;i++)out.data[q+i]=(a*source[p+i]+b*source[p+i+4]+d*source[p+i+1672]+e*source[p+i+1676])/alpha
 }
 g.putImageData(out,0,0)
 walks.set(key,c)
 return c
}
export function profile(id,j,left,closed){
 const r=models[id],{hip:[hx,hy],leg:[kx,ky,ax,ay,tilt,mask],arm:[sx,sy,amount,near],far:[fx,fy,swing,far],skirt,short}=r
 const {c:standard,top,foot:floor,min}=cells[id][1]
 const cut=id===6&&left?bare:standard
 const s=256,c=createCanvas(s,s),g=c.getContext('2d')
 const unit=(short?236:231)/(floor-top),step=s*.4/unit,t=j/16,a=t*tau
 const bob=(short?3.5:2.4)*cos(2*a),sway=.014*sin(2*a-.55)
 const origin=Math.min(167,Math.max(129,(hx-min)*unit+6))
 g.translate(left?s-origin:origin,254);g.scale(left?-unit:unit,unit);g.translate(-hx,-floor)
 function group(f){g.save();f();g.restore()}
 function spin(x,y,angle){g.translate(x,y);g.rotate(angle);g.translate(-x,-y)}
 function patch(path){group(()=>{g.clip(new Path2D(path));g.drawImage(cut,0,0)})}
 function bone(x,y,u,v,X,Y,U,V,lo,hi){
  const k=Math.hypot(V-Y,U-X)/Math.hypot(v-y,u-x)
  group(()=>{
   g.beginPath();g.rect(-80,0,620,Math.min(floor,V+7));g.clip()
   const radius=short?18:id===1||id===11?16:id===10?24:19
   g.translate(X,Y);g.rotate(Math.atan2(V-Y,U-X)-PI/2)
   g.beginPath();g.roundRect(-radius,-radius,2*radius,Math.hypot(V-Y,U-X)+radius*2,radius);g.clip()
   g.scale(1,k)
   g.rotate(PI/2-Math.atan2(v-y,u-x));g.translate(-x,-y)
   g.beginPath();g.rect(0,lo,418,hi-lo);g.clip();patch(mask)
  })
 }
 for(const farLeg of [1,0])group(()=>{
   const p=(t+.5*farLeg)%1, u=Math.max(0,(p-.53)/.47)
   const lift=sin(PI*u)**2*(skirt?.026:short?.041:.049)*floor
   const dx=step*(p<.53?.265-p:-.265*cos(PI*u))
   const roll=p<.13?-.15*(1-p/.13):p<.42?0:p<.53?.20*(p-.42)/.11:.2*cos(PI*u)
   const offset=Math.max(...sole(id).map(([x,y])=>x*sin(roll-tilt)+y*cos(roll-tilt)))
   const X=hx+dx, Y=floor-offset-lift
   const bend=Math.sqrt(Math.max(0,lift*(floor-hy)*.15))
   const K=hx+dx*.53+bend+(floor-hy)*.04, H=hy+(Y-hy)*(ky-hy)/(ay-hy)+bob*.5
   if(farLeg)g.filter='brightness(0.80)'
   const w=short?floor*.051:skirt?floor*.033:floor*.043
   g.strokeStyle=r.colors[1];g.lineWidth=w*1.62;g.lineCap='round'
   g.beginPath();g.moveTo(hx,hy+bob);g.lineTo(K,H);g.lineTo(X,Y);g.stroke()
   if(!skirt&&!short)bone(hx,hy,kx,ky,hx,hy+bob,K,H,hy-6,ky+10)
   if(!skirt)bone(kx,ky,ax,ay,K,H,X,Y,ky-12,ay+5)
   group(()=>{
     g.beginPath();g.rect(-50,0,520,floor);g.clip()
     g.translate(X,Y);g.rotate(roll-tilt);g.translate(-ax,-ay)
     g.beginPath();g.rect(0,ay-(short?17:skirt?17:12),418,418);g.clip();patch(mask)
   })
 })
 group(()=>{
   g.translate(0,bob);spin(hx,hy,sway)
   if(id===7||id===8){
     g.drawImage(walkSkin(id,Math.round(2.5*(1-cos(a+.14))),closed),0,0)
     return
   }
   const travel=(.5-.5*cos(a+.14))*.87
   // The rear sleeve passes under the coat. Restore its lining here where the original hand overlapped it.
   if(id===4||id===5)group(()=>{
     g.clip(new Path2D(far))
     g.fillStyle=id===4?'#362833':'#711f28'
     g.fill(new Path2D(id===4?'M92 269L181 198L196 215L124 308L94 300Z':'M98 240L181 190L194 245L94 287Z'))
   })
   group(()=>{spin(fx,fy,-swing*travel);patch(far)})
   group(()=>{
     g.clip(new Path2D(r.hem))
     g.clip(new Path2D('M0 0H500V500H0Z '+far),'evenodd')
     g.clip(new Path2D('M0 0H500V500H0Z '+near),'evenodd')
     g.drawImage(cut,0,0)
   })
   // Shoulder/torso underlap so a moving sleeve reveals fabric, never a hole.
   group(()=>{
     g.clip(new Path2D(near));g.clip(new Path2D(r.hem))
     const base=r.colors[0]
     g.fillStyle=base;g.beginPath();g.ellipse(hx-3,sy+32,short?36:id===0?23:31,53,.03,0,tau);g.fill()
     if(id===0){
       g.fillStyle='#f0ac25';g.fill(new Path2D('M224 188L236 191L241 246L227 252Z'))
       g.strokeStyle='#452730';g.lineWidth=2;g.stroke(new Path2D('M237 192L243 250'))
     }
     if([1,3,6,7,8,11].includes(id)){
       const lining={1:'#c7b2de',3:'#a4af87',6:'#28232b',7:'#ad81da',8:'#163770',11:'#efe9ea'}
       g.fillStyle=lining[id]
       if(id===11)g.fill(new Path2D('M137 307L197 239L235 234L191 306Z'))
       else g.fillRect(0,0,418,418)
     }
     if([1,3,4,5,6,7,8,11].includes(id)){
       // Continue the lining behind the near sleeve.
       g.fillStyle=['','#c6b1de','','#96aa83','#382b32','#682933','#332b3a','#b890d7','#2d469c','','','#faf4fa'][id]
       g.beginPath();g.ellipse(sx-29,sy+40,36,34,-.3,0,tau);g.fill()
     }
   })
   group(()=>{spin(sx,sy,-amount*travel);patch(near)})
   if(closed){
     lid(g,...r.eye)
     if(id===6&&!left)monocle(g,245,123,10,15)
   }
 })
 return c
}
