// Coordinates are expressed in one 418-unit atlas tile.
export function drawLeg(c: CanvasRenderingContext2D, phase: number, near: boolean, bob: number): void {
  const t = phase % 1
  const rise = lift(t)
  const ankle = foot(t)
  const hip = near ? 239 : 250
  const bottom = 394 - rise
  const ink = '#242048'
  c.lineWidth = 3
  c.strokeStyle = ink
  c.fillStyle = near ? '#ffe3dd' : '#ddb7bb'
  c.beginPath()
  c.moveTo(hip - 16, 293 + bob)
  c.quadraticCurveTo(hip - 16 + rise, 326, ankle - 13, bottom - 30)
  c.lineTo(ankle + 13, bottom - 30)
  c.quadraticCurveTo(hip + 16 + rise, 324, hip + 16, 293 + bob)
  c.closePath()
  c.fill()
  c.stroke()
  c.save()
  c.translate(ankle, bottom)
  c.fillStyle = near ? '#4e63a7' : '#374580'
  c.beginPath()
  c.moveTo(-17, -31)
  c.quadraticCurveTo(0, -21, 13, -30)
  c.bezierCurveTo(17,-18,39,-28,38,-8)
  c.quadraticCurveTo(36,0,21,0)
  c.lineTo(-13,0)
  c.quadraticCurveTo(-22,-2,-17,-31)
  c.fill()
  c.stroke()
  c.fillStyle = near ? '#fffaff' : '#d4d2ed'
  c.beginPath()
  c.moveTo(-16,-44)
  c.quadraticCurveTo(0,-39,16,-44)
  c.lineTo(19,-31)
  c.quadraticCurveTo(11,-24,7,-29)
  c.quadraticCurveTo(0,-23,-7,-29)
  c.quadraticCurveTo(-13,-24,-19,-31)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  c.moveTo(-4,-25)
  c.quadraticCurveTo(5,-19,13,-25)
  c.lineTo(19,-18)
  c.quadraticCurveTo(4,-12,-4,-25)
  c.fill()
  c.stroke()
  c.strokeStyle = '#93b9fa'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(-15,-7)
  c.quadraticCurveTo(14,-3,34,-8)
  c.stroke()
  c.fillStyle = '#e7f4ff'
  c.beginPath()
  c.ellipse(26,-16,5,2,0,0,Math.PI*2)
  c.fill()
  c.restore()
}

export function foot(t: number): number {
  // The supporting shoe cancels exactly half a stride of horizontal travel.
  const span = 418 * 0.4
  return 244 + span * (t < 0.5 ? 0.25 - t : -0.25 * Math.cos((t - 0.5) * 2 * Math.PI))
}
export function lift(t: number): number {
  return t < 0.5 ? 0 : 14 * Math.pow(Math.sin(2 * Math.PI * t), 2)
}
export function bounce(t: number): number {
  return -4 * Math.pow(Math.sin(2 * Math.PI * t), 2)
}

@Component
export struct Whale {
  @Prop @Watch('paint') phase: number = 0
  @Prop @Watch('paint') side: number = 105
  private ctx: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true))
  private ready: boolean = false

  private paint(): void {
    if (!this.ready) return
    const c = this.ctx
    c.clearRect(0, 0, this.side, this.side)
    c.save()
    c.scale(this.side / 418, this.side / 418)
    const bob = bounce(this.phase)
    drawLeg(c, this.phase + 0.5, false, bob)
    drawLeg(c, this.phase, true, bob)
    c.restore()
  }

  @Builder
  part(w: number, h: number, top: number) {
    Stack({ alignContent: Alignment.TopStart }) {
      Image($r('app.media.whale_steps')).width(this.side * 3).height(this.side * 3)
        .objectFit(ImageFit.Fill).position({ x: -this.side, y: -this.side * (1 + top / 418) })
    }.clip(true).width(this.side * w / 418).height(this.side * h / 418)
      .position({ x: 0, y: (top + bounce(this.phase)) * this.side / 418 })
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      Canvas(this.ctx).width(this.side).height(this.side).onReady(() => {
        this.ready = true
        this.paint()
      })
      this.part(418, 312, 0)
      this.part(206, 42, 311)
    }.width(this.side).height(this.side)
  }
}
