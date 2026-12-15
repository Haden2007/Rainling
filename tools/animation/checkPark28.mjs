import {readFileSync,writeFileSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import vm from 'node:vm'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const app=readFileSync('android/src/main/assets/app.js','utf8')
const render=['renderParts','renderPark','transformPlay'].map(fn=>app.match(new RegExp('function '+fn+'\\([\\s\\S]*?\\n}'))[0]).join('\n')
const {Motion,Skeleton,ParkPreview,renderPark,Playground}=vm.runInNewContext(readFileSync('android/shared/logic.js','utf8')+'\n'+render+';({Motion,Skeleton,ParkPreview,renderPark,Playground})')
const grid=createCanvas(1200,4*200),g=grid.getContext('2d')
const phases=['climb','hang','vault','perch','balance','flip','jump','bounce','land','catch','swing','slide']
const all=new Set()
const video=process.argv.includes('--video')
const ff=video&&spawn(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','720x480','-framerate','30','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-movflags','+faststart','docs/Rainling-2.8-park.mp4'],{stdio:['pipe','ignore','inherit']})
const frame=createCanvas(720,480),c=frame.getContext('2d'),scene=createCanvas(720,480),ctx=scene.getContext('2d')
const bg=c.createLinearGradient(0,0,720,480)
bg.addColorStop(0,'#c1dcef');bg.addColorStop(.65,'#e4deff');bg.addColorStop(1,'#ffefd5')
for(const [idx,id] of [7,8,6,0,1,2,3,4,5,9,10,11].entries()){
 const art=await loadImage('android/shared/bones_'+id+'.png')
 Object.defineProperty(art,'naturalWidth',{value:art.width})
 for(let k=0;k<3;k++){
  const test=new ParkPreview(k),m=new Motion(),rig=new Skeleton(),p=test.play
  test.slot=id
  let i=0
  const seen=new Set()
  while(test.tick(1000/30)){
   assert.ok(++i<700)
   m.tick(1000/30,1,94,false,false)
   const b=rig.play(id,m,p)
   if(k===1&&p.ladder.length===4)seen.add("ladder")
   assert.ok(b.length>0&&b.every(a=>a.every(Number.isFinite)),[id,p.phase])
   assert.ok(p.x>=0&&p.x<=360-test.side&&p.y>=0&&p.y<=240-test.side)
   seen.add(p.phase)
   const j=phases.indexOf(p.phase)
   const other=idx===1&&k===1&&['approach','climb','perch','bounce'].indexOf(p.phase)>=0&&!seen.has('image'+p.phase)&&p.progress()>.55
   const snap=j>=0&&!all.has(p.phase)&&p.progress()>(p.phase==='swing'?.407:.51)
   const record=video&&idx===k
   if(record||snap||other){
     renderPark(ctx,test,art,rig,m)
     c.fillStyle=bg;c.fillRect(0,0,720,480);c.drawImage(scene,0,0)
     if(other){
       g.drawImage(frame,['approach','climb','perch','bounce'].indexOf(p.phase)*300,600,300,200)
       seen.add('image'+p.phase)
     }
     if(snap){all.add(p.phase);g.drawImage(frame,(j%4)*300,Math.floor(j/4)*200,300,200)}
     if(record&&!ff.stdin.write(c.getImageData(0,0,720,480).data))await once(ff.stdin,'drain')
   }
  }
  assert.equal(p.y,240-test.side)
  if(k===1)assert.ok(seen.has("ladder"))
  assert.ok(seen.has(['balance','bounce','flip'][k]))
 }
}
for(const s of [65,108,216]){
 const z=new Playground(0),actor=new Motion(),rig=new Skeleton()
 z.acrobatics=true;z.y=855-s;z.x=190
 for(let n=0;n<620;n++){
  if(!z.tick(33,[[101,270,170,341],[273,290,336,350]],440-s,855-s,s,z.x,z.y,true,false,45))break
  if(z.phase)assert.ok(rig.play(8,actor,z).length)
  if(z.ladder.length===4&&z.ladder[3]>s&&z.phase==='climb'){
    assert.ok(Number.isFinite(z.footY))
    z.tick(30,[],440-s,855-s,s,z.x,z.y,true,false,45)
    assert.equal(z.phase,'');assert.equal(z.ladder.length,0);assert.equal(z.y,855-s)
    break
  }
 }
}
writeFileSync('docs/park28.jpg',grid.toBuffer('image/jpeg',93))
assert.equal(all.size,phases.length)
if(ff){ff.stdin.end();assert.equal((await once(ff,'exit'))[0],0)}
console.log('PASS all 12 outfits on 3 routes, bridge, landing, pendulum, grip and interrupted ladder')
