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
    this.duration=ms
    this.angle=0
  }
  private left(a:number[]):number {return clamp(center(a)-this.size*.5,this.bound)}
  private high(a:number[]):boolean {return a[1]<this.size+8}
  private top(a:number[]):number {return this.high(a)?a[3]:a[1]-this.size+1}
  private choose(list:number[][]):void {
    const s=this.size
    const src=this.x+s*.5
    const sorted=list.slice().sort((a:number[],b:number[]) =>
      Math.hypot(center(a)-src,a[3]-this.y-s)-Math.hypot(center(b)-src,b[3]-this.y-s))
    const near=sorted.filter((a:number[])=>center(a)!==this.previous && !this.high(a))
    this.first=near.length?near[Math.floor(Math.random()*Math.min(2,near.length))]:sorted[0]
    this.previous=center(this.first)
    const choices=list.filter((a:number[])=>a!==this.first &&
      Math.abs(this.top(a)-this.top(this.first))<=s*1.95 &&
      Math.abs(this.left(a)-this.left(this.first))+Math.abs(this.top(a)-this.top(this.first))>s*.34)
    choices.sort((a:number[],b:number[])=>Math.hypot(center(a)-center(this.first),a[1]-this.first[1])-
      Math.hypot(center(b)-center(this.first),b[1]-this.first[1]))
    this.next=choices.length?choices[Math.floor(Math.random()*Math.min(2,choices.length))]:this.first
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
    this.sign=center(this.first)<(this.bound+s)/2?1:-1
    this.begin('approach',Math.min(1450,500+Math.abs(this.x-this.left(this.first))*3))
  }
  private fall():void {
    this.sign=this.x<this.bound*.5?1:-1
    this.begin('slide',450+Math.sqrt(Math.abs(this.y-this.base)/this.size)*280)
  }
  tick(dt:number,boxes:number[][],width:number,floor:number,s:number,x:number,y:number,
       enabled:boolean,paused:boolean,gap:number):boolean {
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
      if(this.rest>0)return false
      this.scene=list
      this.x=x; this.y=y; this.base=y
      this.size=s; this.bound=width; this.floor=floor
      this.choose(list)
    }
    this.elapsed+=dt
    const t=clamp(this.elapsed/this.duration,1), u=ease(t)
    const wave=Math.sin(Math.PI*t)
    const f=this.first, n=this.next, p=this.pivot
    const tall=this.base-f[3]>s*1.25
    const flank=tall?this.left(f):clamp(this.left(f)+this.sign*((f[2]-f[0])*.5+s*.23),width)
    const target=this.top(f)
    const foot=clamp(target+Math.min(s*.83,f[3]-f[1]+s*.25),floor)
    this.ladder=[]
    this.frame=0
    switch(this.phase){
      case 'approach':
        this.x=this.ox+(flank-this.ox)*u
        this.y=this.oy+(Math.min(this.oy,Math.max(foot,this.oy-s*.65))-this.oy)*t-s*.24*4*t*(1-t)
        if(tall)this.rope(f,this.base+s*.22,u)
        this.frame=56+Math.floor(7*t)
        if(t>=1)this.begin('climb',Math.min(4400,760+Math.abs(this.y-target)*4.5))
        break
      case 'climb': {
        if(tall)this.rope(f,this.base+s*.22,1-ease(clamp((t-.78)/.22,1)))
        const steps=Math.max(2,Math.round(this.duration/360))
        const stride=t*steps*Math.PI
        const progress=t-Math.sin(2*stride)/(2*steps*Math.PI)
        this.x=flank+(this.left(f)-flank)*ease(clamp((t-.56)/.44,1))+s*.038*Math.sin(stride)*wave
        this.y=this.oy+(target-this.oy)*progress
        this.frame=40+Math.floor(this.elapsed/100)%8
        this.angle=this.sign*Math.sin(stride)*7
        if(t>=1)this.begin('perch',900)
        break
      }
      case 'perch':
        this.frame=this.high(f)?64+Math.floor(t*7):t>.78?7:0
        if(t>=1)this.begin('jump',Math.min(1300,620+Math.hypot(this.left(n)-this.x,this.top(n)-this.y)*1.6))
        break
      case 'jump': {
        const arc=Math.min(s*.76,Math.max(0,Math.min(this.oy,this.top(n))-6),s*.36+Math.abs(this.left(n)-this.ox)*.25)
        this.x=this.ox+(this.left(n)-this.ox)*t
        this.y=this.oy+(this.top(n)-this.oy)*t-4*arc*t*(1-t)
        this.frame=56+Math.floor(t*7)
        this.angle=(this.left(n)>this.ox?1:-1)*9*wave
        if(t>=1)this.begin('land',1050)
        break
      }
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
        this.angle=Math.sin(cycle*t)*7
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
        this.angle=26*Math.sin(6*Math.PI*t)*Math.sin(Math.PI*t)**.55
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
