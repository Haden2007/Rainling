import { fileIo as fs } from '@kit.CoreFileKit'
import { platforms } from './Playground'


let local: number[][]=[]
let fresh:number=0

export function nativeActive():boolean{
  return AppStorage.get<boolean>('play')===true && AppStorage.get<boolean>('walk')!==false &&
    AppStorage.get<string>('floating')==='on' && !AppStorage.get<boolean>('front') && !AppStorage.get<boolean>('expanded')
}
export function nativeLayout(icons:number[][]):void {
  local=icons
  fresh=Date.now()
}

let dir:string=''
let last:number=0
let ping:number=0
let desks:number[][]=[]
let enabled:boolean=false

export function initDesk(cache:string):void { dir=cache+'/desk.' }
export function stopDesk():void {
  desks=[]
  local=[]
  fresh=0
  last=0
  if(!enabled)return
  enabled=false
  ping=0
  try { if(fs.accessSync(dir+'on'))fs.unlinkSync(dir+'on') } catch(_){}
}

export function desktopIcons(scale:number,w:number,h:number):number[][] {
  const now=Date.now()
  if(!dir||!nativeActive()){
    stopDesk()
    return []
  }
  if(AppStorage.get<boolean>('desktopReady')){
    const result=now-fresh<1850?platforms(local,scale,w,h):[]
    if(enabled)stopDesk()
    return result
  }
  if(!AppStorage.get<boolean>('deskHelper')){
    if(enabled)stopDesk()
    return []
  }
  if(now-last<240)return desks
  last=now
  if(now-ping>620){
    ping=now
    try{
      const handle=fs.openSync(dir+'on',fs.OpenMode.CREATE|fs.OpenMode.WRITE_ONLY|fs.OpenMode.TRUNC)
      try{fs.writeSync(handle.fd,now.toString());enabled=true}finally{fs.closeSync(handle)}
    }catch(_){}
  }
  try{
    if(fs.accessSync(dir+'boxes')){
      const snapshot=JSON.parse(fs.readTextSync(dir+'boxes')) as number[][]
      if(Math.abs(now-snapshot[0][0])<2500){
        desks=platforms(snapshot.slice(1),scale,w,h)
        return desks
      }
    }
  }catch(_){}
  desks=[]
  return desks
}
