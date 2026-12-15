// Atlas indices 0–2 are neutral, blink, wave. 3–8 are the stroll, 9–11 are additional poses.
export class Motion {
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
  private mood: number = 18000
  private pose: string = ''
  private tapIndex: number = 0
  private reactions: string[] = ['heart', 'wave', 'stretch', 'nap', 'cheer']

  tap(): void {
    this.react(this.reactions[this.tapIndex++ % this.reactions.length])
  }

  wave(): void { this.react('wave') }

  react(action: string): void {
    this.walking = false
    this.pose = action
    this.pause = action === 'walk' ? 0 : action === 'rest' ? 4800 : action === 'nap' ? 3500 : 1950
    this.mood = 18000
    this.travelled = 0
  }

  dropped(): void {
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
      return this.pause > 3100 && this.pose === 'nap' ? 1 : 10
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
    this.pause = Math.max(0, this.pause - dt)
    if (this.pause === 0) this.pose = ''
    if (roaming) this.mood -= dt
    if (this.mood <= 0 && this.pause === 0) {
      this.react(Math.random() < 0.5 ? 'nap' : Math.random() < 0.5 ? 'wave' : 'stretch')
      this.mood = 19000 + Math.random() * 18000
    }
    if (this.resting) {
      this.sinceStop += dt
      if (this.sinceStop >= gapSeconds * 1000) this.resting = false
    }
    this.walking = roaming && !this.resting && this.pause === 0 && track > 3 && side > 0
    if (this.walking) {
      // One cycle covers 0.40 body heights. Legs stop when position stops.
      this.bout += dt
      const advance = dt * 0.00032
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
      const phase = (this.travelled / 0.4) % 1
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
    this.resting = true
    this.sinceStop = 0
  }
}

export function sheetRows(width: number, height: number): number {
  if (width !== 1536) return 0
  return height === 2288 ? 11 : (height === 1872 ? 9 : 0)
}
