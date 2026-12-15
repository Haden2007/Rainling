import { costume, names } from '../core/Friends'

@Component
export struct Portrait {
  @StorageLink('uniform') uniform: number = 0
  @Prop index: number = 0
  @Prop side: number = 38

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      Image($r('app.media.faces21')).width(this.side * 4).height(this.side * 3)
        .objectFit(ImageFit.Fill).draggable(false)
        .position({
          x: -(costume(this.index, this.uniform) % 4) * this.side,
          y: -Math.floor(costume(this.index, this.uniform) / 4) * this.side
        })
    }.width(this.side).height(this.side).clip(true).accessibilityText(names[this.index])
  }
}

