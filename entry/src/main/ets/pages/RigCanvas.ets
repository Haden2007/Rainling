import { PortraitSurface } from './PortraitSurface'
@Component
export struct RigCanvas {
  @Prop @Watch('paintSprite') frame:number=0
  @Prop @Watch('paint') slot:number=0
  @Prop @Watch('paint') parts:number[][]=[]
  @Prop @Watch('paint') side:number=108
  private ctx:CanvasRenderingContext2D=new CanvasRenderingContext2D(new RenderingContextSettings(true))
  private image:ImageBitmap|undefined
  private loaded:number=-1
  private ready:boolean=false
  private portrait:PortraitSurface=new PortraitSurface()
  private paintSprite():void {if(!this.parts.length)this.paint()}
  private paint():void {
    if(!this.ready||this.ctx.width<=0||this.ctx.height<=0)return
    const rig=this.parts.length>0
    const sheet=2*this.slot+(rig?1:0)
    // Both modes paint on the same canvas. Keep the last frame until the replacement has decoded.
    if(this.loaded!==sheet){
      const index=[0,1,7,8,9,10,11].indexOf(this.slot)
      if(index<0)return
      const source=rig?[$r('app.media.bones_0'),$r('app.media.bones_1'),$r('app.media.bones_7'),$r('app.media.bones_8'),$r('app.media.bones_9'),$r('app.media.bones_10'),$r('app.media.bones_11')]:
        [$r('app.media.guest_0'),$r('app.media.guest_1'),$r('app.media.guest_7'),$r('app.media.guest_8'),$r('app.media.guest_9'),$r('app.media.guest_10'),$r('app.media.guest_11')]
      const next=new ImageBitmap(source[index])
      if(!next.width||!next.height){next.close();return}
      this.portrait.reset()
      this.image?.close()
      this.image=next
      this.loaded=sheet
    }
    const image=this.image
    if(!image||!image.width)return
    const ctx=this.ctx,d=image.width/5
    ctx.clearRect(0,0,ctx.width,ctx.height)
    if(!rig){
      const w=image.width/8,h=image.height/16
      ctx.drawImage(image,(this.frame%8)*w,Math.floor(this.frame/8)*h,w,h,0,0,ctx.width,ctx.height)
      return
    }
    ctx.save()
    ctx.scale(ctx.width/418,ctx.height/418)
    const joined=this.portrait.paint(ctx,image,this.parts,this.getUIContext().px2vp(418))
    for(const node of this.parts){
      if(joined&&node[0]!==21&&node[0]!==22)continue
      const i=node[0]
      ctx.save()
      ctx.translate(node[1],node[2])
      ctx.rotate(node[3])
      ctx.scale(node[4],node[5])
      ctx.drawImage(image,(i%5)*d,Math.floor(i/5)*d,d,d,-node[6],-node[7],418,418)
      ctx.restore()
    }
    ctx.restore()
  }
  aboutToDisappear():void {this.ready=false;this.portrait.reset();this.image?.close();this.image=undefined;this.loaded=-1}
  build(){
    Canvas(this.ctx).width(this.side).height(this.side).hitTestBehavior(HitTestMode.None)
      .onReady(()=>{this.ready=true;this.paint()})
  }
}
