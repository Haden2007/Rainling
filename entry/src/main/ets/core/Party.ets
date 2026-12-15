import { quiet } from './Meter'
import { tr } from './Language'
import { window } from '@kit.ArkUI'
import { common } from '@kit.AbilityKit'
import { costume, Gathering, names } from './Friends'
import { mobileMask } from './MobileCast'
import { actorId } from './Choices'
import { mingle } from './Chat'
import { Motion } from './Motion'

let active:Party|undefined
let serial:number=0
export function partyInput(id:number,kind:string,dx:number=0,dy:number=0):void{
  active?.input(id,kind,dx,dy)
}
class Surface{
  store:LocalStorage=new LocalStorage()
  win:window.Window|undefined
  left:number=-1
  top:number=-1
  width:number=0
  height:number=0
  angle:number=0
  swing:boolean=false
  rigVisible:boolean=false
  frame:number=-1
  atlas:number=-1
  message:string=''
  closed:boolean=false
  busy:boolean=false
  constructor(id:number){
    this.store.setOrCreate('actor',id)
  }
  async open(ctx:common.UIAbilityContext,id:number):Promise<void>{
    try{
      const w=await window.createWindow({name:'RainlingFriend'+id+'_'+(++serial),windowType:window.WindowType.TYPE_FLOAT,ctx:ctx})
      this.win=w
      if(this.closed){this.close();return}
      await w.resize(this.width,this.height)
      await w.moveWindowTo(this.left,this.top)
      await w.loadContent('pages/Partner',this.store)
      w.setWindowBackgroundColor('#00000000')
      try{w.setWindowShadowRadius(0)}catch(_){}
      await w.setWindowFocusable(false)
      if(id<0)await w.setWindowTouchable(false)
      if(!this.closed)await w.showWindow()
      if(this.closed)this.close()
      else {this.busy=false;this.left=-1;this.width=0}
    }catch(e){
      if(!this.closed)AppStorage.setOrCreate('floatHint','系统未能显示同伴，请检查悬浮窗权限或减少角色。')
      this.close()
    }
  }
  close():void{
    this.closed=true
    this.win?.destroyWindow().catch(()=>{})
    this.win=undefined
  }
  async layout(left:number,top:number,width:number,height:number):Promise<void>{
    if(!this.win||this.busy||this.closed)return
    this.busy=true
    try{
      if(width!==this.width||height!==this.height){
        await this.win.resize(width,height)
        this.width=width;this.height=height
      }
      if(this.left!==left||this.top!==top){
        await this.win.moveWindowTo(left,top)
        this.left=left;this.top=top
      }
    }catch(_){}finally{this.busy=false}
  }
}
export class Party{
  private routeEpoch:number=-1
  appendPetRects(rects:number[][],side:number):void{
    const lead=actorId()
    for(const p of this.group.members){
      if(p.id!==lead&&this.views.has(p.id))rects.push([p.x,p.y,p.x+side,p.y+side])
    }
  }
  private group:Gathering=new Gathering(mobileMask,false)
  private views:Map<number,Surface>=new Map()
  private ctx:common.UIAbilityContext
  private focus:(id:number,x:number,y:number)=>void
  constructor(ctx:common.UIAbilityContext,focus:(id:number,x:number,y:number)=>void){
    this.ctx=ctx;this.focus=focus;active=this
  }
  input(id:number,kind:string,dx:number,dy:number):void{
    const p=this.group.find(id)
    if(!p)return
    if(kind==='chat'){
      this.group.stop()
      this.focus(id,p.x,p.y)
    }else this.group.touch(id,kind,dx,dy)
  }
  close():void{
    if(active===this)active=undefined
    this.group.stop()
    this.views.forEach((s:Surface)=>s.close())
    this.views.clear()
  }
  private ladder:number[]=[]
  setDesk(boxes:number[][],active:boolean,ladder:number[]):void{
    this.group.desks=boxes;this.group.playing=active;this.ladder=ladder
  }
  private showLadder(id:number,scale:number,r:number[],keep:number[]):void{
    if(r.length<4)return
    keep.push(id)
    this.show(id,scale,r[0],r[1],r[2],r[3],0,0,r.join(','))
  }
  drop():void{this.group.drop(actorId())}
  private show(id:number,scale:number,x:number,y:number,w:number,h:number,atlas:number,frame:number,line:string,angle:number=0,swing:boolean=false,parts:number[][]=[]):void{
    let s=this.views.get(id)
    const left=Math.round(x*scale),top=Math.round(y*scale),width=Math.round(w*scale),height=Math.round(h*scale)
    if(!s){s=new Surface(id);this.views.set(id,s)}
    if(s.closed)return
    if(s.width!==width)s.store.setOrCreate('side',w)
    if(s.angle!==angle){s.angle=angle;s.store.setOrCreate('angle',angle)}
    if(s.swing!==swing){s.swing=swing;s.store.setOrCreate('swing',swing)}
    if(s.frame!==frame){s.frame=frame;s.store.setOrCreate('frame',frame)}
    if(s.atlas!==atlas){s.atlas=atlas;s.store.setOrCreate('atlas',atlas)}
    if(parts.length||s.rigVisible){s.store.setOrCreate('parts',parts);s.rigVisible=parts.length>0}
    if(s.message!==line){s.message=line;s.store.setOrCreate('message',line)}
    if(!s.busy&&!s.win){
      s.busy=true;s.left=left;s.top=top;s.width=width;s.height=height
      s.open(this.ctx,id)
    }else if(s.left!==left||s.top!==top||s.width!==width||s.height!==height)s.layout(left,top,width,height)
  }
  tick(dt:number,m:Motion,blocked:boolean,walk:boolean,gap:number,scale:number,width:number,floor:number,side:number,x:number,y:number):boolean{
    const g=this.group,lead=actorId()
    const epoch=AppStorage.get<number>('routeEpoch')||0
    if(this.routeEpoch!==epoch){
      this.routeEpoch=epoch
      g.stop()
      g.shared=[]
      g.events=[]
    }
    const mask=AppStorage.get<number>('mask')||0
    if(!mask&&!this.views.size&&!g.talking&&!this.ladder.length){m.together();return false}
    const paused=!!AppStorage.get<boolean>('expanded')||(!!AppStorage.get<boolean>('selecting')&&!!AppStorage.get<boolean>('front'))
    g.bones=AppStorage.get<boolean>('bones')===true
    g.uniform=AppStorage.get<number>('uniform')||0
    g.continuous=AppStorage.get<boolean>('continuous')===true
    g.enabled=!paused&&!quiet()&&AppStorage.get<boolean>('social')===true&&AppStorage.get<boolean>('bothOnline')===true
    const share=AppStorage.get<boolean>('share')===true
    if(g.share!==share){g.stop();g.events=[];g.share=share}
    g.tick(Math.min(120,dt),lead,mask,width,floor,side,x,y,walk&&!paused,paused||blocked||!!AppStorage.get<boolean>('busy'),gap)
    g.drive(m)
    if(g.request)mingle(g)
    const keep:number[]=[]
    if(!paused)this.showLadder(-2,scale,this.ladder,keep)
    for(const p of g.members){
      if(p.id===lead)continue
      if(!paused)this.showLadder(-3-p.id,scale,p.play.ladder,keep)
      keep.push(p.id)
      const slot=costume(p.id,g.uniform)
      this.show(p.id,scale,p.x,p.y,side,side,slot,p.frame,'',p.play.angle,p.play.phase==='swing',
        g.bones?(p.play.phase?p.rig.play(slot,p.motion,p.play):p.rig.solve(slot,p.motion,p.held)):[])
    }
    const speaker=g.find(g.pending?g.who:g.speaker)
    if(g.talking&&speaker){
      keep.push(-1)
      const text=tr(names[speaker.id],AppStorage.get<boolean>('english')===true)+'  '+(g.line||'…')
      const w=Math.min(258,width+side),h=22+21*Math.ceil(text.length/15)
      this.show(-1,scale,Math.max(0,Math.min(width+side-w,speaker.x+(side-w)/2)),speaker.y>=h?speaker.y-h:Math.min(floor+side-h,speaker.y+side),w,h,0,0,text)
    }
    this.views.forEach((s:Surface,id:number)=>{if(!keep.includes(id)){s.close();this.views.delete(id)}})
    return g.involved(lead)
  }
}
