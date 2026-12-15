import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../../android/shared/logic.js',import.meta.url),'utf8')
const {Motion,Skeleton,Gathering,Duet,rigAction,rigText,PairPreview}=vm.runInNewContext(source+';({Motion,Skeleton,Gathering,Duet,rigAction,rigText,PairPreview})')
function hand(slot,pose){
 const right=pose.partner>0||slot===11
 const bone=new Skeleton().solve(slot,pose,false).find(n=>n[0]===(right?26:25))
 const [,x,y,r,sx,sy,u,v]=bone
 const dx=((slot===11?297:right?284:162)-u)*sx,dy=((slot===11?297:290)-v)*sy
 return [x+dx*Math.cos(r)-dy*Math.sin(r),y+dx*Math.sin(r)+dy*Math.cos(r)]
}
for(const lead of [2,9])for(const side of [64.8,108,216])for(const x of [0,.5,1]){
 const g=new Gathering(),m=new Motion(),width=360-side,y=780-side,mask=1<<(11-lead)
 m.x=x;g.bones=true;g.enabled=false
 const tick=()=>{
   g.tick(33,lead,mask,width,y,side,m.x*width,y,true,false,45)
   g.drive(m);m.tick(33,width,side,false,false,45)
   assert.equal(g.request,false)
   for(const p of g.members)assert.ok(p.x>=0&&p.x<=width&&p.y>=0&&p.y<=y)
 }
 let held=0,hug=0
 for(let i=0;i<310;i++){
   tick()
   if(m.clasp===1){
     const p=g.find(11-lead),a=hand(lead===2?0:11,m),b=hand(lead===2?11:0,p.motion)
     const dx=(m.x*width-p.x)+(a[0]-b[0])*side/418
     const dy=(y-p.y)+(a[1]-b[1])*side/418
     assert.ok(Math.hypot(dx,dy)<.001,[lead,side,x,i,dx,dy].join('/'))
     held++
   }
   if(m.hug===1)hug++
 }
 assert.ok(held>30&&hug>25)
 assert.equal(m.partner,0)
 const mate=g.find(11-lead)
 g.touch(mate.id,'down');g.touch(mate.id,'drag',m.x*width-mate.x,0);g.touch(mate.id,'up')
 tick();assert.ok(m.partner)
 g.touch(mate.id,'down');tick();assert.equal(m.partner,0)
}
for(const cue of ['hold','hug']){
 const g=new Gathering(),m=new Motion()
 g.bones=true
 g.tick(750,2,512,300,650,100,100,650,true,false,45)
 assert.ok(g.request)
 const body=JSON.parse(g.body('DeepSeek','test',''))
 assert.match(body.messages[0].content,/pose:hug/)
 g.answer(g.ticket,'[pose:'+cue+'] 过来。')
 assert.equal(g.line,'过来。')
 assert.equal(g.pair.last,cue)
 const rehearsal=new Duet();rehearsal.choose(cue)
 let embraced=false
 while(rehearsal.tick(33)){if(rehearsal.hug>.9)embraced=true}
 assert.equal(embraced,cue==='hug')
 assert.equal(rigAction('[pose:'+cue+']'), '')
 assert.equal(rigText('[pose:'+cue+'] Hello'),'Hello')
 g.tick(30,2,0,300,650,100,100,650,true,false,45);g.drive(m)
 assert.equal(m.partner,0)
}
const test=new PairPreview()
for(const sign of [-1,1]){
 const actor=new Motion(),rig=new Skeleton()
 actor.say('一起走吧。')
 for(let i=1;i<=100;i++){
   actor.tick(34,300,150,false,false)
   actor.together(sign*212,1,0,Math.sin(i*.2))
   const nodes=rig.solve(0,actor,false),head=nodes.find(n=>n[0]===31)
   assert.ok(head&&head[4]===head[5])
   assert.ok(!nodes.some(n=>[1,2,21,22,30].includes(n[0])))
 }
}
assert.ok(test.tick(30))
assert.equal(test.poses.length,2)
const voice=new Motion()
voice.say('呀，嗯。')
voice.tick(48,0,100,false,false);assert.ok(voice.articulation()>.4)
voice.tick(90,0,100,false,false);assert.equal(voice.articulation(),0)
console.log('PASS linked palms, two roles, three scales, both edges, offline and manual play, drag cancellation, AI pair choices, punctuation')
for(const slot of [0,11]){
  const facial=new Motion(),rig=new Skeleton()
  const pose=()=>{facial.tick(33,200,100,false,false);return rig.solve(slot,facial,false)}
  facial.look(0,0)
  for(let i=0;i<12;i++)pose()
  const left=pose().find(n=>n[0]===21)
  facial.look(1,1)
  for(let i=0;i<12;i++)pose()
  const right=pose().find(n=>n[0]===21)
  assert.ok(right[1]-left[1]>4&&right[2]>left[2])
  facial.react('wave');facial.say('好，走吧。')
  let moving=pose(),palm=moving.find(n=>n[0]===20)[3],lip=moving.find(n=>n[0]===30)[5]
  pose();pose();moving=pose()
  assert.notEqual(palm,moving.find(n=>n[0]===20)[3])
  assert.ok(lip>moving.find(n=>n[0]===30)[5])
  const spring=new Motion()
  const hair=[]
  for(let i=0;i<95;i++){
    spring.tick(30,400,100,true,false)
    const pieces=rig.solve(slot,spring,false)
    if(spring.walking)hair.push(pieces.find(n=>n[0]===24)[3])
  }
  assert.ok(Math.max(...hair)-Math.min(...hair)>.03)
}
console.log('PASS touch gaze limits, independent hair motion and mouth during wave')

