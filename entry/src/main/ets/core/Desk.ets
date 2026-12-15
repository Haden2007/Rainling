import { fileIo as fs } from '@kit.CoreFileKit'
import { platforms } from './Playground'
import { markedBoxes } from './Landmarks'
import { localIcons, pauseVision } from './LocalDesk'

let dir:string=''
let last:number=0
let ping:number=0
let desks:number[][]=[]
let session:number=0
let channel:string=''
let previousMarks:string=''
let mapped:number[][]=[]

export function initDesk(cache:string):void {dir=cache+'/desk.'}
function write(path:string,data:string):void {
  const f=fs.openSync(path,fs.OpenMode.CREATE|fs.OpenMode.WRITE_ONLY|fs.OpenMode.TRUNC)
  try{fs.writeSync(f.fd,data)}finally{fs.closeSync(f)}
}
function remove(path:string):void {
  try{if(fs.accessSync(path))fs.unlinkSync(path)}catch(_){}
}
export function helperOnline():boolean{
  try{return !!dir&&Math.abs(Date.now()-Number(fs.readTextSync(dir+'ready')))<9000}catch(_){return false}
}
export function nativeActive():boolean{
  return AppStorage.get<boolean>('play')===true && AppStorage.get<boolean>('walk')!==false &&
    AppStorage.get<string>('floating')==='on' && !AppStorage.get<boolean>('front') && !AppStorage.get<boolean>('expanded')
}
// The accessibility extension runs in its own process. Only a fresh request
// in the app sandbox authorizes it to inspect the launcher.
export function nativeRequest(cache:string):number{
  try{
    const a=fs.readTextSync(cache+'/desk.native.on').split(' ').map((x:string)=>Number(x))
    return Math.abs(Date.now()-a[0])<1900&&a[1]>0?a[1]:0
  }catch(_){return 0}
}
export function nativeLayout(cache:string,id:number,icons:number[][]):void{
  if(!id||id!==nativeRequest(cache))return
  try{write(cache+'/desk.native.boxes',JSON.stringify([[Date.now(),id],...icons]))}catch(_){}
}
export function stopDesk():void {
  if(AppStorage.get<string>('manualDesk')==='auto')pauseVision()
  if(!channel)return
  remove(channel+'on')
  remove(channel+'boxes')
  desks=[]
  last=0
  ping=0
  session=0
  channel=''
}
export function desktopIcons(scale:number,w:number,h:number,occlusion?:()=>number[][]):number[][] {
  const now=Date.now()
  const manual=AppStorage.get<string>('manualDesk')||''
  if(manual==='auto'){
    if(channel)stopDesk()
    if(!nativeActive()){pauseVision();return []}
    return localIcons(w,h,occlusion)
  }
  if(manual){
    stopDesk()
    if(manual!=='play'||!nativeActive())return []
    const points=AppStorage.get<string>('landmarks')||'[]'
    const signature=w+'x'+h+points
    if(previousMarks!==signature){previousMarks=signature;mapped=markedBoxes(points,w,h)}
    return mapped
  }
  const source=AppStorage.get<boolean>('deskHelper')?dir:AppStorage.get<boolean>('desktopReady')?dir+'native.':''
  if(!dir||!nativeActive()||!source){stopDesk();return []}
  if(channel!==source){stopDesk();channel=source;session=now}
  if(now-last<220)return desks
  last=now
  if(now-ping>610){
    ping=now
    try{write(channel+'on',now+' '+session+' '+Math.max(22,Math.round(22*scale)))}catch(_){stopDesk();return []}
  }
  try{
    if(fs.accessSync(channel+'boxes')){
      const snapshot=JSON.parse(fs.readTextSync(channel+'boxes')) as number[][]
      if(snapshot[0][1]===session&&Math.abs(now-snapshot[0][0])<2700){
        desks=platforms(snapshot.slice(1),scale,w,h)
        return desks
      }
    }
  }catch(_){}
  desks=[]
  return desks
}
