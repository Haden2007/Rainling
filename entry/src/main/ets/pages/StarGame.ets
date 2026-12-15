import { StarArcade } from '../core/StarArcade'
import { saveChoice } from '../core/Choices'

const STONES: string[] = ['#7063E0','#127F94','#B94678','#C16B25']
const SHINE: string[] = ['#D6CFFF','#9DFAFB','#FFBDD8','#FFE5AC']
const MARK: string[] = ['✦','◆','●','▲']

@Component
export struct StarGame {
  @Prop compact: boolean = false
  onBack: () => void = () => {}
  @StorageLink('english') en: boolean = false
  @StorageLink('front') @Watch('onFrontChanged') front: boolean = true
  @StorageLink('arcadeBest0') echo: number = 0
  @StorageLink('arcadeBest1') catchBest: number = 0
  @State game: StarArcade = new StarArcade()
  @State paused: boolean = false
  @State mode: number = 0
  private timer: number = -1
  private last: number = 0

  private playing(): boolean {
    return this.game.phase === 'show' || this.game.phase === 'input'
  }

  private saveBest(): void {
    if (this.game.score > (this.mode === 0 ? this.echo : this.catchBest)) {
      saveChoice('arcadeBest' + this.mode, this.game.score)
    }
  }

  private stop(): void {
    clearInterval(this.timer)
    this.timer = -1
  }

  private advance(): void {
    if (!this.playing() || this.paused) return
    const now = Date.now()
    this.game.tick(Math.max(0, now - this.last))
    this.last = now
    if (!this.playing()) {
      this.stop()
      this.saveBest()
    }
  }

  private run(): void {
    this.stop()
    this.paused = false
    this.last = Date.now()
    this.timer = setInterval(() => this.advance(), 40)
  }

  private start(): void {
    this.game.start(this.mode, Date.now())
    this.run()
  }

  private pause(): void {
    if (!this.playing()) return
    this.advance()
    if (!this.playing()) return
    this.stop()
    this.paused = true
    this.saveBest()
  }

  private onFrontChanged(): void {
    if (!this.compact && !this.front) this.pause()
  }

  aboutToDisappear(): void {
    this.stop()
    this.saveBest()
  }

  private menu(): void {
    this.stop()
    this.saveBest()
    this.game = new StarArcade()
    this.paused = false
  }

  private press(i: number): void {
    if (this.paused || this.game.phase !== 'input') return
    this.advance()
    if (this.game.phase !== 'input') return
    this.game.tap(i)
    if (!this.playing()) {
      this.stop()
      this.saveBest()
    }
  }

  private hint(): string {
    if (this.game.feedback === 'miss') return this.en ? 'Miss!' : '错过了'
    if (this.mode === 1) return this.en ? 'Combo ×' + this.game.combo : '连击 ×' + this.game.combo
    if (this.game.phase === 'show') return this.en ? 'Watch' : '记住顺序'
    return (this.en ? 'Repeat ' : '跟着点 ') + this.game.cursor + '/' + this.game.sequence.length
  }

  private bright(i: number): boolean {
    return this.game.lit === i || (this.game.flash === i && this.game.feedback === 'hit')
  }

  @Builder
  control(label: string, action: () => void, primary: boolean = false) {
    Button(label).height(this.compact ? 30 : 40).padding({left:this.compact?12:18,right:this.compact?12:18})
      .fontSize(this.compact ? 13 : 15).fontWeight(FontWeight.Medium)
      .backgroundColor(primary ? '#FFDE91' : '#414068').fontColor(primary ? '#332143' : '#FFFFFF')
      .onClick(action)
  }

  @Builder
  stone(i: number) {
    Stack() {
      Text(this.game.lit === i && this.mode === 1 ? '★' : MARK[i])
        .fontSize(this.compact ? 24 : 44).fontColor(this.bright(i) ? '#271F46' : '#FFFFFF')
      Text((i+1).toString()).fontSize(this.compact ? 11 : 14)
        .fontColor(this.bright(i) ? '#271F46' : '#E6FFFFFF').position({x:10,y:6})
    }.layoutWeight(1).height('100%').borderRadius(this.compact ? 14 : 24)
    .backgroundColor(this.game.flash === i && this.game.feedback === 'miss' ? '#AC2143' :
      this.bright(i) ? (this.mode === 1 ? '#FFDB77' : SHINE[i]) : STONES[i])
    .border({width:this.bright(i) ? 3 : 1, color:this.bright(i) ? '#FFFFFF' : '#45FFFFFF'})
    .scale({x:this.bright(i)?1:0.96, y:this.bright(i)?1:0.96})
    .animation({duration:80})
    .accessibilityText((this.en ? 'Stone ' : '星石 ') + (i + 1))
    .onClick(() => this.press(i))
  }

  @Builder
  field() {
    Row() {
      Text('♥'.repeat(this.game.hearts)).fontSize(this.compact ? 14 : 20).fontColor('#FF9CB3')
      Blank()
      Text(this.mode === 0 ? (this.en ? 'Round ' : '第 ') + this.game.level + '/8' + (this.en ? '' : ' 关') :
        (Math.ceil(this.game.remaining / 100) / 10).toFixed(1) + ' s')
        .fontSize(this.compact ? 14 : 18).fontColor('#F3EEFF')
      Blank()
      Text('★ ' + this.game.score).fontSize(this.compact ? 15 : 20).fontWeight(FontWeight.Bold).fontColor('#FFDF96')
    }.width('100%')
    Row({space:6}) {
      this.stone(0)
      this.stone(1)
    }.width('100%').layoutWeight(1)
    Row({space:6}) {
      this.stone(2)
      this.stone(3)
    }.width('100%').layoutWeight(1)
    Row() {
      Text(this.hint()).fontSize(this.compact ? 14 : 17).fontColor('#F3EEFF')
      Blank()
      this.control(this.en ? 'Pause' : '暂停', () => this.pause())
    }.width('100%')
  }

  @Builder
  tab(i: number) {
    Button(i === 0 ? (this.en ? 'Star Echo' : '星光回声') : (this.en ? 'Meteor Rush' : '流星快接'))
      .fontSize(this.compact ? 14 : 17).fontWeight(FontWeight.Bold)
      .height(this.compact ? 34 : 46).layoutWeight(1).padding(0)
      .fontColor(this.mode === i ? '#24203D' : '#DBD6FF')
      .backgroundColor(this.mode === i ? '#DFD6FF' : '#38355B').onClick(() => { this.mode = i })
  }

  @Builder
  lobby() {
    Row({space:6}) {
      this.tab(0)
      this.tab(1)
    }.width('100%')
    Blank().layoutWeight(1)
    if (!this.compact) {
      Row({space:14}) {
        ForEach([0,1,2,3], (i: number) => {
          Text(this.mode === 1 && i === 2 ? '★' : MARK[i]).fontSize(27)
            .width(50).height(56).textAlign(TextAlign.Center).borderRadius(16)
            .fontColor(this.mode === 1 && i === 2 ? '#372750' : '#FFFFFF')
            .backgroundColor(this.mode === 1 && i === 2 ? '#FFDE91' : STONES[i])
            .rotate({angle:(i-1.5)*9}).translate({y:i===0||i===3 ? 6 : -4})
        }, (i: number) => i.toString())
      }.height(88)
    }
    Text(this.mode === 0 ? (this.en ? 'Watch the lights. Repeat the pattern for 8 rounds.' : '记住亮起的顺序，依次点亮星石。共 8 关。') :
      (this.en ? 'Tap the gold star for 30s. Keep your streak!' : '在金星消失前点中它，连击加分。坚持 30 秒。'))
      .fontSize(this.compact ? 13 : 16).textAlign(TextAlign.Center).fontColor('#E4DEFA')
    Blank().layoutWeight(1)
  }

  build() {
    Column({space:this.compact ? 5 : 12}) {
      if (this.playing() && !this.paused) {
        this.field()
      } else {
        if (this.game.phase === 'ready') {
          this.lobby()
        } else {
          Blank().layoutWeight(1)
          Text(this.paused ? (this.en ? 'Paused' : '已暂停') :
            this.game.phase === 'won' ? (this.en ? 'You made it!' : '挑战成功！') : (this.en ? 'Game over' : '挑战结束'))
            .fontSize(this.compact ? 18 : 26).fontColor('#EEEAFE').fontWeight(FontWeight.Bold)
          Text('★ ' + this.game.score).fontColor('#FFDE91').fontSize(this.compact ? 20 : 36)
          Blank().layoutWeight(1)
        }
        Text((this.en ? 'Best  ' : '最高分  ') + (this.mode === 0 ? this.echo : this.catchBest))
          .fontSize(this.compact ? 12 : 15).fontColor('#CDC6EF')
        Row({space:8}) {
          if (this.game.phase === 'ready') {
            if (this.compact) {
              this.control(this.en ? 'Chat' : '聊天', () => this.onBack())
            }
            this.control(this.en ? 'Start' : '开始游戏', () => this.start(), true)
          } else {
            this.control(this.en ? 'Games' : '选游戏', () => this.menu())
            if (this.paused) {
              this.control(this.en ? 'Resume' : '继续', () => this.run(), true)
            } else {
              this.control(this.en ? 'Retry' : '再来一局', () => this.start(), true)
            }
          }
        }
      }
    }.width('100%').height(this.compact ? '100%' : 390).padding(this.compact ? 10 : 22)
    .linearGradient({ angle: 145, colors: [['#302958',0],['#17172F',1]] })
    .borderRadius(this.compact ? 18 : 28)
  }
}

