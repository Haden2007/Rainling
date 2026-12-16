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
{
  const {mobileRoles, mobileMask, nextMobileReader, mobileReader, Gathering, Motion}=vm.runInContext(
      '({mobileRoles,mobileMask,nextMobileReader,mobileReader,Gathering,Motion})',ctx)
  assert.deepEqual(Array.from(mobileRoles),[2,9,3,0,1])
  assert.deepEqual([0,1,2,3,4,5,6,7].filter(mobileReader),[0,1,7])
  assert.deepEqual([0,7,1].map(nextMobileReader),[7,1,0])
  for(let lead=0;lead<10;lead++){
    const group=new Gathering(mobileMask,false)
    group.tick(100,lead,1023,800,400,100,300,400,false,false,45)
    assert.deepEqual(Array.from(group.members,p=>p.id).sort(),[0,1,2,3,9])
    assert.equal(group.lead,mobileRoles.includes(lead)?lead:0)
  }
  for(const lead of [2,9])for(const social of [false,true]){
    const group=new Gathering(mobileMask,false),m=new Motion()
    group.enabled=social;group.bones=true
    for(let i=0;i<220;i++){
      if(i===36)group.drop(lead)
      group.tick(50,lead,1<<(11-lead),500,400,100,200,400,true,false,45)
      if(group.request){
        const ticket=group.ticket
        const body=group.body('DeepSeek','deepseek-flash','')
        assert.doesNotMatch(body,/pose:(hold|hug)/)
        group.answer(ticket,'[pose:hug] 你好。')
      }
      group.drive(m)
      assert.ok(!group.paired(2)&&!group.paired(9)&&!m.partner)
      assert.ok(group.members.every(p=>!p.motion.clasp&&!p.motion.hug))
    }
    assert.equal(group.ticket>0,social)
  }
  assert.equal(ctx.guestAction('锻造'),'special')
  assert.doesNotMatch(source('src/main/assets/app.js'),/pairToggle|PairPreview|双人预览/)
  console.log('PASS mobile roster, old masks, solo gestures, encounters without paired animations')
}
const icons=readFileSync(new URL('shared/faces21.png',import.meta.url))
assert.deepEqual([icons.readUInt32BE(16),icons.readUInt32BE(20)],[640,480])
assert.deepEqual(Array.from({length:10},(_,id)=>ctx.costume(id,0)),[7,8,0,1,2,3,4,5,6,11])
assert.deepEqual([1,2].map(n=>ctx.costume(2,n)),[9,10])
const roles=vm.runInContext('readers',ctx)
assert.equal(roles.length,8)
{
  const han=/[一-龥]/
  assert.equal(ctx.spokenPart('[heart][gap:60] 这会儿在这儿歇会儿，娜儿也在。'),'现在在这里歇一下，娜儿也在。')
  const words='娜儿、女儿、儿子、婴儿、儿童、孤儿、一块儿童手表、这儿子'
  assert.equal(ctx.cleanSpeech(words),words)
  for(const [i,r] of roles.entries()){
    for(const scene of r.scenes){
      const topic=ctx.englishTopic(scene.question)
      assert.doesNotMatch(topic,han)
      assert.doesNotMatch(ctx.enReply(i+2,topic,0),han)
      assert.ok(ctx.readerSystem(i,topic)===ctx.readerSystem(i,scene.question),topic)
    }
  }
  for(let i=0;i<10;i++){
    assert.doesNotMatch(ctx.enGreeting(i),han)
    assert.doesNotMatch(ctx.enTap(i,1),han)
    for(const en of [false,true]){
      for(const vendor of ['DeepSeek','OpenAI','Luna']){
        const rule=ctx.speechRule(en)
        const chat=JSON.parse(ctx.requestBody(vendor,'demo',[],'你好',i===1,true,i-2,'','温柔','',en))
        const pair=JSON.parse(ctx.sceneBody(vendor,'demo',i,(i+1)%10,[],'温柔','','',en))
        for(const payload of [chat,pair]){
          const intro=payload.messages[0].content
          assert.ok(intro.includes(rule)&&intro.includes(ctx.characterProfile(i)))
          if(en)assert.ok(!intro.includes('一句自然中文'))
        }
      }
    }
  }
  assert.equal(ctx.directPlan('Open calculator')[0],'calculator')
  assert.equal(ctx.directPlan('Check battery')[0],'battery')
  for(const s of ['do not open calculator','how to open settings','Open calculator?','constructor','Go home and open notes'])assert.equal(ctx.directPlan(s).length,0)
  assert.equal(ctx.guestAction('Sweet dreams!'),'nap')
  console.log('PASS  bilingual chat, 56 topics, 10 voices, 3 providers, name preservation, English commands')
}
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
actor.wave()
const wave = [actor.guestFrame(false)]
for(let t=0;t<38;t++){
  actor.tick(50,300,108,true,false)
  const frame=actor.guestFrame(false)
  if(frame!==wave.at(-1))wave.push(frame)
}
assert.deepEqual(wave,Array.from({length:17},(_,k)=>24+k%8))
actor.tick(50,300,108,false,false)
assert.ok(actor.guestFrame(false)<8)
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
for(let i=0;i<18;i++){
  limitTest.continuous=i>=5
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
console.log('PASS  continuous encounters beyond four, opt-out restores cap, all 10 characters at 60/100/200 percent')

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
for(const cue of ['[tilt]','[pose:tilt]','【pose：tilt】','[TILT]']){
  assert.equal(ctx.rigAction(cue+' hi'),'tilt')
  assert.equal(ctx.spokenPart(cue+' hi'),'hi')
  const g=vm.runInContext('new Gathering()',ctx)
  Object.assign(g,{bones:true,who:9,other:2,lead:9,turn:0,talking:true,pending:true,ticket:7})
  assert.match(JSON.parse(g.body('DeepSeek','test','')).messages[0].content,/pose:tilt/)
  g.answer(7,cue+' hi')
  assert.equal(g.line,'hi')
  assert.equal(g.replyAction,'tilt')
}
for(const bad of ['[pose:device]','[device:calculator]','hi [nod]','[pose:tilt:1000]']){
  assert.equal(ctx.rigAction(bad),'')
}
for(const on of [true,false]){
  const p=JSON.parse(ctx.requestBody('DeepSeek','demo',[],'hi',false,false,0,'','','',false,on))
  assert.equal(p.messages[0].content.includes('[pose:nod]'),on)
}
console.log('PASS AI gesture allowlist, abbreviated actions, chat and encounter text separation')





// Exercise the WebView's real draw, partner, and bubble paths without using a network or device.
{
  const ui = source('src/main/assets/app.js')
  const section = (from,to) => {
    const start = ui.indexOf(from), end = ui.indexOf(to,start+1)
    assert.ok(start>=0 && end>start, from)
    return ui.slice(start,end)
  }
  const frames=[], calls=[], shown=[], timers=new Map()
  let contexts=0
  const ink={clearRect(){},drawImage(){},save(){},restore(){},scale(){},rotate(){},translate(){}}
  const element={set textContent(line){shown.push(line)}}
  const room=vm.createContext({Phone:{paint:s=>frames.push(JSON.parse(s)),mode:m=>calls.push(m)},
    ink,document:{createElement:()=>({getContext:()=>++contexts===1?ink:({...ink,drawImage:()=>calls.push('paint')})})},
    $:()=>element,setTimeout:f=>{timers.set(1,f);return 1},clearTimeout:id=>timers.delete(id)})
  vm.runInContext(source('shared/logic.js'),room)
  vm.runInContext(source('src/main/assets/portrait.js'),room)
  const run=s=>vm.runInContext(s,room)
  run(`
    let state={mask:mobileMask,role:0,bones:true,walk:false,gap:30,uniform:0,social:false,tastes:[]}
    let stageMode='pet',role=0,mem={},art={},timer,held=false,pressing=false,side=108,trackWidth=850,lastPaint=''
    const motion=new Motion(),nameOf=i=>names[i]
  `+section('const canvas=document','document.body.classList')+
     section('const rig=new Skeleton()', 'function loadArt()')+
     section('function tile(', 'let parkPreview')+
     section('function renderParts(', 'function renderPark(')+
     section('function quiet()', 'function carePanel()')+
     section('function transformPlay(', 'function frame()')+
     section('let pages=[]','function geometry('))
  run("art={parts:{decoded:true,naturalWidth:2090},still:{decoded:false,naturalWidth:2048,naturalHeight:4096}};draw()")
  const previous=calls.length
  assert.ok(previous>0)
  run("motion.react('heart');draw()")
  assert.equal(calls.length,previous,'do not present an undecoded frame')
  run("art.still.decoded=true;draw()")
  assert.equal(calls.length,previous+1)
  for(const mode of ['pet','chat','bubble','calc','pet']){
    run("stageMode='"+mode+"';lastGroup='';updateGroup(32)")
    assert.deepEqual(frames.at(-1).pets.map(p=>p[0]).sort(),[1,2,3,9])
  }
  run("role=2;stageMode='chat';updateGroup(32)")
  assert.deepEqual(frames.at(-1).pets.map(p=>p[0]).sort(),[0,1,3,9])
  assert.ok(JSON.stringify(frames.at(-1)).length<65536)
  run("stageMode='bubble';pages=splitBubbles('今天好安静。要不要散步？我陪你！');nextBubble()")
  for(let i=0;i<3;i++)timers.get(1)()
  assert.deepEqual(shown,['今天好安静。','要不要散步？','我陪你！'])
  assert.equal(calls.at(-1),'pet')
  run("stopBubbles();pages=splitBubbles('Look up. Another star!');nextBubble();stageMode='chat';stopBubbles()")
  assert.equal(timers.size,0)
  assert.doesNotMatch(ui+source('src/main/assets/index.html')+source('shared/logic.js'),/StarArcade|arcadeOpen|小游戏/)
  console.log('PASS  frame handoff, five pets across panels and focus changes, bubble replay and cancellation, no games')
}
{
  const ui=source('src/main/assets/app.js')
  const room=vm.createContext({})
  vm.runInContext(source('shared/logic.js'),room)
  vm.runInContext(ui.match(/^Motion\.minimumSleepMs=\d+$/m)[0],room)
  const { Motion, Gathering, mobileMask }=vm.runInContext('({Motion,Gathering,mobileMask})',room)
  for(const pose of ['nap','rest']){
    const lead=new Motion()
    lead.react(pose)
    for(let i=0;i<119;i++){
      lead.tick(100,500,108,true,false,5)
      assert.equal(lead.walking,false)
      assert.equal(lead.sleeping(),true)
      assert.ok(lead.guestFrame(false)>=48 && lead.guestFrame(false)<56)
    }
    lead.tick(100,500,108,true,false,5)
    assert.equal(lead.sleeping(),false)
    lead.react(pose);lead.tap(true)
    assert.equal(lead.sleeping(),false)
    lead.react(pose);lead.dropped()
    assert.equal(lead.sleeping(),false)
  }
  const group=new Gathering(mobileMask,false)
  const advance=()=>group.tick(100,0,2,500,700,108,30,700,true,false,5)
  advance()
  const friend=group.find(1)
  friend.motion.react('nap')
  for(let i=0;i<119;i++){
    advance()
    assert.ok(friend.motion.sleeping())
    assert.equal(group.talking,false)
  }
  advance()
  assert.equal(friend.motion.sleeping(),false)
  console.log('PASS  12-second sleep for leader and companions, deliberate wake-up by touch and drag')
}

{
  const calls=[],input={value:'',blur(){}},ui=source('src/main/assets/app.js')
  const scope=vm.createContext({state:{busy:true,generation:4},$:()=>input,updateSend(){},
    Phone:{dismissIme(){},quickGesture:(g,action)=>calls.push([g,action])}})
  vm.runInContext(source('shared/logic.js')+'\n'+ui.slice(ui.indexOf('function submitMotion('),ui.indexOf('function tap()')),scope)
  for(const words of ['小鲸鱼娘，往右走。','往左走','请比个心','wave','tilt your head','停下'])scope.receive('petVoice',words)
  assert.deepEqual(calls,['right','left','heart','wave','tilt','stop'].map(a=>[4,a]))
  for(const words of ['不要往左走','帮我关机','明天有雨吗']) {
    input.value='';scope.receive('petVoice',words);assert.equal(input.value,words)
  }
  assert.equal(calls.length,6)
  console.log('PASS  spoken actions during reply, non-actions and device requests stay in draft')
}
{
  const {markSpot,markedBoxes,dialogueGuide,requestBody,chatWindow}=vm.runInContext(
    '({markSpot,markedBoxes,dialogueGuide,requestBody,chatWindow})',ctx)
  const data=markSpot('[]',80,90,400,800)
  assert.equal(markedBoxes(data,400,800).length,1)
  assert.equal(markedBoxes(data,800,400).length,0)
  assert.equal(markSpot(data,85,96,400,800),'[]')
  const log=Array.from({length:130},(_,i)=>({role:i%2?'assistant':'user',content:String(i)}))
  for(const n of [5,15,30,60])for(const id of [0,1,2,3,9]){
    const body=JSON.parse(requestBody('DeepSeek','deepseek-flash',chatWindow(log,n),'继续',id===1,false,id-2,'','','',false,true,dialogueGuide,''))
    assert.equal(body.messages.length,n*2+2)
    assert.ok(body.messages[0].content.includes(dialogueGuide))
    assert.equal(body.messages[1].content,String(130-2*n))
  }
  console.log('PASS  manual mark rotation and removal, complete memory rounds across five roles')
}
