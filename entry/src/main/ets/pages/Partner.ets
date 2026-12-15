import { partyInput } from '../core/Party'

@Entry(LocalStorage.getShared())
@Component
struct Partner {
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
  private sheet():Resource{
    switch(this.atlas){
      case 0:return $r('app.media.guest_0')
      case 1:return $r('app.media.guest_1')
      case 2:return $r('app.media.guest_2')
      case 3:return $r('app.media.guest_3')
      case 4:return $r('app.media.guest_4')
      case 5:return $r('app.media.guest_5')
      case 6:return $r('app.media.guest_6')
      case 7:return $r('app.media.guest_7')
      case 8:return $r('app.media.guest_8')
      case 9:return $r('app.media.guest_9')
      case 10:return $r('app.media.guest_10')
      case 11:return $r('app.media.guest_11')
      default:return $r('app.media.guest_0')
    }
  }
  private touch(e:TouchEvent):void{
    const p=e.changedTouches[0]
    if(e.type===TouchType.Down){
      this.startX=p.displayX;this.startY=p.displayY;this.moved=false;this.held=false
      partyInput(this.actor,'down')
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
      if(this.actor<0){
        Text(this.message).fontColor('#372B50').fontSize(14).lineHeight(20).padding({left:12,right:12,top:8,bottom:8})
          .width('100%').height('100%').backgroundColor('#FFFCFF').borderRadius(16).border({width:1,color:'#DCCFEC'})
      }else{
        Image(this.sheet()).objectFit(ImageFit.Fill).draggable(false)
          .width(this.side*8).height(this.side*16)
          .position({x:-(this.frame%8)*this.side,y:-Math.floor(this.frame/8)*this.side})
      }
    }.width('100%').height('100%').clip(true).onTouch((e:TouchEvent)=>this.touch(e))
  }
}
