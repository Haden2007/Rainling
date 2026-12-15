import { image } from '@kit.ImageKit'
import { drawing } from '@kit.ArkGraphics2D'
import { meshColumns, meshRows, portraitVertices } from '../core/PortraitMesh'

// Keep the two registered blink states per visible pet. Eyes and lips stay live.
export class PortraitSurface {
  private open?:image.PixelMap
  private closed?:image.PixelMap
  private seated?:image.PixelMap
  private lifted?:image.PixelMap
  // ArkUI consumes drawImage asynchronously. Never clear the frame currently
  // being composited by the preview or overlay.
  private outputs:image.PixelMap[]=[]
  private canvases:drawing.Canvas[]=[]
  private next:number=0
  private failed:boolean=false

  reset():void {
    this.canvases=[]
    this.next=0
    this.open?.release().catch(()=>{})
    this.closed?.release().catch(()=>{})
    for(const output of this.outputs)output.release().catch(()=>{})
    this.open=undefined
    this.closed=undefined
    this.seated?.release().catch(()=>{})
    this.lifted?.release().catch(()=>{})
    this.seated=undefined
    this.lifted=undefined
    this.outputs=[]
    this.failed=false
  }
  private bind(atlas:ImageBitmap,parts:number[][],side:number):image.PixelMap {
    const ctx=new OffscreenCanvasRenderingContext2D(side,side,new RenderingContextSettings(true))
    const d=atlas.width/5
    for(const node of parts){
      const i=node[0]
      if(i===21||i===22)continue
      ctx.drawImage(atlas,(i%5)*d,Math.floor(i/5)*d,d,d,0,0,side,side)
    }
    return ctx.getPixelMap(0,0,side,side)
  }

  paint(ctx:CanvasRenderingContext2D,atlas:ImageBitmap,parts:number[][],side:number):boolean {
    const head=parts.find((n:number[])=>n[0]===1||n[0]===2)
    if(!head)return false
    const key=parts.length===7&&(parts[0][0]===31||parts[0][0]===32)?parts[0][0]:0
    const body=key?parts[0]:parts.find((n:number[])=>n[0]===0)
    const detail=parts.find((n:number[])=>n[0]===23)
    const left=parts.find((n:number[])=>n[0]===25)
    const right=parts.find((n:number[])=>n[0]===26)
    if(!body||!detail||!left||!right)return false
    if(!this.failed){
      try{
        const shut=head[0]===2
        let surface=key===31?this.seated:key===32?this.lifted:shut?this.closed:this.open
        if(!surface){
          surface=this.bind(atlas,key?[body]:parts,side)
          if(key===31)this.seated=surface
          else if(key===32)this.lifted=surface
          else if(shut)this.closed=surface
          else this.open=surface
        }
        const index=this.next
        if(index===this.outputs.length){
          const output=image.createPixelMapSync({size:{width:418,height:418},editable:true,
            pixelFormat:image.PixelMapFormat.RGBA_8888,alphaType:image.AlphaType.PREMUL})
          const canvas=new drawing.Canvas(output)
          const brush=new drawing.Brush()
          brush.setAntiAlias(true)
          canvas.attachBrush(brush)
          this.outputs.push(output)
          this.canvases.push(canvas)
        }
        const canvas=this.canvases[index]
        canvas.clear(0)
        canvas.drawPixelMapMesh(surface,meshColumns,meshRows,
          portraitVertices(body,head,detail,left,right,key?parts.slice(5):[]),0,null,0)
        ctx.drawImage(this.outputs[index],0,0,418,418)
        this.next=(index+1)%3
        return true
      }catch{
        this.failed=true
      }
    }
    // If a graphics backend cannot draw meshes, keep the entire pose joined.
    const d=atlas.width/5
    ctx.save()
    ctx.translate(head[1],head[2])
    ctx.rotate(head[3])
    ctx.scale(head[4],head[5])
    const ink=key?[body]:parts
    for(const node of ink){
      const i=node[0]
      if(i===21||i===22)continue
      ctx.drawImage(atlas,(i%5)*d,Math.floor(i/5)*d,d,d,-head[6],-head[7],418,418)
    }
    ctx.restore()
    return true
  }
}
