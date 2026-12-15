import {readFileSync,writeFileSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import vm from 'node:vm'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const {Motion,Skeleton,rigData,rigged,costume,Playground}=vm.runInNewContext(readFileSync('android/shared/logic.js','utf8')+';({Motion,Skeleton,rigData,rigged,costume,Playground})')
const S=166,grid=createCanvas(S*7,S*12),g=grid.getContext('2d')
g.fillStyle='#c8dbdf';g.fillRect(0,0,grid.width,grid.height)
function draw(ctx,img,nodes,x,y,size){
 const d=img.width/5
 ctx.save();ctx.translate(x,y);ctx.scale(size/418,size/418);ctx.beginPath();ctx.rect(0,0,418,418);ctx.clip()
 for(const [i,x,y,r,sx,sy,u,v] of nodes){
  ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(sx,sy)
  ctx.drawImage(img,i%5*d,Math.floor(i/5)*d,d,d,-u,-v,418,418);ctx.restore()
 }
 ctx.restore()
}
assert.ok(!rigged(-1)&&!rigged(12)&&!rigged(NaN))
assert.equal(new Set([...Array.from({length:10},(_,n)=>costume(n,0)),costume(2,1),costume(2,2)]).size,12)
for(let id=0;id<12;id++){
 const art=await loadImage('android/shared/bones_'+id+'.png')
 const r=new Skeleton(),m=new Motion(),a=rigData[id].leg
 for(let j=0;j<7;j++){
  m.react(['tilt','shake','wave','','','',''][j]);m.tick(33,200,108,false,false);m.pause=963;m.phase=j*400
  m.closed=j===1?80:0;m.walking=j>3;m.direction=j===6?-1:1;m.cycle=(.07+.23*j)%1
  const pose=r.solve(id,m,j===3)
  assert.ok(pose.length>=3)
  draw(g,art,pose,S*j,S*id,S)
 }
 for(let j=0;j<240;j++){
  m.direction=1;m.cycle=j/240;m.walking=true
  const b=r.solve(id,m,false)
  m.direction=-1
  const l=r.solve(id,m,false)
  assert.equal(b.length,11)
  b.forEach((v,i)=>{assert.ok(v.every(Number.isFinite));assert.ok(Math.abs(l[i][1]+v[1]-418)<1e-5)})
  for(const start of [0,3]){
   for(let i=0;i<2;i++){
    const [,x,y,t,,sy]=b[start+i],next=b[start+i+1],j=2*i
    const len=Math.hypot(a[j+2]-a[j],a[j+3]-a[j+1])
    assert.ok(Math.hypot(x-Math.sin(t)*sy*len-next[1],y+Math.cos(t)*sy*len-next[2])<.001)
   }
   const p=(m.cycle+(start===0?.5:0))%1
   if(p<.53)assert.ok(Math.abs(b[start+2][1]+p*418*.4-a[9]-.265*418*.4)<.001)
  }
 }
 for(const action of ['wave','tilt','shake','nod']){
  m.react(action);m.say('你好呀。')
  const before=r.solve(id,m,false)
  m.tick(65,200,108,false,false)
  const after=r.solve(id,m,false)
  assert.notDeepEqual(before,after)
  assert.ok(after.some(v=>v[0]===(action==='wave'?30:22)))
 }
}
writeFileSync('docs/rig28.jpg',grid.toBuffer('image/jpeg',92))
console.log('PASS all 12 outfits: IK, bilateral stance, gaze, grip, head, speech, wave')
