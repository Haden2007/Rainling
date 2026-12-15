import { PlayProp } from './PlayProp'
import { RigCanvas } from './RigCanvas'
import { SwingSeat } from './SwingSeat'
import { partyInput } from '../core/Party'

@Entry(LocalStorage.getShared())
@Component
struct Partner {
  @LocalStorageProp('parts') parts:number[][]=[]
  @LocalStorageProp('angle') angle:number=0
  @LocalStorageProp('swing') swing:boolean=false
  @LocalStorageProp('actor') actor:number=-1
  @LocalStorageProp('atlas') atlas:number=0
  @LocalStorageProp('frame') frame:number=0
  @LocalStorageProp('side') side:number=108
  @LocalStorageProp('message') message:string=''
  private startX:number=0
  private startY:number=0
  private held:boolean=false
  private timer:number=-1
  private click:number=-1
  private moved:boolean=false
  private touch(e:TouchEvent):void{
    const p=e.changedTouches[0]
    if(e.type===TouchType.Down){
      this.startX=p.displayX;this.startY=p.displayY;this.moved=false;this.held=false
      partyInput(this.actor,'down',p.x,p.y)
      this.timer=setTimeout(()=>{this.held=true;partyInput(this.actor,'hold')},410)
    }else if(e.type===TouchType.Move){
      const dx=p.displayX-this.startX,dy=p.displayY-this.startY
      if(this.held)partyInput(this.actor,'drag',dx,dy)
      else if(Math.abs(dx)+Math.abs(dy)>10){this.moved=true;clearTimeout(this.timer)}
    }else{
      clearTimeout(this.timer)
      partyInput(this.actor,'up')
      if(e.type===TouchType.Up&&!this.held&&!this.moved){
        if(this.click!==-1){clearTimeout(this.click);this.click=-1;partyInput(this.actor,'chat')}
        else this.click=setTimeout(()=>{this.click=-1;partyInput(this.actor,'tap')},320)
      }
    }
  }
  aboutToDisappear():void{clearTimeout(this.timer);clearTimeout(this.click)}
  build(){
    Stack({alignContent:Alignment.TopStart}){
      if(this.actor < -1){
        PlayProp({shape:this.message})
      }else if(this.actor<0){
        Text(this.message).fontColor('#372B50').fontSize(14).lineHeight(20).padding({left:12,right:12,top:8,bottom:8})
          .width('100%').height('100%').backgroundColor('#FFFCFF').borderRadius(16).border({width:1,color:'#DCCFEC'})
      }else{
        if(this.swing){ SwingSeat({side:this.side}) }
        Stack({alignContent:Alignment.TopStart}){
          RigCanvas({slot:this.atlas,side:this.side,parts:this.parts,frame:this.frame})
        }.width('100%').height('100%').clip(true)
          .scale({x:this.swing?.74:1,y:this.swing?.74:1}).translate({y:this.swing?this.side*.015:0})
      }
    }.width('100%').height('100%').clip(true)
      .rotate({angle:this.angle,centerX:'50%',centerY:this.swing?'0%':'50%'}).onTouch((e:TouchEvent)=>this.touch(e))
  }
}
