import { track, progress, step } from '../core/Roam'
import { Motion } from '../core/Motion'
import { greet } from '../core/Chat'

@Component
export struct Stage {
  @Prop roaming: boolean = false
  @StorageLink('expanded') expanded: boolean = false
  @StorageLink('dragging') dragging: boolean = false
  @Prop @Watch('sync') live: boolean = true
  @StorageLink('walk') walk: boolean = true
  @StorageLink('skin') skin: string = ''
  @StorageLink('rows') rows: number = 3
  @StorageLink('whale') whale: boolean = false
  @StorageLink('pulse') @Watch('respond') pulse: number = 0
  @State frame: number = 0
  @State flip: boolean = false
  @State left: number = 0
  @State side: number = 120
  @State trackWidth: number = 0
  private motion: Motion = new Motion()
  private timer: number = -1
  private last: number = 0

  private respond(): void { this.motion.react(AppStorage.get<string>('action') || 'wave') }

  private update(): void {
    const now = Date.now()
    const distance = this.roaming ? track() : Math.max(0, this.trackWidth - this.side)
    if (this.roaming && (this.dragging || this.expanded)) this.motion.x = progress()
    this.motion.tick(now - this.last, distance, this.side, this.walk && (!this.roaming || (!this.dragging && !this.expanded)), this.rows !== 3)
    if (this.roaming && this.motion.walking) step(this.motion.x)
    this.last = now
    this.frame = this.motion.frame
    this.flip = this.motion.mirror
    this.left = this.roaming ? 0 : Math.round(distance * this.motion.x)
  }

  private sync(): void {
    this.stop()
    if (this.live) {
      this.last = Date.now()
      this.update()
      this.timer = setInterval(() => this.update(), 50)
    }
  }

  private stop(): void {
    if (this.timer >= 0) clearInterval(this.timer)
    this.timer = -1
  }
  aboutToAppear(): void { if (this.roaming) this.motion.x = progress(); this.sync() }
  aboutToDisappear(): void { this.stop() }

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Ellipse().width(this.side * 0.54).height(this.side * 0.065).fill(this.roaming ? '#00000000' : '#29544599')
        .translate({ x: this.left + this.side * 0.23 })
      Stack({ alignContent: Alignment.TopStart }) {
        if (this.rows === 3) {
          Image(this.whale ? $r('app.media.whale') : $r('app.media.dragon')).objectFit(ImageFit.Fill)
            .width(this.side * 3).height(this.side * 3)
            .position({ x: -(this.frame % 3) * this.side,
              y: -Math.floor(this.frame / 3) * this.side + (this.whale && this.frame >= 6 ? this.side * 0.045 : 0) })
        } else {
          Image(this.skin).objectFit(ImageFit.Fill)
            .width(this.side * 8 * 192 / 208).height(this.side * this.rows)
            .position({ x: -(this.frame % 8) * 192 / 208 * this.side,
              y: -Math.floor(this.frame / 8) * this.side })
        }
      }
      .width(this.rows === 3 ? this.side : this.side * 192 / 208).height(this.side).clip(true)
      .scale({ x: this.flip ? -1 : 1, y: 1 }).translate({ x: this.left, y: -2 })
      .onClick(() => { if (!this.roaming) greet() }).accessibilityText('和桌宠打招呼')
    }
    .width('100%').height('100%').clip(true)
    .onAreaChange((_, area) => {
      this.trackWidth = Number(area.width)
      this.side = Math.max(1, Math.floor(Math.min(this.trackWidth * (this.roaming ? 1 : 0.68), Number(area.height) - 3, 220)))
      this.update()
    })
  }
}

@Component
export struct Composer {
  @Prop small: boolean = false
  @StorageLink('busy') busy: boolean = false
  @State text: string = ''
  private submit(): void {
    if (this.busy || !this.text.trim()) return
    this.onSend(this.text)
    this.text = ''
  }
  onSend: (text: string) => void = () => {}

  build() {
    Row({ space: 6 }) {
      TextInput({ text: this.text, placeholder: this.small ? '聊一聊' : '说点什么…' })
        .layoutWeight(1).height(this.small ? 30 : 44).backgroundColor('#FFFFFF')
        .fontColor('#322747').placeholderColor('#88819A').fontSize(this.small ? 12 : 15)
        .padding({ left: this.small ? 9 : 16, right: 5 }).maxLength(1500)
        .onChange((value) => { this.text = value }).enterKeyType(EnterKeyType.Send)
        .onSubmit(() => this.submit())
      Button('↑').fontSize(this.small ? 18 : 24).fontColor(Color.White)
        .width(this.small ? 30 : 44).height(this.small ? 30 : 44).padding(0)
        .backgroundColor('#6852B7').enabled(!this.busy && this.text.trim().length > 0)
        .onClick(() => this.submit()).accessibilityText('发送')
    }.width('100%')
  }
}
