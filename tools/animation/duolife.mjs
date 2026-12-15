import {readFileSync,writeFileSync} from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const base='android/build/mascots/generated/mascotAssets/'
const {Motion,Skeleton,rigData,portraitVertices}=vm.runInNewContext(readFileSync(base+'logic.js','utf8')+';({Motion,Skeleton,rigData,portraitVertices})')
Motion.life=true;Motion.minimumSleepMs=12000;Motion.stillSeconds=60
const step=(m,ms,free=false)=>{while(ms>0){const n=Math.min(40,ms);m.tick(n,1200,120,free,false,Motion.stillSeconds);ms-=n}}
for(const [hour,expected] of [[2,'nap'],[6,'stretch'],[12,'sit'],[17,''],[21,'sit'],[23,'nap']]){
  Motion.hour=hour
  const m=new Motion()
  step(m,59999,true);assert.ok(!m.walking&&!m.currentPose())
  step(m,1,true);assert.equal(m.currentPose(),expected)
  if(hour===2||hour===23){
    step(m,44000,true);assert.ok(m.sleeping())
    m.tap(true);assert.ok(!m.sleeping())
  }
}
Motion.hour=17
const awake=new Motion()
Motion.feelings=[2,1]
step(awake,60000,true);assert.ok(awake.walking)
step(awake,5000,true);assert.ok(!awake.walking)
step(awake,60000,true);assert.equal(awake.currentPose(),'sit')
Motion.feelings=[0,0]
const canvas=createCanvas(1080,360), c=canvas.getContext('2d')
c.fillStyle='#e3ebf8';c.fillRect(0,0,1080,360)
for(const slot of [7,8]){
  const img=await loadImage(base+'bones_'+slot+'.png')
  const actor=new Motion(),rig=new Skeleton()
  actor.actor=slot-7;actor.react('sit')
  let last=0
  function draw(n,held){
    const nodes=rig.solve(slot,actor,held)
    assert.ok(nodes.length>0&&nodes.flat().every(Number.isFinite))
    c.save();c.translate(n*180,(slot-7)*180);c.scale(180/418,180/418)
    const d=img.width/5
    const key=nodes.length===7&&nodes[0][0]>=31
    const get=i=>nodes.find(a=>a[0]===i)
    const base=key?nodes[0]:get(0)
    if(base){
      const points=portraitVertices(base,get(1)||get(2),get(23),get(25),get(26),key?nodes.slice(5):[])
      assert.ok(points.every(Number.isFinite))
      // Neither triangle in any skin cell may invert under pull, landing or breathing.
      for(let y=0;y<32;y++)for(let x=0;x<16;x++){
        const j=(y*17+x)*2
        for(const [a,b,k] of [[j,j+2,j+34],[j+2,j+36,j+34]]){
          assert.ok((points[b]-points[a])*(points[k+1]-points[a+1])-
            (points[k]-points[a])*(points[b+1]-points[a+1])>0)
        }
      }
    }
    // Display bind keys for comparison. Device visual tests exercise mesh rendering.
    for(const [i,x,y,r,sx,sy,u,v] of key?[base]:nodes){
      c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy)
      c.drawImage(img,i%5*d,Math.floor(i/5)*d,d,d,-u,-v,418,418)
      c.restore()
    }
    c.restore()
  }
  assert.equal(rig.solve(slot,actor,false)[0][0],31)
  for(const [i,t] of [0,280,900,2980].entries()){
    step(actor,t-last);last=t;draw(i,false)
  }
  actor.pull(0,0)
  for(let i=1;i<=6;i++){step(actor,33);actor.pull(i*.26,0)}
  assert.ok(actor.sway()>.55);assert.equal(rig.solve(slot,actor,true)[0][0],32);draw(4,true)
  actor.dropped();step(actor,600);assert.ok(Math.abs(actor.sway())<.05)
  actor.look(1,1);step(actor,90);draw(5,false)
  assert.ok(actor.looking());step(actor,2000);assert.ok(!actor.looking())
}
if(process.argv[2])writeFileSync(process.argv[2],canvas.toBuffer('image/png'))
console.log('PASS  day cycle, quiet time, mood, wake, seated rig, gaze, momentum and recovery')
