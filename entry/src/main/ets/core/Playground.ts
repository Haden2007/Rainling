// Commands shared with the offline demo. Lengths in logical screen units.
// [kind, x, y, x2, y2, weight, colorIndex], kind 1 = round spot.
export const propColors:string[]=['#533B65','#FCE3A1','#B97560','#63C6AB','#247B77','#FFF7DC','#F29396']
export function propLines(w:number,h:number,bridge:boolean,delta:number=0,sag:number=0):number[][]{
  const out:number[][]=[]
  if(bridge){
    const y0=5+Math.max(0,-delta)
    for(let i=0;i<24;i++){
      const t=i/24,u=(i+1)/24
      const y=y0+delta*t+4*sag*t*(1-t),z=y0+delta*u+4*sag*u*(1-u)
      out.push([0,w*t,y,w*u,z,4,0],[0,w*t,y,w*u,z,1.9,1])
      if(i%4===2)out.push([1,w*t,y+2,0,0,3.4,0],[1,w*t,y+2,0,0,2.3,i%8===2?3:6],[1,w*t-1,y+1,0,0,.85,5])
    }
  }else{
    for(const x of [.07,.93]){
      out.push([0,w*x,0,w*x,h,w*.068,0],[0,w*x,0,w*x,h,w*.034,1])
    }
    for(let n=0;n<96;n++){
      const y=w*(.23+n*.45)
      if(y>h)break
      out.push([0,w*.05,y,w*.95,y,w*.103,0],[0,w*.05,y,w*.95,y,w*.06,2],
        [0,w*.14,y-.012*w,w*.86,y-.012*w,w*.031,1])
      for(const x of [.07,.93]){
        out.push([1,x*w,y,0,0,.066*w,0],[1,x*w,y,0,0,.041*w,1])
      }
      const x=n%2===0?.07:.93,d=n%2===0?1:-1
      out.push([0,x*w,y-.065*w,(x+.14*d)*w,y-.153*w,.078*w,4],
        [0,x*w,y-.073*w,(x+.12*d)*w,y-.16*w,.05*w,3])
    }
  }
  return out
}

// Rectangles are launcher icons in logical screen units. No package names or captions.
export function platforms(raw: number[][], density: number, width: number, height: number): number[][] {
  const result: number[][] = []
  if (!(density > 0)) return result
  for (const a of raw.slice(0, 100)) {
    if (a.length !== 4 || !a.every((v:number) => Number.isFinite(v))) continue
    const b = a.map((v:number) => Math.round(v / density))
    const w=b[2]-b[0], h=b[3]-b[1]
    if (b[0]<0 || b[1]<8 || b[2]>width+1 || b[3]>height+2 || w<22 || h<22 ||
        w>190 || h>190 || w/h<.48 || w/h>2.2) continue
    if (!result.some((p:number[]) => Math.abs(p[0]-b[0])+Math.abs(p[1]-b[1])<6)) result.push(b)
  }
  result.sort((a:number[],b:number[]) => a[1]-b[1] || a[0]-b[0])
  return result
}

function clamp(v:number, max:number):number {return Math.min(max, Math.max(0,v))}
function ease(t:number):number {return t*t*(3-2*t)}
function center(box:number[]):number {return (box[0]+box[2])/2}

export class Playground {
  x:number=0
  y:number=0
  frame:number=0
  angle:number=0
  phase:string=''
  acrobatics:boolean=false
  explore:boolean=false
  others:number[][]=[]
  private destination:number=0
  route:number=0
  stride:number=0
  handY:number=0
  footY:number=0
  faceRight:boolean=true
  private bridge:boolean=false
  private stunt:number=0
  progress():number{return clamp(this.elapsed/this.duration,1)}
  private rest:number=1400
  private base:number=0
  private elapsed:number=0
  private duration:number=1
  private first:number[]=[]
  private next:number[]=[]
  private pivot:number[]=[]
  private previous:number=-1
  private lastSwing:number=-1
  private ox:number=0
  private oy:number=0
  ladder:number[]=[]
  private scene:number[][]=[]
  private sign:number=1
  private size:number=0
  private bound:number=0
  private floor:number=0
  constructor(delay:number=1400){this.rest=delay}
  release(delay:number=2800):void {
    this.phase=''
    this.angle=0
    this.frame=0
    this.rest=delay
    this.scene=[]
    this.ladder=[]
  }
  private begin(phase:string,ms:number):void {
    this.ox=this.x
    this.oy=this.y
    this.phase=phase
    this.elapsed=0
    this.stride=0;this.handY=.4;this.footY=.82
    this.duration=ms
    this.angle=0
  }
  private left(a:number[]):number {return clamp(center(a)-this.size*.5,this.bound)}
  private high(a:number[]):boolean {return a[1]<this.size+8}
  private top(a:number[]):number {return this.high(a)?a[3]:a[1]-this.size+1}
  private choose(list:number[][]):void {
    const s=this.size
    const src=this.x+s*.5
    const open=this.explore?list.filter((a:number[])=>this.clearance(this.left(a),this.top(a),this.others)<.04):[]
    const sorted=(open.length?open:list).slice().sort((a:number[],b:number[]) =>
      Math.hypot(center(a)-src,a[3]-this.y-s)-Math.hypot(center(b)-src,b[3]-this.y-s))
    const near=sorted.filter((a:number[])=>center(a)!==this.previous && !this.high(a))
    this.first=near.length?near[Math.floor(Math.random()*Math.min(2,near.length))]:sorted[0]
    this.previous=center(this.first)
    const choices=(open.length?open:list).filter((a:number[])=>a!==this.first &&
      Math.abs(this.top(a)-this.top(this.first))<=s*1.95 &&
      Math.abs(this.left(a)-this.left(this.first))+Math.abs(this.top(a)-this.top(this.first))>s*.34)
    choices.sort((a:number[],b:number[])=>Math.hypot(center(a)-center(this.first),a[1]-this.first[1])-
      Math.hypot(center(b)-center(this.first),b[1]-this.first[1]))
    this.stunt=this.route++%3
    const spans=choices.filter((b:number[])=>!this.high(this.first)&&!this.high(b)&&
      Math.abs(this.left(b)-this.left(this.first))>s*.62&&Math.abs(b[1]-this.first[1])<s*.33&&
      Math.abs(this.left(b)+s*.5-center(b))<s*.1&&Math.abs(this.left(this.first)+s*.5-center(this.first))<s*.1)
    this.bridge=this.acrobatics&&this.stunt===0&&spans.length>0
    this.next=this.bridge?spans[0]:choices.length?choices[Math.floor(Math.random()*Math.min(2,choices.length))]:this.first
    const pivots=list.filter((a:number[])=>a[3]<=this.base && center(a)>=s*.48 && center(a)<=this.bound+s*.52)
    pivots.sort((a:number[],b:number[])=>Math.abs(center(a)-center(this.next))-Math.abs(center(b)-center(this.next)))
    // An open span below a higher icon has room for the whole swing. Avoid
    // immediately repeating an anchor when there are several to choose from.
    const fresh=pivots.filter((a:number[])=>center(a)!==this.lastSwing)
    const clear=fresh.filter((a:number[])=>this.base-a[3]>s*1.45 &&
      !list.some((b:number[])=>b!==a && Math.abs(center(a)-center(b))<s*.44 &&
        b[1]>=a[3] && b[1]-a[3]<s*.9))
    this.pivot=clear[0]||fresh[0]||pivots[0]||[]
    if(this.pivot.length)this.lastSwing=center(this.pivot)
    if(this.acrobatics&&this.stunt===1&&this.high(this.next)&&this.next!==this.first){
      this.next=choices.find((b:number[])=>!this.high(b))||this.next
    }
    this.sign=center(this.first)<(this.bound+s)/2?1:-1
    this.begin('approach',Math.min(1450,500+Math.abs(this.x-this.left(this.first))*3))
  }
  // Anchor a foot or a hand to a particular rung in screen space, even as
  // the window moves. Alternate contacts halfway through each pull.
  private grips(anchor:number):void {
    const spacing=.46*.45
    const row=(this.y-anchor)/this.size
    const travel=(row+.38-.46*.23)/spacing
    this.stride=travel*Math.PI
    this.handY=.38
    this.footY=this.handY+spacing*2
  }
  // Pick a free patch on the original walking line. Moving pets are soft
  // obstacles, never icon anchors. Prefer a short glide through open gaps.
  private clearance(x:number,y:number,list:number[][]):number{
    let score=0
    const s=this.size
    for(const r of list){
      const overlapX=Math.min(r[2],x+.83*s)-Math.max(r[0],x+.17*s)
      const overlapY=Math.min(r[3],y+.94*s)-Math.max(r[1],y+.1*s)
      if(overlapX>0&&overlapY>0)score+=overlapX*overlapY/(s*s)
    }
    return score
  }
  private edgeReturn():boolean{
    const s=this.size,drop=this.base-this.y
    if(!this.explore||!this.acrobatics||drop<s*.62||this.stunt===1)return false
    let best=100,target=this.x
    for(const factor of [1.7,-1.7,1,-1,2.4,-2.4,.58,-.58]){
      const candidate=clamp(this.x+s*factor,this.bound)
      if(Math.abs(candidate-this.x)<s*.42)continue
      let cost=0
      for(let j=1;j<=8;j++){
        const t=j/8,x=this.x+(candidate-this.x)*ease(t),y=this.y+drop*t*t
        cost+=this.clearance(x,y,this.scene)*(j===8?5:1)+this.clearance(x,y,this.others)*10
      }
      if(cost<best){target=candidate;best=cost}
    }
    if(target===this.x)return false
    this.destination=target
    this.faceRight=target>this.x
    this.begin('glide',Math.min(2450,850+580*Math.sqrt(drop/s)))
    return true
  }
  private fall():void {
    if(this.edgeReturn())return
    this.sign=this.x<this.bound*.5?1:-1
    this.begin('slide',450+Math.sqrt(Math.abs(this.y-this.base)/this.size)*280)
  }
  tick(dt:number,boxes:number[][],width:number,floor:number,s:number,x:number,y:number,
       enabled:boolean,paused:boolean,gap:number,ready:boolean=true):boolean {
    const limit=this.phase?this.base:y
    const list=boxes.filter((a:number[])=>this.valid(a,limit,s))
    // Launchers bounce the dock when accessibility windows move. Keep the current
    // anchors through these small shifts, but abandon a missing icon or a new page.
    const stable=this.scene.length===list.length && this.scene.every((a:number[])=>
      list.some((b:number[])=>Math.abs(center(a)-center(b))<=5 && Math.abs(a[1]-b[1])<=26))
    if(this.phase && (!enabled||!stable||width!==this.bound||floor!==this.floor||s!==this.size)){
      this.y=clamp(this.base+this.size-s,floor)
      this.x=clamp(x,width)
      this.release(1500)
      return true
    }
    if(!enabled||!list.length||width<1||s<=0)return false
    if(paused)return this.phase!==''
    dt=clamp(dt,120)
    if(!this.phase){
      this.rest-=dt
      if(this.rest>0||!ready)return false
      this.scene=list
      this.x=x; this.y=y; this.base=y
      this.size=s; this.bound=width; this.floor=floor
      this.choose(list)
    }
    this.elapsed+=dt
    const t=clamp(this.elapsed/this.duration,1), u=ease(t)
    const wave=Math.sin(Math.PI*t)
    const f=this.first, n=this.next, p=this.pivot
    const tall=this.base-f[3]>s*(this.acrobatics?.95:1.25)
    const flank=tall?this.left(f):clamp(this.left(f)+this.sign*((f[2]-f[0])*.5+s*.23),width)
    const target=this.top(f)
    const foot=clamp(target+Math.min(s*.83,f[3]-f[1]+s*.25),floor)
    const grip=this.acrobatics&&!this.high(f)&&target+s*.54<=floor
    const edge=grip?target+s*.54:target
    this.ladder=[]
    this.frame=0
    switch(this.phase){
      case 'approach':
        this.x=this.ox+(flank-this.ox)*u
        this.y=this.oy+(Math.min(this.oy,Math.max(foot,this.oy-s*.65))-this.oy)*t-s*.24*4*t*(1-t)
        if(tall)this.rope(f,this.base+s*.22,u)
        this.frame=56+Math.floor(7*t)
        if(t>=1)this.begin('climb',Math.min(4400,760+Math.abs(this.y-edge)*4.5))
        break
      case 'climb': {
        if(tall)this.rope(f,this.base+s*.22,1-ease(clamp((t-.78)/.22,1)))
        const steps=Math.max(2,Math.round(this.duration/360))
        const stride=t*steps*Math.PI
        const progress=t-Math.sin(2*stride)/(2*steps*Math.PI)
        this.x=flank+(this.left(f)-flank)*ease(clamp((t-.56)/.44,1))+s*.038*Math.sin(stride)*wave
        this.y=this.oy+(edge-this.oy)*progress
        this.grips(f[3])
        this.frame=40+Math.floor(this.elapsed/100)%8
        this.angle=this.acrobatics?0:this.sign*Math.sin(stride)*7
        if(t>=1)this.begin(grip?'hang':'perch',grip?740:900)
        break
      }
      case 'hang':
        this.x=this.ox+s*.026*Math.sin(t*2*Math.PI)*wave
        this.y=edge+s*.026*wave
        this.handY=(f[1]-this.y)/s
        this.frame=40+Math.floor(t*7)
        if(t>=1)this.begin('vault',610)
        break
      case 'vault':
        this.y=this.oy+(target-this.oy)*u-s*.11*wave
        this.handY=(f[1]-this.y)/s
        this.frame=56+Math.floor(t*7)
        if(t>=1)this.begin('perch',1730)
        break
      case 'peek': {
        const sign=this.ox>width*.5?-1:1
        this.faceRight=sign>0
        const lean=wave*wave
        this.x=this.ox+sign*Math.min(s*.26,sign>0?width-this.ox:this.ox)*lean
        this.y=this.oy+s*.044*lean
        this.angle=sign*8*lean
        this.frame=t>.47&&t<.56?7:0
        if(t>=1)this.begin('perch',610)
        break
      }
      case 'glide':
        this.x=this.ox+(this.destination-this.ox)*u
        this.y=this.oy+(this.base-this.oy)*t*t
        this.angle=(this.faceRight?1:-1)*wave*(7-10*t)
        this.frame=64+Math.floor(t*8)%8
        if(t>=1)this.begin('recover',520)
        break
      case 'perch':
        this.frame=this.high(f)?64+Math.floor(t*7):t>.78?7:0
        if(grip)this.y=target+s*.274*ease(clamp(Math.min(t,1-t)*6,1))
        if(t>=1){
          if(this.explore&&this.acrobatics&&!this.high(f)&&this.duration>1000){
            this.begin('peek',1370)
            break
          }
          this.faceRight=this.left(n)>=this.x
          const dist=Math.hypot(this.left(n)-this.x,this.top(n)-this.y)
          if(this.bridge)this.begin('balance',Math.min(4500,1000+dist/s*1320))
          else if(this.acrobatics)this.begin('coil',290)
          else this.begin('jump',Math.min(1300,620+dist*1.6))
        }
        break
      case 'balance': {
        // Crescent bridge connects actual icon tops. The foot path follows
        // exactly the same sagging curve as the decoration in both clients.
        const end=this.left(n),delta=end-this.ox,dy=this.top(n)-this.oy
        const left=Math.min(this.ox,end)+s*.5,top=Math.min(this.oy,this.top(n))+s-5
        const sag=Math.min(s*.115,Math.abs(delta)*.18)
        this.ladder=[left,top,Math.abs(delta),Math.abs(dy)+sag+11,1,delta>0?dy:-dy,sag]
        this.x=this.ox+delta*u
        this.y=this.oy+dy*u+4*sag*u*(1-u)
        this.stride=Math.abs(delta)*u/(s*.4)
        this.angle=Math.sin(Math.PI*6*t)*3*wave
        this.frame=(this.faceRight?8:24)+Math.floor(this.stride*16)%16
        if(t>=1)this.begin('land',900)
        break
      }
      case 'coil':
        this.frame=24+Math.floor(t*7)
        if(t>=1)this.begin(this.stunt===2?'flip':'jump',Math.min(1300,710+Math.hypot(this.left(n)-this.x,this.top(n)-this.y)*1.6))
        break
      case 'flip':
      case 'jump': {
        const arc=Math.min(s*.76,Math.max(0,Math.min(this.oy,this.top(n))-6),s*.36+Math.abs(this.left(n)-this.ox)*.25)
        this.x=this.ox+(this.left(n)-this.ox)*t
        this.y=this.oy+(this.top(n)-this.oy)*t-4*arc*t*(1-t)
        this.frame=56+Math.floor(t*7)
        this.angle=(this.left(n)>this.ox?1:-1)*9*wave
        if(this.phase==='flip')this.angle=(this.faceRight?360:-360)*ease(t)
        if(t>=1)this.begin(this.acrobatics&&this.stunt===1?'bounce':'land',this.acrobatics&&this.stunt===1?640:1050)
        break
      }
      case 'bounce':
        this.y=this.oy-Math.min(this.oy,s*.31)*4*t*(1-t)
        this.angle=wave*(this.faceRight?-7:7)
        this.frame=56+Math.floor(7*t)
        if(t>=1)this.begin('land',880)
        break
      case 'land':
        this.frame=this.high(n)?64+Math.floor(t*7):t<.52?24+Math.floor(t*14):0
        if(t>=1){
          if(p.length&&this.y-p[3]>s*1.45)this.begin('reach',720)
          else if(p.length)this.begin('catch',Math.min(2000,520+Math.hypot(this.left(p)-this.x,p[3]-this.y)*2.4))
          else this.fall()
        }
        break
      case 'reach':
        this.rope(p,this.oy+s*.72,u)
        this.x=this.ox+(this.left(p)-this.ox)*u
        this.y=this.oy-s*.21*wave
        this.frame=56+Math.floor(t*7)
        if(t>=1)this.begin('ascend',Math.min(4200,920+(this.y-p[3])*4.7))
        break
      case 'ascend': {
        this.rope(p,this.oy+s*.72,1-ease(clamp((t-.8)/.2,1)))
        const cycle=Math.round(this.duration/355)*Math.PI
        const progress=t-Math.sin(2*cycle*t)/(2*cycle)
        this.x=this.ox+s*.035*Math.sin(cycle*t)*wave
        this.y=this.oy+(p[3]-this.oy)*progress
        this.frame=40+Math.floor(this.elapsed/100)%8
        this.grips(p[3])
        this.angle=this.acrobatics?0:Math.sin(cycle*t)*7
        if(t>=1)this.begin('swing',4200)
        break
      }
      case 'catch':
        this.x=this.ox+(this.left(p)-this.ox)*u
        this.y=this.oy+(p[3]-this.oy)*u-Math.min(this.oy,p[3],s*.2)*wave
        this.frame=40+Math.floor(7*t)
        if(t>=1)this.begin('swing',4200)
        break
      case 'swing':
        this.angle=(this.acrobatics?18:26)*Math.sin(6*Math.PI*t)*Math.sin(Math.PI*t)**.55
        this.frame=64+Math.floor(this.elapsed/145)%8
        if(t>=1)this.fall()
        break
      case 'slide': {
        const slip=clamp(t/.30,1)
        const drop=clamp((t-.20)/.8,1)
        this.x=this.ox+this.sign*s*(.34*ease(slip)+.14*drop)
        this.y=this.oy+(this.base-this.oy)*drop*drop
        this.angle=this.sign*wave*17
        this.frame=64+Math.floor(this.elapsed/94)%8
        if(t>=1)this.begin('recover',420)
        break
      }
      case 'recover':
        this.y=this.base-s*.055*Math.sin(Math.PI*t)
        this.frame=t<.5?7:0
        if(t>=1)this.release(Math.max(5,gap)*1000)
        break
    }
    this.x=clamp(this.x,width);this.y=clamp(this.y,floor)
    return true
  }
  private rope(a:number[],bottom:number,fraction:number):void {
    const w=this.size*.46
    const h=(Math.min(bottom,this.floor+this.size)-a[3])*fraction
    if(h>3)this.ladder=[clamp(center(a)-w/2,this.bound+this.size-w),a[3],w,h]
  }
  private valid(a:number[],base:number,s:number):boolean {
    return a.length===4 && (a[1]>=s+8 ? a[1]-s+1<=base : a[3]<=base)
  }
}
export class ParkPreview {
  boxes:number[][]=[[62,130,102,170],[258,130,298,170],[160,8,200,48]]
  play:Playground=new Playground(0)
  side:number=94
  constructor(route:number=0){
    this.play.acrobatics=true;this.play.route=route
    if(route%3===1){
      this.side=62
      this.boxes=[[62,70,102,110],[258,70,298,110],[160,8,200,48]]
    }
    this.play.x=28;this.play.y=240-this.side
  }
  tick(dt:number):boolean{
    const p=this.play
    p.tick(dt,this.boxes,360-this.side,240-this.side,this.side,p.x,p.y,true,false,45)
    return p.phase!==''
  }
}
