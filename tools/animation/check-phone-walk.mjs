import {createCanvas,loadImage} from '@napi-rs/canvas'
import gifenc from 'gifenc'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const root=new URL('../../build/RainlingPhone/entry/src/main/',import.meta.url)
const js=name=>stripTypeScriptTypes(readFileSync(new URL('ets/core/'+name,root),'utf8')).replace(/^import .*$/gm,'').replace(/^export /gm,'')
let granted=true,starts=0,listener,shut=0
const {VoiceCommand,petCommand,Motion,Skeleton}=vm.runInNewContext(['Motion.ts','RigData.ts','Skeleton.ts','VoiceCommand.ets'].map(js).join('\n')+'\n;({VoiceCommand,petCommand,Motion,Skeleton})',{
 setTimeout,clearTimeout,stopVoice(){},AppStorage:{get:()=>true},
 abilityAccessCtrl:{createAtManager:()=>({requestPermissionsFromUser:async()=>({authResults:[granted?0:-1]})})},
 speechRecognizer:{createEngine:async options=>{
  assert.equal(options.online,1)
  return {setListener:l=>listener=l,startListening:p=>{starts++;assert.equal(p.extraParams.recognitionMode,0);listener.onStart()},shutdown(){shut++},cancel(){}}
 }}
})
let results=[]
const mic=new VoiceCommand(),hear=()=>mic.start({},false,()=>{},(text,error)=>results.push(error?'error':petCommand(text)))
await hear()
const partial=(text,last)=>listener.onResult('',{result:text,isFinal:last,isLast:last})
partial('往左走',false)
assert.deepEqual(results,[])
partial('不要往左走',true)
listener.onComplete()
assert.deepEqual(results,[''])
await hear();partial('小龙娘，往左走。',true)
await hear();partial('小鲸鱼娘，往右边走几步。',true)
await hear();partial('给我比个心吧。',true)
await hear();mic.cancel();partial('往左走',true)
granted=false;await hear()
assert.deepEqual(results,['','left','right','heart','error'])
assert.equal(starts,5);assert.equal(shut,5)
console.log('PASS simulated Core Speech callbacks, denial, partial transcript, cancellation, directions and heart')
const canvas=createCanvas(1080,540),g=canvas.getContext('2d')
g.fillStyle='#e6edf5';g.fillRect(0,0,1080,540)
Motion.life=true;Motion.stillSeconds=60
for(const slot of [7,8]){
 const atlas=await loadImage(readFileSync(new URL('resources/base/media/bones_'+slot+'.png',root)))
 const d=atlas.width/5,seen=new Set()
 assert.equal(atlas.height,9*d)
 for(const dir of [-1,1]){
  const m=new Motion(),rig=new Skeleton()
  m.x=.5;m.actor=slot-4;m.react(dir<0?'left':'right')
  for(let i=0;i<125;i++){
   const was=m.x
   m.tick(32,950,115,false,false)
   assert.ok((m.x-was)*dir>0)
   m.closed=i%2?100:0
   const nodes=rig.solve(slot,m,false)
   assert.equal(nodes.length,7)
   assert.equal(nodes.filter(n=>n[0]>=33&&n[0]<45).length,1)
   assert.ok(nodes.every(n=>n[0]>=33||(n[0]>=8&&n[0]<14)))
   seen.add(nodes.at(-1)[0])
   if([0,8,17,29].includes(i)&&dir===1){
    g.save()
    g.translate([0,8,17,29].indexOf(i)*270,(slot-7)*270)
    g.scale(270/418,270/418)
    for(const [n,x,y,a,sx,sy,px,py] of nodes){
     g.save();g.translate(x,y);g.rotate(a);g.scale(sx,sy)
     g.drawImage(atlas,n%5*d,Math.floor(n/5)*d,d,d,-px,-py,418,418)
     g.restore()
    }
    g.restore()
   }
  }
 }
 assert.equal(seen.size,12)
 console.log('PASS',slot,250,'walking frames, both directions and 12 joined upper body keys')
}
writeFileSync(new URL('../../build/phone-walk-21105.png',import.meta.url),canvas.toBuffer('image/png'))

if(process.argv.includes('--gif')){
 const actors=[]
 for(const slot of [7,8]){
  const m=new Motion()
  m.actor=slot-4;m.x=0;m.blinkWait=slot===7?860:1600;m.react('right')
  const img=await loadImage(readFileSync(new URL('resources/base/media/bones_'+slot+'.png',root)))
  actors.push({m,img,rig:new Skeleton(),slot})
 }
 const c=createCanvas(652,230),ctx=c.getContext('2d'),gif=gifenc.GIFEncoder()
 for(let frame=0;frame<100;frame++){
  ctx.fillStyle='#e6edf5';ctx.fillRect(0,0,652,230)
  for(const {m,img,rig,slot} of actors){
   if(frame===50)m.react('left')
   m.tick(50,220,216,false,false)
   ctx.save()
   ctx.translate(10+(slot-7)*275+m.x*220,8)
   ctx.scale(216/418,216/418)
   const d=img.width/5
   for(const [n,x,y,a,sx,sy,px,py] of rig.solve(slot,m,false)){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(sx,sy)
    ctx.drawImage(img,n%5*d,Math.floor(n/5)*d,d,d,-px,-py,418,418)
    ctx.restore()
   }
   ctx.restore()
  }
  const rgba=ctx.getImageData(0,0,c.width,c.height).data,palette=gifenc.quantize(rgba,256)
  gif.writeFrame(gifenc.applyPalette(rgba,palette),c.width,c.height,{palette,delay:50})
 }
 gif.finish()
 writeFileSync(new URL('../../build/Rainling-Phone-21105.gif',import.meta.url),gif.bytes())
}
