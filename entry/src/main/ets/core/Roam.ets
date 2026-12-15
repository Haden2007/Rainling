import { display, window } from '@kit.ArkUI'
import { common } from '@kit.AbilityKit'
import { BusinessError } from '@kit.BasicServicesKit'

let pet: window.Window | undefined = undefined
let scale: number = 1
let x: number = 0
let y: number = 0
let screenW: number = 0
let screenH: number = 0
let length: number = 0
let panel: boolean = false
let moving: boolean = false
let changing: boolean = false
let originX: number = 0
let originY: number = 0
export const PET_SIZE = 108

function limit(value: number, lo: number, hi: number): number {
  return Math.round(Math.max(lo, Math.min(hi, value)))
}

function measure(): void {
  try {
    const screen = display.getDefaultDisplaySync()
    screenW = screen.width
    screenH = screen.height
  } catch (_) { throw new Error('Display unavailable') }
  length = Math.round(PET_SIZE * scale)
}

export function track(): number {
  return Math.max(1, (screenW - length) / scale)
}
export function progress(): number { return x / (screenW - length) }
export function startDrag(finger: FingerInfo): void {
  originX = x - finger.displayX * scale
  originY = y - finger.displayY * scale
}
export function drag(finger: FingerInfo): void {
  move(originX + finger.displayX * scale, originY + finger.displayY * scale)
}
export function step(fraction: number): void { move(fraction * (screenW - length), y) }

function move(px: number, py: number): void {
  if (!pet || moving || changing || panel) return
  const nx = limit(px, 0, screenW - length)
  const ny = limit(py, 40 * scale, screenH - length - 32 * scale)
  if (x === nx && y === ny) return
  x = nx
  y = ny
  moving = true
  pet.moveWindowTo(x, y).catch(() => {}).finally(() => { moving = false })
}

async function layout(open: boolean, bubble: boolean = false): Promise<void> {
  if (!pet) return
  measure()
  const width = open ? Math.min(screenW, Math.round(268 * scale)) : length
  const height = open ? Math.round((bubble ? 174 : 242) * scale) : length
  x = limit(x, 0, screenW - length)
  y = limit(y, 40 * scale, screenH - length - 32 * scale)
  const left = limit(x - (width - length) / 2, 0, screenW - width)
  const top = limit(y - (height - length), 40 * scale, screenH - height - 32 * scale)
  try {
    await pet.resize(width, height)
    await pet.moveWindowTo(left, top)
    await pet.setWindowFocusable(open && !bubble)
  } catch (e) { throw new Error(String((e as BusinessError).code)) }
  AppStorage.setOrCreate('bubble', bubble)
  panel = open
  AppStorage.setOrCreate('expanded', open)
}

export async function expand(open: boolean, bubble: boolean = false): Promise<void> {
  if (changing || !pet || open === panel) return
  changing = true
  try { await layout(open, bubble) } catch (_) {
    AppStorage.setOrCreate('floatHint', '系统未允许改变桌宠大小。')
  } finally { changing = false }
}

export async function dismiss(): Promise<void> {
  const old = pet
  pet = undefined
  if (old) {
    try { await old.destroyWindow() } catch (_) {}
  }
  panel = false
  AppStorage.setOrCreate('dragging', false)
  AppStorage.setOrCreate('bubble', false)
  AppStorage.setOrCreate('expanded', false)
  AppStorage.setOrCreate('floating', 'off')
}

export async function roam(ctx: common.UIAbilityContext, density: number): Promise<void> {
  if (changing) return
  if (pet) { await dismiss(); return }
  changing = true
  AppStorage.setOrCreate('floatHint', '')
  AppStorage.setOrCreate('floating', 'starting')
  try {
    scale = density
    measure()
    x = Math.round((screenW - length) * 0.72)
    y = Math.round(screenH - length - 125 * scale)
    const w = await window.createWindow({ name: 'RainlingPet', windowType: window.WindowType.TYPE_FLOAT, ctx: ctx })
    pet = w
    await layout(false)
    await w.setUIContent('pages/Roaming')
    w.setWindowBackgroundColor('#00000000')
    await w.showWindow()
    AppStorage.setOrCreate('floating', 'on')
  } catch (error) {
    await dismiss()
    AppStorage.setOrCreate('floatHint', '透明桌宠未能开启（' + ((error as BusinessError).code || (error as Error).message) + '）。系统可能限制全局悬浮权限。')
  } finally { changing = false }
}

