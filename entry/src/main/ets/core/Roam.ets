import { display, window } from '@kit.ArkUI'
import { common } from '@kit.AbilityKit'
import { BusinessError } from '@kit.BasicServicesKit'

import { saveChoice } from './Choices'
import { Playground } from './Playground'
import { desktopIcons, stopDesk } from './Desk'
import { Party } from './Party'
import { switchPet, switchReader } from './Skin'
import { Motion } from './Motion'
let party:Party|undefined
let boxes:number[][]=[]
let mainPlay:Playground|undefined
export function updatePlay(play:Playground,dt:number,m:Motion,blocked:boolean,walk:boolean,gap:number):boolean{
  if(panel||changing||!pet)return false
  mainPlay=play
  const active=play.tick(dt,boxes,track(),ground()/scale,sizeVP,x/scale,y/scale,walk,blocked,gap)
  if(active){
    move(play.x*scale,play.y*scale)
    m.x=progress()
    if(!play.phase)m.dropped()
  }
  return active
}
export function dropLead():void{party?.drop()}
export function updateGroup(dt:number,m:Motion,blocked:boolean,walk:boolean,gap:number,playing:boolean=false):boolean{
  if(!party)return false
  if(!walk||panel||changing){boxes=[];stopDesk()}
  else boxes=desktopIcons(scale,screenW/scale,screenH/scale)
  party.setDesk(boxes,playing,mainPlay?.ladder||[])
  return party.tick(dt,m,blocked||panel||changing,walk,gap,scale,track(),ground()/scale,sizeVP,x/scale,y/scale)
}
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
let pinned: boolean = false
let targetX: number = 0
let targetY: number = 0
let originX: number = 0
let originY: number = 0
export const PET_SIZE = 108
let sizeVP: number = PET_SIZE
let resizeTimer: number = -1

export function sizeFor(percent: number): number {
  return Math.round(PET_SIZE * limit(percent, 60, 200) / 100)
}

// Coalesce slider updates and preserve both the horizontal center and the sole height.
export function resizePet(percent: number): void {
  const next = sizeFor(percent)
  clearTimeout(resizeTimer)
  if (!pet) return
  if (changing || moving) {
    resizeTimer = setTimeout(() => resizePet(percent), 32)
    return
  }
  if (next === sizeVP) return
  changing = true
  const old = length
  sizeVP = next
  length = Math.round(sizeVP * scale)
  x = limit(x + (old - length) / 2, 0, screenW - length)
  y = pinned ? limit(y + old - length, 0, ground()) : ground()
  layout(panel, AppStorage.get<boolean>('bubble') === true).catch(() => {
    AppStorage.setOrCreate('floatHint', '调整大小失败，请收回后重新开启。')
  }).finally(() => { changing = false })
}

function limit(value: number, lo: number, hi: number): number {
  return Math.round(Math.max(lo, Math.min(hi, value)))
}

function measure(): void {
  try {
    const screen = display.getDefaultDisplaySync()
    screenW = screen.width
    screenH = screen.height
  } catch (_) { throw new Error('Display unavailable') }
  length = Math.round(sizeVP * scale)
}

export function track(): number {
  return Math.max(1, (screenW - length) / scale)
}
export function progress(): number { return x / Math.max(1, screenW - length) }
function ground(): number { return Math.round(screenH - length) }

export function bottom(): void {
  mainPlay?.release()
  pinned = false
  y = ground()
  expand(false)
}

function rotateScreen(): void {
  if (!pet || changing) return
  const fraction = progress()
  const oldWidth = screenW
  const oldHeight = screenH
  try { measure() } catch (_) { return }
  // Variable refresh rates and input methods can emit display changes without a rotation.
  if (oldWidth === screenW && oldHeight === screenH) return
  const next = fraction * (screenW - length)
  const altitude = pinned ? limit(y, 0, ground()) : ground()
  if (panel) {
    x = next
    y = altitude
    changing = true
    layout(true, AppStorage.get<boolean>('bubble') === true).catch(() => {}).finally(() => { changing = false })
  } else { move(next, altitude) }
}

export function startDrag(dx: number, dy: number): void {
  originX = x - dx * scale
  originY = y - dy * scale
}
export function drag(dx: number, dy: number): void {
  if (panel || changing) return
  move(originX + dx * scale, originY + dy * scale)
  pinned = y !== ground()
}
export function step(fraction: number): void { move(fraction * (screenW - length), y) }

function move(px: number, py: number): void {
  if (!pet || changing || panel) return
  x = limit(px, 0, screenW - length)
  y = limit(py, 0, ground())
  flushMove()
}

// Keep the last touch even if another move is still in flight.
function flushMove(): void {
  if (!pet || changing || panel || moving || (x === targetX && y === targetY)) return
  targetX = x
  targetY = y
  moving = true
  pet.moveWindowTo(x, y).catch(() => {}).finally(() => {
    moving = false
    flushMove()
  })
}

// Preferred chat dimensions are in vp. The window bounds are always in display pixels.
let chatW: number = 0
let chatH: number = 0
let panelLeft: number = 0
let grip: number = 0
let gripX: number = 0
let gripY: number = 0
let startW: number = 0
let startH: number = 0
let startLeft: number = 0
let pendingSize: boolean = false
let resizing: boolean = false
let closeRequested: boolean = false

function maxChatHeight(): number {
  return Math.max(1, screenH - length - Math.round(36 * scale))
}

export function startChatResize(edge: number, px: number, py: number): void {
  if (!pet || !panel || changing || AppStorage.get<boolean>('bubble') || AppStorage.get<string>('calcHost') === 'float') return
  grip = edge
  gripX = px
  gripY = py
  startW = chatW
  startH = chatH
  startLeft = panelLeft
}

export function dragChatResize(px: number, py: number): void {
  if (!grip || !pet || !panel) return
  const w = limit(startW + grip * (px - gripX) * scale, Math.min(screenW, 268 * scale), screenW)
  const maxH = maxChatHeight()
  const h = limit(startH - (py - gripY) * scale, Math.min(maxH, 190 * scale), maxH)
  if (w === chatW && h === chatH) return
  chatW = w
  chatH = h
  // Keep the opposite edge still until it reaches the display or the pet.
  panelLeft = limit(startLeft + (grip < 0 ? startW - w : 0), Math.max(0, x + length - w), Math.min(x, screenW - w))
  pendingSize = true
  flushChatSize()
}

export function finishChatResize(): void {
  if (!grip) return
  grip = 0
  if (startW !== chatW) saveChoice('chatWidth', Math.round(chatW / scale))
  if (startH !== chatH) saveChoice('chatHeight', Math.round(chatH / scale))
}

async function flushChatSize(): Promise<void> {
  if (resizing || !pendingSize || !pet || !panel || changing) return
  resizing = true
  changing = true
  try {
    while (pendingSize && pet && panel && !closeRequested) {
      pendingSize = false
      await layout(true, false, true)
    }
  } catch (_) {
    AppStorage.setOrCreate('floatHint', '无法调整聊天框，请收起后重试。')
  } finally {
    resizing = false
    changing = false
    if (closeRequested) {
      closeRequested = false
      expand(false)
    }
  }
}

async function layout(open: boolean, bubble: boolean = false, live: boolean = false): Promise<void> {
  if (!pet) return
  measure()
  const calc = AppStorage.get<string>('calcHost') === 'float'
  const chat = open && !bubble && !calc
  if (chat && !live) {
    chatW = Math.min(screenW, Math.round(Math.max(268, AppStorage.get<number>('chatWidth') || 344) * scale))
    chatH = Math.min(maxChatHeight(), Math.round(Math.max(190, AppStorage.get<number>('chatHeight') || 274) * scale))
  }
  const width = chat ? chatW : open ? Math.min(screenW, Math.round(268 * scale)) : length
  const height = chat ? length + chatH : open ? Math.min(screenH, length + Math.round((bubble ? 90 : 300) * scale)) : length
  x = limit(x, 0, screenW - length)
  y = limit(y, 0, ground())
  const left = live ? panelLeft : limit(x - (width - length) / 2, 0, screenW - width)
  if (chat) panelLeft = left
  const minimum = open ? Math.min(36 * scale, screenH - height) : 0
  const top = limit(y - (height - length), minimum, screenH - height)
  try {
    if (!live && (open || left < targetX || top < targetY)) await pet.moveWindowTo(left, limit(top, 0, screenH - length))
    await pet.resize(width, height)
    await pet.moveWindowTo(left, top)
    if (!live) await pet.setWindowFocusable(open && !bubble)
  } catch (e) { throw new Error(String((e as BusinessError).code)) }
  targetX = x
  targetY = y
  AppStorage.setOrCreate('petSide', sizeVP)
  AppStorage.setOrCreate('tailX', limit((x - left + length / 2) / scale - 6, 16, width / scale - 28))
  AppStorage.setOrCreate('petShift', open ? (x - left - (width - length) / 2) / scale : 0)
  AppStorage.setOrCreate('bubble', bubble)
  panel = open
  AppStorage.setOrCreate('expanded', open)
}

export async function refreshPanel(): Promise<void> {
  if (!panel || !pet || changing) return
  changing = true
  try { await layout(true) } catch (_) {
    AppStorage.setOrCreate('calcHost', '')
    AppStorage.setOrCreate('floatHint', '无法调整桌宠面板。')
  } finally { changing = false }
}

export async function expand(open: boolean, bubble: boolean = false): Promise<void> {
  if (!open && resizing) { closeRequested = true; finishChatResize(); return }
  if (changing || !pet || (open === panel && (!open || AppStorage.get<boolean>('bubble') === bubble))) return
  changing = true
  if (!open) { finishChatResize(); pendingSize = false }
  if (!open && AppStorage.get<string>('calcHost') === 'float') AppStorage.setOrCreate('calcHost', '')
  try { await layout(open, bubble) } catch (_) {
    AppStorage.setOrCreate('floatHint', '系统未允许改变桌宠大小。')
  } finally { changing = false }
}

export async function dismiss(): Promise<void> {
  finishChatResize()
  pendingSize = false
  clearTimeout(resizeTimer)
  try { display.off('change', rotateScreen) } catch (_) {}
  if (AppStorage.get<string>('calcHost') === 'float') AppStorage.setOrCreate('calcHost', '')
  stopDesk()
  mainPlay=undefined
  boxes=[]
  party?.close();party=undefined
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
    pinned = false
    sizeVP = sizeFor(AppStorage.get<number>('petPercent') || 100)
    scale = density
    measure()
    x = Math.round((screenW - length) * 0.72)
    y = ground()
    const w = await window.createWindow({ name: 'RainlingPet', windowType: window.WindowType.TYPE_FLOAT, ctx: ctx })
    pet = w
    await layout(false)
    await w.setUIContent('pages/Roaming')
    w.setWindowBackgroundColor('#00000000')
    try { w.setWindowShadowRadius(0) } catch (_) {}
    w.on('touchOutside', () => { if (panel) expand(false) })
    await w.showWindow()
    party=new Party(ctx,(id:number,px:number,py:number)=>{
      if(panel||changing)return
      move(px*scale,py*scale)
      pinned=y!==ground()
      if(id>=2)switchReader(id-2)
      else switchPet(id===1)
      setTimeout(()=>expand(true),160)
    })
    await w.moveWindowTo(x,ground())
    try { display.on('change', rotateScreen) } catch (_) {}
    AppStorage.setOrCreate('floating', 'on')
  } catch (error) {
    await dismiss()
    AppStorage.setOrCreate('floatHint', '透明桌宠未能开启（' + ((error as BusinessError).code || (error as Error).message) + '）。系统可能限制全局悬浮权限。')
  } finally { changing = false }
}

