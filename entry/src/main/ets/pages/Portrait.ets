import { readers } from '../core/Readers'


@Component
export struct Portrait {
  @StorageLink('uniform') uniform: number = 0
  @Prop index: number = 0
  @Prop side: number = 108

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (this.index === 7) {
        Image($r('app.media.guyue')).width(this.side).height(this.side).objectFit(ImageFit.Contain).draggable(false)
      } else if (this.index === 0) {
        Image(this.uniform === 1 ? $r('app.media.suit_1') : this.uniform === 2 ? $r('app.media.suit_2') : $r('app.media.suit_0'))
          .width(this.side).height(this.side).objectFit(ImageFit.Contain).draggable(false)
      } else if (this.index === 6) {
        Image($r('app.media.amon')).width(this.side).height(this.side).objectFit(ImageFit.Contain).draggable(false)
      } else {
        Image($r('app.media.bookplate')).width(this.side * 3).height(this.side * 2)
        .objectFit(ImageFit.Fill).draggable(false)
        .position({ x: -(this.index % 3) * this.side, y: -Math.floor(this.index / 3) * this.side })
      }
    }.width(this.side).height(this.side).clip(true)
      .accessibilityText(this.index >= 0 ? readers[this.index].name : '')
  }
}

