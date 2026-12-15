import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const source=f=>readFileSync(new URL(f,import.meta.url),'utf8')
new vm.Script(source('src/main/assets/app.js'))
const ctx=vm.createContext({})
vm.runInContext(source('shared/logic.js'),ctx)
const roles=vm.runInContext('readers',ctx)
assert.equal(roles.length,7)
roles.forEach((r,i)=>{
  assert.equal(r.scenes.length,7)
  for(const s of r.scenes){
    assert.equal(ctx.readerReply(i,s.question,0),s.reply)
    assert.equal(ctx.readerReply(i,'然后呢',0,s.question),s.follow)
    assert.ok(ctx.readerSystem(i,s.question).includes(s.reply))
    assert.equal(ctx.directPlan(s.question).length,0)
  }
})
assert.equal(ctx.directPlan('请帮我打开计算器并查看电量').join(','),'calculator,battery')
assert.equal(ctx.directPlan('不要打开计算器').length,0)
assert.equal(ctx.suggestedApp('帮我唤起计算器'),'calculator')
assert.equal(ctx.calculate('12*34'),'408')
assert.equal(ctx.calculate('1/0'),'除数不能为零')
assert.equal(ctx.sheetRows(1536,2288),11)
assert.equal(ctx.sheetRows(1536,1872),9)
for(const custom of [true,false]){
  const m=vm.runInContext('new Motion()',ctx)
  for(let n=0;n<2400;n++){
    m.tick(50,240,108,true,custom,6)
    assert.ok(m.x>=0&&m.x<=1&&m.frame>=0&&m.frame<(custom?28:12))
    if(n%300===0)m.tap()
  }
}
for (let role=0;role<11;role++) {
  const sheet=readFileSync(new URL('shared/guest_'+role+'.webp',import.meta.url))
  assert.equal(sheet.toString('ascii',8,16),'WEBPVP8X')
  assert.equal(sheet.readUIntLE(24,3)+1,2048)
  assert.equal(sheet.readUIntLE(27,3)+1,4096)
}
const actor=vm.runInContext('new Motion()',ctx)
for(const row of [9,4,3,5,6,7,9]){
  actor.tap(true)
  for(let t=0;t<38;t++){
    actor.tick(50,300,108,true,false)
    assert.equal(Math.floor(actor.guestFrame(false)/8),row)
    assert.equal(Math.floor(actor.guestFrame(true)/8),8)
    assert.equal(actor.walking,false)
  }
}
actor.dropped()
const steps=new Set()
for(let i=0;i<48;i++){
  actor.tick(50,300,108,true,false)
  if(actor.walking)steps.add(actor.guestFrame(false)>=96?actor.guestFrame(false)-88:actor.guestFrame(false))
}
assert.deepEqual([...steps].sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i+8))
const at=actor.x
actor.tick(50,300,108,false,false)
assert.equal(actor.x,at)
assert.ok(actor.guestFrame(false)<8)
actor.x=1
actor.dropped()
for(let i=0;i<13;i++)actor.tick(50,300,108,true,false)
assert.ok(actor.x<1&&actor.mirror)
actor.closed=0
for(let step=0;step<16;step++){
  actor.cycle=step/16
  for(const left of [true,false]){
    actor.mirror=left
    actor.closed=0
    assert.equal(actor.guestFrame(false),(left?80:8)+step)
    actor.closed=145
    assert.equal(actor.guestFrame(false),(left?112:96)+step)
  }
}
const idleActor=vm.runInContext('new Motion()',ctx)
let closedFrames=0
for(let i=0;i<180;i++){
  idleActor.tick(50,300,108,false,false)
  if(idleActor.guestFrame(false)===7)closedFrames++
}
assert.ok(closedFrames>=6 && closedFrames<=12)
assert.equal(ctx.guestAction('右眼。'),'special')
for (const [words,action] of Object.entries({'晚安':'nap','陪你':'heart','占卜':'special','成功':'cheer','放松':'stretch','你好':'wave'})){
  assert.equal(ctx.guestAction(words),action)
}
console.log('PASS  motion, eleven atlases and bilateral blinks, taps, drag, 16 walk frames, speech reactions, 49 topics, commands, calculator')
