import { readers } from '../core/Readers'
import { switchReader } from '../core/Skin'

@Component
export struct Portrait {
  @StorageLink('uniform') uniform: number = 0
  @Prop index: number = 0
  @Prop side: number = 108

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (this.index === 0) {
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

@Component
export struct Library {
  @StorageLink('reader') reader: number = -1
  done: () => void = () => {}

  @Builder
  bookRow(items: number[]) {
    Row() {
      ForEach(items, (index: number) => {
        Column({ space: 4 }) {
          Portrait({ index: index, side: 104 })
          Text(readers[index].name).fontSize(17).fontWeight(FontWeight.Bold)
            .fontColor(readers[index].accent)
          Text(readers[index].title).fontSize(12).fontColor('#5D5669')
        }.width('48.5%').padding({ top: 10, bottom: 12 }).borderRadius(19)
          .linearGradient({ angle: 165, colors: [[readers[index].tint, 0], ['#FFFFFF', 1]] })
          .border({ width: 2, color: this.reader === index ? readers[index].accent : '#FFFFFF' })
          .onClick(() => {
            if (this.reader !== index) switchReader(index)
            this.done()
          })
      })
    }.width('100%').justifyContent(FlexAlign.SpaceBetween)
  }

  build() {
    Column({ space: 12 }) {
      Text('龙王传说').fontSize(18).fontColor('#302A49').fontWeight(FontWeight.Bold)
      this.bookRow([0, 1])
      Text('诡秘之主').fontSize(18).fontColor('#302A49').fontWeight(FontWeight.Bold)
      this.bookRow([2, 3])
      this.bookRow([4, 5])
      this.bookRow([6])
      Text('轻触选择人物。回到首页可换问题，点问题直接发送，也可以接着问「然后呢」。每个人只记得自己在这个时期经历的事。')
        .fontColor('#716989').fontSize(13).lineHeight(20)
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
