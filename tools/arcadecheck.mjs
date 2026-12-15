import assert from 'node:assert/strict'
import { StarArcade } from '../entry/src/main/ets/core/StarArcade.ts'

function invariant(g) {
  assert.ok(['ready', 'show', 'input', 'won', 'lost'].includes(g.phase))
  assert.ok(Number.isInteger(g.lit) && g.lit >= -1 && g.lit < 4)
  assert.ok(g.hearts >= 0 && g.hearts <= 3)
  assert.ok(Number.isFinite(g.score) && g.score >= 0)
  if (g.mode === 0 && g.phase === 'input') assert.equal(g.lit, -1)
}

function idle(g) {
  const state = JSON.stringify(g)
  g.tap(1)
  g.tick(1200)
  assert.equal(JSON.stringify(g), state)
}

function replay(g) {
  const seen = []
  let prev = -1
  for (let i = 0; g.phase === 'show' && i < 1200; i++) {
    invariant(g)
    if (g.lit !== prev && g.lit >= 0) seen.push(g.lit)
    prev = g.lit
    g.tick(20)
  }
  assert.equal(g.phase, 'input')
  assert.deepEqual(seen, g.sequence)
  assert.equal(g.cursor, 0)
  invariant(g)
}

const g = new StarArcade()
assert.equal(g.phase, 'ready')
idle(g)
for (const seed of [1, 0, 49, 20011213, 1712131415161]) {
  g.start(0, seed)
  const init = JSON.stringify(g)
  assert.equal(g.hearts, 3)
  assert.equal(g.score, 0)
  assert.equal(g.phase, 'show')
  g.tap(g.sequence[0])
  assert.equal(JSON.stringify(g), init)
  let prefix = []
  for (let level = 1; level <= 8; level++) {
    replay(g)
    assert.equal(g.level, level)
    assert.equal(g.sequence.length, level + 2)
    if (level > 1) assert.deepEqual(g.sequence.slice(0, -1), prefix)
    prefix = g.sequence.slice()
    const before = g.score
    for (const [i, k] of prefix.entries()) {
      assert.notEqual(k, prefix[i-1])
      assert.equal(g.cursor, i)
      g.tap(k)
      invariant(g)
      g.tick(80)
    }
    assert.ok(g.score > before + 10 * prefix.length)
  }
  assert.equal(g.phase, 'won')
  idle(g)
  g.start(0, seed)
  assert.equal(JSON.stringify(g), init)
  for (let i = 2; i >= 0; i--) {
    replay(g)
    const state = JSON.stringify(g)
    g.tap(-1)
    g.tap(4)
    assert.equal(JSON.stringify(g), state)
    g.tap((g.sequence[0] + 1) % 4)
    assert.equal(g.hearts, i)
  }
  assert.equal(g.phase, 'lost')
  idle(g)
  g.start(1, seed)
  assert.equal(g.remaining, 30000)
  for (let i = 0; i < 300; i++) {
    invariant(g)
    if (g.phase === 'input' && g.lit >= 0 && i % 3 === 0) g.tap(g.lit)
    g.tick(100)
  }
  assert.equal(g.phase, 'won')
  assert.equal(g.remaining, 0)
  assert.ok(g.score > 0 && g.hearts === 3 && g.combo >= 2)
  idle(g)
  g.start(1, seed)
  for (let i = 0; i < 300; i++) g.tick(100)
  assert.equal(g.phase, 'lost')
  assert.equal(g.hearts, 0)
  idle(g)
}
console.log('Star Arcade: replays, input, restart, timing, win and loss passed')
const first = new StarArcade()
const second = new StarArcade()
first.start(0, 1712131415161)
second.start(0, 1712131415162)
assert.notDeepEqual(first.sequence, second.sequence)
first.start(1, 100)
first.tick(30000)
assert.equal(first.phase, 'lost', 'a delayed frame should not skip missed targets')
second.start(1, 100)
for (let i = 0; i < 300; i++) second.tick(100)
assert.deepEqual(first, second)
g.start(1, 10)
g.tick(500)
g.tap(g.lit)
assert.equal(g.score, 10)
g.tick(220)
g.tap(g.lit)
assert.equal(g.score, 25)
assert.equal(g.combo, 2)
g.tick(220)
g.tap((g.lit + 1) % 4)
assert.equal(g.hearts, 2)
assert.equal(g.combo, 0)
assert.equal(g.feedback, 'miss')
g.tick(360)
assert.equal(g.flash, -1)
assert.equal(g.phase, 'input')
g.start(0, 20)
replay(g)
const before = [...g.sequence]
g.tap(g.sequence[0])
g.tap((g.sequence[1] + 1) % 4)
replay(g)
assert.deepEqual(g.sequence, before)
console.log('Star Arcade: seeds, delayed frames, combo scoring, wrong taps and round replay passed')
