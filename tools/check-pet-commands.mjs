import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../android/build/pixel/generated/mascotAssets/logic.js',import.meta.url),'utf8')
const {Motion,petCommand,petReceipt,rigAction,Skeleton,costume}=vm.runInNewContext(src+'\n;({Motion,petCommand,petReceipt,rigAction,Skeleton,costume})')
const requests=[['往左走','left'],['请往右走两步','right'],['给我比个心吧！','heart'],['比心','heart'],['来个比心','heart'],['鲸鱼娘，向左走一点','left'],['霜星，往 右 走','right'],['往左','left'],['往右','right'],['walk left','left'],['move right','right'],['heart hands','heart'],['请挥挥手','wave'],['摇摇头','shake'],['别往左走',''],['不要比心',''],['翻译一下比心',''],['往右走是什么方向',''],['明天提醒我往左走',''],['打开计算器',''],['向右走还是向左走',''],['往右走，然后关机','']]
for(const [q,expected] of requests)assert.equal(petCommand(q),expected,q)
assert.equal(rigAction('[pose:heart] Hi'),'heart')
assert.equal(rigAction('[pose:device]'),'')
Motion.life=true;Motion.stillSeconds=600;Motion.minimumSleepMs=12000
for(let id=0;id<5;id++){
 const m=new Motion(),rig=new Skeleton(),slot=costume(id,0)
 m.actor=id
 m.react('nap')
 for(const a of ['left','right']){
  const start=m.x
  m.react(a)
  for(let i=0;i<40;i++){
   m.tick(100,900,130,false,false,600)
   assert.ok(m.walking&&m.directing())
   assert.ok(a==='left'?m.x<start:m.x>start)
   const frame=m.guestFrame(false),parts=rig.solve(slot,m,false)
   assert.ok(a==='left'?frame>=80&&frame<96:frame>=8&&frame<24)
   if(id>=3){
    assert.ok(parts.some(n=>n[0]>=33&&n[0]<=44))
    assert.ok(!parts.some(n=>[3,4,5,6,7,24].includes(n[0])))
   }
  }
 }
 m.react(petCommand('给我比个心'));m.tick(100,900,130,false,false,600)
 assert.equal(m.guestFrame(false)>>3,4)
 assert.equal(m.walking,false)
 m.react('right')
 for(let i=0;i<100;i++)m.tick(100,900,130,true,false,600)
 assert.ok(!m.directing()&&!m.walking)
 m.x=0;m.react('left');m.tick(80,900,130,false,false)
 assert.equal(m.x,0);assert.equal(m.currentPose(),'shake')
 m.x=1;m.react('right');m.tick(80,900,130,false,false)
 assert.equal(m.x,1)
 m.react('left');m.tick(100,900,130,false,false,600,true);assert.equal(m.x,1)
 m.dropped();assert.equal(m.directing(),false)
}
console.log('PASS',requests.length,'commands and exclusions; 5 roles, both directions, blink, heart, sleep, cooldown, boundaries, drag')