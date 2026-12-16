import { costume } from '../core/Friends'
import { RigCanvas } from './RigCanvas'
import { Skeleton, rigged } from '../core/Skeleton'
import { tr } from '../core/Language'
import { Playground } from '../core/Playground'
import { SwingSeat } from './SwingSeat'
import { authorizeFloatVoice, updatePlay, updateGroup, dropLead, track, progress, step } from '../core/Roam'
import { Motion, petCommand } from '../core/Motion'
import { mobileMask } from '../core/MobileCast'
import { journalOf } from '../core/Choices'
import { common } from '@kit.AbilityKit'
import { micGranted, VoiceCommand } from '../core/VoiceCommand'
import { greet, stopRequest, performPetCommand } from '../core/Chat'

@Component
export struct Stage {
  @StorageLink('bones') @Watch('sync') bones:boolean=true
  @Prop @Watch('tryAction') trial:string=''
  @State parts:number[][]=[]
  private rig:Skeleton=new Skeleton()
  private tryAction():void{if(this.previewSize&&this.trial)this.motion.react(this.trial.split(':')[0])}
  private rigSlot():number{return this.reader<0&&this.rows!==3?-1:costume(this.reader>=0?this.reader+2:(this.whale?1:0),this.uniform)}
  @Prop @Watch('trackLook') gaze:string=''
  private trackLook():void{
    const xy=this.gaze.split(',')
    if(this.dragging&&xy.length>=5)this.motion.pull(Number(xy[3]),Number(xy[4]))
    else this.motion.look(Number(xy[0]),Number(xy[1]))
  }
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
  @StorageLink('stillSeconds') gap: string = '60'
  @StorageLink('aiWalk') aiWalk: boolean = false
  @StorageLink('aiGap') aiGap: number = 0
  @StorageLink('uniform') @Watch('sync') uniform: number = 0
  private wasAsleep:boolean=false
  private held: boolean = false
  @StorageLink('walk') walk: boolean = true
  @StorageLink('skin') skin: string = ''
  @StorageLink('rows') rows: number = 3
  @StorageLink('whale') whale: boolean = false
  @StorageLink('touchPose') @Watch('tapPose') touchPose: number = 0
  @StorageLink('pressed') pressed: boolean = false
  @StorageLink('manualDesk') manualDesk:string=''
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
  @StorageLink('saver') @Watch('sync') saver:boolean=false
  private last: number = 0
  private nextRhythm:number=0

  private respond(): void {
    const action = AppStorage.get<string>('action') || 'wave'
    if(AppStorage.get<boolean>('proactive')&&(this.motion.sleeping()||!this.motion.readyToAct()))return
    if(action==='voiceOnly'){
      this.motion.say(AppStorage.get<string>('speech')||'')
      return
    }
    if(action!=='rest'&&!AppStorage.get<boolean>('proactive')){
      this.play.release()
      this.resumeAt=Date.now()+1950
      if(this.roaming)this.motion.x=progress()
    }
    if (action === 'touch') this.motion.tap(true)
    else this.motion.react(action)
    if(action!=='rest')this.motion.say(AppStorage.get<string>('speech')||'')
  }

  private update(): void {
    const now = Date.now()
    if(mobileMask===3){
      Motion.life=true
      this.motion.actor=this.whale?1:0
      if(now>=this.nextRhythm){
        this.nextRhythm=now+10000
        Motion.hour=new Date(now).getHours()
        Motion.feelings=[journalOf(0).mood(now),journalOf(1).mood(now)]
      }
    }
    const distance = this.roaming ? track() : Math.max(0, this.trackWidth - this.side)
    if (this.roaming && (this.dragging || (this.expanded&&!this.motion.directing()) || this.pressed)) this.motion.x = progress()
    if (this.roaming) {
      if (this.held && !this.dragging) {
        this.motion.x = progress()
        this.motion.dropped()
        dropLead()
      }
      if(this.dragging)this.play.release()
      this.held = this.dragging
    }
    const asleep=this.motion.sleeping()
    if(asleep)this.play.release()
    if(this.roaming&&asleep!==this.wasAsleep){
      this.wasAsleep=asleep
      AppStorage.setOrCreate('petAsleep',asleep)
    }
    const delay=Math.max(Number(this.gap)||60,this.aiWalk?this.aiGap:0)
    Motion.stillSeconds=delay
    const directed=this.motion.directing()
    const meeting=this.roaming&&updateGroup(now-this.last,this.motion,this.dragging||this.pressed,this.walk,delay,directed||asleep||this.play.phase!=='')
    this.play.acrobatics=this.bones&&rigged(this.rigSlot())
    const playing=this.roaming&&!directed&&!asleep&&!this.dragging&&now>=this.resumeAt&&updatePlay(this.play,now-this.last,this.motion,
      this.pressed||meeting||!!AppStorage.get<boolean>('busy'),this.walk,delay)
    this.angle=playing?this.play.angle:0
    this.swing=playing&&this.play.phase==='swing'
    this.motion.tick(now - this.last, distance, this.side, !playing&&!meeting&&this.walk && this.manualDesk!=='mark' && !this.previewSize && (!this.roaming || (!this.dragging && !this.expanded && !this.pressed)), this.reader < 0 && this.rows !== 3, delay,this.dragging||this.pressed||this.manualDesk==='mark'||this.previewSize)
    if (this.roaming && (this.motion.walking||this.motion.partner!==0||(directed&&!this.dragging&&!this.pressed))) step(this.motion.x)
    this.last = now
    this.frame = this.motion.frame
    const slot=this.rigSlot()
    if(this.bones&&rigged(slot))this.parts=playing&&this.play.phase?this.rig.play(slot,this.motion,this.play):this.rig.solve(slot,this.motion,this.roaming&&this.dragging)
    else if(this.parts.length)this.parts=[]
    this.guest = playing ? this.play.frame : this.motion.guestFrame(this.roaming && this.dragging)
    this.left = this.roaming ? 0 : Math.round(distance * this.motion.x)
  }

  private sync(): void {
    this.stop()
    if (this.live) {
      this.last = Date.now()
      this.update()
      this.timer = setInterval(() => this.update(), this.saver?84:this.bones&&rigged(this.rigSlot())?(this.roaming?33:17):50)
    }
  }

  private stop(): void {
    if (this.timer >= 0) clearInterval(this.timer)
    this.timer = -1
  }
  aboutToAppear(): void { if (this.roaming) this.motion.x = progress(); this.sync() }
  aboutToDisappear(): void { this.stop();if(this.roaming)AppStorage.setOrCreate('petAsleep',false) }

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Ellipse().width(this.side * 0.54).height(this.side * 0.065).fill(this.roaming ? '#00000000' : '#29544599')
        .translate({ x: this.left + this.side * 0.23 })
      Stack({ alignContent: Alignment.TopStart }) {
        if(this.swing){ SwingSeat({ side:this.side }) }
        Stack({alignContent:Alignment.TopStart}){
        if (this.reader >= 0 || this.rows === 3) {
          RigCanvas({side:this.side,slot:this.rigSlot(),parts:this.parts,frame:this.guest})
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
      .onTouch((event:TouchEvent)=>{
        const p=event.changedTouches[0]
        if(!this.roaming&&p&&this.side>0&&event.type!==TouchType.Cancel){
          this.motion.look(p.x/this.side,p.y/this.side)
        }
      })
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
  @StorageLink('english') english:boolean=false
  @Prop small: boolean = false
  @StorageLink('busy') busy: boolean = false
  @StorageLink('reader') @Watch('discardText') reader: number = -1
  @StorageLink('whale') @Watch('cancelMic') currentWhale:boolean=false
  @StorageLink('front') @Watch('visibilityChanged') foreground:boolean=false
  @State listening:boolean=false
  @State micHint:string=''
  private input:TextInputController=new TextInputController()
  private mic:VoiceCommand=new VoiceCommand()
  private visibilityChanged():void {if(!this.small&&!this.foreground)this.cancelMic()}
  private cancelMic():void {this.mic.cancel();this.listening=false;this.micHint=''}
  private discardText(): void { this.cancelMic();this.text = '' }
  private listen():void {
    if(this.listening){this.cancelMic();return}
    this.input.stopEditing()
    const context=this.getUIContext().getHostContext() as common.UIAbilityContext
    if(this.small&&!micGranted(context)){
      this.micHint=this.english?'Allow in Rainling':'请在应用内授权'
      authorizeFloatVoice(this.english)
      return
    }
    this.listening=true
    this.mic.start(context,this.english,
      (msg:string)=>{this.micHint=msg},(words:string,error:string)=>{
        this.listening=false
        this.micHint=error
        if(error)return
        if(performPetCommand(words))return
        this.text=words
        if(this.small)this.draft=words
      })
  }
  @StorageLink('draft') draft: string = ''
  @State text: string = ''
  aboutToAppear(): void { if (this.small) this.text = this.draft }
  aboutToDisappear(): void { this.cancelMic();AppStorage.setOrCreate('typing', false) }
  private submit(): void {
    if (this.listening || !this.text.trim()) return
    const command=petCommand(this.text)
    if(this.busy&&!command)return
    if(command)this.input.stopEditing()
    AppStorage.setOrCreate('fromPet', this.small)
    if (this.small) this.draft = ''
    if(this.busy)performPetCommand(this.text)
    else this.onSend(this.text)
    this.text = ''
  }
  onSend: (text: string) => void = () => {}

  build() {
    Row({ space: 6 }) {
      Button(this.listening?(this.english?'Cancel':'取消'):(this.english?'Voice':'语音'))
        .fontSize(13).height(this.small?40:44).padding({left:10,right:10})
        .backgroundColor(this.listening?'#A74358':'#EAE4FF').fontColor(this.listening?'#FFFFFF':'#51339C')
        .enabled(this.listening||!this.text.trim()).onClick(()=>this.listen())
      TextInput({ controller:this.input, text: this.text, placeholder: this.micHint||tr(this.small ? '聊一聊' : '说点什么…',this.english) })
        .enabled(!this.listening).layoutWeight(1).height(this.small ? 40 : 44).backgroundColor('#FFFFFF')
        .fontColor('#322747').placeholderColor('#88819A').fontSize(15)
        .padding({ left: this.small ? 12 : 16, right: 5 }).maxLength(1500)
        .onFocus(() => { AppStorage.setOrCreate('typing', true) })
        .onBlur(() => { AppStorage.setOrCreate('typing', false) })
        .onChange((value) => {
          this.micHint=''
          this.text = value
          if (this.small) this.draft = value
        }).enterKeyType(EnterKeyType.Send)
        .onSubmit(() => this.submit())
      Button(this.busy&&!petCommand(this.text)?'■':'↑').fontSize(this.small ? 21 : 24).fontColor(Color.White)
        .width(this.small ? 40 : 44).height(this.small ? 40 : 44).padding(0)
        .backgroundColor('#6852B7').enabled(this.busy || this.text.trim().length > 0)
        .onClick(() => {if(this.busy&&!petCommand(this.text))stopRequest();else this.submit()}).accessibilityText(this.busy&&!petCommand(this.text)?(this.english?'Stop':'停止'):tr('发送',this.english))
    }.width('100%')
  }
}
