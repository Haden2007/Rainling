import { PadCalc } from './PadCalc'
import { switchReader } from '../core/Skin'
import { readers } from '../core/Readers'
import { Stage, Composer } from './Stage'
import { expand, dismiss, startDrag, drag, bottom, startChatResize, dragChatResize, finishChatResize } from '../core/Roam'
import { switchPet } from '../core/Skin'
import { send, GREETING } from '../core/Chat'

@Entry
@Component
struct Roaming {
  @StorageLink('calcHost') calcHost: string = ''
  @StorageLink('reader') reader: number = -1
  @StorageLink('touchPose') touchPose: number = 0
  @StorageLink('pressed') pressed: boolean = false
  @StorageLink('petSide') petSide: number = 108
  @StorageLink('petShift') petShift: number = 0
  private hold: number = -1
  private finger: number = -1
  private downX: number = 0
  private downY: number = 0
  private touch(event: TouchEvent): void {
    const point = event.changedTouches[0]
    if (event.type === TouchType.Cancel) {
      clearTimeout(this.hold)
      this.finger = -1
      this.dragging = false
      this.releaseTouch()
      return
    }
    if (!point) return
    if (event.type === TouchType.Down && this.finger === -1) {
      clearTimeout(this.waitTap)
      this.pressed = true
      this.finger = point.id
      this.downX = point.displayX
      this.downY = point.displayY
      if (!this.expanded) {
        this.hold = setTimeout(() => {
          if (this.finger < 0 || this.expanded) return
          startDrag(this.downX, this.downY)
          this.dragging = true
        }, 380)
      }
    } else if (this.finger === point.id) {
      if (this.dragging) drag(point.displayX, point.displayY)
      else if (Math.abs(point.displayX - this.downX) + Math.abs(point.displayY - this.downY) > 10) {
        clearTimeout(this.hold)
      }
      if (event.type === TouchType.Up) {
        clearTimeout(this.hold)
        this.finger = -1
        this.dragging = false
        this.releaseTouch()
      }
    }
  }
  private resizeFinger: number = -1
  private resizeTouch(edge: number, event: TouchEvent): void {
    const point = event.changedTouches[0]
    if (event.type === TouchType.Cancel) {
      this.resizeFinger = -1
      finishChatResize()
      return
    }
    if (!point) return
    if (event.type === TouchType.Down && this.resizeFinger < 0) {
      this.resizeFinger = point.id
      startChatResize(edge, point.displayX, point.displayY)
    } else if (point.id === this.resizeFinger) {
      dragChatResize(point.displayX, point.displayY)
      if (event.type === TouchType.Up) {
        this.resizeFinger = -1
        finishChatResize()
      }
    }
  }

  @Builder
  corner(edge: number) {
    Stack() {
      Text(edge < 0 ? '↖' : '↗').fontSize(21).fontWeight(FontWeight.Medium).fontColor('#6348AD')
        .textAlign(TextAlign.Center).width(30).height(30).borderRadius(11).backgroundColor('#EDE7FF')
    }.width(44).height(44).accessibilityText(edge < 0 ? '拖动左上角缩放聊天框' : '拖动右上角缩放聊天框')
      .onTouch((event: TouchEvent) => this.resizeTouch(edge, event))
  }

  private waitTap: number = -1
  private releaseTouch(): void {
    clearTimeout(this.waitTap)
    this.waitTap = setTimeout(() => { this.pressed = false }, 350)
  }

  @StorageLink('expanded') expanded: boolean = false
  @StorageLink('walk') walk: boolean = true
  @StorageLink('whale') whale: boolean = false
  @StorageLink('speech') speech: string = GREETING
  @StorageLink('dragging') dragging: boolean = false
  @StorageLink('bubble') bubble: boolean = false
  @StorageLink('announcement') @Watch('announce') announcement: number = 0
  @StorageLink('tailX') tailX: number = 120
  private hide: number = -1
  private chat(): void {
    clearTimeout(this.hide)
    expand(true, false)
  }

  private announce(): void {
    if ((this.expanded && !this.bubble) || this.dragging) return
    expand(true, true)
    clearTimeout(this.hide)
    this.hide = setTimeout(() => { if (this.bubble) expand(false) }, 12000)
  }
  aboutToDisappear(): void { clearTimeout(this.hide); clearTimeout(this.hold); clearTimeout(this.waitTap); this.pressed = false; this.dragging = false }

  build() {
    Column() {
      if (this.bubble) {
        Stack({ alignContent: Alignment.TopStart }) {
          Row().width(13).height(13).backgroundColor('#FFFCFAFF')
            .rotate({ angle: 45 }).position({ x: this.tailX, y: 72 })
          Text(this.speech).fontSize(14).lineHeight(20).fontColor('#382954').maxLines(3)
            .textOverflow({ overflow: TextOverflow.Ellipsis }).padding({ left: 14, right: 14, top: 8, bottom: 8 })
            .width('100%').height(79).borderRadius(19).backgroundColor('#FFFCFAFF')
            .border({ width: 1, color: '#E3DAF5' })
        }.width('100%').height(90).onClick(() => this.chat())
      } else if (this.expanded && this.calcHost === 'float') {
        PadCalc()
      } else if (this.expanded) {
        Column({ space: 4 }) {
          Row({ space: 6 }) {
            this.corner(-1)
            Blank()
            Text(this.reader >= 0 ? readers[this.reader].name : (this.whale ? '蓝汐' : '霜星'))
              .fontWeight(FontWeight.Bold).fontSize(16).fontColor('#322747')
            Text('拖动两角缩放').fontSize(12).fontColor('#766C90')
            Blank()
            this.corner(1)
          }.height(44).width('100%')
          Row() {
            if (this.reader >= 0) {
              Text(this.walk ? '停下' : '散步').fontColor(readers[this.reader].accent).fontSize(13)
                .onClick(() => { this.walk = !this.walk })
              Blank()
              Text('下一位').fontSize(13).fontColor('#413169')
                .onClick(() => switchReader((this.reader + 1) % readers.length))
            } else {
              Text(this.whale ? '换龙娘' : '换鲸娘').fontColor('#413169').fontSize(13)
                .onClick(() => switchPet(!this.whale))
              Blank()
              Text(this.walk ? '停下' : '散步').fontColor('#413169').fontSize(13)
                .onClick(() => { this.walk = !this.walk })
            }
            Blank()
            Text('计算').fontColor('#6551AE').fontSize(13).fontWeight(FontWeight.Medium)
              .onClick(() => {
                AppStorage.setOrCreate('fromPet', true)
                send('打开计算器')
              })
            Blank()
            Text('贴底').fontColor('#413169').fontSize(13).onClick(() => bottom())
            Blank()
            Text('收起').fontColor('#413169').fontSize(13).onClick(() => expand(false))
            Blank()
            Text('退出').fontColor('#915153').fontSize(13).onClick(() => dismiss())
          }.width('100%').height(28).padding({ left: 8, right: 8 })
          Scroll() {
            Text(this.speech).fontSize(16).lineHeight(24).fontColor('#382954').width('100%')
              .padding({ left: 12, right: 12, top: 8, bottom: 8 })
          }.layoutWeight(1).width('100%').align(Alignment.TopStart).backgroundColor('#FFFFFF').borderRadius(14)
          Composer({ small: true, onSend: (text: string) => { send(text) } })
        }.width('100%').layoutWeight(1).backgroundColor('#FCF8F6FF')
          .padding({left: 6, right: 6, bottom: 8}).borderRadius(20)
      }
      Stack() {
        Stage({ roaming: true }).hitTestBehavior(HitTestMode.None)
      }.width(this.petSide).height(this.petSide)
      .translate({ x: this.petShift })
      .onTouch((event: TouchEvent) => this.touch(event))
      .priorityGesture(GestureGroup(GestureMode.Exclusive,
        LongPressGesture({ duration: 380, repeat: false }).onAction(() => {}),
        TapGesture({ count: 2 }).onAction(() => {
          this.pressed = false
          this.chat()
        }),
        TapGesture({ count: 1 }).onAction(() => {
          this.pressed = false
          this.touchPose++
        })
      ))
    }.width('100%').height('100%').backgroundColor(Color.Transparent)
  }
}
