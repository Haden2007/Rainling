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
    this.pose = action
    this.pause = action === 'sit' ? this.sitLength : action === 'walk' ? 0 : action === 'rest' ? 4800 : action === 'nap' ? 3500 : 1950
    if (this.sleeping()) this.pause = Math.max(this.pause, Motion.minimumSleepMs)
    this.mood = 18000
    this.travelled = 0
  }

  dropped(): void {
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

  tick(delta: number, track: number, side: number, roaming: boolean, custom: boolean, gapSeconds: number = 45): void {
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
    const ready = this.readyToAct()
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
    this.walking = roaming && (this.walking || ready) && !this.resting && this.pause === 0 && track > 3 && side > 0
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
    this.walking = false
    this.travelled = 0
    this.bout = 0
    this.quietMs = 0
    this.resting = true
    this.sinceStop = 0
  }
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
