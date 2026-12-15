import { ParkPreview } from '../core/Playground'
import { Skeleton } from '../core/Skeleton'
import { Motion } from '../core/Motion'
import { RigCanvas } from './RigCanvas'
import { PlayProp } from './PlayProp'
import { SwingSeat } from './SwingSeat'

@Component
export struct ParkView {
  @Prop slot:number=0
  route:number=0
  done:()=>void=()=>{}
  @State parts:number[][]=[]
  @State rope:number[]=[]
  @State x:number=0
  @State y:number=0
  @State angle:number=0
  @State swing:boolean=false
  @State k:number=.8
  private timer:number=-1
  private last:number=0
  private rig:Skeleton=new Skeleton()
  private actor:Motion=new Motion()
  private d:ParkPreview=new ParkPreview()
  private update():void{
    const now=Date.now(),dt=now-this.last
    if(!this.d.tick(dt)){clearInterval(this.timer);this.done();return}
    this.last=now
    this.actor.tick(dt,1,this.d.side,false,false)
    const p=this.d.play
    this.x=p.x;this.y=p.y;this.angle=p.angle;this.swing=p.phase==='swing'
    this.rope=p.ladder
    this.parts=this.rig.play(this.slot,this.actor,p)
  }
  aboutToAppear():void{
    this.d=new ParkPreview(this.route)
    this.d.play.explore=Motion.life
    this.last=Date.now()
    this.update()
    this.timer=setInterval(()=>this.update(),33)
  }
  aboutToDisappear():void{clearInterval(this.timer)}
  build(){
    Stack({alignContent:Alignment.Center}){
      Stack({alignContent:Alignment.TopStart}){
        ForEach(this.d.boxes,(b:number[],i:number)=>{
          Text(['♪','✿','✦'][i]).fontColor('#FFFBED').fontSize(this.k*22).textAlign(TextAlign.Center)
            .width(40*this.k).height(40*this.k).borderRadius(12*this.k)
            .backgroundColor(['#659EE2','#78946D','#7668BC'][i]).position({x:b[0]*this.k,y:b[1]*this.k})
        })
        if(this.rope.length>3){
          Stack(){ PlayProp({shape:this.rope.join(',')}) }
            .width(this.rope[2]*this.k).height(this.rope[3]*this.k)
            .position({x:this.rope[0]*this.k,y:this.rope[1]*this.k})
        }
        Stack(){
          if(this.swing){SwingSeat({side:this.k*this.d.side})}
          RigCanvas({slot:this.slot,side:this.k*this.d.side,parts:this.parts})
            .scale({x:this.swing?.74:1,y:this.swing?.74:1}).translate({y:this.swing?this.k*this.d.side*.015:0})
        }.width(this.k*this.d.side).height(this.k*this.d.side)
          .rotate({angle:this.angle,centerX:'50%',centerY:this.swing?'0%':'50%'})
          .position({x:this.x*this.k,y:this.y*this.k})
      }.width(this.k*360).height(this.k*240)
    }.width('100%').height('100%').onAreaChange((_,a)=>{this.k=Math.max(.1,Math.min(.94,Number(a.width)/360))})
  }
}
