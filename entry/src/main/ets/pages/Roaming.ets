import { Stage, Composer } from './Stage'
import { expand, dismiss, startDrag, drag } from '../core/Roam'
import { switchPet } from '../core/Skin'
import { send, GREETING } from '../core/Chat'

@Entry
@Component
struct Roaming {
  @StorageLink('expanded') expanded: boolean = false
  @StorageLink('walk') walk: boolean = true
  @StorageLink('whale') whale: boolean = false
  @StorageLink('speech') speech: string = GREETING
  @StorageLink('dragging') dragging: boolean = false
  @StorageLink('bubble') bubble: boolean = false
  @StorageLink('announcement') @Watch('announce') announcement: number = 0
  private hide: number = -1

  private announce(): void {
    if (this.expanded || this.dragging) return
    expand(true, true)
    clearTimeout(this.hide)
    this.hide = setTimeout(() => { if (this.bubble) expand(false) }, 8500)
  }
  aboutToDisappear(): void { clearTimeout(this.hide) }

  build() {
    Column() {
      if (this.bubble) {
        Text(this.speech).fontSize(14).lineHeight(20).fontColor('#382954').maxLines(2)
          .textOverflow({ overflow: TextOverflow.Ellipsis }).padding(10).borderRadius(16)
          .height(66).backgroundColor('#F9F8F5FF').onClick(() => expand(false))
      } else if (this.expanded) {
        Column({ space: 6 }) {
          Row() {
            Text(this.whale ? '换龙娘' : '换鲸娘').fontColor('#413169').fontSize(13)
              .onClick(() => switchPet(!this.whale))
            Blank()
            Text(this.walk ? '停下' : '散步').fontColor('#413169').fontSize(13)
              .onClick(() => { this.walk = !this.walk })
            Blank()
            Text('收起').fontColor('#413169').fontSize(13).onClick(() => expand(false))
            Blank()
            Text('退出').fontColor('#915153').fontSize(13).onClick(() => dismiss())
          }.width('100%').height(24)
          Scroll() {
            Text(this.speech).fontSize(14).lineHeight(19).fontColor('#382954').width('100%')
          }.layoutWeight(1)
          Composer({ small: true, onSend: (text: string) => { send(text) } })
        }.width('100%').height(134).backgroundColor('#F9F8F5FF').padding(10).borderRadius(18)
      }
      Stack() {
        Stage({ roaming: true }).hitTestBehavior(HitTestMode.None)
      }.width(108).height(108)
      .priorityGesture(GestureGroup(GestureMode.Exclusive,
        PanGesture({ distance: 5 })
          .onActionStart((event: GestureEvent) => {
            if (event.fingerList[0]) {
              this.dragging = true
              startDrag(event.fingerList[0])
            }
          })
          .onActionUpdate((event: GestureEvent) => { if (event.fingerList[0]) drag(event.fingerList[0]) })
          .onActionEnd(() => { this.dragging = false }).onActionCancel(() => { this.dragging = false }),
        TapGesture().onAction(() => { expand(!this.expanded) })
      ))
    }.width('100%').height('100%').backgroundColor(Color.Transparent)
  }
}
