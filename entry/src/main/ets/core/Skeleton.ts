import { Playground } from './Playground'
import { rigData } from './RigData'
import { Motion } from './Motion'

// Runtime attachment list: texture, x, y, angle (radians), scaleX, scaleY,
// anchorX, anchorY. Design coordinates are 418 by 418. Negative X mirrors
// the entire hierarchy, including the ankle targets and contact surface.
export function rigged(slot:number):boolean {return Number.isInteger(slot)&&slot>=0&&slot<rigData.length}
export const rigCue:string='本轮用一个动作前缀表示肢体语言，紧贴正文开头。只能选择 [pose:nod] 点头、[pose:tilt] 歪头、[pose:shake] 摇头、[pose:heart] 比心、[pose:wave] 挥手。正文保持原角色口吻，不描写动作。'
// Some providers shorten [pose:tilt] to [tilt] or use full-width brackets.
// Accept a single leading action only. No device commands or parameters.
export const duetCue:string='和彼此相遇时还可以选 [pose:hold] 牵手或 [pose:hug] 相拥。根据气氛选择，不连续重复同一个动作。'
const posePrefix:RegExp=/^[\[【]\s*(?:pose\s*[:：]\s*)?(heart|nod|tilt|shake|wave|hold|hug)\s*[\]】]\s*/i
export function rigAction(answer:string,pair:boolean=false):string {
  const match=answer.trim().match(posePrefix)
  const action=match?match[1].toLowerCase():''
  return !pair&&(action==='hold'||action==='hug')?'':action
}
export function rigText(answer:string):string {
  return answer.trim().replace(posePrefix,'').replace(/^[\[【]pose[:：][^\]】\n]{1,64}[\]】]\s*/i,'')
}
// A shared timeline drives both windows. Values are in design pixels, so
// contact remains identical across screen densities and pet sizes.
export class Duet {
  time:number=0
  spread:number=0
  clasp:number=0
  hug:number=0
  pace:number=0
  travel:number=0
  private initial:number
  private move:number
  private release:number=4450
  private ending:number=8450
  restore:number=0
  private last:string=''
  constructor(distance:number=260,travel:number=50){this.initial=distance;this.move=travel}
  private ramp(a:number,b:number):number{
    const p=Math.max(0,Math.min(1,(this.time-a)/(b-a)))
    return p*p*(3-2*p)
  }
  choose(action:string):void{
    if(action===this.last||this.time>=this.release||!(action==='hold'||action==='hug'))return
    if(action==='hug')this.release=Math.min(this.release,Math.max(this.time+350,1550))
    if(action==='hold')this.release=Math.max(this.release,this.time+2200)
    this.last=action
  }
  tick(dt:number):boolean{
    this.time+=dt
    const approach=this.ramp(0,900)
    const turnAt=this.release
    const together=this.last!=='hold'
    const reach=together?this.ramp(turnAt,turnAt+940):0
    const leave=together?this.ramp(turnAt+2670,turnAt+4000):this.ramp(turnAt+120,turnAt+1090)
    this.restore=1-this.ramp(0,680)+this.ramp(turnAt+(together?3480:380),turnAt+(together?4000:1090))
    this.ending=turnAt+(together?4000:1090)
    this.spread=this.initial*(1-approach)+212*approach-97*reach+(together?149:52)*leave
    this.clasp=this.ramp(680,1360)*(1-this.ramp(turnAt-300,turnAt+120))
    this.hug=together&&this.time>turnAt+65&&this.time<turnAt+3500?Math.max(.002,reach*(1-this.ramp(turnAt+2670,turnAt+3440))):0
    const progress=this.ramp(1460,4160)
    this.travel=this.move*progress
    this.pace=Math.sin(progress*4*Math.PI)*Math.min(1,Math.abs(this.move)/36)*this.clasp
    return this.time<this.ending
  }
  apply(m:Motion,sign:number):void {
    m.together(sign*this.spread,this.clasp,this.hug,this.pace)
  }
}

const turn:number=2*Math.PI
// Palm and shoe landmarks in the airborne cells. Source order follows costume().
const boyDrag:number[]=[208,351,3,170,175,257,175,184,275,236,275]
const girlDrag:number[]=[204,409,0,157,218,260,218,171,294,221,296]
const gripPoints:number[][]=[
 [87,162,329,162,111,327,301,323],
 [76,216,327,222,141,389,187,398],
 [93,204,318,202,121,371,296,371],
 [113,222,323,222,149,380,204,387],
 [79,186,321,186,103,343,304,343],
 [86,168,329,170,120,321,298,321],
 [83,179,295,179,119,337,275,337],
 [110,257,321,258,154,380,211,389],
 [111,246,324,245,154,377,205,389],
 [120,181,299,151,134,345,296,346],
 [89,158,320,151,188,341,308,308],
 [86,230,323,232,137,383,186,388]
]
export class Skeleton {
  private parts:number[][]=[]
  private origin:number=209
  private floor:number=414
  private anchor:number=209
  private scale:number=1
  private dir:number=1
  private girl:boolean=false
  private rootX:number=0
  private rootY:number=0
  private lean:number=0
  private place(i:number,x:number,y:number,r:number=0,sx:number=1,sy:number=1,u:number=x,v:number=y):void {
    this.parts.push([i,this.origin+this.dir*this.scale*(x-this.anchor),415+this.scale*(y-this.floor),
      r*this.dir,this.dir*this.scale*sx,this.scale*sy,u,v])
  }
  private child(i:number,x:number,y:number,angle:number=0,dx:number=0,dy:number=0,sy:number=1,sx:number=1):void {
    const a=this.lean,c=Math.cos(a),s=Math.sin(a),u=x-this.rootX+dx,v=y-this.rootY+dy
    this.place(i,this.rootX+u*c-v*s,this.rootY+v*c+u*s,a+angle,sx,sy,x,y)
  }
  // Two-link inverse kinematics. Plant the sole for 53% of a stride, then
  // recover with a continuous swing. Match Motion's 0.40 body-width travel.
  private leg(far:boolean,phase:number,bob:number):void {
    const data=rigData[this.slot],r=data.leg,hx=r[0],hy=r[1],kx=r[2],ky=r[3],ax=r[4],ay=r[5]
    const p=(phase+(far?.5:0))%1,u=Math.max(0,(p-.53)/.47)
    const dx=.4*418/this.scale*(p<=.53?.265-p:-.265*Math.cos(Math.PI*u))
    const lift=r[10]*Math.pow(Math.sin(Math.PI*u),2)
    const roll=p<.13?-.15*(1-p/.13):p<.42?0:p<.53?.20*(p-.42)/.11:.20*Math.cos(Math.PI*u)
    const soles=data.sole,q=Math.max(0,Math.min(16,(roll+.2)*40)),i=Math.min(15,Math.floor(q))
    const contact=soles[i]+(soles[i+1]-soles[i])*(q-i)
    const ankle=this.floor-lift-contact,hip=hy+bob,dy=ankle-hip
    const d=Math.max(.01,Math.hypot(dx,dy))
    const upper=Math.hypot(kx-hx,ky-hy),lower=Math.hypot(ax-kx,ay-ky)
    // The original art uses foreshortening. Only bend strongly during lift.
    const rest=(ay-hy)*(this.girl?1.03:1.01)
    const reach=Math.max(d,rest)
    const a=reach*upper/(upper+lower),b=reach-a
    const along=(a*a-b*b+d*d)/(2*d)
    const bend=Math.sqrt(Math.max(0,a*a-along*along))
    const x=hx+(dx*along+dy*bend)/d,y=hip+(dy*along-dx*bend)/d
    const index=far?11:8
    this.place(index,hx,hip,-Math.atan2(x-hx,y-hip),1,a/upper,hx,hy)
    this.place(index+1,x,y,-Math.atan2(hx+dx-x,ankle-y),1,b/lower,kx,ky)
    this.place(index+2,hx+dx,ankle,roll-r[6],1,1,ax,ay)
  }
  private walk(m:Motion):void {
    const g=this.girl,p=m.cycle,t=turn*p
    const data=rigData[this.slot],r=data.leg,v=data.upper,duo=this.slot===0||g
    this.floor=r[7]
    this.scale=377/(this.floor-r[8])
    this.dir=m.direction<0?-1:1
    this.origin=this.dir<0?418-r[9]:r[9]
    this.anchor=r[0]
    this.rootX=this.anchor
    this.rootY=r[1]
    this.lean=.013*Math.sin(2*t-.55)
    const bob=2.4*Math.cos(2*t)
    this.leg(true,p,bob);this.leg(false,p,bob)
    const reach=.44*(1-Math.cos(t+.14))
    if(Motion.life&&(this.slot===7||this.slot===8)){
      const sample=Math.round(2.5*(1-Math.cos(t+.14)))
      this.child(33+2*sample+(m.eyesClosed()?1:0),this.rootX,this.rootY,0,0,bob)
      return
    }
    this.child(24,duo?(g?135:167):v[8],duo?(g?120:160):v[9],this.spring,0,bob)
    this.child(7,v[3],v[4],-v[5]*reach,0,bob)
    this.child(3,this.rootX,this.rootY,0,0,bob)
    const head=this.slot===6&&this.dir<0?27:4
    this.child(m.eyesClosed()?head+1:head,duo?(g?231:218):v[6],duo?(g?164:150):v[7],.024*Math.sin(2*t-.8),0,bob+.7*Math.sin(2*t))
    this.child(6,v[0],v[1],-v[2]*reach,0,bob)
  }
  private struggle(t:number):void {
    const g=this.girl
    this.anchor=g?204:208;this.floor=g?409:351
    this.scale=g?.76:.84
    this.rootX=this.anchor;this.rootY=58
    this.lean=.067*Math.sin(t*5.2)
    const kick=Math.sin(t*9),flap=.20*Math.sin(t*8+.4),b=-28+4*Math.sin(t*6)
    this.child(14,this.rootX,58,0,0,b)
    this.child(15,g?157:170,g?218:175,flap,0,b)
    this.child(16,g?260:257,g?218:175,-flap,0,b)
    this.child(17,g?171:184,g?294:275,.16*kick,0,b)
    this.child(18,g?221:236,g?296:275,-.16*kick,0,b)
  }
  private elapsed:number=-1
  private spring:number=0
  private velocity:number=0
  private sight:number=0
  private heightGaze:number=0
  private lastTilt:number=0
  private dynamics(m:Motion,t:number,held:boolean):void {
    const dt=Math.min(.08,Math.max(0,t-this.elapsed))
    if(this.elapsed<0||this.elapsed>t){this.spring=0;this.velocity=0;this.sight=0}
    this.elapsed=t
    const desire=held?.115*Math.sin(t*5.2):m.walking?.035+.042*Math.cos(turn*m.cycle*2):
      -.36*this.lastTilt+.02*Math.sin(t*2.35)
    const look=m.partner?Math.sign(m.partner):m.looking()?m.gazeX():m.currentPose()==='tilt'?.9:Math.sin(t*1.2)*.55
    this.heightGaze+=((m.looking()?m.gazeY():0)-this.heightGaze)*(1-Math.exp(-12*dt))
    this.sight+=(look-this.sight)*(1-Math.exp(-12*dt))
    // Semi-implicit damped spring; bounded substeps survive a paused WebView.
    for(let remaining=dt;remaining>0;remaining-=.01){
      const h=Math.min(remaining,.01)
      this.velocity+=(105*(desire-this.spring)-12*this.velocity)*h
      this.spring=Math.max(-.105,Math.min(.105,this.spring+this.velocity*h))
    }
  }
  private embrace(m:Motion,t:number):void {
    const g=this.girl,k=m.hug
    this.floor=g?415:413;this.scale=377/(this.floor-(g?3:4))
    this.dir=Math.sign(m.partner)
    this.anchor=g?218:222;this.rootX=this.anchor;this.rootY=g?306:261
    this.origin=209;this.lean=.017*k
    const b=1.2*Math.sin(2.5*t)
    this.leg(true,.33,0);this.leg(false,.19,0)
    this.child(24,g?135:167,g?120:160,this.spring,0,b)
    this.child(29,this.rootX,this.rootY,0,0,b)
    this.child(m.eyesClosed()||k>.68?5:4,g?231:218,g?164:150,(g?.125:.017)*k,-3*k,b+(g?7:0)*k)
    this.child(6,g?216:213,g?201:185,g?-2.01*k:.72-1.40*k,0,b,1+.12*k,1+.12*k)
  }
  private stand(m:Motion,t:number,pose:string):void {
    const g=this.girl,p=m.poseProgress(),ease=Math.pow(Math.sin(Math.PI*p),2)
    this.floor=g?416:414;this.anchor=g?233:224
    if(g&&m.partner<0)this.dir=-1
    const mate=m.partner*this.dir
    this.scale=379/(this.floor-(g?4:8))
    const breath=Math.sin(t*2.35+(g?.6:0)),b=breath*1.35+Math.abs(m.pace)*2
    const nod=pose==='nod'?ease*(.55-.45*Math.cos(4*turn*p)):0
    const shake=pose==='shake'?ease*Math.sin(2.5*turn*p):0
    const tilt=pose==='tilt'?(g?-.124:.124)*ease:0
    const neck=g?170:159
    this.rootX=this.anchor;this.rootY=neck
    this.lean=tilt+.012*Math.sin(t*1.85)+.05*shake+.036*Math.sign(mate)*m.clasp
    this.place(23,g?187:265,g?169:149,this.spring+.12*this.lean,1,1,g?187:265,g?169:149)
    for(let i=0;i<2;i++){
      const x=g?(i?245:220):(i?242:201),y=g?332:325
      const stride=m.pace*(i?1:-1)
      this.place(27+i,x,y-4*Math.max(0,stride),stride*.076,1,1-.055*Math.max(0,stride),x,y)
    }
    this.place(0,this.anchor,this.floor,0,1,1-b/(this.floor-neck))
    for(let i=0;i<2;i++){
      const x=g?(i?268:199):(i?261:185),y=g?199:190
      const hx=g?(i?297:170):(i?284:162),hy=g?297:290
      let r=.009*breath*(i?1:-1),k=1
      if(m.clasp>0&&((mate>0)===(i===1))){
        // Both hands aim at one point expressed in each pet's local coordinates.
        const dx=mate/(2*this.scale)+this.anchor-x
        const dy=this.floor+(277-415)/this.scale-y-b
        r+=(Math.atan2(dy,dx)-Math.atan2(hy-y,hx-x)-r)*m.clasp
        k+=m.clasp*(Math.hypot(dx,dy)/Math.hypot(hx-x,hy-y)-1)
      }
      this.place(25+i,x,y+b,r,k,k,x,y)
    }
    const dx=4*shake,dy=b+5*nod
    // The source portrait follows the neck as a single rigid attachment.
    if(!g&&m.partner!==0){
      this.child(31,this.anchor,neck,0,dx,dy)
      return
    }
    this.child(m.eyesClosed()?2:1,this.anchor,neck,0,dx,dy,1-.047*nod)
    if(!m.eyesClosed())this.child(21,this.anchor,neck,0,dx+this.dir*this.sight*2.9,dy+this.heightGaze*1.45,1-.047*nod)
    const jaw=m.articulation()
    const lipY=g?155:147
    this.child(22,g?234:225,lipY,0,dx,dy+.047*nod*(neck-lipY),.18+jaw*(g?1.44:.85))
  }
  // Rung contacts in local coordinates. One hand bears the weight while
  // the other reaches for the next rung. Ease only the unweighted transfer.
  private rung(phase:number,side:number):number {
    const q=phase/Math.PI-(side>0?1:0),p=q-2*Math.floor((q+1)/2)
    const u=Math.max(0,(Math.abs(p)-.55)/.45)
    return (Math.sign(p)*u*u*(3-2*u)-p)*.46*.45
  }
  private reach(i:number,x:number,y:number,hx:number,hy:number,tx:number,ty:number):void {
    const dx=tx-x,dy=ty-y
    const angle=Math.atan2(dy,dx)-Math.atan2(hy-y,hx-x)
    const length=Math.hypot(dx,dy)/Math.max(1,Math.hypot(hx-x,hy-y))
    const zoom=Math.max(.68,Math.min(1.31,length))
    this.child(i,x,y,angle,0,0,zoom,zoom)
  }
  play(slot:number,m:Motion,scene:Playground):number[][]{
    if(!rigged(slot)||!scene.phase)return []
    const phase=scene.phase,t=scene.progress(),wave=Math.sin(Math.PI*t)
    if(scene.explore&&(slot===7||slot===8)){
      if(phase==='peek'){
        m.look(scene.faceRight?.92:-.92,.72)
        return this.solve(slot,m,false)
      }
      if(phase==='glide'){
        const pose=this.solve(slot,m,true)
        for(const n of pose)n[2]+=(1-wave)*17
        return pose
      }
    }
    if(phase==='balance'){
      const dir=m.direction,cycle=m.cycle,walking=m.walking
      m.direction=scene.faceRight?1:-1;m.cycle=scene.stride%1;m.walking=true
      const pose=this.solve(slot,m,false)
      m.direction=dir;m.cycle=cycle;m.walking=walking
      return pose
    }
    if(phase==='recover'||phase==='land'||phase==='coil'){
      const pose=this.solve(slot,m,false)
      if(pose.length){
        const impact=phase==='coil'?t*t:Math.sin(2*Math.PI*t)*Math.exp(-4*t)*1.9
        for(const item of pose){
          item[2]=415+(item[2]-415)*(1-.11*impact)
          item[5]*=1-.11*impact
          item[4]*=1+.036*impact
        }
        return pose
      }
    }
    this.parts=[];this.lean=0;this.dir=1;this.origin=209
    const a=gripPoints[slot],j=slot===0?boyDrag:slot===11?girlDrag:rigData[slot].drag
    const center=(j[3]+j[5])*.5,seat=(j[8]+j[10])*.5
    const climb=phase==='climb'||phase==='ascend',hanging=phase==='hang'||phase==='vault'
    const sit=phase==='perch'||phase==='swing',flying=phase==='flip'
    const sway=Math.sin(t*6*Math.PI),pull=Math.sin(scene.stride)
    this.rootX=center;this.rootY=seat;this.anchor=center
    this.scale=Math.min(.93,364/(j[1]-j[2]))*(flying?1-.22*wave:1)
    const floor=sit?Math.min(410,302+(j[1]-seat)*this.scale):399-(flying?38*wave:0)
    this.floor=j[1]+(415-floor)/this.scale
    this.lean=sit?.036*sway:climb?.036*pull:phase==='slide'?.067*Math.sin(t*9):.026*wave
    this.child(14,center,seat)
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1,ax=j[3+i*2],ay=j[4+i*2],lx=j[7+i*2],ly=j[8+i*2]
      if(climb||hanging||phase==='swing'){
        const rung=climb?this.rung(scene.stride,sign):0
        const y=phase==='swing'?.47:Math.min(.78,scene.handY+rung)
        const x=phase==='swing'?.215:hanging?.246:.20+.025*Math.max(0,pull*sign)
        this.reach(15+i,ax,ay,a[i*2],a[i*2+1],center+sign*x*418/this.scale,this.floor+(y*418-415)/this.scale)
      }else{
        const raise=sit?.46+.07*sway:flying?.43*wave:phase==='slide'?-.55-.19*sway:-.35*wave
        this.child(15+i,ax,ay,sign*raise)
      }
      if(climb){
        const y=scene.footY+this.rung(scene.stride,-sign)
        this.reach(17+i,lx,ly,a[4+i*2],a[5+i*2],center+sign*(55+12*pull),this.floor+(418*y-415)/this.scale)
      }else{
        const kick=sit?.17*sway:hanging?.2*Math.sin(t*4*Math.PI):flying?.34*sign*wave:.24*wave
        this.child(17+i,lx,ly,kick*sign,0,0,1-(flying?.27*wave:.07*Math.max(0,sign*sway)))
      }
    }
    return this.parts
  }
  private slot:number=-1
  private costumePose(m:Motion,t:number,pose:string):void {
    const f=rigData[this.slot].face,x=f[0],neck=f[1],p=m.poseProgress()
    const ease=Math.pow(Math.sin(Math.PI*p),2)
    const nod=pose==='nod'?ease*(.55-.45*Math.cos(4*turn*p)):0
    const shake=pose==='shake'?ease*Math.sin(2.5*turn*p):0
    const tilt=pose==='tilt'?(this.slot%2===0?-.102:.102)*ease:0
    const b=1.35*Math.sin(t*2.35+.64*this.slot),dx=3.8*shake,dy=b+5*nod
    this.floor=f[4];this.anchor=f[12];this.scale=379/(f[4]-f[5])
    this.rootX=x;this.rootY=neck
    this.lean=tilt+.011*Math.sin(t*1.85)+.045*shake
    const loose=this.slot===7||this.slot===8||this.slot===10
    this.place(23,f[6],f[7]+b*(this.floor-f[7])/(this.floor-neck),this.spring+(loose?.046:.012)*Math.sin(2.6*t),1,1,f[6],f[7])
    this.place(0,this.anchor,this.floor,0,1,1-b/(this.floor-neck))
    for(let i=0;i<2;i++){
      const ax=f[8+i*2],ay=f[9+i*2]
      const swing=(i===0?1:-1)*(.012*Math.sin(2.35*t)+.018*nod+.016*ease)
      this.place(25+i,ax,ay+b*(this.floor-ay)/(this.floor-neck),swing,1,1,ax,ay)
    }
    const shut=m.eyesClosed()
    this.child(shut?2:1,x,neck,0,dx,dy,1-.043*nod)
    if(!shut)this.child(21,x,neck,0,dx+this.sight*2.1,dy+this.heightGaze*1.3,1-.043*nod)
    const smile=this.slot===1||this.slot===3||loose&&this.slot!==10
    const opening=smile?.22+m.articulation()*1.12:m.speaking()?.24+m.articulation()*.84:1
    this.child(22,f[2],f[3],0,dx,dy+.043*nod*(neck-f[3]),opening)
  }
  // An artist-authored foreshortened key has a single continuous skin. Only the
  // first entry supplies ink. Neck, tresses, arms and knees supply bind matrices.
  private folded(m:Motion,t:number,held:boolean):void{
    const tide=this.slot===8,a=rigData[this.slot].drag
    const seat=held?0:m.seat(),sway=held?m.sway():0
    this.anchor=held?a[0]:tide?201:206
    this.floor=held?a[1]:tide?393:392
    this.scale=held?.845:.924-.097*seat
    this.origin=209+(held?5*sway:0)
    this.rootX=this.anchor;this.rootY=held?56:239
    this.lean=held?.041*Math.sin(5.2*t)+.082*sway:.008*Math.sin(t*2)
    const b=held?-25+4*Math.sin(6*t)+7*m.rise():-5+1.4*Math.sin(2*t)
    const neck=held?(tide?198:193):tide?224:237
    const center=held?(tide?229:225):tide?255:252
    this.child(held?32:31,this.anchor,this.floor,0,0,b)
    this.child(1,center,neck,held?-.053*sway:.021*Math.sin(t*2),0,b)
    this.child(23,this.anchor-50,neck+22,this.spring-.046*sway,0,b)
    for(let i=0;i<2;i++){
      const side=2*i-1
      const flap=held?.165*Math.sin(t*9+.4):.015*Math.sin(t*2)
      this.child(25+i,held?a[3+2*i]:center+side*45,held?a[4+2*i]:neck+15,side*flap,0,b)
    }
    for(let i=0;i<2;i++){
      const side=2*i-1
      const kick=held?.135*Math.sin(t*9+i*.48):.017*Math.sin(t*2)
      this.child(17+i,held?a[7+2*i]:center+side*26,held?a[8+2*i]:310,side*kick,0,b)
    }
  }
  private outfitHeld(t:number):void {
    const a=rigData[this.slot].drag
    this.anchor=a[0];this.floor=a[1];this.scale=Math.min(.88,356/(a[1]-a[2]))
    this.rootX=this.anchor;this.rootY=a[2]+46
    this.lean=.057*Math.sin(t*5.2)
    const kick=.143*Math.sin(t*9),flap=.168*Math.sin(t*8+.4),b=-29+4*Math.sin(t*6)
    this.child(14,this.rootX,this.rootY,0,0,b)
    for(let i=0;i<4;i++){
      this.child(15+i,a[3+i*2],a[4+i*2],(i<2?flap:kick)*(i%2===0?1:-1),0,b)
    }
  }
  solve(slot:number,m:Motion,held:boolean):number[][] {
    this.parts=[];this.girl=slot===11;this.origin=209;this.dir=1;this.lean=0
    if(!rigged(slot))return this.parts
    if(this.slot!==slot){
      this.slot=slot;this.elapsed=-1;this.lastTilt=0;this.heightGaze=0
    }
    const duo=slot===0||this.girl
    const t=m.clockSeconds(),pose=m.currentPose()
    this.dynamics(m,t,held)
    const painted=Motion.life&&(slot===7||slot===8)
    if(painted&&(held||pose==='sit'))this.folded(m,t,held)
    else if(held&&!duo)this.outfitHeld(t)
    else if(held)this.struggle(t)
    else if(duo&&m.partner&&m.hug>0)this.embrace(m,t)
    else if(duo&&m.partner)this.stand(m,t,pose)
    else if(m.walking)this.walk(m)
    else if(pose==='wave'){
      const w=rigData[slot].wave,x=w[0],y=w[1]
      this.floor=w[2];this.anchor=w[4];this.scale=379/(w[2]-w[3])
      this.place(19,209,209)
      this.place(30,duo?(this.girl?214:211):w[5],duo?(this.girl?156:146):w[6],0,1,m.speaking()?.22+.91*m.articulation():1)
      this.place(20,x,y,(x>209?-1:1)*(.255*Math.sin(2*turn*m.poseProgress()+.19)-.048))
    }else if(!pose||pose==='nod'||pose==='tilt'||pose==='shake'||pose==='rest'){
      if(duo)this.stand(m,t,pose)
      else this.costumePose(m,t,pose)
    }
    if(painted&&!held&&m.landing()){
      const squash=1-.071*m.landing()
      for(const node of this.parts){
        node[2]=415+(node[2]-415)*squash
        node[5]*=squash
      }
    }
    this.lastTilt=this.lean
    return this.parts
  }
}
// Local preview uses the same movement and attachment solver as the overlay.
export class PairPreview {
  private actors:Motion[]=[new Motion(),new Motion()]
  private rigs:Skeleton[]=[new Skeleton(),new Skeleton()]
  private dance:Duet=new Duet(264,56)
  poses:number[][][]=[[],[]]
  offsets:number[]=[0,0]
  tick(ms:number):boolean {
    const d=this.dance
    if(!d.tick(Math.min(100,ms)))return false
    for(let i=0;i<2;i++){
      const actor=this.actors[i],sign=i===0?1:-1
      actor.tick(ms,1,200,false,false)
      d.apply(actor,sign)
      this.offsets[i]=(d.travel-28-sign*d.spread/2)/418
      this.poses[i]=this.rigs[i].solve(i===0?0:11,actor,false)
    }
    return true
  }
}

