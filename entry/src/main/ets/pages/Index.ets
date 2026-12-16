import { todayCalls } from '../core/Meter'
import { CarePanel } from './CarePanel'
import { sayLocal, stopVoice } from '../core/ReadAloud'
import { JournalPage } from './JournalPage'
import { petMood } from '../core/PetJournal'
import { roundOptions } from '../core/ChatWindow'
import { mobileMask, mobileRoles } from '../core/MobileCast'
import { tr } from '../core/Language'
import { UsagePanel } from './UsagePanel'
import { online } from '../core/Luna'
import { deviceInfo } from '@kit.BasicServicesKit'
import { stopDesk, helperOnline } from '../core/Desk'
import { readMarks } from '../core/Landmarks'
import { accessibility } from '@kit.AccessibilityKit'
import { Portrait } from './Portrait'
import { PadCalc } from './PadCalc'
import { LengthMetrics } from '@kit.ArkUI'
import { common, abilityAccessCtrl } from '@kit.AbilityKit'
import { beginVision, endVision } from '../core/LocalDesk'
import { switchReader } from '../core/Skin'
import { ParkView } from './ParkView'
import { costume, names } from '../core/Friends'
import { learn, tasteOf, saveChoice, journalOf } from '../core/Choices'
import { forgetShared } from '../core/Chat'
import { readers } from '../core/Readers'
import { englishTopic } from '../core/Language'
import { greet, updateLanguage } from '../core/Chat'
import { Stage, Composer } from './Stage'
import { routes } from '../core/Chat'
import { applyService, forgetService, selectedModel, switchRouting } from '../core/Vault'
import { WATER, WATER_MODEL } from '../core/Water'
import { dismiss, roam, sizeFor, resizePet } from '../core/Roam'
import { wearUniform, saveSize, setPace, importSkin, wearDefault, switchPet } from '../core/Skin'
import { clearChat, GREETING, send, transcript } from '../core/Chat'
import { defaultModel, DEEP, GPT, LOCAL, LUNA, Message } from '../core/Protocol'

const INK = '#302A49'
const MUTED = '#6E6883'
const PURPLE = '#6551AE'
const BLUE = '#286CB2'

@Entry
@Component
struct Index {
  @StorageLink('english') english:boolean=false
  @StorageLink('calcHost') @Watch('showCalc') calcHost: string = ''
  @StorageLink('gestureReady') gestureReady: boolean = false
  @StorageLink('bones') bones:boolean=true
  @State trial:string=''
  @State parkDemo:boolean=false
  private route:number=0
  @State connected: boolean = false
  private timer: number = -1
  private showCalc(): void {
    if (this.calcHost === 'main') this.scroller.scrollEdge(Edge.Top)
  }
  @State deskOnline:boolean=false
  @State deskListed:boolean=false
  private deskTimer:number=-1
  @StorageLink('chatRounds') chatRounds:number=30
  @StorageLink('emptyTeam') emptyTeam:boolean=false
  @StorageLink('showOnOpen') showOnOpen:boolean=true
  private launchTimer:number=-1
  private openPets():void {
    clearTimeout(this.launchTimer)
    this.launchTimer=setTimeout(()=>{
      if(this.front&&this.showOnOpen&&!this.emptyTeam&&this.floating==='off'&&!this.authorizing&&!this.waitingForDesk){
        roam(this.contextOfPage(),this.getUIContext().vp2px(100)/100)
      }
    },180)
  }
  aboutToAppear():void {
    this.openPets()
    this.refreshDesk()
    this.deskTimer=setInterval(()=>{if(this.front&&this.deskHelper)this.deskOnline=helperOnline()},3000)
  }
  aboutToDisappear(): void { stopVoice();clearTimeout(this.launchTimer); clearInterval(this.timer); clearTimeout(this.deskTimeout);clearInterval(this.deskTimer) }
  private refreshDesk():void {
    this.deskOnline=helperOnline()
    try{
      const id=this.contextOfPage().abilityInfo.bundleName+'/RainlingDesktop'
      this.desktopReady=accessibility.getAccessibilityExtensionListSync('all','enable').some((item:accessibility.AccessibilityAbilityInfo)=>item.id===id)
      this.deskListed=accessibility.getAccessibilityExtensionListSync('all','install').some((item:accessibility.AccessibilityAbilityInfo)=>item.id===id&&!item.needHide)
    }catch(_){}
  }
  private devices(): void {
    this.panel = '设备操作'
    this.connected = online()
    clearInterval(this.timer)
    this.timer = setInterval(() => { this.connected = online() }, 5000)
    this.scroller.scrollEdge(Edge.Top)
  }
  @StorageLink('desktopReady') desktopReady: boolean = false
  @StorageLink('deskHelper') deskHelper: boolean = false
  @StorageLink('manualDesk') manualDesk:string=''
  @StorageLink('localDeskStatus') localDeskStatus:string=''
  @State authorizing:boolean=false
  private async allowVision():Promise<void> {
    if(this.authorizing)return
    this.authorizing=true
    try{
      const result=await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(
        this.contextOfPage(),['ohos.permission.CUSTOM_SCREEN_CAPTURE'])
      if(result.authResults[0]!==0){
        this.localDeskStatus='denied'
        return
      }
      await beginVision()
      this.useMarks('auto')
      if(this.floating==='off')await roam(this.contextOfPage(),this.getUIContext().vp2px(100)/100)
      if(this.floating!=='on'){this.finishDesk(false);this.localDeskStatus='float'}
    }catch(_){
      endVision()
      if(this.manualDesk==='auto')this.finishDesk(false)
      this.localDeskStatus='unavailable'
    }finally{this.authorizing=false}
  }
  private promptVision():void {
    if(this.authorizing)return
    this.getUIContext().showAlertDialog({
      title:this.english?'Offline icon detection':'离线自动识别',
      message:this.english?'Return Home after allowing screen capture. While the pet is out, Rainling samples the screen about once per second, which may include other apps. Frames are processed on this device only, never saved or sent. Locking or opening chat pauses detection. Turn off Desktop play to stop.':'允许截屏后回到桌面，桌宠会自动寻找图标。放出期间约每秒在本机分析一次屏幕，可能看到其他应用。画面不保存、不上传，不交给 AI。锁屏、聊天或回到本页会暂停。关闭「桌面互动」即停止。',
      primaryButton:{value:tr('取消',this.english),action:()=>{}},
      secondaryButton:{value:this.english?'Enable':'开启识别',action:()=>{this.allowVision()}}
    })
  }
  private visionHint():string {
    if(this.authorizing)return this.english?'Waiting for permission':'等待系统授权'
    const s=this.localDeskStatus
    if(s==='denied')return this.english?'Screen capture denied. Check app permissions.':'未获截屏授权，可在系统应用权限中开启'
    if(s==='float')return this.english?'Allow floating windows first':'请先允许 Rainling 显示悬浮窗'
    if(s==='unavailable'||s.startsWith('error:'))return this.english?'Detection stopped. Retry or mark icons manually.':'识别已停止，请重试或手动标记'
    if(this.manualDesk!=='auto')return this.english?'On device · No computer or network':'本机识别 · 无需电脑和网络'
    if(!this.walk)return this.english?'Turn on automatic walks':'请打开自动散步'
    if(this.floating!=='on')return this.english?'Let your pet out first':'请放出桌宠'
    if(s.startsWith('ok:'))return this.english?'Last detected '+s.slice(3)+' icons':'上次识别到 '+s.slice(3)+' 个图标'
    if(s==='searching')return this.english?'No stable icons yet. Try another page.':'还没找到稳定的落点，可尝试换页'
    return this.english?'Go Home to detect icons':'已就绪 · 回到桌面自动寻找图标'
  }
  @StorageLink('landmarks') landmarks:string='[]'
  private useMarks(mode:string):void {
    if(mode!=='auto'){endVision();this.localDeskStatus=''}
    stopDesk()
    this.waitingForDesk=false
    this.askingDesk=false
    saveChoice('deskHelper',false)
    saveChoice('play',false)
    this.manualDesk=mode
    this.play=true
    if(mode==='play'||mode==='auto')this.walk=true
  }
  private showMarks():void {
    const count=readMarks(this.landmarks).length
    const choices:AlertDialogButtonOptions[]=[
      {value:tr('取消',this.english),action:()=>{}},
      {value:tr('标记图标',this.english),action:()=>this.useMarks('mark')}
    ]
    if(count>0)choices.push({value:tr('使用已存落点',this.english),action:()=>this.useMarks('play')})
    this.getUIContext().showAlertDialog({
      title:this.english?'Manual play · '+count+' points':'手动标记 · '+count+' 个落点',
      message:this.english?'On Home, drag the pet to an icon to add a point. Drop it there again to remove it. Tap the pet to play. Only coordinates are stored. Turn off manual play when leaving Home or changing pages.':'放出桌宠后回到桌面。长按拖动桌宠，手指在图标中心松开即可标记。在原位置再放一次可移除。单击桌宠开始玩。\n\n只在本机保存坐标，不读取屏幕。手动模式无法识别换页或打开其他应用，离开桌面时请关闭互动。',
      buttons:choices
    })
  }
  private deskHint():string {
    if(this.manualDesk==='auto')return this.english?'Offline detection enabled':'离线自动识别已开启'
    if(this.manualDesk==='mark')return '拖到图标中心松手 · 单击桌宠开始玩'
    if(this.manualDesk==='play')return '按已存落点互动 · 不自动识别换页'
    if(!this.play||(!this.desktopReady&&!this.deskHelper))return '抓边、走绳桥、翻跃和荡秋千'
    if(!this.walk)return '请打开自动散步'
    if(!this.deskHelper)return '仅在桌面读取图标位置'
    return this.deskOnline?'电脑助手已连接 · 返回桌面开始互动':'电脑已断开 · 可手动标记离线落点'
  }
  @State askingDesk: boolean = false
  private waitingForDesk: boolean = false
  private deskTimeout: number = -1
  private desktopReturn(): void {
    if(!this.front){stopVoice();this.voiceStatus=''}
    if (!this.front) {clearTimeout(this.deskTimeout);return}
    this.refreshDesk()
    if (!this.waitingForDesk) {this.openPets();return}
    if (this.desktopReady) { this.finishDesk(true); return }
    clearTimeout(this.deskTimeout)
    this.deskTimeout = setTimeout(() => {
      if (this.waitingForDesk && this.front) {this.refreshDesk();this.finishDesk(this.desktopReady)}
    }, 900)
  }
  private finishDesk(on:boolean,helper:boolean=false):void {
    if(this.manualDesk==='auto'){endVision();this.localDeskStatus=''}
    this.waitingForDesk = false
    this.manualDesk=''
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
        this.getUIContext().getPromptAction().showToast({message:tr('请在系统设置的辅助功能中开启「Rainling · 桌面互动」',this.english)})
      } catch (_) {}
    }
  }
  private toggleDesk(on:boolean):void {
    // ArkUI also notifies after programmatic switch changes, such as entering manual mode.
    const shown=this.askingDesk || (this.play && (this.desktopReady || this.deskHelper || this.manualDesk!==''))
    if (on===shown) return
    if (on) this.refreshDesk()
    if (!on || this.desktopReady) { this.finishDesk(on); return }
    if (this.askingDesk) return
    this.askingDesk = true
    const emulator = deviceInfo.productModel.toLowerCase().includes('emulator')
    const choices:AlertDialogButtonOptions[] = [
      {value:tr('取消',this.english),action:()=>this.finishDesk(false)},
      {value:this.english?'Detect offline':'离线自动识别',action:()=>{this.finishDesk(false);this.promptVision()}}
    ]
    if(this.deskListed&&!this.deskOnline){
      choices.push({value:tr('去设置',this.english),action:()=>{this.desktopSettings()}})
    }else{
      choices.push({value:tr(emulator?'使用模拟器助手':'使用 USB 助手',this.english),action:()=>this.finishDesk(true,true)})
    }
    this.getUIContext().showAlertDialog({
      title:tr('开启桌面互动？',this.english),
      message:(this.english?'Offline detection uses screen capture on this device. No computer or network is needed. ':'离线自动识别使用本机截屏，无需电脑和网络。')+
        (this.deskListed&&!this.deskOnline?
          (this.english?'Alternatively, enable the Rainling desktop service in Accessibility.':'也可去辅助功能设置开启「Rainling · 桌面互动」。'):
          (this.english?'The optional computer helper uses a debug connection to get icon positions.':'电脑助手需要调试连接，只接收图标和文件夹坐标。')+
          (this.deskOnline?'':(this.english?' Helper disconnected.':'助手当前未连接。'))),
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
  @StorageLink('savedWater') savedWater:boolean=false
  @StorageLink('savedDeep') savedDeep: boolean = false
  @StorageLink('petPercent') petPercent: number = 100
  @StorageLink('meterRevision') @Watch('budgetNotice') billRevision:number=0
  private budgetNotice():void{
    const cap=AppStorage.get<number>('callLimit')||0
    if(cap>0&&todayCalls()===cap){
      try{this.getUIContext().getPromptAction().showToast({message:this.english?'Daily API limit reached. Automatic chats paused.':'已达今日 API 调用预算，自动发言已暂停。'})}catch(_){}
    }
  }
  @StorageLink('front') @Watch('desktopReturn') front: boolean = true
  @StorageLink('stillSeconds') gap: string = '60'
  @StorageLink('aiWalk') aiWalk: boolean = false
  @StorageLink('aiGap') aiGap: number = 0
  @State selection: string = '60'
  @StorageLink('walk') walk: boolean = true
  @StorageLink('rows') rows: number = 3
  @StorageLink('floating') floating: string = 'off'
  @StorageLink('floatHint') floatHint: string = ''
  @StorageLink('provider') provider: string = LOCAL
  @StorageLink('model') model: string = ''
  @StorageLink('hasSkin') hasSkin:boolean=false
  @State voiceStatus:string=''
  @StorageLink('speech') speech: string = GREETING
  @StorageLink('pulse') @Watch('refresh') pulse: number = 0
  @StorageLink('activeAI') activeAI: boolean = true
  @StorageLink('autoCount') autoCount: number = 0
  @StorageLink('journalRevision') journalRevision:number=0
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
    stopVoice()
    this.voiceStatus=''
    clearInterval(this.timer)
    if (this.panel === '桌宠大小') {this.parkDemo=false;saveSize(this.petPercent)}
    if (this.panel === '散步节奏') setPace(this.selection || this.gap, this.aiWalk)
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
    Button(title===WATER?'Luna · Water555':title===LUNA?(this.english?'Codex · PC':'Codex · 电脑'):tr(title,this.english)).fontSize(this.english?13:14).fontWeight(FontWeight.Medium)
      .fontColor(this.chosen(title) ? '#FFFFFF' : INK).height(36).padding({ left: this.english?7:11, right: this.english?7:11 })
      .backgroundColor(this.chosen(title) ? (this.whale ? BLUE : PURPLE) : '#FFFFFFFF')
      .onClick(action)
  }

  @StorageLink('mask') friendMask:number=0
  @StorageLink('continuous') continuous:boolean=true
  @StorageLink('social') social:boolean=true
  @StorageLink('share') share:boolean=true
  @StorageLink('meetFailed') meetFailed:boolean=false
  @State styleText:string=''
  private selectedActor():number{return this.reader>=0?this.reader+2:(this.whale?1:0)}
  private setTeam(mask:number):void{
    saveChoice('mask',mask&mobileMask&~(1<<this.selectedActor()))
    if(this.emptyTeam)saveChoice('emptyTeam',false)
  }
  private toggleMember(id:number):void{
    if(this.emptyTeam){
      this.selectMember(id)
      return
    }
    if(id!==this.selectedActor()){
      this.setTeam(this.friendMask^(1<<id))
      return
    }
    const next=mobileRoles.find((other:number):boolean=>(this.friendMask&(1<<other))!==0)
    if(next!==undefined){
      // Remove the successor from the companion list first to avoid swapping the old leader back in.
      this.setTeam(this.friendMask&~(1<<next))
      this.selectMember(next)
    }else{
      saveChoice('emptyTeam',true)
      if(this.floating==='on')dismiss()
    }
  }
  private selectMember(id:number):void{
    if(this.emptyTeam)saveChoice('emptyTeam',false)
    if(id!==this.selectedActor()){
      if(id>=2)switchReader(id-2)
      else switchPet(id===1)
    }
    this.styleText=tasteOf(id)
  }
  private choose(id:number):void{
    this.selectMember(id)
    this.close()
  }
  @Builder
  characters(){
    Column({space:12}){
      Text(tr('点名字切换角色，点 ＋ 加入，点 ✓ 或「收回」退出散步。',this.english)).fontColor(MUTED).fontSize(14).lineHeight(21)
      Row({space:8}){
        this.pill('全部加入',()=>this.setTeam(mobileMask))
        this.pill('只留当前',()=>this.setTeam(0))
        Text('共 '+(this.emptyTeam?0:1+names.filter((_:string,i:number)=>(this.friendMask&(1<<i))!==0).length)+' 位').fontSize(13).fontColor(MUTED)
      }
      ForEach(mobileRoles,(id:number)=>{
        this.characterItem(id)
      })
      Row(){
        Text(tr('相遇时 AI 对话',this.english)).fontColor(INK).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.social}).selectedColor(PURPLE).onChange((on:boolean)=>saveChoice('social',on))
      }.width('100%')
      if(this.social){
        Row(){
          Text(tr('持续自动交流',this.english)).fontColor(INK).layoutWeight(1)
          Toggle({type:ToggleType.Switch,isOn:this.continuous}).selectedColor(PURPLE).onChange((on:boolean)=>saveChoice('continuous',on))
        }.width('100%')
      }
      Row(){
        Text(tr('共享最近 10 条聊天',this.english)).fontColor(INK).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.share}).selectedColor(PURPLE).onChange((on:boolean)=>{forgetShared();saveChoice('share',on)})
      }.width('100%')
      Text(tr((!this.bothOnline?'离线时不会生成相遇对话。':(this.meetFailed?'上次相遇请求失败，请检查模型设置。':''))+'每次相遇请求 2 次，舞麟和古月 4 次。持续交流默认开启，不限次数，自动相遇至少间隔 90 秒，会消耗 API 额度。关闭持续交流后最多自动相遇 4 次。手动拖近另计。共享包括你与角色的聊天，关闭即清空。',this.english))
        .fontColor(MUTED).fontSize(13).lineHeight(20)
      Text(tr(names[this.selectedActor()]+'的表达偏好',this.english)).fontColor(INK).fontWeight(FontWeight.Bold).fontSize(17)
      Text(tr(this.styleText||'告诉 TA 你喜欢的说话方式，或点下方设置。',this.english)).fontColor(MUTED).fontSize(14)
      Flex({wrap:FlexWrap.Wrap}){
        ForEach(['简短','温柔一点','少反问','甜一点','清空偏好'],(word:string)=>{
          this.pill(word,()=>{this.styleText=learn(this.selectedActor(),word)})
        })
      }
      if(this.floating==='off'){
        Button(tr('放到桌面散步',this.english)).width('100%').backgroundColor(PURPLE).onClick(()=>{this.close();roam(this.contextOfPage(),this.getUIContext().vp2px(100)/100)})
      }
    }.alignItems(HorizontalAlign.Start).width('100%')
  }
  @Builder
  characterItem(id:number){
    Row(){
      Portrait({ index: id, side: 38 }).onClick(() => this.choose(id))
      Text(tr(names[id],this.english)).layoutWeight(1).maxLines(1).minFontSize(11).maxFontSize(16).fontWeight(FontWeight.Medium).fontColor(!this.emptyTeam&&id===this.selectedActor()?'#FFFFFF':INK)
        .height(46).onClick(()=>this.choose(id))
      Button(tr(this.emptyTeam?'＋':id===this.selectedActor()?'收回':(this.friendMask&(1<<id))!==0?'✓':'＋',this.english)).fontSize(this.english?11:13).height(32).width(this.english?60:46).padding(0)
        .enabled(this.floating!=='starting').backgroundColor((this.friendMask&(1<<id))!==0?PURPLE:'#F3F0FA')
        .fontColor((this.friendMask&(1<<id))!==0?'#FFFFFF':PURPLE)
        .accessibilityText(tr(!this.emptyTeam&&(id===this.selectedActor()||(this.friendMask&(1<<id))!==0)?'收回':'加入',this.english)+' '+tr(names[id],this.english))
        .onClick(()=>this.toggleMember(id))
    }.width('100%').padding({left:4,right:6}).borderRadius(15).backgroundColor(!this.emptyTeam&&id===this.selectedActor()?PURPLE:'#FFFFFF')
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
        if(this.parkDemo){
          ParkView({slot:costume(this.selectedActor(),this.uniform),route:this.route-1,done:()=>{this.parkDemo=false}})
        }else{
          Stack() {
            Stage({ live: this.front, previewSize: true, trial:this.trial })
          }.width(sizeFor(this.petPercent)).height(sizeFor(this.petPercent) + 3)
        }
      }.width('100%').height(232).borderRadius(22).clip(true)
        .linearGradient({ angle: 166, colors: [
          [this.whale ? '#A8D9FF' : '#D5CAFF', 0], ['#FFF1DF', 1]
        ] })
      Row() {
        Text(tr('桌宠大小',this.english)).fontSize(16).fontColor(INK)
        Blank()
        Text(this.petPercent + '%').fontSize(22).fontWeight(FontWeight.Bold)
          .fontColor(this.whale ? BLUE : PURPLE)
      }.width('100%')
      Slider({ value: this.petPercent, min: 60, max: 200, step: 5 })
        .selectedColor(this.whale ? BLUE : PURPLE)
        .onChange((value, mode) => {this.parkDemo=false;this.changeSize(value, mode === SliderChangeMode.End || mode === SliderChangeMode.Click)})
      Row() {
        ForEach([60, 100, 150, 200], (value: number) => {
          Button(tr(value === 100 ? '原大小' : value + '%',this.english)).height(34).fontSize(14)
            .backgroundColor(this.petPercent === value ? (this.whale ? BLUE : PURPLE) : '#EEEAF9')
            .fontColor(this.petPercent === value ? Color.White : INK)
            .onClick(() => {this.parkDemo=false;this.changeSize(value, true)})
        })
      }.width('100%').justifyContent(FlexAlign.SpaceBetween)
      if(this.bones&&(this.reader>=0||this.rows===3)){
        Row({space:6}){
          ForEach(mobileMask===3?['nod','tilt','shake','wave','sit']:['nod','tilt','shake','wave'],(name:string,i:number)=>{
            Button(this.english?['Nod','Tilt','Shake','Wave','Sit'][i]:['点头','歪头','摇头','挥手','坐下'][i])
              .layoutWeight(1).fontSize(14).height(36).padding(0)
              .backgroundColor('#EDE8FB').fontColor(PURPLE)
              .enabled(!this.parkDemo).onClick(()=>{this.trial=name+':'+Date.now()})
          })
        }.width('100%')
        Button(this.parkDemo?(this.english?'Stop preview':'结束预览'):(this.english?'Desktop tricks · Preview':'桌面预览 · 攀爬与绳桥'))
          .width('100%').height(40).fontSize(15).backgroundColor(PURPLE)
          .onClick(()=>{if(!this.parkDemo)this.route++;this.parkDemo=!this.parkDemo})
      }
      Text(tr('调整立即生效，所有角色共用此大小。双击展开的聊天框保持原字号。',this.english))
        .fontColor(MUTED).fontSize(14).lineHeight(22)
    }.width('100%').alignItems(HorizontalAlign.Start).padding(16).borderRadius(24).backgroundColor('#FFFFFF')
  }

  @Builder
  pace() {
    Column({ space: 18 }) {
      Text(this.english?'Minimum still time':'最短静止时间').fontSize(19).fontWeight(FontWeight.Medium).fontColor(INK)
      Row({space:10}) {
        TextInput({text:this.selection,placeholder:this.english?'Enter seconds':'输入秒数'})
          .layoutWeight(1).type(InputType.Number).fontSize(20).fontColor(INK)
          .onChange((input:string)=>{
            this.selection=input.replace(/[^0-9]/g,'').replace(/^0+/,'')
          })
          .onSubmit(()=>{setPace(this.selection || this.gap,this.aiWalk)})
        Text(this.english?'sec':'秒').fontColor(MUTED)
        Button(this.english?'Save':'保存').height(40).backgroundColor(PURPLE)
          .enabled(this.selection.length>0).onClick(()=>this.close())
      }.width('100%')
      Row() {
        ForEach(['15','60','300','1800'],(seconds:string,i:number)=>{
          Button(this.english?['15s','1m','5m','30m'][i]:['15 秒','1 分钟','5 分钟','30 分钟'][i])
            .height(36).fontSize(14).padding({left:9,right:9})
            .backgroundColor(this.selection===seconds?PURPLE:'#EFEAFB')
            .fontColor(this.selection===seconds?'#FFFFFF':INK)
            .onClick(()=>{this.selection=seconds;setPace(seconds,this.aiWalk)})
        })
      }.width('100%').justifyContent(FlexAlign.SpaceBetween)
      Text(this.english?'Default 60 seconds. Enter any positive whole number. All pets wait between actions. You can tap, drag or chat anytime.':'默认 60 秒，可输入任意正整数，不限上限。所有桌宠在自主动作之间至少静止这么久，点击、拖动和聊天不受影响。')
        .fontSize(14).lineHeight(22).fontColor(MUTED)
      Row({space:8}){
        Text(this.english?'Let AI extend the pause':'允许 AI 延长静止时间').layoutWeight(1).fontSize(16).fontColor(INK)
        Toggle({type:ToggleType.Switch,isOn:this.aiWalk}).selectedColor(PURPLE)
          .onChange((value:boolean)=>setPace(this.selection||this.gap,value))
      }.width('100%')
      if(this.aiWalk&&this.aiGap>Number(this.selection||this.gap)){
        Text(this.english?'AI extended to '+this.aiGap+' seconds':'AI 已延长至 '+this.aiGap+' 秒').fontColor(MUTED).fontSize(14)
      }
    }.width('100%').alignItems(HorizontalAlign.Start).backgroundColor('#FFFFFF').padding(18).borderRadius(22)
  }

  @Builder
  home() {
    Column({ space: 10 }) {
      Row() {
        Column({ space: 3 }) {
          Text($r('app.string.app_name')).fontSize(25).fontWeight(FontWeight.Bold).fontColor(INK)
          Text(tr(this.provider === LOCAL ? '离线陪伴' : (this.provider === DEEP && this.model === defaultModel(DEEP) ?
            'DeepSeek V4.1 Flash' : this.provider===WATER&&this.model===WATER_MODEL?'Luna · Water555':this.provider + '  ·  ' + this.model),this.english))
            .fontColor(MUTED).fontSize(12).maxLines(1).textOverflow({ overflow: TextOverflow.Ellipsis })
        }.alignItems(HorizontalAlign.Start).layoutWeight(1)
        this.pill('设备', () => this.devices())
        Blank().width(6).layoutWeight(0)
        this.pill('大小', () => { this.panel = '桌宠大小' })
        Blank().width(6).layoutWeight(0)
        this.pill('聊天设置', () => {
          this.editModel(this.perPet?this.selectedActor():-1)
          this.scroller.scrollEdge(Edge.Top)
          this.panel = '聊天设置'
        })
      }.width('100%')
      Column({ space: 10 }) {
        Row({ space: 10 }) {
          this.pill('角色', () => { this.styleText=tasteOf(this.selectedActor()); this.panel = '角色'; this.scroller.scrollEdge(Edge.Top) })
          Text(tr(names[this.selectedActor()],this.english)).fontSize(17).fontWeight(FontWeight.Bold).fontColor(INK)
          if(this.friendMask>0){ Text(tr('和同伴一起',this.english)).fontColor(MUTED).fontSize(13).maxLines(1).layoutWeight(1) }
          else { Blank() }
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
          Button() {
            Text(this.english?englishTopic(readers[this.reader].scenes[this.topicIndex].question):readers[this.reader].scenes[this.topicIndex].question)
              .fontSize(this.english?13:14).fontColor(readers[this.reader].accent).textAlign(TextAlign.Center).maxLines(2)
          }.layoutWeight(1).enabled(!this.busy).backgroundColor(readers[this.reader].tint)
            .height(this.english?44:36).padding({ left: 10, right: 10 })
            .onClick(() => {
              AppStorage.setOrCreate('fromPet', false)
              send(this.english?englishTopic(readers[this.reader].scenes[this.topicIndex].question):readers[this.reader].scenes[this.topicIndex].question)
              this.nextTopic()
            })
          Blank().width(6)
          this.pill('换个问题', () => this.nextTopic())
        } else {
          Text(tr('自动散步',this.english)).fontSize(15).fontColor(INK)
          Toggle({ type: ToggleType.Switch, isOn: this.walk }).selectedColor(this.whale ? BLUE : PURPLE)
            .onChange((value) => { this.walk = value }).scale({ x: 0.86, y: 0.86 })
          Blank()
          this.pill(this.gap.length>6?(this.english?'Still time':'静止时间'):'间隔 ' + this.gap + ' 秒', () => {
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
          Text(tr('自动散步',this.english)).fontSize(15).fontColor(INK)
          Toggle({ type: ToggleType.Switch, isOn: this.walk }).selectedColor(readers[this.reader].accent)
            .onChange((value) => { this.walk = value })
          Blank()
          if (this.reader === 0) {
            this.pill('换装', () => { this.panel = '舞麟衣柜' })
            Blank().width(8).layoutWeight(0)
          }
          this.pill(this.gap.length>6?(this.english?'Still time':'静止时间'):'间隔 ' + this.gap + ' 秒', () => {
            this.selection = this.gap
            this.panel = '散步节奏'
          })
        }.width('100%')
      }
      Row() {
        Column({ space: 3 }) {
          Text(tr('桌面互动',this.english)).fontSize(15).fontColor(INK)
          Text(tr(this.deskHint(),this.english))
            .fontSize(12).fontColor(MUTED)
        }.layoutWeight(1).alignItems(HorizontalAlign.Start)
        this.pill(this.english?'Mark':'手动',()=>this.showMarks())
        if(this.landmarks!=='[]'){
          this.pill('清空',()=>this.getUIContext().showAlertDialog({
            title:tr('清空本机标记的落点？',this.english),message:tr('清空后需要重新标记。',this.english),
            primaryButton:{value:tr('取消',this.english),action:()=>{}},
            secondaryButton:{value:tr('清空',this.english),action:()=>{if(this.manualDesk==='mark'||this.manualDesk==='play')this.finishDesk(false);saveChoice('landmarks','[]')}}
          }))
        }
        Toggle({ type: ToggleType.Switch, isOn: this.askingDesk || (this.play && (this.desktopReady || this.deskHelper || this.manualDesk!=='')) }).selectedColor(this.whale ? BLUE : PURPLE)
          .onChange((on:boolean) => this.toggleDesk(on))
      }.width('100%')
      Row({space:8}){
        Column({space:3}){
          Text(this.english?'Offline icon detection':'离线自动识别').fontSize(15).fontColor(INK)
          Text(this.visionHint()).fontSize(12).fontColor(MUTED).maxLines(2)
        }.layoutWeight(1).alignItems(HorizontalAlign.Start)
        Button(this.manualDesk==='auto'?(this.english?'Stop':'停止识别'):(this.english?'Detect':'自动识别'))
          .fontSize(14).height(36).fontColor('#FFFFFF').backgroundColor(this.whale?BLUE:PURPLE)
          .enabled(!this.authorizing).onClick(()=>{if(this.manualDesk==='auto')this.finishDesk(false);else this.promptVision()})
      }.padding(10).backgroundColor('#F4F2FC').borderRadius(14).width('100%')
      Row({space:8}){
        Text(this.english?'Pet journal':'陪伴手记').fontSize(15).fontWeight(FontWeight.Medium).fontColor(INK)
        Blank()
        if(this.journalRevision>=0){
          Text(petMood(journalOf(this.selectedActor()).mood(),this.english)+'  ›').fontColor(PURPLE).fontSize(15)
        }
      }.width('100%').backgroundColor('#F0EBFC').padding(12).borderRadius(16)
        .onClick(()=>{this.panel='陪伴手记';this.scroller.scrollEdge(Edge.Top)})
      if (this.provider !== LOCAL) {
        Row() {
          Column({ space: 4 }) {
            Text(tr('AI 主动陪伴',this.english)).fontColor(INK).fontSize(15)
            Text(this.english?'After 2 idle minutes, one request produces 2–3 bubbles. At least 15 minutes apart. Used '+this.autoCount+'/4 this session.':'空闲 2 分钟后主动聊两三句，每轮请求一次，间隔至少 15 分钟。本次已用 '+this.autoCount+'/4 轮。')
              .fontColor(MUTED).fontSize(12).lineHeight(17)
          }.layoutWeight(1).alignItems(HorizontalAlign.Start)
          Toggle({ type: ToggleType.Switch, isOn: this.activeAI }).selectedColor(this.whale ? BLUE : PURPLE)
            .onChange((value:boolean) => saveChoice('activeAI',value))
        }.width('100%')
      }
      Button(tr(this.floating === 'off' ? '放到桌面散步' : this.floating === 'starting' ? '正在开启…' : '收回桌宠',this.english))
        .width('100%').height(50).fontSize(17).fontWeight(FontWeight.Bold)
        .backgroundColor(this.whale ? BLUE : PURPLE).fontColor('#FFFFFF')
        .onClick(() => roam(this.contextOfPage(), this.getUIContext().vp2px(100) / 100))
      Text(tr(this.floatHint || (this.reader >= 0 ? '轻触看动作，双击聊天，长按拖动。点外侧收起对话。' :
        (this.floating === 'on' ? '已开启，回到桌面后也能一起散步。' :
        '单击做动作，双击聊天，点外侧收起。长按拖动，松手后沿新高度散步。')),this.english))
        .fontSize(12).fontColor(MUTED).textAlign(TextAlign.Center).lineHeight(18)
    }.width('100%')
  }

  @Builder
  commands(names: string[]) {
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(7), cross: LengthMetrics.vp(8) } }) {
      ForEach(names, (name: string) => {
        this.pill(name, () => {
          AppStorage.setOrCreate('fromPet', false)
          send(tr(name,this.english))
        })
      })
    }
  }

  @Builder
  devicePanel() {
    Text(this.speech).width('100%').padding(15).fontColor(INK).fontSize(15)
      .lineHeight(22).backgroundColor('#ECE6FB').borderRadius(16).maxLines(4)
    Row({space:8}){
      this.pill(this.english?'Read aloud':'朗读这条',()=>{sayLocal(this.speech,this.english,(msg:string)=>{this.voiceStatus=msg})})
      this.pill(this.english?'Stop reading':'停止朗读',()=>{stopVoice();this.voiceStatus=''})
    }
    if(this.voiceStatus){Text(this.voiceStatus).fontSize(13).fontColor(MUTED)}
    Text(this.english?'Try “Remind me in 15 minutes”. One timer runs at a time. Paste text after “Summarize:” or “Translate to English:”. Only this excerpt goes to the selected model.':'可说「15分钟后提醒我」或「取消提醒」。新提醒会替换旧的。输入「总结：」「翻译成英文：」「提取待办：」并粘贴选文，仅将选文交给所选模型。')
      .fontSize(14).fontColor(MUTED).lineHeight(22)
    Text(this.english?'Try “Set alarm for 07:30”, “Timer 10 minutes”, “Add event tomorrow 09:00 Planning”. Reminders use system notifications.':'可用系统输入法说「每天早上七点的闹钟」「倒计时十分钟」「添加日程 明天 09:00 开会」。闹钟与倒计时通过系统代理提醒，日程仅在本机显示。')
      .fontSize(14).fontColor(MUTED).lineHeight(22)
    Row({space:8}){
      this.pill(this.english?'Today’s agenda':'今天的日程',()=>{send('今天的日程')})
      this.pill(this.english?'Tomorrow':'明天的日程',()=>{send('明天的日程')})
    }
    Text(tr('本机操作',this.english)).fontWeight(FontWeight.Bold).fontSize(17).fontColor(INK)
    Text(tr('在聊天里直接说「打开计算器并查看电量」。所有模型共用本机指令，无需再次确认。若系统计算器打不开，将使用桌宠计算器。',this.english))
      .fontSize(14).fontColor(MUTED).lineHeight(22)
    this.commands(['打开计算器','查看电量','打开设置','打开日历','打开文件管理','打开浏览器','打开时钟','打开备忘录'])
    Text(tr('跨应用导航',this.english)).fontWeight(FontWeight.Bold).fontSize(17).fontColor(INK)
    Text(tr('电脑助手  ·  ' + (this.connected ? '在线' : '未连接') + '     无障碍翻页  ·  ' + (this.gestureReady ? '已连接' : '未连接'),this.english))
      .fontColor(PURPLE).fontSize(14)
    Text(tr('返回和回桌面需要电脑助手。翻页可用电脑助手或系统已启用的「Rainling · 翻页」服务。系统可能限制应用跳转。',this.english))
      .fontSize(14).fontColor(MUTED).lineHeight(22)
    this.commands(['回到桌面','返回上一页','向上翻页','向下翻页'])
  }

  @StorageLink('perPet') perPet:boolean=false
  @StorageLink('bothOnline') bothOnline:boolean=false
  @StorageLink('routeEpoch') routeEpoch:number=0
  @State editingPet:number=-1
  private editModel(id:number):void{
    const choice=routes.pick(id)
    this.editingPet=id
    this.service=choice.provider
    this.name=choice.model||selectedModel(this.service)
    this.token=''
    this.notice=''
  }
  private modelLabel(id:number,epoch:number):string{
    const item=routes.pick(id)
    if(item.provider===LOCAL)return this.english?'Offline':'离线'
    if(item.provider===LUNA)return 'Codex · PC'
    if(item.provider===WATER&&item.model===WATER_MODEL)return 'Luna · Water555'
    if(item.provider===DEEP&&item.model===defaultModel(DEEP))return 'DeepSeek Flash'
    return item.provider+' · '+item.model
  }
  @Builder
  routeEditor(){
    Column({space:9}){
      Row(){
        Text(this.english?'Different models per pet':'按角色选择模型').fontSize(16).fontWeight(FontWeight.Medium).fontColor(INK).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.perPet}).selectedColor(PURPLE).onChange((on:boolean)=>{
          if(on===this.perPet)return
          try{
            switchRouting(on)
            this.editModel(on?this.selectedActor():-1)
          }catch(_){this.notice=this.english?'Unable to save choice':'无法保存，请重试。'}
        })
      }.width('100%')
      if(this.perPet){
        Row({space:7}){
          ForEach([0,1],(id:number)=>{
            Column({space:4}){
              Text(tr(names[id],this.english)).fontSize(15).fontWeight(FontWeight.Medium).fontColor(this.editingPet===id?'#FFFFFF':INK)
              Text(this.modelLabel(id,this.routeEpoch)).fontSize(12).fontColor(this.editingPet===id?'#F6F3FF':MUTED)
                .maxLines(1).textOverflow({overflow:TextOverflow.Ellipsis})
            }.layoutWeight(1).padding(11).borderRadius(14).backgroundColor(this.editingPet===id?PURPLE:'#F2EFFB')
              .onClick(()=>{if(this.editingPet!==id)this.editModel(id)})
          },(id:number)=>id.toString())
        }.width('100%')
        Text(this.english?'Save one pet at a time. Each speaker uses its own model. Both must be online for encounters. Same provider shares one key.':'选中角色后单独保存。两只都联网才会相遇对话，每句由发言者的模型生成。同一服务共用一份密钥。').fontSize(13).fontColor(MUTED)
      }
      Text(this.english?'Switching starts a new chat. Turning off restores the shared model. Shared context can reach both providers.':'切换会新建对话。关闭后恢复共用模型，独立设置保留。开启上下文共享时，两家服务都可能收到共享内容。').fontSize(12).fontColor(MUTED)
    }.alignItems(HorizontalAlign.Start).padding(14).borderRadius(20).backgroundColor('#FFFFFF').width('100%')
  }

  private hasSavedKey():boolean{
    return this.service===WATER?this.savedWater:this.service===DEEP&&this.savedDeep
  }

  @Builder
  settings() {
    this.serviceSettings()
    Column({space:8}){
      Text(this.english?'Conversation memory':'对话记忆').fontColor(INK).fontSize(16).fontWeight(FontWeight.Medium)
      Row({space:6}){
        ForEach(roundOptions,(rounds:number)=>{
          Button(rounds+(this.english?' turns':' 轮')).fontSize(14).height(36).layoutWeight(1)
            .backgroundColor(this.chatRounds===rounds?PURPLE:'#F3F1FA')
            .fontColor(this.chatRounds===rounds?'#FFFFFF':INK)
            .onClick(()=>saveChoice('chatRounds',rounds))
        },(rounds:number)=>rounds.toString())
      }.width('100%')
      Text(this.english?'Per character, this session only. Up to 24,000 characters of history per request. A longer history may cost more. Changes take effect on the next message.':'每位角色各自记住本次会话。每次最多带上约 2.4 万字符的历史，轮数越多，用量可能越高。选择后下条消息生效。')
        .fontSize(13).fontColor(MUTED).lineHeight(20)
    }.alignItems(HorizontalAlign.Start).width('100%').padding(14).borderRadius(20).backgroundColor('#FFFFFF')
    Row({space:6}){
      Text(this.english?'Language':'语言 · Language').layoutWeight(1).fontSize(15).fontColor(INK).fontWeight(FontWeight.Medium)
      ForEach([false,true],(en:boolean)=>{
        Button(en?'English':'中文').fontSize(14).height(36).padding({left:13,right:13})
          .backgroundColor(this.english===en?PURPLE:'#F3F1FA')
          .fontColor(this.english===en?'#FFFFFF':INK)
          .onClick(()=>{
            if(this.english===en)return
            saveChoice('english',en)
            updateLanguage()
          })
      })
    }.width('100%').padding(12).borderRadius(20).backgroundColor('#FFFFFF')
    Row({space:8}){
      Column({space:4}){
        Text(this.english?'Show pets when Rainling opens':'打开应用时放出桌宠').fontColor(INK).fontSize(15).fontWeight(FontWeight.Medium)
        Text(this.english?'Dismissed pets return the next time you open Rainling.':'手动收回后，下次打开 Rainling 时再放出。').fontColor(MUTED).fontSize(12)
      }.layoutWeight(1).alignItems(HorizontalAlign.Start)
      Toggle({type:ToggleType.Switch,isOn:this.showOnOpen}).selectedColor(PURPLE)
        .onChange((on:boolean)=>saveChoice('showOnOpen',on))
    }.width('100%').padding(14).borderRadius(20).backgroundColor('#FFFFFF')
    Row({space:8}){
      Column({space:4}){
        Text(this.english?'Skeletal motion · Beta':'骨骼动画 · 试用').fontColor(INK).fontSize(15).fontWeight(FontWeight.Medium)
        Text(this.english?'5 characters and 7 built-in looks. Try gestures under Size.':'支持 5 名角色、7 套内置造型。点「大小」试动作。').fontColor(MUTED).fontSize(12)
      }.layoutWeight(1).alignItems(HorizontalAlign.Start)
      Toggle({type:ToggleType.Switch,isOn:this.bones}).selectedColor(PURPLE)
        .onChange((on:boolean)=>saveChoice('bones',on))
    }.width('100%').padding(14).borderRadius(20).backgroundColor('#FFFFFF')
    CarePanel()
    UsagePanel()
  }

  @Builder
  serviceSettings(){
    if(mobileMask===3){this.routeEditor()}
    Text(tr('所有模式都支持「打开计算器」「查电量」等本机指令。可在首页的「设备」查看支持的操作。主动陪伴不会操作设备。',this.english))
      .fontColor(MUTED).fontSize(14).lineHeight(21)
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(5), cross: LengthMetrics.vp(5) } }) {
      ForEach([DEEP, WATER, LUNA, GPT, LOCAL], (item: string) => {
        this.pill(item, () => {
          if (this.service !== item) {
            this.token = ''
            this.service = item
            this.notice = ''
            const saved=routes.pick(this.editingPet)
            this.name = saved.provider===item?saved.model:selectedModel(item)
          }
        })
      })
    }
    if (this.service === LUNA) {
      Text(tr('GPT-6-Luna  ·  本机 Codex',this.english)).fontColor(INK).fontSize(17)
      Text(this.english?'Uses the connected computer’s Codex quota. Shares this message and up to '+this.chatRounds+' previous turns.':'通过本机调试通道发送本次消息和最近最多 '+this.chatRounds+' 轮对话。需要连接电脑，使用电脑上的 Codex 账号额度。')
        .fontColor(MUTED).fontSize(14).lineHeight(22)
    } else if (this.service !== LOCAL) {
      Text(tr(this.service === DEEP && this.name === defaultModel(DEEP) ? '模型名称 · DeepSeek V4.1 Flash' : '模型名称',this.english)).fontColor(INK)
      TextInput({ text: this.name }).fontColor(INK).backgroundColor('#FFFFFF').maxLength(120)
        .onChange((value) => { this.name = value })
      if(this.service===WATER){
        Row(){
          Text(this.english?'Direct via Water555. No PC needed.':'通过 Water555 直连，无需电脑。').fontColor(MUTED).fontSize(13).layoutWeight(1)
          if(this.name!==WATER_MODEL){
            this.pill(this.english?'Reset to Luna':'恢复 Luna',()=>{this.name=WATER_MODEL})
          }
        }.width('100%')
      }
      Text(this.service===WATER?'Water555 Token':'API Key').fontColor(INK)
      TextInput({ text: this.token, placeholder: tr(this.hasSavedKey()?'已加密保存 · 留空沿用，输入可更换':this.service===WATER?(this.english?'Enter Water555 Token':'输入 Water555 Token'):'输入 API Key',this.english) })
        .fontColor(INK).backgroundColor('#FFFFFF').type(InputType.Password).enableAutoFill(false)
        .onChange((value) => { this.token = value })
      if (this.hasSavedKey()) {
        Button(tr('移除已保存的密钥',this.english)).fontSize(14).fontColor('#9D4252').backgroundColor('#FFF0F2')
          .onClick(() => {
            try {
              forgetService(this.service)
              this.token = ''
              this.notice = this.service===WATER?(this.english?'Water555 Token removed.':'已移除 Water555 Token。'):'已移除 DeepSeek 密钥。'
            } catch (_) { this.notice = '未能移除，请解锁设备后重试。' }
          })
      }
      Text((this.english?'Sends the message and up to '+this.chatRounds+' previous turns to the selected provider. Charges may apply. ':'本次消息和最近最多 '+this.chatRounds+' 轮对话将发送给所选服务商，可能产生费用。')+
        (this.service===GPT?(this.english?'This key lasts for this session.':'密钥仅在本次应用进程中使用。'):(this.english?'Credentials stay encrypted on this device.':'凭据由系统在本机加密保存。')))
        .fontColor(MUTED).fontSize(14).lineHeight(22)
    } else {
      Text(this.english?'Local replies only. Remove saved credentials under the corresponding provider.':'仅使用本地预设回应。可在对应服务设置中移除已保存的凭据。').fontColor(MUTED).fontSize(14)
    }
    if (this.notice) { Text(tr(this.notice,this.english)).fontColor(MUTED).fontSize(14) }
    Text(tr('人设和表达偏好保存在本机，换密钥或模型后继续使用。应用设置会开始新对话，不转发之前的聊天。',this.english))
      .fontColor(MUTED).fontSize(14).lineHeight(22)
    Button(this.perPet&&this.editingPet>=0?(this.english?'Save for ':'保存给')+tr(names[this.editingPet],this.english):tr('应用设置并新建对话',this.english)).width('100%').backgroundColor(PURPLE)
      .enabled(this.service === LOCAL || this.service === LUNA || (this.name.trim().length > 0 && (this.token.trim().length > 0 || this.hasSavedKey())))
      .onClick(() => {
        try {
          applyService(this.service,this.name,this.token,this.editingPet)
          if(this.perPet){
            this.token=''
            this.notice=tr(names[this.editingPet],this.english)+(this.english?' · Saved':' · 已保存')
          }else this.close()
        } catch (_) { this.notice = '设置未生效，请检查密钥格式及设备解锁状态。' }
      })
  }

  @Builder
  wardrobe() {
    Text(tr((this.whale ? '鲸鱼娘 · 蓝汐' : '龙娘 · 霜星') + (this.rows === 3 ? '   内置形象' : '   自定义图集'),this.english))
      .fontColor(INK).fontSize(18)
    Stack() { Stage({ live: this.front }) }.width('100%').height(190)
    Text(tr('两只角色分别保存换装。请先解压素材包，选择 1536 × 2288 或 1536 × 1872 的透明 WebP / PNG 动作图集，最大 16 MB。',this.english))
      .fontSize(14).lineHeight(22).fontColor(MUTED)
    Button(tr('为当前角色导入图集',this.english)).width('100%').backgroundColor(this.whale ? BLUE : PURPLE)
      .onClick(async () => {
        try {
          this.notice = await importSkin(this.contextOfPage()) ? '已导入，主界面和闪控窗同步更新。' : ''
        } catch (_) { this.notice = '导入失败，请检查图集格式、尺寸和文件大小。' }
      })
    if (this.hasSkin) {
      this.pill(this.english?(this.rows===3?'Wear imported':'Wear built-in'):(this.rows===3?'穿回已导入图集':'换回内置 · 保留图集'), () => {
        try{wearDefault(this.rows!==3);this.notice=''}catch(_){this.notice=this.english?'Try again':'切换失败，请重试。'}
      })
      Text(this.english?'New imports replace the saved sheet.':'导入新图集会替换当前角色上一次的图集。').fontSize(13).fontColor(MUTED)
    }
    Text(tr(this.notice,this.english)).fontSize(14).fontColor(MUTED)
  }

  @Builder
  history() {
    if (!this.messages.length) {
      Text(tr('这里还没有消息。每个角色各自保留本次会话。',this.english)).fontColor(MUTED).fontSize(14)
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
          Text(tr(this.panel,this.english)).fontColor(INK).fontSize(24).fontWeight(FontWeight.Bold)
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
                Text(tr(i === 0 ? '经典白衣' : i === 1 ? '史莱克校服' : '红围巾',this.english)).fontWeight(FontWeight.Bold).fontColor(INK)
                Blank()
                Text(tr(this.uniform === i ? '已穿戴' : '换上',this.english)).fontColor('#186B63').fontSize(14)
              }.width('100%').padding(12).borderRadius(18).backgroundColor(this.uniform === i ? '#DBF1EA' : '#FFFFFF')
                .onClick(() => { wearUniform(i); this.close() })
            })
          } else if (this.panel === '换装') {
            this.wardrobe()
          } else if(this.panel==='陪伴手记'){
            JournalPage({actor:this.selectedActor(),en:this.english})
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
