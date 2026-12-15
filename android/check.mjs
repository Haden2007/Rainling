import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const source=f=>readFileSync(new URL(f,import.meta.url),'utf8')
new vm.Script(source('src/main/assets/app.js'))
{
  const toggle={},requests=[],state={deskReady:false}
  const Phone={command:cmd=>requests.push(cmd),change:(k,v)=>requests.push(k+v)}
  const eventCode=source('src/main/assets/app.js').split("$('play').onchange=")[1].split("$('walk').onchange=")[0]
  const onChange=vm.runInNewContext(eventCode,{$:()=>toggle,Phone,state})
  assert.equal(requests.length,0)
  toggle.checked=true;onChange({target:toggle});assert.equal(toggle.checked,false)
  state.deskReady=true;toggle.checked=true;onChange({target:toggle})
  toggle.checked=false;onChange({target:toggle})
  assert.deepEqual(requests,['desktopAccess','play1','play0'])
  console.log('PASS  desktop prompt only on explicit activation without access')
}
const ctx=vm.createContext({})
vm.runInContext(source('shared/logic.js'),ctx)
const icons=readFileSync(new URL('shared/faces21.png',import.meta.url))
assert.deepEqual([icons.readUInt32BE(16),icons.readUInt32BE(20)],[640,480])
assert.deepEqual(Array.from({length:10},(_,id)=>ctx.costume(id,0)),[7,8,0,1,2,3,4,5,6,11])
assert.deepEqual([1,2].map(n=>ctx.costume(2,n)),[9,10])
const roles=vm.runInContext('readers',ctx)
assert.equal(roles.length,8)
roles.forEach((r,i)=>{
  assert.equal(r.scenes.length,7)
  for(const s of r.scenes){
    assert.equal(ctx.readerReply(i,s.question,0),s.reply)
    assert.equal(ctx.readerReply(i,'然后呢',0,s.question),s.follow)
    const prompt=ctx.readerSystem(i,s.question)
    assert.ok(!prompt.includes(s.reply)&&prompt.includes(vm.runInContext('details',ctx)[i][r.scenes.indexOf(s)]))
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
for (let role=0;role<12;role++) {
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
console.log('PASS  motion, twelve atlases and bilateral blinks, taps, drag, 16 walk frames, speech reactions, 56 topics, commands, calculator')
const group=vm.runInContext('new Gathering()',ctx)
const tick=(ms=50,lead=2,extras=512,blocked=false)=>group.tick(ms,lead,extras,300,650,100,100,650,false,blocked,45)
tick(700)
assert.equal(group.request,true)
const seen=[]
for(let turn=0;turn<4;turn++){
  const id=group.who
  seen.push(id)
  const body=JSON.parse(group.body('DeepSeek','deepseek-v4-flash','少反问'))
  assert.equal(body.tools,undefined)
  assert.ok(body.messages[0].content.includes(roles[id-2].notes))
  assert.ok(body.messages[0].content.includes('原作背景'))
  assert.ok(body.messages[0].content.includes('少反问'))
  if(turn)assert.ok(body.messages.some(m=>m.content==='model-'+(turn-1)&&m.role==='user'))
  group.answer(group.ticket,'model-'+turn)
  assert.equal(group.line,'model-'+turn)
  tick(7000)
}
assert.equal(seen[0],seen[2]);assert.notEqual(seen[0],seen[1])
assert.equal(group.talking,false)
assert.equal(group.events.length,4)
tick(5000);assert.equal(group.talking,false)
group.touch(9,'down');group.touch(9,'drag',5000,-5000)
assert.equal(group.find(9).x,300);assert.equal(group.find(9).y,0)
group.touch(9,'drag',0,0);group.touch(9,'up');tick()
assert.equal(group.request,true)
const token=group.ticket
tick(50,2,512,true);group.answer(token,'stale')
assert.equal(group.line,'')
group.drop(2);tick(100,2,0)
tick(50,2,16);group.drop(2);tick(100,2,16)
assert.ok(group.request)
const cross=JSON.parse(group.body('DeepSeek','demo',''))
assert.match(cross.messages[0].content,/不同世界/)
assert.ok(cross.messages[1].content.includes('model-3'))
group.answer(group.ticket,'')
assert.equal(group.talking,false)
assert.equal(group.line,'')
assert.equal(ctx.preference('简短','展开讲，温柔一点'),'展开讲、温柔')
assert.equal(ctx.preference('简短','清空偏好'),'')
assert.equal(ctx.remember([],'用户','密码不要告诉别人').length,0)
for(const pair of ['23','29','39','45','46','47','48','56','57','58','67','68','78']){
  assert.ok(ctx.encounter(+pair[0],+pair[1],''),pair)
}
console.log('PASS  four live turns, tool isolation, interruption, drag, cooldown, cross-book memory, all 13 same-book pairs')
const limitTest=vm.runInContext('new Gathering()',ctx)
for(let i=0;i<6;i++){
  limitTest.continuous=i===5
  limitTest.tick(125000,2,512,300,650,100,100,650,false,false,45)
  assert.equal(limitTest.request,i!==4)
  limitTest.stop()
}
for(const size of [65,108,216]){
  const party=vm.runInContext('new Gathering()',ctx)
  party.enabled=false
  for(let i=0;i<120;i++)party.tick(100,9,511,360-size,790-size,size,0,790-size,true,false,5)
  assert.equal(party.members.length,10)
  assert.ok(party.members.every(p=>p.x>=0&&p.y>=0&&p.x<=360-size&&p.y<=790-size))
}
console.log('PASS  continuous option, four automatic encounters by default, all 10 characters at 60/100/200 percent')

const localNames=vm.runInContext('names',ctx)
const profileTexts=[]
for(let role=0;role<10;role++){
  const base=ctx.characterProfile(role)
  const partner=role===2?9:role===9?2:(role+1)%10
  assert.ok(base.includes(localNames[role]))
  const prompts=[]
  const meetings=[]
  for(const [provider,model] of [['DeepSeek','model-a'],['DeepSeek','model-b'],['OpenAI','model-c'],['Luna','luna']]){
    const recent=Array.from({length:22},(_,n)=>({role:n%2?'assistant':'user',content:'turn '+n}))
    const chat=JSON.parse(ctx.requestBody(provider,model,recent,'你好',role===1,false,role-2,'','简短、少反问','对话背景'))
    const scene=JSON.parse(ctx.sceneBody(provider,model,role,partner,[],'简短、少反问','','约好一起散步'))
    for(const req of [chat,scene]){
      assert.equal(req.model,model)
      const intro=req.messages[0]
      assert.equal(intro.role,'system')
      assert.ok(intro.content.includes(base)&&intro.content.includes('简短、少反问'))
      profileTexts.push(intro.content)
    }
    prompts.push(chat.messages[0].content)
    meetings.push(scene.messages[0].content)
  }
  assert.equal(new Set(prompts).size,1)
  assert.equal(new Set(meetings).size,1)
  if(role===2||role===9)assert.match(meetings[0],/恋人/)
}
const lunaScript=source('luna-android.mjs')
const conversation=vm.runInNewContext('('+lunaScript.slice(lunaScript.indexOf('function conversation('),lunaScript.indexOf('async function talk('))+')')
const identity=profileTexts.join('\n').slice(0,6500)+'-end'
const transferred=conversation([{role:'system',content:identity},...Array.from({length:16},()=>({role:'user',content:'old'}))])
assert.equal(transferred.length,12)
assert.equal(transferred[0].content,identity)
console.log('PASS  10 app profiles, direct and encounter prompts invariant across 4 model configurations, full Luna system profile')



