import { tr } from '../core/Language'
import { readers } from '../core/Readers'
import { nextMobileReader } from '../core/MobileCast'
import { switchReader, switchPet } from '../core/Skin'
import { Composer } from './Stage'
import { expand, dismiss, bottom, openRainling, startChatResize, dragChatResize, finishChatResize } from '../core/Roam'
import { send, GREETING } from '../core/Chat'

@Entry
@Component
struct ChatPanel {
  @StorageLink('english') english:boolean=false
  @StorageLink('reader') reader:number=-1
  @StorageLink('whale') whale:boolean=false
  @StorageLink('speech') speech:string=GREETING
  @StorageLink('walk') walk:boolean=true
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
    }.width(44).height(44).accessibilityText(tr(edge < 0 ? '拖动左上角缩放聊天框' : '拖动右上角缩放聊天框',this.english))
      .onTouch((event: TouchEvent) => this.resizeTouch(edge, event))
  }

  build(){
    Column({ space: 4 }) {
      Row({ space: 6 }) {
        this.corner(-1)
        Row({space:6}){
        Text(tr(this.reader >= 0 ? readers[this.reader].name : (this.whale ? '蓝汐' : '霜星'),this.english))
          .fontWeight(FontWeight.Bold).fontSize(16).fontColor('#322747')
        Text(tr('拖动标题移动',this.english)).fontSize(12).fontColor('#776E8A')
        }.layoutWeight(1).height(44).justifyContent(FlexAlign.Center)
          .onTouch((event:TouchEvent)=>this.resizeTouch(2,event))
        this.corner(1)
      }.height(44).width('100%')
      Row() {
        if (this.reader >= 0) {
          Text(tr(this.walk ? '停下' : '散步',this.english)).fontColor(readers[this.reader].accent).fontSize(13)
            .onClick(() => { this.walk = !this.walk })
          Blank()
          Text(tr('下一位',this.english)).fontSize(13).fontColor('#413169')
            .onClick(() => switchReader(nextMobileReader(this.reader)))
        } else {
          Text(tr(this.whale ? '换龙娘' : '换鲸娘',this.english)).fontColor('#413169').fontSize(13)
            .onClick(() => switchPet(!this.whale))
          Blank()
          Text(tr(this.walk ? '停下' : '散步',this.english)).fontColor('#413169').fontSize(13)
            .onClick(() => { this.walk = !this.walk })
        }
        Blank()
        Button(tr('打开应用',this.english)).fontSize(13).height(28).padding({left:7,right:7})
          .backgroundColor('#6551AE').onClick(()=>{openRainling()})
        Blank()
        Text(tr('贴底',this.english)).fontColor('#413169').fontSize(13).onClick(() => bottom())
        Blank()
        Text(tr('收起',this.english)).fontColor('#413169').fontSize(13).onClick(() => expand(false))
        Blank()
        Text(tr('退出',this.english)).fontColor('#915153').fontSize(13).onClick(() => dismiss())
      }.width('100%').height(28).padding({ left: 8, right: 8 })
      Scroll() {
        Text(this.speech).fontSize(16).lineHeight(24).fontColor('#382954').width('100%')
          .padding({ left: 12, right: 12, top: 8, bottom: 8 })
      }.layoutWeight(1).width('100%').align(Alignment.TopStart).backgroundColor('#FFFFFF').borderRadius(14)
      Composer({ small: true, onSend: (text: string) => { send(text) } })
    }.width('100%').height('100%').backgroundColor('#FCF8F6FF')
      .padding({left: 6, right: 6, bottom: 8}).borderRadius(20)
  }
}
