// Atlas indices 0–2 are neutral, blink, wave. 3–8 are the stroll, 9–11 are additional poses.
export class Motion {
  // Platforms that need long naps opt in before constructing their cast.
  static minimumSleepMs: number = 0
  // One minimum across walking, idle gestures and desktop routes on mobile.
  // Zero leaves desktop clients and standalone previews on their original pacing.
  static stillSeconds: number = 0
  // Enabled by the two mobile mascot hosts only. Time and mood are sampled locally.
  static life:boolean=false
  static hour:number=12
  static feelings:number[]=[0,0]
  actor:number=0
  private routine:number=-1
  private choices:number=0
  private sitLength:number=6800
  private releaseAt:number=-1000
  private pullX:number=0
  private pullY:number=0
  private pullAt:number=-500
  private driftX:number=0
  private driftY:number=0
  private swing:number=0
  private vertical:number=0
  private swingRate:number=0
  private verticalRate:number=0
  private wasPulled:boolean=false
  pull(x:number,y:number):void{
    if(!Motion.life||!Number.isFinite(x)||!Number.isFinite(y))return
    const dt=Math.max(12,this.phase-this.pullAt)
    if(this.wasPulled&&dt<220){
      this.driftX=Math.max(-1,Math.min(1,(x-this.pullX)*125/dt))
      this.driftY=Math.max(-1,Math.min(1,(y-this.pullY)*125/dt))
    }
    this.pullAt=this.phase
    this.pullX=x
    this.pullY=y
    this.wasPulled=true
  }
  sway():number{return this.swing}
  rise():number{return this.vertical}
  landing():number{
    const p=Math.min(1,Math.max(0,(this.phase-this.releaseAt)/440))
    return Math.sin(2*Math.PI*p)*(1-p)*(1-p)
  }
  seat():number{
    if(this.pose!=='sit')return 0
    const u=Math.min(1,Math.max(0,Math.min(this.pause,this.sitLength-this.pause)/540))
    return u*u*(3-2*u)
  }
  private settle(dt:number):void{
    if(this.phase-this.pullAt>85){this.driftX=0;this.driftY=0}
    for(let s=dt;s>0;s-=10){
      const h=Math.min(10,s)*.001
      this.swingRate+=(125*(this.driftX-this.swing)-15*this.swingRate)*h
      this.verticalRate+=(155*(this.driftY-this.vertical)-18*this.verticalRate)*h
      this.swing+=h*this.swingRate
      this.vertical+=h*this.verticalRate
    }
  }
  private dailyAction():string{
    const h=Motion.hour
    const block=h<6||h>=23?0:h<10?1:h>=12&&h<14?2:h>=20?3:4
    const changed=this.routine!==block
    this.routine=block
    const mood=Motion.feelings[this.actor]||0
    if(changed){
      if(block===0)return 'nap'
      if(block===1)return 'stretch'
      if(block===2||block===3)return 'sit'
    }
    const n=++this.choices
    if(block===0)return n%3===0?'sit':'nap'
    if(n%2===1)return ''
    if(mood===4)return 'nap'
    if(mood===2)return 'sit'
    if(mood===1)return 'cheer'
    if(mood===3)return 'tilt'
    if(mood===5)return 'wave'
    return (this.actor===1?['sit','wave','tilt','stretch']:['wave','sit','stretch','nod'])[Math.floor(n/2)%4]
  }
  private quietMs: number = 0
  readyToAct(): boolean {
    return !Motion.stillSeconds || (!this.walking && !this.pose && this.quietMs >= Motion.stillSeconds * 1000)
  }
  autoReact(action: string): void {
    if (this.readyToAct()) this.react(action)
  }
  sleeping(): boolean {
    return Motion.minimumSleepMs > 0 && (this.pose === 'nap' || this.pose === 'rest')
  }
  x: number = 0.5
  direction: number = 1
  frame: number = 0
  mirror: boolean = false
  walking: boolean = false
  cycle: number = 0
  // A chat request temporarily takes priority over the autonomous schedule.
  private ordered:boolean=false
  directing():boolean{return this.ordered}
  private bout: number = 0
  private resting: boolean = false
  private sinceStop: number = 0
  private travelled: number = 0
  private pause: number = 1300
  private phase: number = 0
  private blinkWait: number = 1600 + Math.random() * 1700
  private closed: number = 0
  private mood: number = 18000
  private pose: string = ''
  private tapIndex: number = 0
  private reactions: string[] = ['heart', 'wave', 'stretch', 'nap', 'cheer']

  private guestReactions: string[] = ['special', 'heart', 'wave', 'stretch', 'nap', 'cheer']

  tap(guest: boolean = false): void {
    const list = guest ? this.guestReactions : this.reactions
    this.react(list[this.tapIndex++ % list.length])
  }

  // The two profiles include the same sixteen support and swing poses with eyelids shut.
  guestFrame(held: boolean): number {
    if (held) return 64 + Math.floor(this.phase / 96) % 8
    if (this.walking) {
      const start = this.closed > 0 ? (this.mirror ? 112 : 96) : (this.mirror ? 80 : 8)
      return start + Math.floor(this.cycle * 16) % 16
    }
    if (this.pose === 'nap' || this.pose === 'rest') return 48 + Math.floor(this.phase / 255) % 8
    const row = this.pose === 'special' ? 9 : this.pose === 'wave' ? 3 : this.pose === 'heart' ? 4 :
      this.pose === 'stretch' ? 5 : this.pose === 'cheer' ? 7 : 0
    // Two complete swings, starting and ending at the same wrist angle.
    if (row === 3) return 24 + Math.round((1950 - this.pause) * 16 / 1950) % 8
    if (row) return row * 8 + Math.floor((1950 - this.pause) / 122) % 8
    return this.closed > 0 ? 7 : Math.floor(this.phase / 325) % 7
  }

  // Pair coordinates relative to the pet, in design pixels, shared across renderers.
  partner:number=0
  clasp:number=0
  hug:number=0
  pace:number=0
  private watchedUntil:number=0
  private pointX:number=0
  private pointY:number=0
  look(x:number,y:number):void {
    if(!Number.isFinite(x)||!Number.isFinite(y))return
    this.pointX=Math.max(-1,Math.min(1,(x-.5)*4))
    this.pointY=Math.max(-1,Math.min(1,(y-.32)*3))
    this.watchedUntil=this.phase+1650
  }
  looking():boolean{return this.phase<this.watchedUntil}
  gazeX():number{return this.pointX}
  gazeY():number{return this.pointY}
  private voiceAt:number=0
  private sentence:string=''
  say(text:string):void {
    this.sentence=text.trim().slice(0,160)
    this.voiceAt=this.phase
  }
  speaking():boolean {return this.phase-this.voiceAt<this.sentence.length*95}
  together(distance:number=0,clasp:number=0,embrace:number=0,pace:number=0):void {
    this.partner=distance;this.clasp=clasp;this.hug=embrace;this.pace=pace
  }
  articulation():number {
    const ms=this.phase-this.voiceAt
    const n=Math.floor(ms/95)
    if(!this.sentence||n>=this.sentence.length||/[，。！？,.!?…\s]/.test(this.sentence[n]))return 0
    return (.65+.35*Math.sin(n*1.6)) * Math.sin(Math.PI*(ms/95-n))
  }
  clockSeconds():number { return this.phase/1000 }
  currentPose():string { return this.pose }
  eyesClosed():boolean { return this.closed>0 }
  poseProgress():number { return Math.max(0,Math.min(1,1-this.pause/1950)) }

  wave(): void { this.react('wave') }

  react(action: string): void {
    this.quietMs = 0
    if (Motion.stillSeconds) this.bout = 0
    this.walking = false
    this.sentence=''
    this.ordered=action==='left'||action==='right'||action==='stride'
    if(this.ordered){
      this.direction=action==='left'?-1:action==='right'?1:this.x>.5?-1:1
      this.resting=false
      this.bout=0
      action='walk'
    }
    this.pose = action
    this.pause = action === 'sit' ? this.sitLength : action === 'walk' ? 0 : action === 'rest' ? 4800 : action === 'nap' ? 3500 : 1950
    if (this.sleeping()) this.pause = Math.max(this.pause, Motion.minimumSleepMs)
    this.mood = 18000
    this.travelled = 0
  }

  dropped(): void {
    this.ordered=false
    this.quietMs = 0
    this.walking = false
    this.sentence=''
    if(Motion.life&&this.wasPulled){
      this.releaseAt=this.phase
      this.wasPulled=false
      this.driftX=0;this.driftY=0
    }
    this.pause = 550
    this.pose = ''
    this.resting = false
    this.bout = 0
    this.travelled = 0
    if (this.x < 0.02) this.direction = 1
    if (this.x > 0.98) this.direction = -1
  }

  private gesture(custom: boolean): number {
    if (this.pose === 'nap' || this.pose === 'rest') {
      if (custom) return 0
      if (this.pause < 440) return 11
      return this.pause > Math.max(3500, Motion.minimumSleepMs) - 400 && this.pose === 'nap' ? 1 : 10
    }
    if (this.pose === 'heart' || this.pose === 'stretch' || this.pose === 'cheer' || this.pose === 'wave') {
      const elapsed = 1950 - this.pause
      if (custom) return 24 + Math.floor(elapsed / 215) % 4
      if (this.pose === 'wave') return this.pause < 200 ? 0 : 2
      if (elapsed < 140 || this.pause < 190) return 1
      if (this.pose === 'cheer') return Math.floor(elapsed / 435) % 2 === 0 ? 2 : 11
      return this.pose === 'heart' ? 9 : 11
    }
    return custom ? Math.floor(this.phase / 240) % 6 : (this.phase % 3600 > 3440 ? 1 : 0)
  }

  tick(delta: number, track: number, side: number, roaming: boolean, custom: boolean, gapSeconds: number = 45, blocked:boolean=false): void {
    const dt = Math.max(0, Math.min(120, delta))
    this.phase += dt
    if(Motion.life)this.settle(dt)
    this.blinkWait -= dt
    this.closed = Math.max(0, this.closed - dt)
    if (this.blinkWait <= 0) {
      this.closed = 145
      this.blinkWait = 2350 + Math.random() * 2050
    }
    if (Motion.stillSeconds) {
      if (this.walking || this.pose) this.quietMs = 0
      else this.quietMs += dt
    }
    this.pause = Math.max(0, this.pause - dt)
    if (this.pause === 0) this.pose = ''
    const ready = !this.ordered && this.readyToAct()
    if(Motion.life&&ready&&roaming&&this.pause===0&&!this.walking&&track>3&&side>0){
      const choice=this.dailyAction()
      if(choice){
        this.react(choice)
        if(choice==='nap')this.pause=Math.max(this.pause,Motion.hour<6||Motion.hour>=23?45000:16000)
      }
    }
    if (!Motion.life&&roaming && (!Motion.stillSeconds || this.walking)) this.mood -= dt
    if (!Motion.life && this.mood <= 0 && this.pause === 0 && ready && (!Motion.stillSeconds || roaming)) {
      this.react(Math.random() < 0.5 ? 'nap' : Math.random() < 0.5 ? 'wave' : 'stretch')
      this.mood = 19000 + Math.random() * 18000
    }
    if (this.resting) {
      this.sinceStop += dt
      if (this.sinceStop >= gapSeconds * 1000) this.resting = false
    }
    this.walking = !blocked && (this.ordered || (roaming && (this.walking || ready) && !this.resting)) && this.pause === 0 && track > 3 && side > 0
    if(this.walking&&this.ordered&&this.bout===0&&(this.direction<0?this.x*track:(1-this.x)*track)<1){
      // At the boundary give visible feedback without walking the opposite way.
      this.react('shake')
    }
    if (this.walking) {
      // One cycle covers 0.40 body heights. Legs stop when position stops.
      this.bout += dt
      const ramp = Math.min(1, this.bout / 240, Math.max(0, 5050 - this.bout) / 240)
      const advance = dt * 0.00032 * (custom ? 1 : 0.4 + 0.6 * ramp)
      this.travelled += advance
      this.x += this.direction * side * advance / track
      if (this.x >= 1 || this.x <= 0) {
        this.x = Math.min(1, Math.max(0, this.x))
        this.direction *= -1
        this.finish()
      } else if (this.bout >= 5000) {
        this.finish()
      }
    }
    this.mirror = !custom && this.walking && this.direction < 0
    if (this.walking) {
      const phase = (this.travelled / 0.4 + (custom ? 0 : 0.25)) % 1
      this.cycle = phase
      this.frame = custom ? (this.direction > 0 ? 8 : 16) + Math.floor(phase * 8) : 3 + Math.floor(phase * 6)
    } else {
      this.frame = this.gesture(custom)
    }
  }

  private finish(): void {
    this.ordered=false
    this.walking = false
    this.travelled = 0
    this.bout = 0
    this.quietMs = 0
    this.resting = true
    this.sinceStop = 0
  }
}

// Only complete requests control a pet. Quotes, negations, navigation and
// device instructions belong to the ordinary conversation or device handler.
export function petCommand(text:string):string {
  let t=text.trim().toLowerCase().replace(/[。！？!?~～,.，、\s]+$/g,'')
  if(!t||t.length>60)return ''
  if(/^(left|right)$/.test(t))return t
  if(/^(?:please )?(?:go|walk|move|step)(?: to the)? (left|right)(?: please)?$/.test(t))return t.includes('left')?'left':'right'
  if(/^(?:please )?(?:(?:make|show|send|give)(?: me)? a (?:hand )?heart|heart|finger heart|heart hands)$/.test(t))return 'heart'
  if(/^(?:please )?wave(?: at me)?$/.test(t))return 'wave'
  if(/^(?:please )?(?:tilt|tilt your head)$/.test(t))return 'tilt'
  if(/^(?:please )?(?:nod|shake|sit|nap|stretch)$/.test(t))return t.replace(/^please /,'')
  if(/^(?:please )?(?:walk|take a walk|go for a walk)$/.test(t))return 'stride'
  if(/^(?:please )?stop(?: walking)?$/.test(t))return 'stop'
  t=t.replace(/\s/g,'')
  t=t.replace(/^(?:嘿|嗨|喂|那个|嗯|啊)[。，,！!]*/,'')
  t=t.replace(/^(?:小(?:鲸鱼(?:娘)?|龙娘)|鲸娘|双星|霜心|蓝溪|蓝西|霜星|蓝汐|龙娘|鲸鱼娘|惣流|式波|明日香|绫波丽|小丽|丽|桌宠|宝贝)[。，,！!]*/,'')
  t=t.replace(/^(?:(?:你|请|可以|能不能|能|可不可以|帮我做|麻烦|帮我|给我|再|快|现在|来个|来一个|来|试试|帮忙|让你|让它|让她|向我|对我|可否|能否|麻烦你|我想让你|听我的|跟我|给咱)[。，,]*)+/,'')
  t=t.replace(/(?:一小段路|一段路|一小段|一段|几小步|一会儿|一下下|一下|一点点|一点|一小步|两小步|几步|两步|一步|三步|[0-9]+步|一会儿?|看看|给我看|好不好|好么|好吗|行吗|可以吗|试试|一点儿|吧|啊|呀|啦|哦|嘛|呗|呢|吗|[，,])+$/,'')
  t=t.replace(/([左右边侧面])[,，、。](?=走|移|挪)/g,'$1')
  if(/^(?:往|向|朝)?(?:左|右)(?:边|面|侧|方)?(?:走路|走动|走几步路|走过去|走起来|走一走|走一段路|走[一二三四五六七八九十两]+步)$/.test(t))return t.includes('左')?'left':'right'
  const side=t.match(/^(?:往|向|朝|到|去)?(左|右)(?:边|面|侧|方)?(?:走走|走|移动|挪挪|挪|去|迈|散步|走过去|走去|移|走一走)$/)||
    t.match(/^(?:往|向|朝|去|走到|走向|走|移动到|移到|到)(左|右)(?:边|面|侧|方)?$/)
  if(side)return side[1]==='左'?'left':'right'
  if(/^(?:(?:比|做|送|画|摆|摆出|比个|给)(?:个|一个|颗|一颗)?(?:爱心|比心|心心|心形|心)|比心|比个心|比新|笔芯|爱心|❤|❤️|🫶)(?:的?动作|手势)?$/.test(t))return 'heart'
  if(/^(停|停下|站住|停下来|别走了|不要走了|停止走路|停止散步|别动)$/.test(t))return 'stop'
  if(/^(?:走|走走|走一走|散步|去散步|开始走路|开始散步|走起来|走路|走两步|往前走|向前走|散散步)$/.test(t))return 'stride'
  if(/^(挥挥手|挥手|招招手|招手|挥个手)$/.test(t))return 'wave'
  if(/^(点头|点点头)$/.test(t))return 'nod'
  if(/^(歪头|歪歪头)$/.test(t))return 'tilt'
  if(/^(摇头|摇摇头)$/.test(t))return 'shake'
  if(/^(坐下|坐坐|坐下来)$/.test(t))return 'sit'
  if(/^(睡觉|去睡觉|睡一觉|打个盹)$/.test(t))return 'nap'
  if(/^伸(?:个)?懒腰$/.test(t))return 'stretch'
  return ''
}
export function petReceipt(action:string):string {
  if(action==='left')return '←'
  if(action==='right')return '→'
  if(action==='heart')return '❤️'
  if(action==='wave')return '👋'
  if(action==='nap')return '💤'
  if(action==='stride')return '🐾'
  return '✓'
}

// Keep the dialogue in character without putting control tokens in their speech.
export function guestAction(text: string): string {
  if (/good night|sleep well|sweet dreams|bedtime/i.test(text)) return 'nap'
  if (/take a break|relax|rest a little|take a rest/i.test(text)) return 'stretch'
  if (/love you|miss you|care about you|here for you|hug|sit with you/i.test(text)) return 'heart'
  if (/well done|you did it|congratulations|great job/i.test(text)) return 'cheer'
  if (/forg(e|ing)|goldlight|soul beast|pendulum|divination|susie|detective|poem|amon\b|raven|monocle|sefirah castle/i.test(text)) return 'special'
  if (/晚安|睡觉|做个好梦|困了|打盹/.test(text)) return 'nap'
  if (/休息|放松|歇会|伸懒腰/.test(text)) return 'stretch'
  if (/没事的|陪你|抱抱|喜欢|想念|在乎|心疼/.test(text)) return 'heart'
  if (/成功|太好|漂亮|万岁|厉害|做到了/.test(text)) return 'cheer'
  if (/元素使|冰花|雪花|锻造|金光|魂兽|元素|万兽台|灵摆|占卜|苏茜|侦探|诗|阿蒙|乌鸦|军团|单片眼镜|右眼|源堡|时之虫/.test(text)) return 'special'
  return 'wave'
}

export function sheetRows(width: number, height: number): number {
  if (width !== 1536) return 0
  return height === 2288 ? 11 : (height === 1872 ? 9 : 0)
}
