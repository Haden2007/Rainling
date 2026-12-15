import { propLines, propColors } from '../core/Playground'

@Component
export struct PlayProp {
  @Prop @Watch('redraw') shape:string=''
  private ctx:CanvasRenderingContext2D=new CanvasRenderingContext2D(new RenderingContextSettings(true))
  private redraw():void{
    const r=this.shape.split(',').map((s:string)=>Number(s))
    const c=this.ctx
    c.clearRect(0,0,c.width,c.height)
    if(r.length<4||r[2]<=0||r[3]<=0)return
    c.save();c.scale(c.width/r[2],c.height/r[3])
    c.lineCap='round'
    for(const line of propLines(r[2],r[3],r[4]===1,r[5],r[6])){
      c.beginPath()
      if(line[0]===1){
        c.fillStyle=propColors[line[6]]
        c.arc(line[1],line[2],line[5],0,2*Math.PI);c.fill()
      }else{
        c.strokeStyle=propColors[line[6]];c.lineWidth=line[5]
        c.moveTo(line[1],line[2]);c.lineTo(line[3],line[4]);c.stroke()
      }
    }
    c.restore()
  }
  build(){
    Canvas(this.ctx).width('100%').height('100%').hitTestBehavior(HitTestMode.None)
      .onReady(()=>this.redraw()).onAreaChange(()=>this.redraw())
  }
}
