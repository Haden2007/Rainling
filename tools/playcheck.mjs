import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {iconBoxes,activeRequest} from './desktop.mjs'
const realLayout=['[392,278][581,467]','[415,301][457,343]','[392,278][581,467]','[88,950][277,1139]','bad']
assert.deepEqual(iconBoxes(realLayout.join('\n'),77),[[392,278,581,467],[88,950,277,1139]])
assert.equal(activeRequest('4500 4000 77',7000),null)
assert.equal(activeRequest('6900 4000 77',7000).side,77)
assert.equal(activeRequest('6900',7000),null)
const marks=readFileSync(new URL('../entry/src/main/ets/core/Landmarks.ts',import.meta.url),'utf8')
const {markSpot,markedBoxes}=runInNewContext(stripTypeScriptTypes(marks).replace(/^export /gm,'')+';({markSpot,markedBoxes})')
let data=markSpot('[]',139,134,365,814)
data=markSpot(data,224,280,365,814)
assert.equal(markedBoxes(data,365,814).length,2)
assert.equal(markedBoxes(data,814,365).length,0)
assert.equal(markedBoxes(markSpot(data,136,136,365,814),365,814).length,1)
const raw=readFileSync(new URL('../entry/src/main/ets/core/Playground.ts',import.meta.url),'utf8')
const {Playground,platforms}=runInNewContext(stripTypeScriptTypes(raw).replace(/^export /gm,'')+';({Playground,platforms})')
// No helper queries without explicit consent, even with an older saved play setting.
{
  const src=readFileSync(new URL('../entry/src/main/ets/core/Desk.ets',import.meta.url),'utf8')
  const flags=new Map([['floating','on'],['walk',true]])
  const opened=new Map()
  const fs={OpenMode:{},openSync:p=>({fd:p}),writeSync:(p,t)=>opened.set(p,t),closeSync(){},
    accessSync:p=>opened.has(p),unlinkSync:p=>opened.delete(p),readTextSync:p=>opened.get(p)}
  const desk=runInNewContext(stripTypeScriptTypes(src.replace(/^import .*$/gm,'')).replace(/^export /gm,'')+
    ';({initDesk,desktopIcons,nativeLayout,nativeRequest})',{AppStorage:flags,fs,platforms,markedBoxes})
  desk.initDesk('cache')
  const tick=()=>desk.desktopIcons(3.5,366,810)
  tick();assert.equal(opened.size,0)
  flags.set('play',true);tick();assert.equal(opened.size,0)
  flags.set('deskHelper',true)
  for(const [key,val] of [['front',true],['expanded',true],['walk',false],['play',false],['floating','off']]){
    tick();assert.ok(opened.has('cache/desk.on'))
    const old=flags.get(key)
    flags.set(key,val);tick();assert.equal(opened.size,0)
    flags.set(key,old)
  }
  flags.set('deskHelper',false)
  flags.set('desktopReady',true)
  tick()
  assert.ok(!opened.has('cache/desk.on'))
  const id=desk.nativeRequest('cache')
  assert.ok(id)
  desk.nativeLayout('cache',id-1,[[88,272,277,461]])
  assert.ok(!opened.has('cache/desk.native.boxes'))
  desk.nativeLayout('cache',id,[[88,272,277,461]])
  await new Promise(r=>setTimeout(r,260))
  assert.equal(tick().length,1)
  flags.set('play',false);assert.equal(tick().length,0)
  assert.equal(opened.size,0)
  flags.set('play',true);flags.set('desktopReady',false);flags.set('manualDesk','mark')
  flags.set('landmarks',data)
  assert.equal(desk.desktopIcons(3.5,365,814).length,0)
  flags.set('manualDesk','play')
  assert.equal(desk.desktopIcons(3.5,365,814).length,2)
  assert.equal(opened.size,0)
  flags.set('front',true)
  assert.equal(desk.desktopIcons(3.5,365,814).length,0)
  console.log('PASS  offline marks, orientation, removal, no USB or accessibility requests')
  console.log('PASS  separate launcher opt-in, native service, helper opt-in and stop conditions')
}
const screen=platforms([[88,272,277,461],[393,272,582,461],[393,2496,582,2685],[698,2496,887,2685]],3.5,366,810)
assert.equal(screen.length,4)
assert.equal(platforms([[4,6,290,300],[1,56,1,56],[-9,200,90,290],[0,0,NaN,70]],1,366,810).length,0)
for(const size of [65,108,216]){
  for(const screen of [[[15,79,72,135],[120,76,180,135],[170,680,270,780],[30,700,95,765]],[[5,130,60,185]],[[23,200,151,324],[183,330,301,453]]]){
    for(const y of [0,165,810-size]){
      let x=20,top=y
      const p=new Playground(0)
      for(let i=0;i<400;i++){
        if(p.tick(50,screen,366-size,810-size,size,x,top,true,false,45)){
          x=p.x;top=p.y
          assert.ok(x>=0&&top>=0&&x<=366-size&&top<=810-size)
          assert.ok(p.frame>=0&&p.frame<128)
          if(p.ladder.length){
            const [left,high,w,h]=p.ladder
            assert(left>=0&&high>=0&&left+w<=366.01&&high+h<=810.01)
          }
        }
      }
      assert.equal(top,y)
    }
  }
}
const p=new Playground(0)
let x=185,y=702
const advance=(boxes=screen,on=true,paused=false)=>{
  const result=p.tick(50,boxes,258,702,108,x,y,on,paused,45)
  if(result){x=p.x;y=p.y}
  return result
}
assert(!advance([],true))
assert(!advance(screen,false))
const phases=new Set()
let ladder=false
for(let i=0;i<420;i++){
  const jitter=screen.map((a,j)=>j<2?a:[a[0],a[1]-(i%19),a[2],a[3]-(i%19)])
  if(advance(jitter)){
    if(p.ladder.length)ladder=true
    phases.add(p.phase)
    if(i===35){
      const before=[x,y,p.angle]
      for(let k=0;k<30;k++)advance(screen,true,true)
      assert.deepEqual([x,y,p.angle],before)
    }
  }
}
for(const name of ['approach','climb','perch','jump','land','ascend','swing','slide','recover'])assert(phases.has(name),name)
assert(ladder)
assert.equal(y,702)
assert(!advance())
for(const cancel of ['page','off','manual']){
  p.release(0)
  for(let k=0;k<55;k++)advance()
  assert.notEqual(y,702)
  if(cancel==='manual'){p.release();y=245;assert(!advance());assert.equal(y,245);y=702}
  else{advance(cancel==='page'?screen.slice(1):screen,cancel!=='off');assert.equal(y,702)}
  assert.equal(p.phase,'')
  assert.equal(p.ladder.length,0)
}
// New routes stay in logical coordinates even when the launcher page changes.
{
  const steps=new Set()
  for(const route of [0,1,2]){
    const p=new Playground(0)
    p.explore=true;p.acrobatics=true;p.route=route
    p.others=[[20,620,110,710]]
    const boxes=[[65,332,113,380],[212,332,260,380],[136,100,180,148]]
    let x=144,y=620
    for(let i=0;i<900;i++){
      const next=p.tick(40,boxes,270,620,90,x,y,true,false,60)
      if(!next)break
      steps.add(p.phase)
      assert.ok(p.x>=0&&p.y>=0&&p.y<=620&&p.x<=270)
      x=p.x;y=p.y
      if(!p.phase)break
    }
    assert.equal(p.phase,'')
    assert.equal(y,620)
    if(route!==1)assert.ok(x>=95)
  }
  for(const k of ['peek','glide','slide','swing','recover'])assert.ok(steps.has(k),k)
  console.log('PASS  Duo peek, clear landing, glide, slide and original height')
}
console.log('PASS  launcher geometry, folder bounds, 60/100/200% sizing, nine motion phases, dock bounce, pauses, cooldown, page change, toggle off and manual drag')
