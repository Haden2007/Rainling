import { BusinessError, commonEventManager, power } from '@kit.BasicServicesKit'
import { screenshot } from '@kit.ArkUI'
import { image } from '@kit.ImageKit'
import { taskpool } from '@kit.ArkTS'
import { iconVision, IconTracker } from './IconVision'

@Concurrent
function scanIcons(bytes:ArrayBuffer,w:number,h:number,width:number,height:number,known:number[][],pets:number[][]):number[][] {
  const pixels=new Uint8Array(bytes)
  try{return iconVision(pixels,w,h,width,height,known,pets)}
  finally{pixels.fill(0)}
}

let subscriber:commonEventManager.CommonEventSubscriber|undefined
let locked:boolean=true
let busy:boolean=false
let generation:number=0
let due:number=0
let until:number=0
let lastW:number=0
let lastH:number=0
let errors:number=0
let noHome:number=0
let tracker:IconTracker=new IconTracker()
let current:number[][]=[]
let lastCount:number=-1

function status(value:string):void {
  if(AppStorage.get<string>('localDeskStatus')!==value)AppStorage.setOrCreate('localDeskStatus',value)
}

export function pauseVision():void {
  if(!due&&!until)return
  generation++
  current=[]
  tracker=new IconTracker()
  due=0
  until=0
  lastCount=-1
  noHome=0
}

export function endVision():void {
  pauseVision()
  locked=true
  errors=0
  if(subscriber){
    try{commonEventManager.unsubscribe(subscriber)}catch(_){}
    subscriber=undefined
  }
}

// Called only after permission is granted in the visible Rainling settings page.
// Session-scoped: restarting Rainling never resumes screen sampling by itself.
export async function beginVision():Promise<void>{
  endVision()
  const events=[commonEventManager.Support.COMMON_EVENT_SCREEN_OFF,
    commonEventManager.Support.COMMON_EVENT_SCREEN_LOCKED,commonEventManager.Support.COMMON_EVENT_SCREEN_UNLOCKED]
  const sub=await commonEventManager.createSubscriber({events:events})
  subscriber=sub
  locked=!power.isActive()
  commonEventManager.subscribe(sub,(err,data)=>{
    if(subscriber!==sub)return
    locked=!!err||data.event!==commonEventManager.Support.COMMON_EVENT_SCREEN_UNLOCKED
    if(locked)pauseVision()
  })
  status('ready')
}

function valid(id:number):boolean {
  return id===generation&&!!subscriber&&!locked&&power.isActive()&&
    AppStorage.get<string>('manualDesk')==='auto'&&AppStorage.get<boolean>('play')===true&&
    AppStorage.get<boolean>('walk')!==false&&AppStorage.get<string>('floating')==='on'&&
    !AppStorage.get<boolean>('front')&&!AppStorage.get<boolean>('expanded')
}

async function scan(id:number,width:number,height:number,pets:number[][]):Promise<void> {
  let map:image.PixelMap|undefined
  let stage:string='capture'
  try{
    if(!valid(id))return
    map=await screenshot.capture()
    if(!valid(id))return
    stage='scale'
    const original=map.getImageInfoSync().size
    if(Math.abs(original.width/original.height-width/height)>.03){pauseVision();return}
    const factor=Math.min(1,.60*width/original.width,950/Math.max(original.width,original.height))
    await map.applyScale(factor,factor)
    if(!valid(id))return
    stage='pixels'
    const info=map.getImageInfoSync()
    const w=info.size.width,h=info.size.height
    if(info.pixelFormat!==image.PixelMapFormat.RGBA_8888&&info.pixelFormat!==image.PixelMapFormat.BGRA_8888){
      throw new Error('Unrecognized pixel format')
    }
    const bytes=new ArrayBuffer(map.getPixelBytesNumber())
    await map.readPixelsToBuffer(bytes)
    await map.release()
    map=undefined
    if(!valid(id)){new Uint8Array(bytes).fill(0);return}
    stage='vision'
    const found=await taskpool.execute(scanIcons,bytes,w,h,width,height,current,pets) as number[][]
    if(!valid(id))return
    errors=0
    current=tracker.update(found,pets)
    until=Date.now()+2600
    noHome=found.length?0:noHome+1
    if(noHome>=3)due=Date.now()+2700
    if(lastCount!==current.length){
      lastCount=current.length
      status(lastCount>0?'ok:'+lastCount:'searching')
      console.debug('RainlingVision icons='+lastCount)
    }
  }catch(err){
    if(id!==generation)return
    const code=(err as BusinessError).code||0
    console.warn('RainlingVision '+stage+' failed '+code)
    current=[]
    tracker=new IconTracker()
    if(code===201||++errors>=3){
      endVision()
      status(code===201?'denied':'error:'+stage+' '+code)
      AppStorage.setOrCreate('manualDesk','')
      AppStorage.setOrCreate('play',false)
    }
  }finally{
    if(map){try{await map.release()}catch(_){}}
    busy=false
  }
}

export function localIcons(width:number,height:number,occlusion?:()=>number[][]):number[][] {
  if(!subscriber||locked){pauseVision();return []}
  if(width!==lastW||height!==lastH){
    pauseVision()
    lastW=width
    lastH=height
  }
  const now=Date.now()
  if(until&&now>=until&&current.length)pauseVision()
  if(!busy&&now>=due){
    if(!valid(generation)){pauseVision();return []}
    due=now+1050
    busy=true
    scan(generation,width,height,occlusion?occlusion():[])
  }
  return now<until?current:[]
}
