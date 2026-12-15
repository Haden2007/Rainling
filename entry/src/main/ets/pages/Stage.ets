import { Whale } from './Whale'
import { Lift } from './Lift'
import { track, progress, step } from '../core/Roam'
import { Motion } from '../core/Motion'
import { greet } from '../core/Chat'

@Component
export struct Stage {
  @Prop roaming: boolean = false
  @Prop previewSize: boolean = false
  @StorageLink('reader') @Watch('newCast') reader: number = -1
  private newCast(): void {
    this.motion = new Motion()
    if (this.roaming) this.motion.x = progress()
    this.update()
  }
  @StorageLink('expanded') expanded: boolean = false
  @StorageLink('dragging') dragging: boolean = false
  @Prop @Watch('sync') live: boolean = true
  @StorageLink('petSide') @Watch('alignPet') petSide: number = 108
  private alignPet(): void { if (this.roaming) this.motion.x = progress() }
  @StorageLink('walkGap') gap: number = 45
  @StorageLink('aiWalk') aiWalk: boolean = false
  @StorageLink('aiGap') aiGap: number = 0
  @State beat: number = 0
  private held: boolean = false
  @StorageLink('walk') walk: boolean = true
  @StorageLink('skin') skin: string = ''
  @StorageLink('rows') rows: number = 3
  @StorageLink('whale') whale: boolean = false
  @StorageLink('touchPose') @Watch('tapPose') touchPose: number = 0
  @StorageLink('pressed') pressed: boolean = false
  private tapPose(): void { this.motion.tap() }
  @StorageLink('pulse') @Watch('respond') pulse: number = 0
  @State cycle: number = 0
  @State frame: number = 0
  @State guest: number = 0
  @State flip: boolean = false
  @State left: number = 0
  @State side: number = 120
  @State trackWidth: number = 0
  private motion: Motion = new Motion()
  private timer: number = -1
  private last: number = 0

  private footOffset(): number {
    if (this.reader >= 0 || (this.roaming && this.dragging)) return 0
    if (!this.roaming && this.rows !== 3) return -2
    if (this.rows !== 3) return 0
    const baseline = this.roaming ? 417 : 405
    if (this.whale && this.frame >= 3 && this.frame <= 8) return this.side * (baseline - 394) / 418
    const feet = this.whale ? [405,405,405,392,393,394,396,396,394,402,392,401] :
      [403,403,403,396,396,395,394,394,393,401,397,401]
    return this.side * (baseline - (feet[this.frame] || 403)) / 418
  }

  private atlas(): Resource {
    if (this.frame >= 3) return this.whale ? $r('app.media.whale_steps') : $r('app.media.dragon_steps')
    return this.whale ? $r('app.media.whale') : $r('app.media.dragon')
  }

  private castAtlas(): Resource {
    switch (this.reader) {
      case 0: return $r('app.media.guest_0')
      case 1: return $r('app.media.guest_1')
      case 2: return $r('app.media.guest_2')
      case 3: return $r('app.media.guest_3')
      case 4: return $r('app.media.guest_4')
      case 6: return $r('app.media.guest_6')
      default: return $r('app.media.guest_5')
    }
  }
  private respond(): void {
    const action = AppStorage.get<string>('action') || 'wave'
    if (action === 'touch') this.motion.tap(true)
    else this.motion.react(action)
  }

  private update(): void {
    const now = Date.now()
    const distance = this.roaming ? track() : Math.max(0, this.trackWidth - this.side)
    if (this.roaming && (this.dragging || this.expanded || this.pressed)) this.motion.x = progress()
    if (this.roaming) {
      if (this.dragging) this.beat = (now % 960) * Math.PI / 240
      if (this.held && !this.dragging) {
        this.motion.x = progress()
        this.motion.dropped()
      }
      this.held = this.dragging
    }
    this.motion.tick(now - this.last, distance, this.side, this.walk && !this.previewSize && (!this.roaming || (!this.dragging && !this.expanded && !this.pressed)), this.reader < 0 && this.rows !== 3, this.aiWalk && this.aiGap ? this.aiGap : this.gap)
    if (this.roaming && this.motion.walking) step(this.motion.x)
    this.last = now
    this.frame = this.motion.frame
    if (this.reader >= 0) this.guest = this.motion.guestFrame(this.roaming && this.dragging, this.reader === 6)
    if (this.whale && this.motion.walking) this.cycle = this.motion.cycle
    this.flip = this.reader !== 6 && this.motion.mirror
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
        if (this.reader >= 0) {
          Image(this.castAtlas()).objectFit(ImageFit.Fill)
            .width(this.side * 8).height(this.side * 10)
            .position({ x: -(this.guest % 8) * this.side, y: -Math.floor(this.guest / 8) * this.side })
        } else if (this.roaming && this.dragging && this.rows === 3) {
          Lift({ whale: this.whale, side: this.side, beat: this.beat })
        } else if (this.rows === 3 && this.whale && this.frame >= 3 && this.frame <= 8) {
          Whale({ phase: this.cycle, side: this.side })
        } else if (this.rows === 3) {
          Image(this.atlas()).objectFit(ImageFit.Fill)
            .width(this.side * 3).height(this.side * 3)
            .position({ x: -(this.frame % 3) * this.side,
              y: -Math.floor((this.frame % 9) / 3) * this.side })
        } else {
          Image(this.skin).objectFit(ImageFit.Fill)
            .width(this.side * 8 * 192 / 208).height(this.side * this.rows)
            .position({ x: -(this.frame % 8) * 192 / 208 * this.side,
              y: -Math.floor(this.frame / 8) * this.side })
        }
      }
      .width(this.reader >= 0 || this.rows === 3 ? this.side : this.side * 192 / 208).height(this.side).clip(true)
      .scale({ x: this.flip ? -1 : 1, y: 1 }).translate({ x: this.left, y: this.footOffset() })
      .onClick(() => { if (!this.roaming) { greet(); if (this.reader < 0) this.motion.tap() } }).accessibilityText('和桌宠打招呼')
    }
    .width('100%').height('100%').clip(true)
    .onAreaChange((_, area) => {
      this.trackWidth = Number(area.width)
      this.side = Math.max(1, Math.floor(Math.min(this.trackWidth * ((this.roaming || this.previewSize) ? 1 : 0.68), Number(area.height) - 3, 220)))
      this.update()
    })
  }
}

@Component
export struct Composer {
  @Prop small: boolean = false
  @StorageLink('busy') busy: boolean = false
  @StorageLink('reader') @Watch('discardText') reader: number = -1
  private discardText(): void { this.text = '' }
  @StorageLink('draft') draft: string = ''
  @State text: string = ''
  aboutToAppear(): void { if (this.small) this.text = this.draft }
  aboutToDisappear(): void { AppStorage.setOrCreate('typing', false) }
  private submit(): void {
    if (this.busy || !this.text.trim()) return
    AppStorage.setOrCreate('fromPet', this.small)
    if (this.small) this.draft = ''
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
        .onFocus(() => { AppStorage.setOrCreate('typing', true) })
        .onBlur(() => { AppStorage.setOrCreate('typing', false) })
        .onChange((value) => {
          this.text = value
          if (this.small) this.draft = value
        }).enterKeyType(EnterKeyType.Send)
        .onSubmit(() => this.submit())
      Button('↑').fontSize(this.small ? 18 : 24).fontColor(Color.White)
        .width(this.small ? 30 : 44).height(this.small ? 30 : 44).padding(0)
        .backgroundColor('#6852B7').enabled(!this.busy && this.text.trim().length > 0)
        .onClick(() => this.submit()).accessibilityText('发送')
    }.width('100%')
  }
}

