import { display, window } from '@kit.ArkUI'
import { micGranted, requestMic } from './VoiceCommand'
import { common } from '@kit.AbilityKit'
import { BusinessError } from '@kit.BasicServicesKit'

import { saveChoice } from './Choices'
import { markSpot } from './Landmarks'
import { Playground } from './Playground'
import { desktopIcons, stopDesk } from './Desk'
import { Party } from './Party'
import { switchPet, switchReader } from './Skin'
import { Motion } from './Motion'
let party:Party|undefined
let boxes:number[][]=[]
let mainPlay:Playground|undefined
function petRects():number[][] {
  const a=x/scale,b=y/scale
  const rects:number[][]=[[a,b,a+sizeVP,b+sizeVP]]
  party?.appendPetRects(rects,sizeVP)
  return rects
}
export function updatePlay(play:Playground,dt:number,m:Motion,blocked:boolean,walk:boolean,gap:number):boolean{
  if(panel||changing||!pet)return false
  mainPlay=play
  play.explore=Motion.life
  if(Motion.life&&boxes.length)play.others=petRects().slice(1)
  const previous=play.phase
  const active=play.tick(dt,boxes,track(),ground()/scale,sizeVP,x/scale,y/scale,walk,blocked,5,m.readyToAct())
  if(previous!==play.phase&&AppStorage.get<string>('manualDesk')==='auto'){
    console.debug('RainlingVision action='+(play.phase||'rest')+' icons='+boxes.length)
  }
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
  else boxes=desktopIcons(scale,screenW/scale,screenH/scale,petRects)
  party.setDesk(boxes,playing,mainPlay?.ladder||[])
  return party.tick(dt,m,blocked||panel||changing,walk,gap,scale,track(),ground()/scale,sizeVP,x/scale,y/scale)
}
let pet: window.Window | undefined = undefined
let mainContext:common.UIAbilityContext|undefined
let dialog:window.Window|undefined
let dialogSerial:number=0
let panelTop:number=0
let startTop:number=0
let outsideTimer:number=-1
let lastPetTouch:number=0
export function petTouched():void{
  lastPetTouch=Date.now()
  clearTimeout(outsideTimer)
}
export async function openRainling():Promise<void>{
  const ctx=mainContext
  if(!ctx)return
  try{
    // A foreground float can keep the ability alive while its main window is hidden.
    const w=dialog
    if(!w)return
    try{await w.restoreMainWindow()}
    catch(_){await ctx.startAbility({bundleName:ctx.abilityInfo.bundleName,abilityName:ctx.abilityInfo.name})}
    await expand(false)
  }catch(_){AppStorage.setOrCreate('speech',AppStorage.get<boolean>('english')?'Open Rainling from the launcher.':'请从桌面打开 Rainling。')}
}
export async function authorizeFloatVoice(en:boolean):Promise<void>{
  const ctx=mainContext
  if(!ctx)return
  await openRainling()
  // Wait until the main ability can host the system dialog. Granting access
  // alone must not start recording after the floating UI was destroyed.
  for(let i=0;i<20&&!AppStorage.get<boolean>('front');i++){
    await new Promise<void>((resolve)=>{setTimeout(()=>resolve(),100)})
  }
  if(!AppStorage.get<boolean>('front'))return
  const ok=micGranted(ctx)||await requestMic(ctx)
  AppStorage.setOrCreate('speech',ok?(en?'Ready. Tap Voice to speak.':'已授权，点「语音」说一句口令。'):
    (en?'Allow microphone access in Settings for Rainling.':'请在设置中允许 Rainling 使用麦克风。'))
}
async function closeDialog():Promise<void>{
  clearTimeout(outsideTimer)
  const old=dialog
  dialog=undefined
  if(old){try{await old.destroyWindow()}catch(_){}}
}
async function placeDialog():Promise<void>{
  if(!mainContext)return
  const fresh=!dialog
  const w=dialog||await window.createWindow({name:'RainlingChat'+(++dialogSerial),windowType:window.WindowType.TYPE_FLOAT,ctx:mainContext})
  dialog=w
  try{
    if(fresh){
      await w.setUIContent('pages/ChatPanel')
      w.setWindowBackgroundColor('#00000000')
      try{w.setWindowShadowRadius(0)}catch(_){}
      w.on('touchOutside',()=>{
        if(w!==dialog||Date.now()-lastPetTouch<100)return
        clearTimeout(outsideTimer)
        outsideTimer=setTimeout(()=>{
          if(w===dialog&&!AppStorage.get<boolean>('pressed')&&!AppStorage.get<boolean>('dragging'))expand(false)
        },110)
      })
    }
    await w.resize(chatW,chatH)
    await w.moveWindowTo(panelLeft,panelTop)
    if(fresh){await w.setWindowFocusable(true);await w.showWindow()}
  }catch(_){await closeDialog();throw new Error('Chat panel unavailable')}
}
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

export function markIcon(dx:number,dy:number):void {
  if(!pet||panel||AppStorage.get<string>('manualDesk')!=='mark')return
  saveChoice('landmarks',markSpot(AppStorage.get<string>('landmarks')||'[]',dx,dy,screenW/scale,screenH/scale))
}
export function bottom(): void {
  mainPlay?.release()
  pinned = false
  if(panel){y=ground();expand(false)}
  else move(x,ground())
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
  if ((panel&&!dialog) || changing) return
  move(originX + dx * scale, originY + dy * scale)
  pinned = y !== ground()
}
export function step(fraction: number): void { move(fraction * (screenW - length), y) }

function move(px: number, py: number): void {
  if (!pet || changing || (panel&&!dialog)) return
  x = limit(px, 0, screenW - length)
  y = limit(py, 0, ground())
  flushMove()
}

// Keep the last touch even if another move is still in flight.
function flushMove(): void {
  if (!pet || changing || (panel&&!dialog) || moving || (x === targetX && y === targetY)) return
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
  startTop = panelTop
}

export function dragChatResize(px: number, py: number): void {
  if (!grip || !pet || !panel) return
  const dx=Math.round((px-gripX)*scale),dy=Math.round((py-gripY)*scale)
  const minTop=Math.min(Math.round(36*scale),screenH-chatH)
  if(grip===2){
    panelLeft=limit(startLeft+dx,0,screenW-startW)
    panelTop=limit(startTop+dy,minTop,screenH-startH)
  }else{
    const maxWidth=grip<0?startLeft+startW:screenW-startLeft
    const maxHeight=Math.min(maxChatHeight(),startTop+startH-minTop)
    chatW=limit(startW+grip*dx,Math.min(maxWidth,268*scale),maxWidth)
    chatH=limit(startH-dy,Math.min(maxHeight,190*scale),maxHeight)
    panelLeft=grip<0?startLeft+startW-chatW:startLeft
    panelTop=startTop+startH-chatH
  }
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
      await placeDialog()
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

async function layout(open: boolean, bubble: boolean = false): Promise<void> {
  if (!pet) return
  measure()
  const calc = AppStorage.get<string>('calcHost') === 'float'
  const chat = open && !bubble && !calc
  if(!chat)await closeDialog()
  const attached=open&&!chat
  const width=attached?Math.min(screenW,Math.round(268*scale)):length
  const height=attached?Math.min(screenH,length+Math.round((bubble?90:300)*scale)):length
  x=limit(x,0,screenW-length)
  y=limit(y,0,ground())
  const left=limit(x-(width-length)/2,0,screenW-width)
  const minimum=attached?Math.min(36*scale,screenH-height):0
  const top=limit(y-(height-length),minimum,screenH-height)
  const w=pet
  if(!w)return
  await w.resize(width,height)
  await w.moveWindowTo(left,top)
  await w.setWindowFocusable(calc&&open)
  if(chat){
    chatW=Math.min(screenW,Math.round(Math.max(268,AppStorage.get<number>('chatWidth')||344)*scale))
    chatH=Math.min(maxChatHeight(),Math.round(Math.max(190,AppStorage.get<number>('chatHeight')||274)*scale))
    const minY=Math.min(Math.round(36*scale),screenH-chatH)
    panelLeft=limit(dialog?panelLeft:x-(chatW-length)/2,0,screenW-chatW)
    const near=y-chatH>=minY?y-chatH:y+length+chatH<=screenH?y+length:y-chatH
    panelTop=limit(dialog?panelTop:near,minY,screenH-chatH)
    await placeDialog()
  }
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
  await closeDialog()
  mainContext=undefined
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
    mainContext=ctx
    pet = w
    await layout(false)
    await w.setUIContent('pages/Roaming')
    w.setWindowBackgroundColor('#00000000')
    try { w.setWindowShadowRadius(0) } catch (_) {}
    w.on('touchOutside', () => { if (panel&&!dialog) expand(false) })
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
    if(AppStorage.get<boolean>('emptyTeam'))saveChoice('emptyTeam',false)
    AppStorage.setOrCreate('floating', 'on')
  } catch (error) {
    await dismiss()
    AppStorage.setOrCreate('floatHint', '透明桌宠未能开启（' + ((error as BusinessError).code || (error as Error).message) + '）。系统可能限制全局悬浮权限。')
  } finally { changing = false }
}

