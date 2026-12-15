// Offline animation renderer. Coordinates refer to 512-unit cells of the project's bookplate.
// Each character has a separate rig. The ground is shared, including between left and right steps.
import {createCanvas, Path2D, loadImage} from '@napi-rs/canvas'
import {profile} from './side.mjs'
import {gesture} from './poses.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../../entry/src/main/resources/base/media/'
const image=await loadImage(dir+'bookplate.png')
const amon=await loadImage(dir+'amon.png')
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos
const colors=['#23b996','#af81ff','#efb557','#72dbb0','#7dc7ed','#ff642c','#c49a51']
const rigs=[
  {neck:[260,169],eyes:[[229,131,14,12],[282,120,14,12]],feet:503,hip:287,face:1,
   head:'M80 0H395V161L285 166L268 173L234 168L187 179H80Z',
   top:'M204 168L278 158L313 171L335 247L304 258L332 342L288 362L261 323L201 324L232 278L236 236Z',
   legs:['M206 322L278 303L270 410L256 509H199Z','M276 310L310 300L325 410L359 501H272L270 416Z'],
   arms:[[226,211,'M100 180L199 182L221 201Q253 230 216 248L168 304H90Z'],[312,221,'M308 189L334 206L345 280L367 335L353 344L334 342L308 268L314 245Z']]},
  {neck:[271,158],eyes:[[249,123,14,10],[301,116,11,10]],feet:501,hip:256,face:1,
   head:'M100 0H353L345 146L312 164L308 146L285 163L246 163L230 187L199 204L167 184L100 175Z',
   top:'M220 187L235 151L284 151L328 203L326 251L247 291Z',
   arms:[[240,211,'M223 204L250 190L249 258L244 310L225 341L196 338L133 305L161 278L208 262Z'],[321,214,'M299 184L334 202L365 171L393 159L420 170L385 212L345 279L325 251Z']]},
  {neck:[262,176],eyes:[[225,145,12,8],[275,131,12,8]],feet:502,hip:302,face:-1,
   head:'M112 0H414V184L318 187L292 164L262 181L203 181L112 160Z',
   top:'M216 191L257 163L283 166L331 196L341 270L304 316L213 313L205 287Z',
   legs:['M215 298L259 301L266 368L264 500H195L236 451Z','M257 300L309 286L298 446L325 511H269L267 384Z'],
   arms:[[223,218,'M138 174L191 174L206 224L220 213L219 251L189 276L154 252L153 232L163 231L153 212L138 208Z'],[320,223,'M314 191L339 190L367 267L319 319L296 292L314 263Z']]},
  {neck:[279,154],eyes:[[271,118,14,12],[324,110,11,11]],feet:494,hip:268,face:1,
   head:'M108 0H411V145L352 156L337 131L310 155L264 151L230 146L209 164L125 174Z',
   top:'M244 172L263 143L310 144L357 193L357 287L272 287Z',
   arms:[[268,212,'M209 203L266 185L298 214L282 244L328 275L349 311L316 305L281 278L222 301L242 248Z'],[350,206,'M330 197L363 186L380 217L368 244L390 285L356 271L336 310L321 292L339 251Z']]},
  {neck:[255,150],eyes:[[222,118,11,6],[275,100,12,6]],feet:500,hip:275,face:1,
   head:'M115 0H407V174L322 167L291 137L257 155L212 151L176 142L115 151Z',
   top:'M215 175L236 144L285 144L323 177L304 263L272 299L233 279L190 316L213 237Z',
   legs:['M198 279L245 269L253 372L256 501H166L211 438L195 380Z','M243 270L297 257L331 433L376 509H265L257 406Z'],
   arms:[[218,209,'M116 154L184 147L207 197L225 183L214 254L186 279L135 236Z'],[313,198,'M304 173L327 172L373 248L305 303L288 277L309 256L297 228Z']]},
  {neck:[260,152],eyes:[[240,110,10,6],[292,93,11,6]],feet:499,hip:278,face:1,
   head:'M106 0H403V159L363 164L326 152L298 137L261 154L218 144L190 168L134 149Z',
   top:'M190 188L221 153L288 143L346 177L335 249L338 293L301 316L258 290L181 303L215 255Z',
   legs:['M205 271L257 285L229 358L212 435L228 488L216 503H156L196 433L191 355Z','M257 282L302 263L329 368L338 433L381 506H303L297 423L288 399Z'],
   arms:[[210,204,'M181 208L211 183L277 218L311 225L291 235L216 243L193 232Z'],[309,201,'M212 195L240 192L305 203L329 197L326 229L312 243L239 214L225 213Z']]},
  {neck:[262,161],eyes:[[230,127,10.6,7],[278,116,11.5,7.6]],feet:508,hip:278,face:1,
   head:'M149 0H383V145L309 168L282 154L262 163L238 164L201 160L194 135L181 141L151 120Z',
   top:'M216 177L243 168L248 161L264 162L283 153L284 163L310 177L348 194L368 308L334 360L301 291L282 277L271 268L263 280L237 267L223 298L188 245Z',
   legs:['M241 262L265 276L271 272L268 327L251 371L241 434L248 457L243 478L245 511H193L197 487L210 477L208 445L218 381L226 316Z','M269 274L294 265L308 303L296 406L304 466L328 495V511H263L264 452L266 432L268 374L263 333Z'],
   arms:[[213,200,'M206 175L222 191L225 212L207 277L168 336L144 288L143 204L160 143L182 142L196 141L205 157L190 201L191 206L199 199Z'],[298,205,'M306 182L340 182L360 297L338 357L315 300L295 272L300 237Z']]}
]
const axis=[[248,294],[266,293],[236,283],[280,330],[224,276],[229,286],[246,285]]
const soles=[[228,299],[260,297],[243,285],[283,323],[227,305],[211,314],[222,289]]
const knees=[406,388,393,412,385,367,380]
const hood=['#26283b','#d2c4e3','#24222d','#7c9f87','#26242d','#40242a','#2f2630']
const skinTone=['#ffe1d0','#ffe8e1','#ffdfc9','#ffe5d5','#ffdfd3','#ffe1d3','#ffdfcf']
const unit=256
let ctx,id,rig
function group(fn){ctx.save();fn();ctx.restore()}
function rotate(x,y,r){ctx.translate(x,y);ctx.rotate(r);ctx.translate(-x,-y)}
function patch(outline){
  group(()=>{
    ctx.clip(new Path2D(outline))
    if(id===6)ctx.drawImage(amon,256/3,0,1024/3,512)
    else ctx.drawImage(image,id%3*512,Math.floor(id/3)*512,512,512,0,0,512,512)
  })
}
function fill(path,color,stroke,width=2){
  const p=new Path2D(path);ctx.fillStyle=color;ctx.fill(p)
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
}
function oval(x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill()
}
function sparkle(x,y,r,col){
  group(()=>{ctx.translate(x,y);ctx.scale(r,r);fill('M0 -1 Q.13 -.11 .8 0 Q.14 .13 0 1 Q-.13 .14 -.8 0 Q-.12 -.14 0 -1',col)})
}
function blink(){
  for(const [x,y,w,h] of rig.eyes)group(()=>{
    ctx.translate(x,y);ctx.rotate(-.18)
    oval(0,0,w*1.32,h*1.32,skinTone[id])
    ctx.strokeStyle='#432238';ctx.lineCap='round';ctx.lineWidth=3.6
    ctx.beginPath();ctx.moveTo(-w-2,-3);ctx.quadraticCurveTo(0,h*.69,w+2,-3);ctx.stroke()
  })
}
function physics(clip,t){
  const walk=clip===1, drag=clip===8, signature=clip===9
  const u=t*tau, glide=sin(u),pulse=(1-cos(u))/2, beat=sin(u*2)
  const wave=clip===3?pulse:0, heart=clip===4?pulse:0, stretch=clip===5?pulse:0
  const nap=clip===6, cheer=clip===7?pulse:0, magic=signature?pulse:0
  const bob=walk?-8*sin(u)**2:drag?-17+8*cos(u*2):nap?12+3*glide:-4*pulse-12*stretch-23*cheer
  return {walk,drag,nap,signature,u,glide,beat,pulse,wave,heart,stretch,cheer,magic,bob,
    closed:nap||clip===0&&t===.875||stretch>.6||heart>.76||drag&&pulse>.76,
    lean:drag?.13*glide:walk?.026*glide:wave*.07+heart*.052-stretch*.035+magic*.04+nap*.04,
    nod:nap?.19+.025*glide:drag?-.12*glide:.022*glide-.12*heart-.13*wave+.12*magic-.065*cheer}
}
// Foot follows the inverse of horizontal window travel during its support half.
// Reverse the swing with a smooth cosine; flex the shin independently about the knee.
function legs(s){
  for(let i=0;i<2;i++)group(()=>{
    const hip=axis[id][i],foot=soles[id][i],h=rig.hip,k=knees[id]
    const t=(s.u/tau+i*.5)%1
    const nx=s.walk?rig.face*212*(t<.5?.25-t:-.25*cos((t-.5)*tau)):
      s.drag?(i?1:-1)*(23+43*s.glide):0
    const lift=s.walk&&t>.5?27*sin(t*tau)**2:s.drag?32+20*(i?1:-1)*s.glide:0
    const targetX=foot+nx, targetY=rig.feet-lift+(s.drag||s.cheer?s.bob:0)
    const flex=rig.face*lift*.77
    const kneeX=hip+(targetX-hip)*.49+flex
    const kneeY=k+s.bob*.5-lift*.45
    const mid=hip+(foot-hip)*.49
    function limb(x1,y1,x2,y2,nx1,ny1,nx2,ny2,top,bottom){
      group(()=>{
        const a=Math.atan2(ny2-ny1,nx2-nx1)-Math.atan2(y2-y1,x2-x1)
        ctx.translate(nx1,ny1);ctx.rotate(a)
        ctx.scale(1,Math.hypot(nx2-nx1,ny2-ny1)/Math.hypot(x2-x1,y2-y1));ctx.translate(-x1,-y1)
        ctx.beginPath();ctx.rect(0,top,512,bottom-top);ctx.clip();patch(rig.legs[i])
      })
    }
    limb(mid,k,foot,rig.feet,kneeX,kneeY,targetX,targetY,k-14,512)
    limb(hip,h,mid,k,hip,h+s.bob,kneeX,kneeY,h-30,k+9)
  })
}
function cloak(s){
  ctx.translate(0,s.bob)
  const wind=s.walk?s.glide*.05:s.drag?s.beat*.08:s.glide*.015
  if(id===6){
    rotate(265,245,wind)
    fill('M214 209L310 204L319 319L347 417L301 429L236 423L182 442L181 397Z','#28232c','#1c1821')
    patch('M235 207L256 218L234 304L219 356L204 403L204 457L175 477L124 412L167 337L190 284Z M298 268L327 307L378 428L317 483L306 423L301 365Z')
  }
  if(id===5){
    fill('M195 185L265 168L341 181Q350 298 407 417L311 432L269 461L152 438L131 412Q183 326 195 185','#501e29','#311926')
    for(let j=0;j<2;j++)group(()=>{
      ctx.translate(j?-25:25,17)
      rotate(j?333:184,205,(j?-1:1)*(.10+.12*s.glide+s.magic*.68+s.wave*.44+s.stretch*.53+s.cheer*.78+(s.drag?.35+.25*s.beat:0)))
      patch(j?'M336 178L397 123L475 238L407 406L363 284Z':'M162 158L91 175L59 307L126 409L168 243Z')
    })
    rotate(260,251,wind)
    patch('M202 210L218 235L181 348L209 445L202 459L122 435L126 327Z M242 272L278 289L308 449L266 468L219 445Z M314 243L357 256L419 430L344 465L329 346Z')
  }
  if(id===2){
    rotate(257,252,wind)
    patch('M218 213L232 269L220 463L111 417Z M295 270L317 292L342 264L385 433L306 460Z')
  }
  if(id===0){
    rotate(268,266,wind)
    patch('M233 282L267 302L211 457L108 430Z M296 275L329 328L353 343L402 417L344 467Z')
  }
  if(id===1||id===3){
    rotate(270,157,wind)
    if(id===1){
      patch('M204 132L278 148L218 301L189 407L108 468L14 470L12 226L95 204Z M295 142L329 131L344 188L341 221L369 199L496 314L492 469L366 428L318 261Z')
    }else{
      patch('M205 119L261 145L243 240L234 293L172 315L99 310L106 177Z M325 119L420 192L443 348L387 329L349 236Z')
    }
  }
}
function skirts(s){
  // Paired slippers under floor-length dresses. The hem swings independently.
  const a=id===1?282:308
  for(let j=0;j<2;j++)group(()=>{
    const p=(s.u/tau+j*.5)%1
    const step=212*(p<.5?.25-p:-.25*cos((p-.5)*tau))
    const x=a+(j?17:-18)+(s.walk?step:s.drag?(j?1:-1)*(38+23*s.glide):0)
    const y=rig.feet-(s.walk&&p>.5?24*sin(tau*p)**2:0)+(s.drag?s.bob-12:s.cheer?s.bob:0)
    ctx.translate(x,y)
    if(!s.walk&&!s.drag&&id===3)return
    fill('M-15 -91L11 -91L10 -18L-13 -18Z','#fff4f2','#806276')
    ctx.translate(-291,-501)
    ctx.clip(new Path2D('M274 457L303 458L313 481L307 503L279 505L273 489Z'))
    ctx.drawImage(image,512,0,512,512,0,0,512,512)
  })
  group(()=>{
    ctx.translate(0,(s.drag?-40:s.walk?-17:s.cheer?-7:0)+Math.min(s.bob,0))
    rotate(a,238,(s.walk?.048:s.drag?.09:.018)*s.glide)
    if(id===1){
      fill('M208 436L340 436L342 482Q291 494 222 484Z','#b7a5ce')
      patch('M245 250L313 226L352 267L441 458L471 493L351 491L321 483L300 464L269 471L221 492L51 492L106 431L198 316Z')
    }else patch('M213 302L270 252L344 246L431 366L482 488L164 505L188 402L199 342Z')
  })
}
function petDog(s){
  const walk=s.walk?Math.abs(s.beat):0
  group(()=>{
    ctx.translate(s.magic*12,-walk*11-s.magic*30+(s.drag?-48:0))
    rotate(144,448,.04*s.glide+.11*s.magic)
    group(()=>{
      rotate(105,447,.28*s.beat)
      patch('M27 397L112 431L98 487L31 487Z')
    })
    patch('M88 434L92 430L117 369L129 364L181 372L181 475L176 504L88 501Z')
    rotate(150,389,-.1*s.glide-.28*s.magic)
    patch('M83 374L99 311L189 305L202 366L179 400L137 391L104 381Z')
  })
}
function arms(s){
  for(let i=0;i<2;i++)group(()=>{
    const [x,y,path]=rig.arms[i]
    let a=(i?-1:1)*(s.stretch*.43+s.cheer*.51+.016*s.glide)
    if(s.walk)a+=(i?1:-1)*.155*s.glide
    if(s.drag)a+=(i?-1:1)*(.43+.22*s.beat)
    if(i===1&&(id===2||id===4))a=0
    if(id===5)a*=.33
    if(id===3)a*=.55
    if(i===(id===1?1:0))a+=(i?-1:1)*((id===5?.08:id===3?.28:.38)*s.wave*(1+.42*s.beat)+s.magic*(id===4?.2:.09))
    if(id===0&&i===1)a+=.32*s.heart
    if(id===1&&i===0)a+=.19*s.heart
    if(id===6){
      if(i===1)return
      ctx.translate(3*s.magic,-6*s.magic)
      a=.45*s.magic-.17*s.wave*(1+.6*s.beat)-.28*s.stretch+.12*s.cheer+
        (s.walk?.075*s.glide:s.drag?-.26+.23*s.beat:s.nap?-.23:.017*s.glide)
    }
    rotate(x,y,a)
    patch(path)
    if(id===2&&i===0){
      rotate(159,197,s.glide*(s.signature?.78:.15))
      ctx.strokeStyle='#81522e';ctx.lineWidth=2
      ctx.beginPath();ctx.moveTo(159,197);ctx.lineTo(157,273);ctx.stroke()
      patch('M140 260H173V308H140Z')
      if(s.signature)sparkle(157,276,12+18*s.pulse,'#ffef9e')
    }
  })
}
function accents(s){
  const color=colors[id],a=s.u
  if(s.signature){
    if(id===6)group(()=>{
      // A spectral clock unwinds as his fingers reach the monocle.
      ctx.translate(386,186-48*s.magic);ctx.scale(.56+.44*s.magic,.56+.44*s.magic)
      ctx.globalAlpha=s.magic
      oval(0,0,44,44,'#463c4be0')
      ctx.strokeStyle='#efc477';ctx.lineWidth=3
      ctx.beginPath();ctx.arc(0,0,44,0,tau);ctx.stroke()
      for(let h=0;h<12;h++){
        ctx.rotate(tau/12);ctx.fillStyle='#ffeac2'
        ctx.fillRect(-1.75,-39,3.5,h%3===2?10:5)
      }
      ctx.lineCap='round';ctx.strokeStyle='#fff6dd';ctx.lineWidth=4
      ctx.rotate(-a);ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(0,0);ctx.stroke()
      ctx.rotate(.85*a+1.1);ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(0,0);ctx.stroke()
      oval(0,0,4,4,'#f8c459')
    })
    if(id===1)group(()=>{
      ctx.translate(s.pulse*25,-s.pulse*30);rotate(387,129,s.glide*.26)
      ctx.shadowColor=color;ctx.shadowBlur=13
      patch('M346 71H431V156H346Z')
    })
    if(id===0)group(()=>{
      rotate(325,280,s.glide*.12);patch('M319 152L386 173L402 283L341 278L334 257L349 228Z')
    })
    if(id===4){
      group(()=>{
        ctx.translate(143,138-20*s.pulse);rotate(0,0,-.42+s.glide*.21)
        fill('M-36 16Q-23 -4 2 2Q34 -11 43 -38Q15 -42 -9 -27Q-26 -19 -36 16','#fffbea','#916f4c',2)
        ctx.strokeStyle='#856951';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-41,20);ctx.lineTo(26,-26);ctx.stroke()
      })
    }
    if(id===5)for(let j=0;j<6;j++){
      const x=90+327*(j%2)+16*sin(a+j),y=435-((j/6+a/tau)%1)*243
      group(()=>{ctx.translate(x,y);ctx.rotate(.24*sin(j+a));fill('M0 0Q-19 -7 1 -34Q-2 -19 10 -20Q15 -6 0 0','#ff6735','#ffdfa3',2)})
    }
    if(id===0)for(let j=0;j<3;j++)group(()=>{
      const x=125+48*sin(a+j*2.1), y=202-70*s.pulse-19*j
      ctx.translate(x,y);ctx.rotate(a+j)
      fill('M-6 -16L9 0L4 18L-9 0Z','#e8bd5a','#84511a')
      sparkle(0,0,10,'#fff6be')
    })
    if(id===3)heart(122,260-s.pulse*18,.58,'#ff7189')
  }
  if(s.heart>0)heart(id===1||id===3?129:401,161-68*s.heart,.42+.58*s.heart,'#ff6692')
  if(s.nap)for(let j=0;j<3;j++){
    group(()=>{ctx.translate(378+j*30,139-44*j+7*sin(a+j));ctx.rotate(.17)
      ctx.scale(.68+j*.18,.68+j*.18);fill('M-15 -16H16V-9L-3 8H16V16H-15V8L4 -8H-15Z','#715ba6','white',3)})
  }
  if(s.cheer||s.wave||s.stretch||s.signature){
    for(let j=0;j<7;j++){
      const r=(s.signature?1:s.pulse)*(9+8*sin(j*4+a))
      const x=j%2?100+39*sin(j+a):410+37*cos(j+a)
      const y=113+j*43-63*s.pulse
      sparkle(x,y,1.25*r,'#fffdeb');sparkle(x,y,r,j%2?color:'#ffc150')
    }
  }
  if(s.drag){
    for(let j=0;j<2;j++)group(()=>{
      ctx.translate(104+j*297,120+19*sin(a+j*3));ctx.rotate(j?-.6:.6)
      fill('M0 -24Q-25 11 -1 15Q23 13 0 -24','#7fd9ff','#487995',2);oval(-4,5,4,6,'#f0feff')
    })
  }
}
function heart(x,y,size,color){
  group(()=>{ctx.translate(x,y);ctx.scale(size,size);ctx.rotate(.18)
    fill('M0 32C-11 23 -52 -2 -31 -24Q-16 -39 0 -18Q17 -39 32 -24C52 -2 14 22 0 32',color,'#fff8f9',4)
    oval(-19,-15,6,4,'white')
  })
}
function render(n,index){
  if(index>=80||index>=8&&index<24){
    const left=index>=80&&index<96||index>=112
    return profile(n,index>=80?index%16:index-8,left,index>=96)
  }
  const pose=gesture(n,Math.floor(index/8),index%8)
  if(pose)return pose
  id=n;rig=rigs[id]
  const row=Math.floor(index/8),walk=row===1||row===2
  const s=physics(row,row===0&&index!==7?index/7:index%8/8)
  if(row===0){s.nod=.027*s.glide;s.bob=-5*s.pulse}
  if(row===9){s.magic=s.pulse*s.pulse*(3-2*s.pulse);s.lean*=.65}
  if(row===7){s.bob=5*Math.sin(s.u*2)-33*s.cheer}
  if(row===5){s.nod-=.095*s.stretch;s.lean-=.035*s.stretch}
  const canvas=createCanvas(unit,unit);ctx=canvas.getContext('2d')
  ctx.scale(unit/512,unit/512)
  const scale=s.drag?.86:.93
  ctx.translate(256,510-(s.drag?45:0));ctx.scale(scale*(walk?rig.face:1),scale);ctx.translate(-256,-rig.feet)
  group(()=>cloak(s))
  if(rig.legs){
    oval(axis[id][0]+25,rig.hip+s.bob,48,35,hood[id])
    legs(s)
  }else skirts(s)
  group(()=>{
    ctx.translate(0,s.bob);rotate(260,rig.hip,s.lean)
    oval(rig.neck[0],rig.neck[1]+10,19,29,skinTone[id])
    patch(rig.top)
    if(id!==6)arms(s)
    group(()=>{
      rotate(...rig.neck,s.nod)
      patch(rig.head)
      if(s.closed)blink()
      if(id===6&&s.magic>0)group(()=>{
        ctx.globalAlpha=s.magic
        ctx.strokeStyle='#ffe495';ctx.lineWidth=2.3
        ctx.beginPath();ctx.arc(230,127,15.5,0,tau);ctx.stroke()
        ctx.shadowBlur=8;ctx.shadowColor='#ffbc48'
        sparkle(230+13*s.glide,115,20*s.magic,'#fffbe8')
      })
    })
    if(id===6)arms(s)
  })
  if(id===3)petDog(s)
  accents(s)
  return canvas
}
const frames=[0,7,10,85,99,26,36,44,52,60,66,76]
const sheet=createCanvas(112*frames.length,12*112)
const preview=sheet.getContext('2d')
preview.fillStyle='#e9e8f2';preview.fillRect(0,0,sheet.width,sheet.height)
const check=process.argv.includes('--preview')
for(let n=0;n<12;n++){
  if(process.argv.includes("--yue")&&n!==11&&n!==0)continue
  const atlas=createCanvas(unit*8,unit*16)
  const panel=atlas.getContext('2d')
  for(let j=0;j<128;j++){
    if(check&&!frames.includes(j))continue
    const frame=render(n,j)
    if(!check&&j===0&&(n===0||n>=9))writeFileSync(dir+(n===11?'guyue':'suit_'+(n?n-8:0))+'.png',frame.toBuffer('image/png'))
    panel.drawImage(frame,j%8*unit,Math.floor(j/8)*unit)
    if(frames.includes(j))preview.drawImage(frame,frames.indexOf(j)*112,n*112,112,112)
  }
  if(!check){
    const out=atlas.toBuffer('image/webp',90)
    assert(out.length>50000)
    writeFileSync(dir+'guest_'+n+'.webp',out)
    console.log('Rig',n,out.length)
  }
}
writeFileSync(process.argv.includes('--yue')?'../../docs/yue-frames.png':'../../docs/poses19.png',sheet.toBuffer('image/png'))
