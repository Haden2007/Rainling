export class StarArcade {
  static readonly MAX_LEVEL: number = 8;
  static readonly TOTAL_TIME: number = 30000;
  static readonly SHOW_ON: number = 420;
  static readonly SHOW_GAP: number = 200;
  static readonly FB_TIME: number = 360;

  mode: number = 0;
  phase: string = 'ready';
  lit: number = -1;
  score: number = 0;
  hearts: number = 3;
  level: number = 1;
  combo: number = 0;
  remaining: number = 0;
  sequence: number[] = [];
  cursor: number = 0;
  feedback: string = '';
  flash: number = -1;

  rngState: number = 1;
  fbLeft: number = 0;
  showIndex: number = 0;
  showTimer: number = 0;
  targetLeft: number = 0;
  gapLeft: number = 0;
  lastLit: number = -1;
  elapsed: number = 0;

  start(mode: number, seed: number): void {
    this.mode = mode === 1 ? 1 : 0;
    this.score = 0;
    this.hearts = 3;
    this.combo = 0;
    this.cursor = 0;
    this.feedback = '';
    this.flash = -1;
    this.lit = -1;
    this.fbLeft = 0;
    this.level = 1;
    this.elapsed = 0;
    this.lastLit = -1;
    this.showIndex = 0;
    this.showTimer = 0;
    this.targetLeft = 0;
    this.gapLeft = 0;
    this.sequence = [];
    const s: number = Math.floor(Math.abs(seed)) % 2147483647;
    this.rngState = Number.isFinite(s) && s > 0 ? s : 12345;
    if (this.mode === 0) {
      this.remaining = 0;
      this.beginLevel();
    } else {
      this.remaining = StarArcade.TOTAL_TIME;
      this.gapLeft = 500;
      this.phase = 'show';
    }
  }

  tick(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) {
      return;
    }
    if (this.phase === 'ready' || this.phase === 'won' || this.phase === 'lost') {
      return;
    }
    if (this.mode === 0) {
      this.decayFeedback(dt);
      this.tickEcho(dt);
    } else {
      this.tickCatch(dt);
    }
  }

  tap(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index > 3) {
      return;
    }
    if (this.phase === 'ready' || this.phase === 'won' || this.phase === 'lost') {
      return;
    }
    const i: number = Math.floor(index);
    if (this.mode === 0) {
      this.tapEcho(i);
    } else {
      this.tapCatch(i);
    }
  }

  randInt(n: number): number {
    this.rngState = (this.rngState * 48271) % 2147483647;
    return Math.floor(this.rngState / 2147483647 * n);
  }

  rollStone(prev: number): number {
    let v: number = this.randInt(4);
    if (prev >= 0 && v === prev) {
      v = (prev + 1 + this.randInt(3)) % 4;
    }
    return v;
  }

  beginLevel(): void {
    const len: number = 2 + this.level;
    while (this.sequence.length < len) {
      const n: number = this.sequence.length;
      this.sequence.push(this.rollStone(n > 0 ? this.sequence[n - 1] : -1));
    }
    this.showCurrent();
  }

  showCurrent(): void {
    this.cursor = 0;
    this.showIndex = 0;
    this.lit = -1;
    this.showTimer = -this.fbLeft;
    this.phase = 'show';
  }

  decayFeedback(dt: number): void {
    if (this.feedback === '') {
      return;
    }
    this.fbLeft -= dt;
    if (this.fbLeft > 0) {
      return;
    }
    this.feedback = '';
    this.flash = -1;
    this.fbLeft = 0;
  }

  tickEcho(dt: number): void {
    if (this.phase !== 'show') {
      return;
    }
    this.showTimer += dt;
    let guard: number = 0;
    while (guard < 64) {
      guard++;
      if (this.lit >= 0) {
        if (this.showTimer < StarArcade.SHOW_ON) {
          return;
        }
        this.showTimer -= StarArcade.SHOW_ON;
        this.lit = -1;
      } else {
        if (this.showIndex >= this.sequence.length) {
          if (this.showTimer < 60) {
            return;
          }
          this.cursor = 0;
          this.showIndex = 0;
          this.showTimer = 0;
          this.lit = -1;
          this.phase = 'input';
          return;
        }
        if (this.showTimer < StarArcade.SHOW_GAP) {
          return;
        }
        this.showTimer -= StarArcade.SHOW_GAP;
        this.lit = this.sequence[this.showIndex];
        this.showIndex++;
      }
    }
  }

  tapEcho(index: number): void {
    if (this.phase !== 'input') {
      return;
    }
    this.flash = index;
    if (index === this.sequence[this.cursor]) {
      this.score += 10;
      this.combo++;
      this.feedback = 'hit';
      this.fbLeft = StarArcade.FB_TIME;
      this.cursor++;
      if (this.cursor >= this.sequence.length) {
        this.score += this.level * 20;
        this.feedback = 'clear';
        this.fbLeft = StarArcade.FB_TIME + 160;
        if (this.level >= StarArcade.MAX_LEVEL) {
          this.phase = 'won';
          this.lit = -1;
          return;
        }
        this.level++;
        this.beginLevel();
      }
      return;
    }
    this.hearts--;
    this.combo = 0;
    this.feedback = 'miss';
    this.fbLeft = StarArcade.FB_TIME;
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.phase = 'lost';
      this.lit = -1;
      return;
    }
    this.showCurrent();
  }

  targetDuration(): number {
    const d: number = 1150 - Math.floor(this.elapsed / 1000) * 26;
    return d < 420 ? 420 : d;
  }

  tickCatch(dt: number): void {
    // Process each deadline in order, even if the UI delivered several frames together.
    let left: number = Math.min(dt, this.remaining);
    while (left > 0 && this.hearts > 0) {
      const active: boolean = this.phase === 'input';
      const step: number = Math.min(left, active ? this.targetLeft : this.gapLeft);
      this.decayFeedback(step);
      left -= step;
      this.remaining -= step;
      this.elapsed = StarArcade.TOTAL_TIME - this.remaining;
      if (this.remaining <= 0) {
        this.remaining = 0;
        this.phase = 'won';
        this.lit = -1;
        this.feedback = 'clear';
        this.flash = -1;
        return;
      }
      if (active) {
        this.targetLeft -= step;
        if (this.targetLeft <= 0) this.escapeTarget();
      } else {
        this.gapLeft -= step;
        if (this.gapLeft <= 0) this.spawnTarget();
      }
    }
  }

  spawnTarget(): void {
    const next: number = this.rollStone(this.lastLit);
    this.lit = next;
    this.lastLit = next;
    this.targetLeft = this.targetDuration();
    this.phase = 'input';
  }

  escapeTarget(): void {
    this.hearts--;
    this.combo = 0;
    this.feedback = 'miss';
    this.flash = this.lit;
    this.fbLeft = StarArcade.FB_TIME;
    this.lit = -1;
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.phase = 'lost';
      return;
    }
    this.phase = 'show';
    this.gapLeft = StarArcade.FB_TIME;
  }

  tapCatch(index: number): void {
    if (this.phase !== 'input' || this.lit < 0) {
      return;
    }
    if (index === this.lit) {
      this.combo++;
      this.score += 10 + Math.min(this.combo - 1, 6) * 5;
      this.feedback = 'hit';
      this.flash = index;
      this.fbLeft = 220;
      this.lit = -1;
      this.phase = 'show';
      this.gapLeft = 220;
      return;
    }
    this.escapeTarget();
    this.flash = index;
  }
}
