import { online } from '../core/Luna'
import { deviceInfo } from '@kit.BasicServicesKit'
import { stopDesk } from '../core/Desk'
import { Portrait } from './Portrait'
import { PadCalc } from './PadCalc'
import { LengthMetrics } from '@kit.ArkUI'
import { common } from '@kit.AbilityKit'
import { switchReader } from '../core/Skin'
import { names } from '../core/Friends'
import { learn, tasteOf, saveChoice } from '../core/Choices'
import { forgetShared } from '../core/Chat'
import { readers } from '../core/Readers'
import { greet } from '../core/Chat'
import { Stage, Composer } from './Stage'
import { applyService, forgetDeep } from '../core/Vault'
import { roam, sizeFor, resizePet } from '../core/Roam'
import { wearUniform, saveSize, setPace, importSkin, resetSkin, switchPet } from '../core/Skin'
import { clearChat, GREETING, send, transcript } from '../core/Chat'
import { defaultModel, DEEP, GPT, LOCAL, LUNA, Message } from '../core/Protocol'

const INK = '#302A49'
const MUTED = '#6E6883'
const PURPLE = '#6551AE'
const BLUE = '#286CB2'

@Entry
@Component
struct Index {
  @StorageLink('calcHost') @Watch('showCalc') calcHost: string = ''
  @StorageLink('gestureReady') gestureReady: boolean = false
  @State connected: boolean = false
  private timer: number = -1
  private showCalc(): void {
    if (this.calcHost === 'main') this.scroller.scrollEdge(Edge.Top)
  }
  aboutToDisappear(): void { clearInterval(this.timer); clearTimeout(this.deskTimeout) }
  private devices(): void {
    this.panel = '设备操作'
    this.connected = online()
    clearInterval(this.timer)
    this.timer = setInterval(() => { this.connected = online() }, 5000)
    this.scroller.scrollEdge(Edge.Top)
  }
  @StorageLink('desktopReady') @Watch('desktopReturn') desktopReady: boolean = false
  @StorageLink('deskHelper') deskHelper: boolean = false
  @State askingDesk: boolean = false
  private waitingForDesk: boolean = false
  private deskTimeout: number = -1
  private desktopReturn(): void {
    if (!this.waitingForDesk || !this.front) return
    if (this.desktopReady) { this.finishDesk(true); return }
    clearTimeout(this.deskTimeout)
    this.deskTimeout = setTimeout(() => {
      if (this.waitingForDesk && this.front) this.finishDesk(this.desktopReady)
    }, 900)
  }
  private finishDesk(on:boolean,helper:boolean=false):void {
    this.waitingForDesk = false
    if (!on) stopDesk()
    saveChoice('deskHelper',on && helper)
    saveChoice('play',on)
    this.askingDesk = false
  }
  private async desktopSettings():Promise<void> {
    this.waitingForDesk = true
    try {
      await this.contextOfPage().startAbility({ bundleName:'com.huawei.hmos.settings',
        abilityName:'com.huawei.hmos.settings.MainAbility',uri:'accessibility_feature' })
    } catch (_) {
      this.finishDesk(false)
      try {
        this.getUIContext().getPromptAction().showToast({message:'请在系统设置的辅助功能中开启「Rainling · 桌面互动」'})
      } catch (_) {}
    }
  }
  private toggleDesk(on:boolean):void {
    if (!on || this.desktopReady) { this.finishDesk(on); return }
    if (this.askingDesk) return
    this.askingDesk = true
    const emulator = deviceInfo.productModel.toLowerCase().includes('emulator')
    const choices:AlertDialogButtonOptions[] = [
      {value:'取消',action:()=>this.finishDesk(false)},
      {value:'去设置',action:()=>{this.desktopSettings()}}
    ]
    if (emulator) choices.push({value:'使用模拟器助手',action:()=>this.finishDesk(true,true)})
    this.getUIContext().showAlertDialog({
      title:'开启桌面互动？',
      message:'桌宠需要识别桌面图标和文件夹的位置，才能攀爬、跳跃和荡秋千。位置仅在本机处理。请在辅助功能中只开启「Rainling · 桌面互动」。普通散步和聊天无需开启。'+
        (emulator?' 若系统未列出该服务，可改用本机模拟器助手。':''),
      buttons:choices,
      cancel:()=>this.finishDesk(false)
    })
  }
  @StorageLink('play') play: boolean = false
  @StorageLink('uniform') uniform: number = 0
  @StorageLink('reader') @Watch('newTopics') reader: number = -1
  @State topicIndex: number = 0
  @StorageLink('busy') busy: boolean = false
  private newTopics(): void { this.topicIndex = 0 }
  private nextTopic(): void {
    if (this.reader >= 0) this.topicIndex = (this.topicIndex + 1) % readers[this.reader].scenes.length
  }
  @StorageLink('whale') whale: boolean = false
  @StorageLink('savedDeep') savedDeep: boolean = false
  @StorageLink('petPercent') petPercent: number = 100
  @StorageLink('front') @Watch('desktopReturn') front: boolean = true
  @StorageLink('walkGap') gap: number = 45
  @StorageLink('aiWalk') aiWalk: boolean = false
  @StorageLink('aiGap') aiGap: number = 0
  @State selection: number = 45
  @StorageLink('walk') walk: boolean = true
  @StorageLink('rows') rows: number = 3
  @StorageLink('floating') floating: string = 'off'
  @StorageLink('floatHint') floatHint: string = ''
  @StorageLink('provider') provider: string = LOCAL
  @StorageLink('model') model: string = ''
  @StorageLink('speech') speech: string = GREETING
  @StorageLink('pulse') @Watch('refresh') pulse: number = 0
  @StorageLink('activeAI') activeAI: boolean = false
  @StorageLink('autoCount') autoCount: number = 0
  @State messages: Message[] = []
  @State @Watch('panelChanged') panel: string = ''
  private panelChanged():void{AppStorage.setOrCreate('selecting',this.panel==='角色')}
  @State service: string = DEEP
  @State name: string = defaultModel(DEEP)
  @State token: string = ''
  @State notice: string = ''
  private scroller: Scroller = new Scroller()

  private refresh(): void {
    this.messages = transcript.slice()
    if (this.panel === '记录') setTimeout((): void => { if (this.panel === '记录') this.scroller.scrollEdge(Edge.Bottom) }, 60)
  }

  private contextOfPage(): common.UIAbilityContext {
    return this.getUIContext().getHostContext() as common.UIAbilityContext
  }

  private close(): void {
    clearInterval(this.timer)
    if (this.panel === '桌宠大小') saveSize(this.petPercent)
    if (this.panel === '散步节奏') setPace(this.selection, this.aiWalk)
    this.token = ''
    this.notice = ''
    this.panel = ''
  }

  onBackPress(): boolean {
    if (this.calcHost === 'main') { this.calcHost = ''; return true }
    if (!this.panel) return false
    this.close()
    return true
  }

  private chosen(title: string): boolean {
    if (title === '霜星') return this.reader < 0 && !this.whale
    if (title === '蓝汐') return this.reader < 0 && this.whale
    return title === this.service
  }

  @Builder
  pill(title: string, action: () => void) {
    Button(title).fontSize(14).fontWeight(FontWeight.Medium)
      .fontColor(this.chosen(title) ? '#FFFFFF' : INK).height(36).padding({ left: 11, right: 11 })
      .backgroundColor(this.chosen(title) ? (this.whale ? BLUE : PURPLE) : '#FFFFFFFF')
      .onClick(action)
  }

  @StorageLink('mask') friendMask:number=0
  @StorageLink('continuous') continuous:boolean=false
  @StorageLink('social') social:boolean=true
  @StorageLink('share') share:boolean=true
  @StorageLink('meetFailed') meetFailed:boolean=false
  @State styleText:string=''
  private selectedActor():number{return this.reader>=0?this.reader+2:(this.whale?1:0)}
  private choose(id:number):void{
    if(id!==this.selectedActor()){
      if(id>=2)switchReader(id-2)
      else switchPet(id===1)
    }
    this.close()
  }
  @Builder
  characters(){
    Column({space:12}){
      Text('点名字切换，点 ＋ 一起散步。双击桌宠聊天，长按拖近让两位相遇。').fontColor(MUTED).fontSize(14).lineHeight(21)
      Row({space:8}){
        this.pill('全部加入',()=>saveChoice('mask',1023&~(1<<this.selectedActor())))
        this.pill('只留当前',()=>saveChoice('mask',0))
        Text('共 '+(1+names.filter((_:string,i:number)=>(this.friendMask&(1<<i))!==0).length)+' 位').fontSize(13).fontColor(MUTED)
      }
      ForEach([0,1,2,3,4],(r:number)=>{
        Row({space:8}){
          ForEach([0,1],(col:number)=>{
            this.characterItem([2,9,3,4,5,6,7,8,0,1][r*2+col])
          })
        }.width('100%')
      })
      Row(){
        Text('相遇时 AI 对话').fontColor(INK).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.social}).selectedColor(PURPLE).onChange((on:boolean)=>saveChoice('social',on))
      }.width('100%')
      if(this.social){
        Row(){
          Text('持续自动交流').fontColor(INK).layoutWeight(1)
          Toggle({type:ToggleType.Switch,isOn:this.continuous}).selectedColor(PURPLE).onChange((on:boolean)=>saveChoice('continuous',on))
        }.width('100%')
      }
      Row(){
        Text('共享最近 10 条聊天').fontColor(INK).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.share}).selectedColor(PURPLE).onChange((on:boolean)=>{forgetShared();saveChoice('share',on)})
      }.width('100%')
      Text((this.provider===LOCAL?'离线时不会生成相遇对话。':(this.meetFailed?'上次相遇请求失败，请检查模型设置。':''))+'每次相遇请求 2 次，舞麟和古月 4 次。默认最多自动相遇 4 次，持续模式不限次数，至少间隔 90 秒。手动拖近另计。共享包括你与角色的聊天，关闭即清空。')
        .fontColor(MUTED).fontSize(13).lineHeight(20)
      Text(names[this.selectedActor()]+'的表达偏好').fontColor(INK).fontWeight(FontWeight.Bold).fontSize(17)
      Text(this.styleText||'告诉 TA 你喜欢的说话方式，或点下方设置。').fontColor(MUTED).fontSize(14)
      Flex({wrap:FlexWrap.Wrap}){
        ForEach(['简短','温柔一点','少反问','甜一点','清空偏好'],(word:string)=>{
          this.pill(word,()=>{this.styleText=learn(this.selectedActor(),word)})
        })
      }
      if(this.floating==='off'){
        Button('放到桌面散步').width('100%').backgroundColor(PURPLE).onClick(()=>{this.close();roam(this.contextOfPage(),this.getUIContext().vp2px(100)/100)})
      }
    }.alignItems(HorizontalAlign.Start).width('100%')
  }
  @Builder
  characterItem(id:number){
    Row(){
      Portrait({ index: id, side: 38 }).onClick(() => this.choose(id))
      Text(names[id]).layoutWeight(1).maxLines(1).minFontSize(11).maxFontSize(16).fontWeight(FontWeight.Medium).fontColor(id===this.selectedActor()?'#FFFFFF':INK)
        .height(46).onClick(()=>this.choose(id))
      Button(id===this.selectedActor()?'当前':(this.friendMask&(1<<id))!==0?'✓':'＋').fontSize(13).height(32).width(42).padding(0)
        .enabled(id!==this.selectedActor()).backgroundColor((this.friendMask&(1<<id))!==0?PURPLE:'#F3F0FA')
        .fontColor((this.friendMask&(1<<id))!==0?'#FFFFFF':PURPLE)
        .onClick(()=>saveChoice('mask',this.friendMask^(1<<id)))
    }.layoutWeight(1).padding({left:4,right:6}).borderRadius(15).backgroundColor(id===this.selectedActor()?PURPLE:'#FFFFFF')
  }

  private changeSize(value: number, commit: boolean): void {
    this.petPercent = Math.max(60, Math.min(200, Math.round(value)))
    resizePet(this.petPercent)
    if (commit) saveSize(this.petPercent)
  }

  @Builder
  sizePanel() {
    Column({ space: 14 }) {
      Stack({ alignContent: Alignment.Bottom }) {
        Stack() {
          Stage({ live: this.front, previewSize: true })
        }.width(sizeFor(this.petPercent)).height(sizeFor(this.petPercent) + 3)
      }.width('100%').height(232).borderRadius(22).clip(true)
        .linearGradient({ angle: 166, colors: [
          [this.whale ? '#A8D9FF' : '#D5CAFF', 0], ['#FFF1DF', 1]
        ] })
      Row() {
        Text('桌宠大小').fontSize(16).fontColor(INK)
        Blank()
        Text(this.petPercent + '%').fontSize(22).fontWeight(FontWeight.Bold)
          .fontColor(this.whale ? BLUE : PURPLE)
      }.width('100%')
      Slider({ value: this.petPercent, min: 60, max: 200, step: 5 })
        .selectedColor(this.whale ? BLUE : PURPLE)
        .onChange((value, mode) => this.changeSize(value, mode === SliderChangeMode.End || mode === SliderChangeMode.Click))
      Row() {
        ForEach([60, 100, 150, 200], (value: number) => {
          Button(value === 100 ? '原大小' : value + '%').height(34).fontSize(14)
            .backgroundColor(this.petPercent === value ? (this.whale ? BLUE : PURPLE) : '#EEEAF9')
            .fontColor(this.petPercent === value ? Color.White : INK)
            .onClick(() => this.changeSize(value, true))
        })
      }.width('100%').justifyContent(FlexAlign.SpaceBetween)
      Text('调整立即生效，所有角色共用此大小。双击展开的聊天框保持原字号。')
        .fontColor(MUTED).fontSize(14).lineHeight(22)
    }.width('100%').alignItems(HorizontalAlign.Start).padding(16).borderRadius(24).backgroundColor('#FFFFFF')
  }

  @Builder
  pace() {
    Column({ space: 18 }) {
      Row({ space: 10 }) {
        Text('由 AI 决定').fontSize(18).fontWeight(FontWeight.Medium).fontColor(INK)
        Blank()
        Toggle({ type: ToggleType.Switch, isOn: this.aiWalk })
          .selectedColor(this.whale ? BLUE : PURPLE)
          .onChange((value) => setPace(this.selection, value))
      }.width('100%')
      if (this.aiWalk) {
        Text(this.aiGap ? '当前休息 ' + this.aiGap + ' 秒' : '等待下次 AI 回复，暂用 ' + this.gap + ' 秒')
          .fontColor(this.whale ? BLUE : PURPLE).fontSize(20)
        Text('AI 会在聊天或主动陪伴时选择 15 秒到 5 分钟的休息时间。无需额外调用模型。')
          .fontColor(MUTED).fontSize(14).lineHeight(22)
      } else {
        Row() {
          Text('两次散步之间至少休息').fontColor(INK).fontSize(16)
          Blank()
          Text(this.selection + ' 秒').fontSize(21).fontColor(this.whale ? BLUE : PURPLE)
        }.width('100%')
        Slider({ value: this.selection, min: 5, max: 300, step: 5 })
          .selectedColor(this.whale ? BLUE : PURPLE)
          .onChange((value, mode) => {
            this.selection = Math.round(value)
            if (mode === SliderChangeMode.End || mode === SliderChangeMode.Click) setPace(this.selection, false)
          })
        Row() {
          ForEach([15, 45, 90, 180], (seconds: number) => {
            Button(seconds + ' 秒').height(34).fontSize(14)
              .backgroundColor(this.selection === seconds ? PURPLE : '#EFEAFB')
              .fontColor(this.selection === seconds ? '#FFFFFF' : INK)
              .onClick(() => {
                this.selection = seconds
                setPace(seconds, false)
              })
          })
        }.width('100%').justifyContent(FlexAlign.SpaceBetween)
      }
      Text('每次慢走约 5 秒，遇到屏幕边缘也会停下。长按拖动后，松手会沿新高度走一小段。')
        .fontSize(14).lineHeight(22).fontColor(MUTED)
    }.width('100%').alignItems(HorizontalAlign.Start).backgroundColor('#FFFFFF').padding(18).borderRadius(22)
  }

  @Builder
  home() {
    Column({ space: 10 }) {
      Row() {
        Column({ space: 3 }) {
          Text($r('app.string.app_name')).fontSize(25).fontWeight(FontWeight.Bold).fontColor(INK)
          Text(this.provider === LOCAL ? '离线陪伴' : (this.provider === DEEP && this.model === defaultModel(DEEP) ?
            'DeepSeek V4.1 Flash' : this.provider + '  ·  ' + this.model))
            .fontColor(MUTED).fontSize(12).maxLines(1).textOverflow({ overflow: TextOverflow.Ellipsis })
        }.alignItems(HorizontalAlign.Start).layoutWeight(1)
        this.pill('设备', () => this.devices())
        Blank().width(6).layoutWeight(0)
        this.pill('大小', () => { this.panel = '桌宠大小' })
        Blank().width(6).layoutWeight(0)
        this.pill('聊天设置', () => {
          this.service = this.provider === LOCAL ? DEEP : this.provider
          this.name = this.model || defaultModel(this.service)
          this.panel = '聊天设置'
        })
      }.width('100%')
      Column({ space: 10 }) {
        Row({ space: 10 }) {
          this.pill('角色', () => { this.styleText=tasteOf(this.selectedActor()); this.panel = '角色'; this.scroller.scrollEdge(Edge.Top) })
          Text(names[this.selectedActor()]).fontSize(17).fontWeight(FontWeight.Bold).fontColor(INK)
          if(this.friendMask>0){ Text('和同伴一起').fontColor(MUTED).fontSize(13) }
        }
        Stack() {
          Image($r('app.media.horizon')).width('100%').height('100%').objectFit(ImageFit.Fill)
          if (this.reader >= 0) {
            Column({ space: 4 }) {
              Stage({ live: this.front && this.panel === '' }).height(154).width('100%')
            }
          } else {
            Stage({ live: this.front && this.panel === '' })
          }
        }.width('100%').height(175)
        Scroll() {
          Text(this.speech).fontSize(15).lineHeight(22).fontColor(INK)
            .width('100%').padding({ left: 15, right: 15, top: 11, bottom: 11 })
        }.width('92%').constraintSize({ maxHeight: 104 }).backgroundColor('#EEFFFFFF').borderRadius(18)
      }.width('100%').padding({ top: 16, bottom: 15 }).borderRadius(28)
        .linearGradient({ angle: 166, colors: [
          [this.reader >= 0 ? readers[this.reader].tint : (this.whale ? '#9CD7F8' : '#C1B6F4'), 0], [this.whale ? '#E2F9FF' : '#F2E2F8', 0.62], ['#FFF1DF', 1]
        ] })
      Row() {
        if (this.reader >= 0) {
          Button(readers[this.reader].scenes[this.topicIndex].question).fontSize(14).enabled(!this.busy).fontColor(readers[this.reader].accent)
            .backgroundColor(readers[this.reader].tint).height(36).padding({ left: 12, right: 12 })
            .onClick(() => {
              AppStorage.setOrCreate('fromPet', false)
              send(readers[this.reader].scenes[this.topicIndex].question)
              this.nextTopic()
            })
          Blank()
          this.pill('换个问题', () => this.nextTopic())
        } else {
          Text('自动散步').fontSize(15).fontColor(INK)
          Toggle({ type: ToggleType.Switch, isOn: this.walk }).selectedColor(this.whale ? BLUE : PURPLE)
            .onChange((value) => { this.walk = value }).scale({ x: 0.86, y: 0.86 })
          Blank()
          this.pill(this.aiWalk ? 'AI 节奏' : '间隔 ' + this.gap + ' 秒', () => {
            this.selection = this.gap
            this.panel = '散步节奏'
          })
          Blank().width(6).layoutWeight(0)
          this.pill('换装', () => { this.panel = '换装' })
        }
        Blank().width(8).layoutWeight(0)
        this.pill('记录', () => { this.panel = '记录'; this.refresh() })
      }.width('100%')
      if (this.reader >= 0) {
        Row() {
          Text('自动散步').fontSize(15).fontColor(INK)
          Toggle({ type: ToggleType.Switch, isOn: this.walk }).selectedColor(readers[this.reader].accent)
            .onChange((value) => { this.walk = value })
          Blank()
          if (this.reader === 0) {
            this.pill('换装', () => { this.panel = '舞麟衣柜' })
            Blank().width(8).layoutWeight(0)
          }
          this.pill(this.aiWalk ? 'AI 节奏' : '间隔 ' + this.gap + ' 秒', () => {
            this.selection = this.gap
            this.panel = '散步节奏'
          })
        }.width('100%')
      }
      Row() {
        Column({ space: 3 }) {
          Text('桌面互动').fontSize(15).fontColor(INK)
          Text(!this.play || (!this.desktopReady && !this.deskHelper) ? '识别图标位置，攀爬、跳跃和荡秋千' : !this.walk ? '请打开自动散步' : this.desktopReady?'仅在桌面读取图标位置':'通过本机模拟器助手读取图标位置')
            .fontSize(12).fontColor(MUTED)
        }.layoutWeight(1).alignItems(HorizontalAlign.Start)
        Toggle({ type: ToggleType.Switch, isOn: this.askingDesk || (this.play && (this.desktopReady || this.deskHelper)) }).selectedColor(this.whale ? BLUE : PURPLE)
          .onChange((on:boolean) => this.toggleDesk(on))
      }.width('100%')
      if (this.provider !== LOCAL) {
        Row() {
          Column({ space: 4 }) {
            Text('AI 主动陪伴').fontColor(INK).fontSize(15)
            Text('空闲 2 分钟后弹出气泡，间隔至少 15 分钟。每次启动最多 4 次，已用 ' + this.autoCount + ' 次。会消耗额度。')
              .fontColor(MUTED).fontSize(12).lineHeight(17)
          }.layoutWeight(1).alignItems(HorizontalAlign.Start)
          Toggle({ type: ToggleType.Switch, isOn: this.activeAI }).selectedColor(this.whale ? BLUE : PURPLE)
            .enabled(this.autoCount < 4).onChange((value) => { this.activeAI = value })
        }.width('100%')
      }
      Button(this.floating === 'off' ? '放到桌面散步' : this.floating === 'starting' ? '正在开启…' : '收回桌宠')
        .width('100%').height(50).fontSize(17).fontWeight(FontWeight.Bold)
        .backgroundColor(this.whale ? BLUE : PURPLE).fontColor('#FFFFFF')
        .onClick(() => roam(this.contextOfPage(), this.getUIContext().vp2px(100) / 100))
      Text(this.floatHint || (this.reader >= 0 ? '轻触看动作，双击聊天，长按拖动。点外侧收起对话。' :
        (this.floating === 'on' ? '已开启，回到桌面后也能一起散步。' :
        '单击做动作，双击聊天，点外侧收起。长按拖动，松手后沿新高度散步。')))
        .fontSize(12).fontColor(MUTED).textAlign(TextAlign.Center).lineHeight(18)
    }.width('100%')
  }

  @Builder
  commands(names: string[]) {
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(7), cross: LengthMetrics.vp(8) } }) {
      ForEach(names, (name: string) => {
        this.pill(name, () => {
          AppStorage.setOrCreate('fromPet', false)
          send(name)
        })
      })
    }
  }

  @Builder
  devicePanel() {
    Text(this.speech).width('100%').padding(15).fontColor(INK).fontSize(15)
      .lineHeight(22).backgroundColor('#ECE6FB').borderRadius(16).maxLines(4)
    Text('本机操作').fontWeight(FontWeight.Bold).fontSize(17).fontColor(INK)
    Text('在聊天里直接说「打开计算器并查看电量」。所有模型共用本机指令，无需再次确认。若系统计算器打不开，将使用桌宠计算器。')
      .fontSize(14).fontColor(MUTED).lineHeight(22)
    this.commands(['打开计算器','查看电量','打开设置','打开日历','打开文件管理','打开浏览器','打开时钟','打开备忘录'])
    Text('跨应用导航').fontWeight(FontWeight.Bold).fontSize(17).fontColor(INK)
    Text('电脑助手  ·  ' + (this.connected ? '在线' : '未连接') + '     无障碍翻页  ·  ' + (this.gestureReady ? '已连接' : '未连接'))
      .fontColor(PURPLE).fontSize(14)
    Text('返回和回桌面需要电脑助手。翻页可用电脑助手或系统已启用的「Rainling · 翻页」服务。系统可能限制应用跳转。')
      .fontSize(14).fontColor(MUTED).lineHeight(22)
    this.commands(['回到桌面','返回上一页','向上翻页','向下翻页'])
  }

  @Builder
  settings() {
    Text('所有模式都支持「打开计算器」「查电量」等本机指令。可在首页的「设备」查看支持的操作。主动陪伴不会操作设备。')
      .fontColor(MUTED).fontSize(14).lineHeight(21)
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(5), cross: LengthMetrics.vp(5) } }) {
      ForEach([LUNA, DEEP, GPT, LOCAL], (item: string) => {
        this.pill(item, () => {
          if (this.service !== item) {
            this.token = ''
            this.service = item
            this.name = defaultModel(item)
          }
        })
      })
    }
    if (this.service === LUNA) {
      Text('GPT-6-Luna  ·  本机 Codex').fontColor(INK).fontSize(17)
      Text('通过本机调试通道发送本次消息和最近 5 轮对话。需要保持平板或模拟器与电脑连接，使用电脑上的 Codex 账号额度，无需填写密钥。')
        .fontColor(MUTED).fontSize(14).lineHeight(22)
    } else if (this.service !== LOCAL) {
      Text(this.service === DEEP && this.name === defaultModel(DEEP) ? '模型名称 · DeepSeek V4.1 Flash' : '模型名称').fontColor(INK)
      TextInput({ text: this.name }).fontColor(INK).backgroundColor('#FFFFFF').maxLength(120)
        .onChange((value) => { this.name = value })
      Text('API Key').fontColor(INK)
      TextInput({ text: this.token, placeholder: this.service === DEEP && this.savedDeep ? '已加密保存 · 留空沿用，输入可更换' : '输入 API Key' })
        .fontColor(INK).backgroundColor('#FFFFFF').type(InputType.Password).enableAutoFill(false)
        .onChange((value) => { this.token = value })
      if (this.service === DEEP && this.savedDeep) {
        Button('移除已保存的密钥').fontSize(14).fontColor('#9D4252').backgroundColor('#FFF0F2')
          .onClick(() => {
            try {
              forgetDeep()
              this.token = ''
              this.notice = '已移除 DeepSeek 密钥。'
            } catch (_) { this.notice = '未能移除，请解锁设备后重试。' }
          })
      }
      Text('发送时会将消息和最近 5 轮对话发往所选服务商，可能产生 API 费用。' +
        (this.service === DEEP ? '密钥由系统在本机加密保存，不跨设备同步。' : '密钥仅在本次应用进程中使用。'))
        .fontColor(MUTED).fontSize(14).lineHeight(22)
    } else {
      Text('仅使用本地预设回应。已保存的 DeepSeek 密钥可在对应设置中移除。').fontColor(MUTED).fontSize(14)
    }
    if (this.notice) { Text(this.notice).fontColor(MUTED).fontSize(14) }
    Text('人设和表达偏好保存在本机，换密钥或模型后继续使用。应用设置会开始新对话，不转发之前的聊天。')
      .fontColor(MUTED).fontSize(14).lineHeight(22)
    Button('应用设置并新建对话').width('100%').backgroundColor(PURPLE)
      .enabled(this.service === LOCAL || this.service === LUNA || (this.name.trim().length > 0 && (this.token.trim().length > 0 || (this.service === DEEP && this.savedDeep))))
      .onClick(() => {
        try {
          applyService(this.service, this.name, this.token)
          this.close()
        } catch (_) { this.notice = '设置未生效，请检查密钥格式及设备解锁状态。' }
      })
  }

  @Builder
  wardrobe() {
    Text((this.whale ? '鲸鱼娘 · 蓝汐' : '龙娘 · 霜星') + (this.rows === 3 ? '   内置形象' : '   自定义图集'))
      .fontColor(INK).fontSize(18)
    Stack() { Stage({ live: this.front }) }.width('100%').height(190)
    Text('两只角色分别保存换装。请先解压素材包，选择 1536 × 2288 或 1536 × 1872 的透明 WebP / PNG 动作图集，最大 16 MB。')
      .fontSize(14).lineHeight(22).fontColor(MUTED)
    Button('为当前角色导入图集').width('100%').backgroundColor(this.whale ? BLUE : PURPLE)
      .onClick(async () => {
        try {
          this.notice = await importSkin(this.contextOfPage()) ? '已导入，主界面和闪控窗同步更新。' : ''
        } catch (_) { this.notice = '导入失败，请检查图集格式、尺寸和文件大小。' }
      })
    if (this.rows !== 3) {
      this.pill('恢复内置形象', () => { try { resetSkin(); this.notice = '' } catch (_) { this.notice = '恢复失败，请重试。' } })
    }
    Text(this.notice).fontSize(14).fontColor(MUTED)
  }

  @Builder
  history() {
    if (!this.messages.length) {
      Text('这里还没有消息。每个角色各自保留本次会话。').fontColor(MUTED).fontSize(14)
    } else {
      this.pill('清空本次对话', () => clearChat())
      ForEach(this.messages, (entry: Message) => {
        Row() {
          if (entry.role === 'user') { Blank() }
          Text(entry.content).constraintSize({ maxWidth: '88%' }).fontSize(15).lineHeight(22)
            .padding(12).borderRadius(16).copyOption(CopyOptions.LocalDevice)
            .fontColor(entry.role === 'user' ? '#FFFFFF' : INK)
            .backgroundColor(entry.role === 'user' ? PURPLE : '#FFFFFF')
        }.width('100%')
      })
    }
    if (this.messages.length && this.messages[this.messages.length - 1].role === 'user') {
      Text(this.speech).fontColor(MUTED)
    }
  }

  build() {
    Column({ space: 10 }) {
      if (this.panel && this.calcHost !== 'main') {
        Row() {
          Text(this.panel).fontColor(INK).fontSize(24).fontWeight(FontWeight.Bold)
          Blank()
          this.pill('返回', () => this.close())
        }.width('100%').constraintSize({ maxWidth: 560 })
      }
      Scroll(this.scroller) {
        Column({ space: 16 }) {
          if (this.calcHost === 'main') {
            PadCalc()
            Text(this.speech).fontSize(15).fontColor(MUTED).lineHeight(23)
          } else if (this.panel === '设备操作') {
            this.devicePanel()
          } else if (this.panel === '角色') {
            this.characters()
          } else if (this.panel === '桌宠大小') {
            this.sizePanel()
          } else if (this.panel === '散步节奏') {
            this.pace()
          } else if (this.panel === '聊天设置') {
            this.settings()
          } else if (this.panel === '舞麟衣柜') {
            ForEach([0, 1, 2], (i: number) => {
              Row({ space: 16 }) {
                Image(i === 1 ? $r('app.media.suit_1') : i === 2 ? $r('app.media.suit_2') : $r('app.media.suit_0'))
                  .width(112).height(128).objectFit(ImageFit.Contain)
                Text(i === 0 ? '经典白衣' : i === 1 ? '史莱克校服' : '红围巾').fontWeight(FontWeight.Bold).fontColor(INK)
                Blank()
                Text(this.uniform === i ? '已穿戴' : '换上').fontColor('#186B63').fontSize(14)
              }.width('100%').padding(12).borderRadius(18).backgroundColor(this.uniform === i ? '#DBF1EA' : '#FFFFFF')
                .onClick(() => { wearUniform(i); this.close() })
            })
          } else if (this.panel === '换装') {
            this.wardrobe()
          } else if (this.panel === '记录') {
            this.history()
          } else {
            this.home()
          }
        }.alignItems(HorizontalAlign.Start).width('100%').padding({ top: 6, bottom: 12 })
      }.width('100%').constraintSize({ maxWidth: 560 }).layoutWeight(1).align(Alignment.Top).scrollBar(BarState.Off)
      if (this.calcHost !== 'main' && (!this.panel || this.panel === '记录' || this.panel === '设备操作')) {
        Stack() {
          Composer({ onSend: (text: string) => { send(text) } })
        }.width('100%').constraintSize({ maxWidth: 560 })
      }
    }.width('100%').height('100%').backgroundColor('#F6F4FC')
      .padding({ top: 20, bottom: 16, left: 18, right: 18 })
  }
}
