// All distances are in vp. Using elapsed time keeps stride speed stable across screen sizes.
export class Motion {
  x: number = 0.5
  direction: number = 1
  step: number = 0
  frame: number = 0
  mirror: boolean = false
  walking: boolean = false
  private pause: number = 1200
  private phase: number = 0
  private greeting: number = 0
  private rest: number = 0
  private mood: number = 12000
  private stride: number = 0.88

  react(action: string): void {
    this.rest = 0
    if (action === 'rest') {
      this.greeting = 0
      this.rest = 5200
      this.pause = this.rest
    } else if (action === 'walk') {
      this.pause = 0
      this.greeting = 0
      this.stride = 0.98
    } else {
      this.wave()
    }
    this.mood = 16000
  }

  wave(): void {
    this.rest = 0
    this.greeting = 1100
    this.pause = 1100
    this.walking = false
  }

  tick(delta: number, track: number, side: number, roaming: boolean, custom: boolean): void {
    const dt = Math.max(0, Math.min(160, delta))
    this.phase += dt
    this.rest = Math.max(0, this.rest - dt)
    this.mood -= dt
    if (this.mood <= 0 && roaming) {
      const choice = Math.random()
      if (choice < 0.38) this.react('rest')
      else if (choice < 0.66) this.wave()
      else this.direction *= -1
      this.mood = 14000 + Math.random() * 23000
      this.stride = 0.55 + Math.random() * 0.45
    }
    this.greeting = Math.max(0, this.greeting - dt)
    this.pause = Math.max(0, this.pause - dt)
    this.walking = roaming && this.pause === 0 && track > 3 && side > 0
    if (this.walking) {
      this.step += dt
      this.x += this.direction * (side * this.stride * dt / 1000) / track
      if (this.x >= 1 || this.x <= 0) {
        this.x = Math.min(1, Math.max(0, this.x))
        this.direction *= -1
        this.walking = false
        this.step = 0
        this.pause = 1800 + Math.random() * 3100
      }
    }
    this.mirror = !custom && this.walking && this.direction < 0
    if (this.walking) {
      this.frame = custom ? (this.direction > 0 ? 8 : 16) + Math.floor(this.step / 95) % 8 :
        3 + Math.floor(this.step / 115) % 6
    } else if (this.rest > 0) {
      this.frame = custom ? 0 : 1
    } else if (this.greeting > 0) {
      this.frame = custom ? 24 + Math.floor((1100 - this.greeting) / 145) % 4 : 2
    } else {
      this.frame = custom ? Math.floor(this.phase / 185) % 6 : (this.phase % 3500 > 3340 ? 1 : 0)
    }
  }
}

export function sheetRows(width: number, height: number): number {
  if (width !== 1536) return 0
  return height === 2288 ? 11 : (height === 1872 ? 9 : 0)
}
