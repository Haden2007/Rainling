// Profile walk. All pivots are in source pixels relative to the cutout's own cell.
// Each leg is a thigh, shin and rigid shoe, with the ankle following a ground-space target.
import {fileURLToPath} from 'node:url'
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
const art=await Promise.all(['cast19','tang19','duo19','boy20','suit1','suit2','moon20'].map(n=>loadImage(fileURLToPath(new URL('art/'+n+'.png',import.meta.url)))))
const tau=2*Math.PI,{sin,cos,PI}=Math
const models=[
 // image, cell, pelvis, ground, shoulder, elbow mask, coat cut, boot source, color
 [3,1,223,252,415,[210,178,'M190 179Q213 151 228 186L253 208L314 244L299 293L258 285L213 237L192 209Z'],
 'M0 0H418V278L246 278L225 230L181 348L150 331L106 362L0 348Z',
 [240,320,268,371,284,'M220 243L246 266L281 357L325 374L325 415H250L235 357L211 295Z',-.2],'#2b2a3d'],
 [0,1,314,395,497,[293,214,'M283 189L309 205L281 297L266 342L249 353L218 339L211 281Z'],
 'M0 0H512V478L412 477L391 454L373 438L358 441L358 477L292 489L251 484L221 480L183 481L0 501Z',
 [353,435,380,470,397,'M342 436L369 421L405 465L438 479V504H362L355 469Z',-.04],'#f1d9d3'],
 [0,2,283,290,498,[251,223,'M181 288L230 215Q248 184 269 223L252 269L208 357L169 344Z'],
 'M0 0H512V351L338 347L309 299L283 290L264 351L236 460L190 425L146 456L0 455Z',
 [319,378,355,458,378,'M278 278L318 317L352 405L374 448L422 467V505H337L325 454L291 404L251 323Z',-.19],'#292531'],
 [0,3,302,399,500,[292,200,'M267 194L307 205L278 284L258 337L234 344L226 315L240 289L223 269Z'],
 'M0 0H512V446L427 451L394 459L376 472L327 484L273 484L219 477L169 485L0 476Z',
 [366,445,398,470,419,'M360 454L402 451L431 468L460 475V507H384L378 480Z',-.14],'#f2d9ce'],
 [0,4,273,280,501,[251,200,'M189 223L245 174Q289 169 275 228L244 277L241 290L267 292L253 359L153 349L164 277L198 289Z'],
 'M0 0H512V336L337 329L316 285L287 278L245 288L181 305L0 337Z',
 [310,376,346,459,376,'M256 270L309 282L336 371L375 449L422 465V507H329L303 424L263 368L238 305Z',-.21],'#292630'],
 [0,5,300,305,500,[270,202,'M204 279L253 181Q277 154 298 195L269 258L238 335L198 338Z'],
 'M0 0H512V341L369 338L340 323L316 292L276 329L244 357L210 445L176 468L128 469L0 437Z',
 [338,375,377,465,391,'M297 286L343 335L367 391L391 450L439 477V508H356L347 447L302 389L273 331Z',-.13],'#342736'],
 [1,2,377,372,618,[315,371,'M265 387L321 379L322 416L302 459L265 469L245 437Z'],
 'M0 0H627V433L433 428L395 372L371 388L302 523L226 597L140 531L0 494Z',
 [410,467,441,565,470,'M375 362L410 373L454 493L475 555L526 581V625H416L397 545L366 478L337 435Z',-.19],'#2a2530'],
 [2,0,575,690,868,[589,478,'M467 552L545 502L564 451L611 472L584 612L557 610L516 637L475 631Z'],
 'M0 0H840V784L701 762L682 729L628 724L589 740L523 734L490 744L462 807L0 830Z',
 [651,756,679,808,696,'M625 711L679 716L712 803L759 836V878H643L642 774Z',0],'#f6d2bf'],
 [2,1,554,690,868,[525,480,'M398 581L479 508L505 448L554 486L515 570L479 615L443 644L401 625Z'],
 'M0 0H887V762L668 746L596 729L533 735L462 719L420 735L400 808L0 823Z',
 [604,752,623,804,650,'M571 716L642 722L663 798L718 824L709 882H595L601 811Z',0],'#f4d5c7'],
 [4,1,211,259,407,[193,174,'M130 232L179 167Q197 150 214 188L177 249L161 291L115 282Z'],
 'M0 0H418V270L237 268L188 267L161 294L0 293Z',
 [241,321,269,375,282,'M197 262H239L286 367L328 381V414H250L221 318Z',-.14],'#332e38'],
 [5,1,209,242,399,[197,173,'M121 247L191 156Q220 155 217 185L179 225L155 275H118Z'],
 'M0 0H418V265L258 267L226 249L184 247L160 275L0 256Z',
 [241,308,260,359,283,'M194 240L234 242L279 342L326 351V405H238L216 313Z',-.19],'#203358'],
 [6,1,219,308,415,[210,199,'M135 251L185 198Q210 162 230 209L200 256L166 310L126 288Z'],
 'M0 0H418V296L270 321L230 327L149 319L101 300L0 301Z',
 [250,339,278,379,289,'M224 308H263L295 362L342 381V418H254L232 345Z',-.09],'#e4dfea']
]
// Amon's other profile shows his bare left eye. Source reflected to common solver coordinates.
const other=[1,3,374,379,618,null,
 'M0 0H627V435L436 437L390 374L360 414L301 513L225 595L85 535L0 483Z',
 [410,467,441,565,470,'M375 362L410 373L454 493L475 555L526 581V625H416L397 545L366 478L337 435Z',-.19],'#2a2530']
function cell([source,index]){
 const img=art[source],n=(source===1||source===2)?2:3,L=img.width/n
 const c=createCanvas(L,L),g=c.getContext('2d')
 if(source===1&&index===3){g.translate(L,0);g.scale(-1,1)}
 g.drawImage(img,index%n*L,Math.floor(index/n)*L,L,L,0,0,L,L)
 if(source===2&&index===0)g.clearRect(830,0,L-830,L)
 return c
}
const cells=[...models,other].map(cell)
const boots=cells.map((cut,i)=>{
 const [,,, ,,,,[,,ax,ay,,mask]]=i===12?other:models[i]
 const c=createCanvas(cut.width,cut.height),g=c.getContext('2d')
 g.clip(new Path2D(mask));g.drawImage(cut,0,0)
 const a=g.getImageData(0,0,c.width,c.height).data,points=[]
 for(let x=0;x<c.width;x++)for(let y=c.height-1;y>ay-10;y--){
   if(a[(y*c.width+x)*4+3]>130){points.push([x-ax,y-ay]);break}
 }
 return points
})
const farArms=['M121 233L176 189L187 206L183 232L158 283L118 283Z','M347 238L433 284L421 346L384 332L356 294Z','M318 257L383 272L393 344L355 345L319 298Z','M352 236L434 267L442 332L405 333L368 292Z','M313 226L391 251L397 335L350 331L318 290Z','M340 234L381 250L418 333L370 343L344 291Z','M407 339L485 351L504 435L442 434L413 392Z','M687 506L770 523L809 625L754 629L711 585Z','M644 519L735 532L759 625L698 629L664 588Z','M240 208L301 253L286 284L257 273L240 245Z','M241 193L316 210L314 269L265 260L240 237Z','M253 216L308 258L311 309L272 291L252 259Z']
const shortPet=id=>id===7||id===8
// Eye positions on the profile, including the uncovered eye of the left-facing Amon.
const eyes=[[246,116,8,10],[332,127,10,10],[321,135,9,9],[343,113,10,10],[319,112,8,8],[336,115,10.6,8],[416,172,10,11],[688,329,26,30],[640,331,26,32],[248,111,6,9],[243,96,8,9],[258,122,7,10],[404,173,11,10]]
export function eyelid(g,x,y,w,h,angle=0){
 g.save();g.translate(x,y);g.rotate(angle)
 g.beginPath();g.ellipse(0,0,w*1.39,h*1.32,0,0,tau)
 g.fillStyle='#ffdfcd';g.fill();g.lineCap='round'
 g.lineWidth=w*.31;g.strokeStyle='#382236';g.beginPath()
 g.moveTo(-w,-h*.16);g.quadraticCurveTo(0,h*.58,w,-h*.16);g.stroke();g.restore()
}
export function profile(id,j,left,closed=false){
 const reverse=id===6&&left
 const [src,idx,hx,hy,floor,arm,outline,shoe,ink]=reverse?other:models[id]
 const cut=cells[reverse?12:id],s=256,c=createCanvas(s,s),g=c.getContext('2d')
 const unit= (shortPet(id)?240:235)/floor,step=256*.4/unit, t=j/16,a=t*tau
 const skirt=id===1||id===3,short=shortPet(id)
 const bob=(short?5:3.1)*cos(2*a)*floor/500, sway=.014*sin(2*a-.55)
 const origin=short?165:skirt?150:id===5?140:id===11?137:131
 g.translate(left?256-origin:origin,254);g.scale(left?-unit:unit,unit);g.translate(-hx,-floor)
 function group(f){g.save();f();g.restore()}
 function spin(x,y,angle){g.translate(x,y);g.rotate(angle);g.translate(-x,-y)}
 function patch(path){group(()=>{g.clip(new Path2D(path));g.drawImage(cut,0,0)})}
 function bone(x,y,u,v,X,Y,U,V,mask,lo,hi){
  const k=Math.hypot(V-Y,U-X)/Math.hypot(v-y,u-x)
  group(()=>{
   g.beginPath();g.rect(0,0,cut.width,V+floor*.018);g.clip()
   g.translate(X,Y);g.rotate(Math.atan2(V-Y,U-X)-PI/2);g.scale(1,k)
   g.rotate(PI/2-Math.atan2(v-y,u-x));g.translate(-x,-y)
   g.beginPath();g.rect(0,lo,cut.width,hi-lo);g.clip();patch(mask)
  })
 }
 const [kx,ky,ax,ay,cx,mask,tilt]=shoe
 for(const far of [1,0])group(()=>{
   const p=(t+.5*far)%1, swing=Math.max(0,(p-.53)/.47)
   const lift=sin(PI*swing)**2*(skirt?.029:short?.044:.051)*floor
   const dx=step*(p<.53?.265-p:-.265*cos(PI*swing))
   const roll=p<.13?-.15*(1-p/.13):p<.42?0:p<.53?.20*(p-.42)/.11:.2*cos(PI*swing)
   const sole=Math.max(...boots[reverse?12:id].map(([x,y])=>x*sin(roll-tilt)+y*cos(roll-tilt)))
   const X=hx+dx, Y=floor-sole-lift
   const bend=Math.sqrt(Math.max(0,lift*(floor-hy)*.24))
   const K=hx+dx*.53+bend+(floor-hy)*.04, H=hy+(Y-hy)*(ky-hy)/(ay-hy)+bob*.5
   if(far)g.filter='brightness(0.79)'
   const w=short?floor*.057:skirt?floor*.032:floor*.047
   g.strokeStyle=ink;g.lineWidth=w*1.63;g.lineCap='round'
   g.beginPath();g.moveTo(hx,hy+bob);g.lineTo(K,H);g.lineTo(X,Y);g.stroke()
   if(!skirt&&!short)bone(hx,hy,kx,ky,hx,hy+bob,K,H,mask,hy-14,ky+10)
   if(!skirt)bone(kx,ky,ax,ay,K,H,X,Y,mask,ky-18,ay+7)
   group(()=>{
     g.beginPath();g.rect(0,0,cut.width,floor);g.clip()
     g.translate(X,Y);g.rotate(roll-tilt);g.translate(-ax,-ay)
     g.beginPath();g.rect(0,ay-(short?23:skirt?24:14),cut.width,cut.height);g.clip();patch(mask)
   })
 })
 group(()=>{
   g.translate(0,bob);spin(hx,hy,sway)
   const torso=new Path2D(outline)
   const farPath=farArms[id]
   group(()=>{
     spin(hx,hy-floor*.19,(id===0?-.35:.30)*(1-cos(a))*.5)
     patch(farPath)
   })
   g.clip(new Path2D('M0 0H900V900H0Z '+farPath),'evenodd')
   if(arm){
     const [sx,sy,area]=arm
     group(()=>{
       g.clip(torso)
       const away=new Path2D('M0 0H900V900H0Z '+area)
       g.clip(away,'evenodd');g.drawImage(cut,0,0)
     })
     group(()=>{
       g.clip(torso)
       if(id===0){g.strokeStyle="#a69178";g.lineWidth=1.6;g.fillStyle='#fff6ef';g.fill(new Path2D('M194 165L225 165Q244 179 242 220L247 260L224 250L216 234L184 238Z'));g.stroke(new Path2D('M225 165Q244 179 242 220L247 260M204 232L239 223'))}
       if(id===2){g.fillStyle='#302933';g.fill(new Path2D('M175 373L244 248L266 301L220 394Z'))}
       if(id===3){g.fillStyle='#729780';g.fill(new Path2D('M233 256L288 213L295 297L240 343L222 311Z'))}
       if(id===1){g.fillStyle='#c2add4';g.fill(new Path2D('M215 280L290 214L297 332L239 365Z'))}
       if(id===5){g.fillStyle='#561f2b';g.fill(new Path2D('M203 237L266 182L282 254L256 349L192 364Z'))}
       if(id===6){g.fillStyle='#322933';g.fill(new Path2D('M241 394L318 373L327 437L283 472L238 460Z'))}
       g.fillStyle=['#efdfdb','#d7c3e2','#2b2531','#83a895','#322c37','#5c2433','#302936','#dda9ef','#6177c6','#29493e','#ded7dc','#faf0ed'][id]
       if(id!==0&&id!==11){g.beginPath();g.ellipse(sx+(id>=9?16:0),sy+floor*.039,id>=9?floor*.029:floor*.039,floor*.075,.22,0,tau);g.fill()}
     })
     const swing=[-1.04,.33,.55,.35,.39,.37,.21,.42,.47,.76,.72,.68][id]
     spin(sx,sy,-swing*(.5-.5*cos(a+.15)))
     patch(area)
   }else patch(outline)
 })
 if(closed)group(()=>{g.translate(0,bob);spin(hx,hy,sway);eyelid(g,...eyes[reverse?12:id])})
 return c
}
