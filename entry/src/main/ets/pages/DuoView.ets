import { RigCanvas } from './RigCanvas'
import { PairPreview } from '../core/Skeleton'

@Component
export struct DuoView {
  done:()=>void=()=>{}
  @State boy:number[][]=[]
  @State girl:number[][]=[]
  @State first:number=0
  @State second:number=0
  @State length:number=174
  private timer:number=-1
  private last:number=0
  private duo:PairPreview=new PairPreview()
  private update():void{
    const now=Date.now()
    if(!this.duo.tick(now-this.last)){clearInterval(this.timer);this.done();return}
    this.last=now
    this.boy=this.duo.poses[0];this.girl=this.duo.poses[1]
    this.first=this.duo.offsets[0];this.second=this.duo.offsets[1]
  }
  aboutToAppear():void{
    this.last=Date.now()
    this.update()
    this.timer=setInterval(()=>this.update(),33)
  }
  aboutToDisappear():void{clearInterval(this.timer)}
  build(){
    Stack({alignContent:Alignment.Bottom}){
      RigCanvas({slot:0,side:this.length,parts:this.boy}).translate({x:this.first*this.length})
      RigCanvas({slot:11,side:this.length,parts:this.girl}).translate({x:this.second*this.length})
    }.width('100%').height('100%').padding({bottom:12})
      .onAreaChange((_,a)=>{this.length=Math.max(1,Math.min(208,Number(a.width)*.64))})
  }
}
