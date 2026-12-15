// Offline regression tests. Only synthetic pixels, never a live device or an account.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import {iconVision, IconTracker} from '../entry/src/main/ets/core/IconVision.ts'

function frame(w,h,icons) {
  const rgba=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4
    rgba[i]=20+Math.floor(y/h*80)
    rgba[i+1]=70+Math.floor(x/w*60)
    rgba[i+2]=154
    rgba[i+3]=255
  }
  for(const [x,y,size] of icons){
    const r=size*.22
    for(let j=0;j<size;j++)for(let k=0;k<size;k++){
      const dx=Math.max(0,r-k,k-size+r),dy=Math.max(0,r-j,j-size+r)
      if(dx*dx+dy*dy>r*r)continue
      const i=((y+j)*w+x+k)*4
      rgba[i]=250
      rgba[i+1]=Math.abs(j-size/2)<4?160:240
      rgba[i+2]=80
    }
  }
  return rgba
}
const w=864,h=576
const dock=[280,335,390,445,500,555].map(x=>[x,509,32])
const apps=[40,145,250,355,460,565,670,775].map(x=>[x,60,36])
const detect=list=>iconVision(frame(w,h,list),w,h,1440,960)
const home=detect([...apps,...dock])
assert.equal(home.length,14)
for(const [x,y,s] of apps.concat(dock)){
  assert.ok(home.some(b=>Math.abs(b[0]*.6-x)<=2&&Math.abs(b[1]*.6-y)<=2&&Math.abs(b[2]*.6-x-s)<=2))
}
assert.deepEqual(detect(apps),[])
assert.deepEqual(detect([]),[])
assert.deepEqual(iconVision(new Uint8Array(8),w,h,1440,960),[])
const second=detect([...apps.slice(0,3),...dock])
const tracker=new IconTracker()
assert.deepEqual(tracker.update(home),[])
assert.deepEqual(tracker.update(home),home)
assert.deepEqual(tracker.update(home.slice(1)),home)
assert.deepEqual(tracker.update(second),[])
assert.deepEqual(tracker.update(second),second)
assert.deepEqual(tracker.update([]),[])
assert.deepEqual(tracker.update(home),[])
console.log('PASS  synthetic tablet, dock, partial occlusion, confirmed page change, blank and missing frames')

const flags=new Map([['floating','on'],['manualDesk','auto'],['walk',true],['play',true]])
const state={get:key=>flags.get(key),setOrCreate:(key,value)=>flags.set(key,value)}
let captures=0,releases=0,time=2000,active=true,onScreen,hold,deny=false
const screen={
  async capture(){
    captures++
    if(deny)throw {code:201}
    if(hold)await hold
    return {
      getImageInfoSync:()=>({size:{width:w,height:h},pixelFormat:3}),
      async applyScale(){},getPixelBytesNumber:()=>w*h*4,
      async readPixelsToBuffer(target){new Uint8Array(target).set(frame(w,h,apps.concat(dock)))},
      async release(){releases++}
    }
  }
}
const api={AppStorage:state,Date:{now:()=>time},power:{isActive:()=>active},screenshot:screen,
  image:{PixelMapFormat:{RGBA_8888:3,BGRA_8888:4}},IconTracker,iconVision,
  taskpool:{execute:async(f,...args)=>f(...args)},
  commonEventManager:{Support:{COMMON_EVENT_SCREEN_UNLOCKED:'unlock'},createSubscriber:async()=>({}),
    subscribe:(sub,cb)=>{onScreen=cb},unsubscribe(){} }}
const session=readFileSync(new URL('../entry/src/main/ets/core/LocalDesk.ets',import.meta.url),'utf8')
const vision=runInNewContext(stripTypeScriptTypes(session.replace(/^import .*$/gm,'').replace('@Concurrent',''))
  .replace(/^export /gm,'')+';({beginVision,localIcons,endVision,pauseVision})',api)
const tick=async()=>{
  time+=1900
  vision.localIcons(1440,960)
  await new Promise(r=>setImmediate(r))
  return vision.localIcons(1440,960)
}
await tick()
assert.equal(captures,0)
await vision.beginVision()
for(const [key,value] of [['front',true],['expanded',true],['play',false],['walk',false],['floating','off'],['manualDesk','mark']]){
  const old=flags.get(key)
  flags.set(key,value);await tick();flags.set(key,old)
}
active=false;await tick();active=true
onScreen(null,{event:'lock'});await tick()
assert.equal(captures,0)
onScreen(null,{event:'unlock'})
assert.equal((await tick()).length,0)
assert.equal((await tick()).length,14)
assert.equal(captures,2)
let resume
hold=new Promise(resolve=>{resume=resolve})
await tick()
onScreen(null,{event:'lock'})
resume()
await tick()
assert.equal(releases,3)
assert.equal(vision.localIcons(1440,960).length,0)
onScreen(null,{event:'unlock'})
deny=true
await tick()
assert.equal(flags.get('play'),false)
assert.equal(flags.get('manualDesk'),'')
await tick()
assert.equal(captures,4)
console.log('PASS  opt-in, chat, foreground, screen off, lock, late frames, release and revoked permissions')
