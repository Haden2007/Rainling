import { Playground } from '../core/Playground'
import { SwingSeat } from './SwingSeat'
import { updatePlay, updateGroup, dropLead, track, progress, step } from '../core/Roam'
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
  @StorageLink('uniform') uniform: number = 0
  private held: boolean = false
  @StorageLink('walk') walk: boolean = true
  @StorageLink('skin') skin: string = ''
  @StorageLink('rows') rows: number = 3
  @StorageLink('whale') whale: boolean = false
  @StorageLink('touchPose') @Watch('tapPose') touchPose: number = 0
  @StorageLink('pressed') pressed: boolean = false
  private play:Playground=new Playground()
  private resumeAt:number=0
  @State angle:number=0
  @State swing:boolean=false
  private tapPose(): void { this.resumeAt=Date.now()+1950; this.motion.tap(this.reader>=0||this.rows === 3) }
  @StorageLink('pulse') @Watch('respond') pulse: number = 0
  @State frame: number = 0
  @State guest: number = 0
  @State left: number = 0
  @State side: number = 120
  @State trackWidth: number = 0
  private motion: Motion = new Motion()
  private timer: number = -1
  private last: number = 0

  private castAtlas(): Resource {
    if (this.reader < 0) return this.whale ? $r('app.media.guest_8') : $r('app.media.guest_7')
    if (this.reader === 0 && this.uniform === 1) return $r('app.media.guest_9')
    if (this.reader === 0 && this.uniform === 2) return $r('app.media.guest_10')
    switch (this.reader) {
      case 0: return $r('app.media.guest_0')
      case 1: return $r('app.media.guest_1')
      case 2: return $r('app.media.guest_2')
      case 3: return $r('app.media.guest_3')
      case 4: return $r('app.media.guest_4')
      case 7: return $r('app.media.guest_11')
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
      if (this.held && !this.dragging) {
        this.motion.x = progress()
        this.motion.dropped()
        dropLead()
      }
      if(this.dragging)this.play.release()
      this.held = this.dragging
    }
    const meeting=this.roaming&&updateGroup(now-this.last,this.motion,this.dragging||this.pressed,this.walk,this.aiWalk&&this.aiGap?this.aiGap:this.gap,this.play.phase!=='')
    const playing=this.roaming&&!this.dragging&&now>=this.resumeAt&&updatePlay(this.play,now-this.last,this.motion,
      this.pressed||meeting||!!AppStorage.get<boolean>('busy'),this.walk,this.aiWalk&&this.aiGap?this.aiGap:this.gap)
    this.angle=playing?this.play.angle:0
    this.swing=playing&&this.play.phase==='swing'
    this.motion.tick(now - this.last, distance, this.side, !playing&&!meeting&&this.walk && !this.previewSize && (!this.roaming || (!this.dragging && !this.expanded && !this.pressed)), this.reader < 0 && this.rows !== 3, this.aiWalk && this.aiGap ? this.aiGap : this.gap)
    if (this.roaming && this.motion.walking) step(this.motion.x)
    this.last = now
    this.frame = this.motion.frame
    this.guest = playing ? this.play.frame : this.motion.guestFrame(this.roaming && this.dragging)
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
        if(this.swing){ SwingSeat({ side:this.side }) }
        Stack({alignContent:Alignment.TopStart}){
        if (this.reader >= 0 || this.rows === 3) {
          Image(this.castAtlas()).objectFit(ImageFit.Fill)
            .width(this.side * 8).height(this.side * 16)
            .position({ x: -(this.guest % 8) * this.side, y: -Math.floor(this.guest / 8) * this.side })
        } else {
          Image(this.skin).objectFit(ImageFit.Fill)
            .width(this.side * 8 * 192 / 208).height(this.side * this.rows)
            .position({ x: -(this.frame % 8) * 192 / 208 * this.side,
              y: -Math.floor(this.frame / 8) * this.side })
        }
        }.width('100%').height('100%').clip(true)
        .scale({ x:this.swing?.74:1, y:this.swing?.74:1 })
        .translate({y:this.swing?this.side*.015:0})
      }
      .rotate({angle:this.angle,centerX:'50%',centerY:this.swing?'0%':'50%'})
      .width(this.reader >= 0 || this.rows === 3 ? this.side : this.side * 192 / 208).height(this.side).clip(true)
      .translate({ x: this.left, y: 0 })
      .onClick(() => { if (!this.roaming) { greet(); if (this.reader < 0) this.motion.tap(this.rows === 3) } }).accessibilityText('和桌宠打招呼')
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
        .layoutWeight(1).height(this.small ? 40 : 44).backgroundColor('#FFFFFF')
        .fontColor('#322747').placeholderColor('#88819A').fontSize(15)
        .padding({ left: this.small ? 12 : 16, right: 5 }).maxLength(1500)
        .onFocus(() => { AppStorage.setOrCreate('typing', true) })
        .onBlur(() => { AppStorage.setOrCreate('typing', false) })
        .onChange((value) => {
          this.text = value
          if (this.small) this.draft = value
        }).enterKeyType(EnterKeyType.Send)
        .onSubmit(() => this.submit())
      Button('↑').fontSize(this.small ? 21 : 24).fontColor(Color.White)
        .width(this.small ? 40 : 44).height(this.small ? 40 : 44).padding(0)
        .backgroundColor('#6852B7').enabled(!this.busy && this.text.trim().length > 0)
        .onClick(() => this.submit()).accessibilityText('发送')
    }.width('100%')
  }
}

