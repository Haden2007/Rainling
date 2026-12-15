// The two shoes hinge independently below the hem. Keep the tail and skirt on the torso.
@Component
export struct Lift {
  @Prop whale: boolean = false
  @Prop side: number = 105
  @Prop beat: number = 0

  @Builder
  piece(left: number, top: number, width: number, height: number, angle: number) {
    Stack({ alignContent: Alignment.TopStart }) {
      Image(this.whale ? $r('app.media.whale_steps') : $r('app.media.dragon_steps'))
        .width(this.side * 3).height(this.side * 3).objectFit(ImageFit.Fill)
        .position({ x: -(2 + left / 418) * this.side, y: -top * this.side / 418 })
    }.width(width * this.side / 418).height(height * this.side / 418).clip(true)
      .rotate({ angle: angle, centerX: '50%', centerY: '0%' })
      .position({ x: left * this.side / 418, y: top * this.side / 418 })
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      Stack({ alignContent: Alignment.TopStart }) {
        if (this.whale) {
          this.piece(0, 336, 191, 79, 0)
          this.piece(268, 336, 150, 79, 0)
          this.piece(192, 333, 37, 75, 14 + 18 * Math.sin(this.beat))
          this.piece(229, 333, 38, 75, -14 + 18 * Math.sin(this.beat))
        } else {
          this.piece(0, 334, 204, 80, 0)
          this.piece(270, 334, 148, 80, 0)
          this.piece(204, 331, 33, 78, 14 + 18 * Math.sin(this.beat))
          this.piece(237, 331, 33, 78, -14 + 18 * Math.sin(this.beat))
        }
        this.piece(0, 0, 418, this.whale ? 337 : 335, 0)
      }.width('100%').height('100%')
        .scale({ x: 0.88, y: 0.88 })
        .rotate({ angle: 7 * Math.sin(this.beat / 2), centerX: '50%', centerY: '16%' })
        .translate({ y: 2 * Math.cos(this.beat) })
      Text('✦').fontColor('#FFC54B').fontSize(17)
        .position({ x: '5%', y: 12 + 4 * Math.cos(this.beat) })
      Ellipse().width(5).height(10).fill('#8DE5FF').stroke('#5267A5').strokeWidth(1)
        .rotate({ angle: 32 }).position({ x: '89%', y: 18 + 5 * Math.sin(this.beat) })
    }.width(this.side).height(this.side)
  }
}
