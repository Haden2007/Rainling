import { tr } from '../core/Language'
import { readMarks } from '../core/Landmarks'
import { markIcon } from '../core/Roam'
import { PadCalc } from './PadCalc'
import { splitBubbles } from '../core/Bubbles'
import { Stage } from './Stage'
import { expand, startDrag, drag, bottom, petTouched } from '../core/Roam'
import { GREETING } from '../core/Chat'

@Entry
@Component
struct Roaming {
  @StorageLink('english') english:boolean=false
  @StorageLink('calcHost') calcHost: string = ''
  @StorageLink('reader') reader: number = -1
  @StorageLink('touchPose') touchPose: number = 0
  @StorageLink('pressed') pressed: boolean = false
  @StorageLink('petSide') petSide: number = 108
  @StorageLink('petShift') petShift: number = 0
  @StorageLink('manualDesk') manualDesk:string=''
  @StorageLink('landmarks') landmarks:string='[]'
  private hold: number = -1
  private finger: number = -1
  @State gaze:string=''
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
    if((event.type===TouchType.Down||event.type===TouchType.Move)&&this.petSide>0){
      this.gaze=point.x/this.petSide+','+point.y/this.petSide+','+Date.now()+','+
        (point.displayX-this.downX)/this.petSide+','+(point.displayY-this.downY)/this.petSide
    }
    if (event.type === TouchType.Down && this.finger === -1) {
      clearTimeout(this.waitTap)
      petTouched()
      this.pressed = true
      this.finger = point.id
      this.downX = point.displayX
      this.downY = point.displayY
      if (!this.bubble) {
        this.hold = setTimeout(() => {
          if (this.finger < 0 || this.bubble) return
          startDrag(this.downX, this.downY)
          this.dragging = true
        }, 380)
      }
    } else if (this.finger === point.id) {
      if(this.expanded&&!this.bubble&&!this.dragging&&event.type===TouchType.Move&&
        Math.abs(point.displayX-this.downX)+Math.abs(point.displayY-this.downY)>8){
        clearTimeout(this.hold)
        startDrag(this.downX,this.downY)
        this.dragging=true
      }
      if (this.dragging) drag(point.displayX, point.displayY)
      else if (Math.abs(point.displayX - this.downX) + Math.abs(point.displayY - this.downY) > 10) {
        clearTimeout(this.hold)
      }
      if (event.type === TouchType.Up) {
        if(this.dragging&&this.manualDesk==='mark')markIcon(point.displayX,point.displayY)
        clearTimeout(this.hold)
        this.finger = -1
        this.dragging = false
        this.releaseTouch()
      }
    }
  }
  private waitTap: number = -1
  private releaseTouch(): void {
    clearTimeout(this.waitTap)
    this.waitTap = setTimeout(() => { this.pressed = false }, 350)
  }

  @StorageLink('expanded') @Watch('onExpand') expanded: boolean = false
  @State bubbleText:string=''
  @StorageLink('walk') walk: boolean = true
  @StorageLink('whale') whale: boolean = false
  @StorageLink('speech') speech: string = GREETING
  @StorageLink('dragging') dragging: boolean = false
  @StorageLink('bubble') bubble: boolean = false
  @StorageLink('announcement') @Watch('announce') announcement: number = 0
  @StorageLink('tailX') tailX: number = 120
  private hide: number = -1
  private onExpand(): void {
    if (!this.expanded) clearTimeout(this.hide)
  }

  private chat(): void {
    clearTimeout(this.hide)
    expand(true, false)
  }

  private announce(): void {
    if ((this.expanded && !this.bubble) || this.dragging) return
    const line=AppStorage.get<string>('speech')||this.speech
    const pages=splitBubbles(line)
    clearTimeout(this.hide)
    this.bubbleText=pages[0]||line
    expand(true,true).then(()=>{
      if(this.bubble&&this.expanded&&line===this.speech)this.nextPage(pages,0,line)
    })
  }
  private nextPage(pages:string[],index:number,line:string):void{
    clearTimeout(this.hide)
    if(!this.expanded||!this.bubble)return
    if(index>=pages.length||line!==this.speech){expand(false);return}
    this.bubbleText=pages[index]
    this.hide=setTimeout(()=>this.nextPage(pages,index+1,line),Math.min(9500,3500+this.bubbleText.length*115))
  }
  aboutToDisappear(): void { clearTimeout(this.hide); clearTimeout(this.hold); clearTimeout(this.waitTap); this.pressed = false; this.dragging = false }

  build() {
    Column() {
      if (this.bubble) {
        Stack({ alignContent: Alignment.TopStart }) {
          Row().width(13).height(13).backgroundColor('#FFFCFAFF')
            .rotate({ angle: 45 }).position({ x: this.tailX, y: 72 })
          Text(this.bubbleText).fontSize(14).lineHeight(20).fontColor('#382954').maxLines(3)
            .textOverflow({ overflow: TextOverflow.Ellipsis }).padding({ left: 14, right: 14, top: 8, bottom: 8 })
            .width('100%').height(79).borderRadius(19).backgroundColor('#FFFCFAFF')
            .border({ width: 1, color: '#E3DAF5' })
        }.width('100%').height(90).onClick(() => this.chat())
      } else if (this.expanded && this.calcHost === 'float') {
        PadCalc()

      }
      Stack() {
        Stage({ roaming: true,gaze:this.gaze }).hitTestBehavior(HitTestMode.None)
        if(this.manualDesk==='mark'){
          Text(tr(readMarks(this.landmarks).length>0?'已标 '+readMarks(this.landmarks).length+' · 点我玩':'长按拖到图标',this.english))
            .fontSize(12).fontColor('#FFFFFF').backgroundColor('#ED584398').borderRadius(12)
            .padding({left:6,right:6,top:3,bottom:3}).hitTestBehavior(HitTestMode.None)
        }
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
          if(this.manualDesk==='mark'&&readMarks(this.landmarks).length>0){
            this.manualDesk='play'
            this.walk=true
            bottom()
          }else this.touchPose++
        })
      ))
    }.width('100%').height('100%').backgroundColor(Color.Transparent)
  }
}
