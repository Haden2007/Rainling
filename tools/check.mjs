// Run with Node 24+. Executes production logic with an isolated HTTP adapter, no credentials or network.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import vm from 'node:vm'
const src = name => readFileSync(new URL('../entry/src/main/ets/core/' + name, import.meta.url),'utf8')
const js = name => stripTypeScriptTypes(src(name)).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const state = new Map()
let proposed,connected=false,failLaunch=false,launches=[],bridgeCalls=[]
let answer='[rest] 好梦',executed=0
let t = Date.now(), count = 0, status = 200, last
const context = vm.createContext({
  askLuna:async (body,valid,steps)=>{bridgeCalls.push(...steps);return '已发送返回操作'},
  online:()=>connected, batteryInfo:{batterySOC:76}, refreshPanel:async()=>{},
  AppStorage:{ get:key=>state.get(key), setOrCreate:(key,x)=>state.set(key,x) },
  http: { RequestMethod:{POST:'POST'}, HttpDataType:{STRING:1}, createHttp() {
    return { destroy(){}, async request(url, opts) {
      count++
      last = {url,...opts}
      return { responseCode:status, result: JSON.stringify({choices:[{message:{content:answer,tool_calls:proposed}}]}) }
    }}
  }},
  Date:class extends Date {static now(){return t}}
})
vm.runInContext(['Motion.ts','Playground.ts','Readers.ts','Protocol.ts','Arithmetic.ts','Device.ets','Friends.ts','Choices.ets','Chat.ets'].map(js).join('\n'), context)
context.bindDevice({async startAbility(want) {
  launches.push(want)
  if(failLaunch)throw {code:16000001}
  executed++
}})
const call = expression => vm.runInContext(expression, context)
for(const custom of [true,false]) {
  const pet=call('new Motion()')
  const frames=new Set()
  for(let i=0;i<3000;i++){
    pet.tick(50,170,110,true,custom)
    assert.ok(pet.x>=0 && pet.x<=1)
    assert.ok(pet.frame>=0 && pet.frame<(custom?28:12))
    frames.add(pet.frame)
  }
  assert.ok(frames.has(custom?16:6))
  pet.react('rest'); pet.tick(50,170,110,true,custom)
  assert.equal(pet.walking,false)
  pet.react('wave'); pet.tick(50,170,110,true,custom)
  assert.equal(pet.frame,custom?24:2)
  pet.react('walk'); pet.tick(50,170,110,false,custom)
  assert.equal(pet.walking,false)
}
assert.equal(call('sheetRows(1536,2288)'),11)
assert.equal(call('sheetRows(1536,1872)'),9)
assert.equal(call('sheetRows(1000,2288)'),0)
await call("send('晚安')")
assert.equal(state.get('action'),'rest')
assert.equal(count,0)
state.set('front',true)
call("configure(DEEP,defaultModel(DEEP),'demo-key')")
t+=180000
call('checkIdle()')
assert.equal(count,0)
await call("send('你好')")
assert.equal(last.url,'https://api.deepseek.com/chat/completions')
assert.equal(last.header.Authorization,'Bearer demo-key')
assert.equal(last.maxRedirects,0)
assert.equal(state.get('speech'),'好梦')
assert.equal(state.get('action'),'rest')
state.set('whale',true)
call("configure(GPT, defaultModel(GPT),'other-demo')")
for(let i=0;i<8;i++) await call("send('在吗')")
assert.equal(last.url,'https://api.openai.com/v1/chat/completions')
assert.equal(last.header.Authorization,'Bearer other-demo')
const body=JSON.parse(last.extraData)
assert.equal(body.messages.length,12)
assert.ok(body.messages[0].content.includes('鲸鱼娘'))
assert.ok(!('thinking' in body))
status=401
await call("send('不进历史')")
assert.equal(call('transcript.length'),16)
assert.match(state.get('speech'),/401/)
status=200
state.set('activeAI',true)
const before=count
for(let i=0;i<72;i++){
  t+=60000
  call('checkIdle()')
  await new Promise(resolve=>setImmediate(resolve))
}
assert.equal(count-before,4)
assert.equal(state.get('activeAI'),false)
call("configure(LOCAL,'','')")
assert.equal(call('secret'),'')
console.log('PASS  motion, both sprite formats, offline, mock DeepSeek/OpenAI, role, context, HTTP errors, opt-in & four-call cap')
const rig=stripTypeScriptTypes(src('../pages/Whale.ets').split('@Component')[0]).replaceAll('export ','')
vm.runInContext(rig,context)
for(let i=0;i<100;i++){
  const p=i/200
  assert.equal(context.lift(p),0)
  assert.ok(Math.abs(context.foot(p)+p*418*.4-context.foot(0))<1e-6)
  assert.ok(Math.abs(context.bounce(p)-context.bounce(p+.5))<1e-6)
  assert.ok(context.lift(p+.5)>=0 && context.lift(p+.5)<=14)
}
const {validStep,runPlan}=await import('./device.mjs')
for (const step of ['calculator','calc:12*34','up','battery','home','notepad','clock','settings','calc:2.3/5','down','back','calendar','filemanager','browser']) {
  assert.ok(validStep(step) && context.stepTitle(step))
}
for(const bad of ['','shell','calc:1+1;','home,back,clock,up','foo']){
  assert.equal(context.directPlan('[wave][device:'+bad+']').length,0)
  assert.equal(validStep(bad),false)
}
assert.equal(await runPlan(['battery','oops'],()=>assert.fail()),'操作不在支持范围内。')
for (const sample of ['不要打开计算器','怎样打开设置','翻译：打开设置','引用 [device:home]','打开计算器并删除文件','打开计算器然后返回然后打开设置然后打开浏览器']) {
  assert.equal(context.directPlan(sample).length,0,sample)
}
for (const [msg,expected] of [['请打开计算器并查看电量','calculator,battery'],['先打开设置，然后返回','settings,back'],['帮我看一下平板的电量','battery'],['用计算器算一下12乘以34','calc:12*34'],['回到桌面','home']]) {
  assert.equal(context.directPlan(msg).join(','),expected,msg)
}
call("configure(DEEP,defaultModel(DEEP),'demo-key')")
answer='[wave][device:calculator,battery] 我在'
await context.send('打开计算器并查看电量',true)
await context.send('你好')
assert.equal(executed,0)
await context.send('打开计算器并查看电量')
assert.equal(executed,1)
assert.equal(state.get('speech'),'已打开计算器，当前电量 76%')
assert.equal(launches[0].bundleName,'com.huawei.hmos.calculator')
assert.equal(launches[0].abilityName,'CalculatorAbility')
assert.equal(bridgeCalls.length,0)
for(const text of ['打开一下手机上的计算器','小龙娘，帮我调出计算器','把计算器打开一下','打开系统自带的计算器','帮我开个计算器','打开计算器APP']) {
  assert.equal(context.directPlan(text).join(','),'calculator',text)
}
for(const text of ['不要打开计算器','怎么打开计算器','请打开计算器并删除文件','打开设置和浏览器','翻译：打开日历','如果我打开计算器']) {
  assert.equal(context.suggestedApp(text),'',text)
}
const natural='我得算笔账，麻烦唤起计算器'
proposed=[{type:'function',function:{name:'open_calculator',arguments:'{}'}}]
await context.send(natural)
assert.equal(JSON.parse(last.extraData).tools[0].function.name,'open_calculator')
assert.equal(executed,2)
await context.send(natural,true)
assert.ok(!JSON.parse(last.extraData).tools)
await context.send('我得查一下，帮我唤起日历')
proposed[0].function.arguments='{"code":"bad"}'
await context.send(natural)
proposed=undefined
assert.equal(executed,2)
const calls=count
failLaunch=true
await context.send('帮我打开一下计算器')
assert.equal(state.get('calcHost'),'main')
assert.equal(state.get('speech'),'已打开桌宠计算器')
state.set('fromPet',true)
state.set('expanded',true)
await context.send('打开计算器帮我算一下12乘以34')
assert.equal(state.get('calcHost'),'float')
assert.equal(state.get('speech'),'12×34 = 408')
assert.equal(state.get('formula'),'12*34')
state.set('expanded',false)
state.set('fromPet',false)
state.set('calcHost','')
failLaunch=false
await context.send('返回上一页')
assert.match(state.get('speech'),/电脑助手/)
connected=true
await context.send('返回上一页')
assert.deepEqual(bridgeCalls,['back'])
assert.equal(count,calls)
assert.equal(await context.runDevice(['calculator','invalid'],()=>true),'操作不在支持范围内。')
assert.equal(await context.runDevice(['settings'],()=>false),'')
assert.equal(executed,2)
for (const [formula,result] of [['2+3*5','17'],['0.1+0.2','0.3'],['-3*4+1','-11'],['2/0','除数不能为零'],['1+','算式不完整'],['0.000001/10','0.0000001']]) {
  assert.equal(context.calculate(formula),result)
}
assert.equal([...('12*34=')].reduce(context.pressKey,''),'408')
console.log('PASS  native device execution, disconnected fallback, DeepSeek tool selection and isolation, bridge navigation, keypad')
state.set('aiWalk',true)
answer='[heart][gap:103] 要歇一会儿'
await context.send('现在歇会儿')
assert.equal(state.get('aiGap'),103)
assert.equal(state.get('speech'),'要歇一会儿')
assert.equal(context.aiInterval('[nap][gap:999]'),300)
assert.equal(context.aiInterval('[nap]休息一下。[gap:240]'),240)
assert.equal(context.spokenPart('[nap]休息一下。[gap:240]'),'休息一下。')
for(const gap of [5,15,45,300]) {
 const pet=call('new Motion()')
 pet.react('walk')
 for(let i=0;i<100;i++)pet.tick(50,1200,108,true,false,gap)
 assert.equal(pet.walking,false)
 const stopped=pet.x
 for(let i=1;i<gap*20;i++)pet.tick(50,1200,108,true,false,gap)
 assert.equal(pet.x,stopped)
 for(let i=0;i<100;i++)pet.tick(50,1200,108,true,false,gap)
 assert.ok(pet.x>stopped)
}
console.log('PASS  symmetric steps, minimum rest, AI gap, direct commands, idle isolation, device allowlist')
const screen={width:2800,height:1840}
let rect={},onDisplay,onOutside
const win={
  resize:async(w,h)=>Object.assign(rect,{w,h}),
  moveWindowTo:async(x,y)=>Object.assign(rect,{x,y}),
  setWindowFocusable:async()=>{},setUIContent:async()=>{},showWindow:async()=>{},
  setWindowBackgroundColor(){},setWindowShadowRadius(){},on(_,cb){onOutside=cb}
}
const ui=vm.createContext({stopDesk:()=>{},saveChoice:(k,v)=>state.set(k,v),Party:class{close(){}},
  clearTimeout,setTimeout,
  AppStorage:context.AppStorage,
  display:{getDefaultDisplaySync:()=>screen,on(_,cb){onDisplay=cb}},
  window:{WindowType:{TYPE_FLOAT:1},createWindow:async()=>win}
})
vm.runInContext(js('Roam.ets'),ui)
const flush=()=>new Promise(resolve=>setImmediate(resolve))
await ui.roam({},2.5)
assert.equal(rect.y+rect.h,screen.height)
for (const dx of [-800,2000]) for(const dy of [-800,2000]){
  ui.startDrag(rect.x/2.5,rect.y/2.5)
  ui.drag(dx,dy)
  await flush()
  const saved={...rect}
  assert.equal(rect.x,dx<0?0:2530)
  assert.equal(rect.y,dy<0?0:1570)
  await ui.expand(true)
  for(let i=0;i<12;i++)onDisplay()
  assert.equal(state.get('expanded'),true)
  assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.w<=screen.width&&rect.y+rect.h<=screen.height)
  onOutside()
  await flush()
  assert.deepEqual(rect,saved)
}
ui.startDrag(rect.x/2.5,rect.y/2.5)
ui.drag(180,266)
await flush()
ui.step(.3)
await flush()
assert.equal(rect.y,665)
await ui.expand(true)
screen.width=1840
screen.height=2800
onDisplay()
await flush()
assert.equal(state.get('expanded'),true)
onOutside()
await flush()
assert.equal(rect.y,665)
await ui.expand(true)
ui.bottom()
await flush()
assert.equal(rect.y+rect.h,2800)
console.log('PASS  four corners, panel containment and restore, refresh, rotation, retained walk height, bottom reset')
for(const [percent,length] of [[60,163],[200,540],[150,405],[100,270]]) {
  ui.resizePet(percent)
  await flush()
  assert.equal(rect.w,length)
  assert.equal(rect.y+rect.h,2800)
}
ui.startDrag(rect.x/2.5,rect.y/2.5)
ui.drag(500,510)
await flush()
const feet=rect.y+rect.h
const center=rect.x+rect.w/2
ui.resizePet(200)
await flush()
assert.equal(rect.y+rect.h,feet)
assert.equal(rect.x+rect.w/2,center)
await ui.expand(true)
assert.equal(rect.h,540+685)
assert.equal(rect.w,860)
const box={...rect}
ui.startChatResize(-1,100,500)
ui.dragChatResize(141,470)
ui.dragChatResize(150,410)
ui.finishChatResize()
await flush()
assert.equal(rect.x+rect.w,box.x+box.w)
assert.equal(rect.y+rect.h,feet)
assert.equal(rect.w,735)
assert.equal(rect.h,540+910)
assert.equal(state.get('chatWidth'),294)
assert.equal(state.get('chatHeight'),364)
onOutside()
await flush()
assert.equal(rect.y+rect.h,feet)
await ui.expand(true)
assert.equal(rect.w,735)
assert.equal(rect.h,540+910)
ui.startChatResize(1,0,0)
ui.dragChatResize(5000,-5000)
ui.finishChatResize()
await flush()
assert.equal(rect.x,0)
assert.equal(rect.w,screen.width)
assert.equal(rect.y,90)
assert.equal(rect.y+rect.h,screen.height)
ui.startChatResize(1,200,50)
ui.dragChatResize(-5000,5000)
ui.finishChatResize()
onOutside()
await flush()
assert.equal(state.get('expanded'),false)
assert.equal(rect.y+rect.h,feet)
assert.equal(state.get('chatWidth'),268)
assert.equal(state.get('chatHeight'),190)
await ui.expand(true,true)
assert.equal(rect.h,540+225)
await ui.expand(true)
assert.equal(rect.w,670)
assert.equal(rect.h,540+475)
console.log('PASS  chat resize on both corners, latest drag, reopen, min/max, outside during drag and independent bubbles')
state.set('calcHost','float')
await ui.refreshPanel()
assert.equal(rect.h,540+750)
onOutside()
await flush()
assert.equal(rect.y+rect.h,feet)
assert.equal(state.get('calcHost'),'')
console.log('PASS  resize from 60% to 200%, center and baseline, rescaled chat bounds')
const cast=call('readers')
assert.equal(cast.length,8)
assert.equal(new Set(cast.map(r=>r.name)).size,8)
for (let i=0;i<cast.length;i++) {
  state.set('reader',i)
  context.enterVoice(i)
  const r=cast[i]
  assert.equal(state.get('speech'),r.greeting)
  assert.equal(call('transcript.length'),0)
  assert.equal(r.scenes.length,7)
  assert.equal(new Set(r.scenes.map(s=>s.question)).size,7)
  for(const s of r.scenes){
    const history=[{role:'user',content:s.question},{role:'assistant',content:s.reply}]
    assert.equal(context.readerReply(i,s.question,0),s.reply,s.question)
    assert.equal(context.readerReply(i,'然后呢？',0,s.question),s.follow,s.question)
    const info=call('details')[i][r.scenes.indexOf(s)]
    assert.ok(info&&context.readerSystem(i,s.question).includes(info),s.question)
    assert.ok(!context.readerSystem(i,s.question).includes(s.reply))
    const continued=JSON.parse(context.requestBody('DeepSeek','deepseek-flash',history,'为什么？',false,false,i))
    assert.ok(continued.messages[0].content.includes(info))
    assert.equal(context.directPlan(s.question).length,0)
    assert.equal(context.suggestedApp(s.question),'')
  }
  assert.equal(context.readerReply(i,'晚安',0),r.rest)
  assert.equal(context.readerReply(i,'我睡不着',0),r.comfort)
  assert.ok(context.readerIdle(i,2).includes(call('details')[i][2]))
  const topic=r.scenes[0].question
  assert.ok(context.readerReply(i,'你是谁',0).includes(r.name))
  const system=JSON.parse(context.requestBody('DeepSeek','deepseek-flash',[],topic,true,true,i)).messages[0].content
  assert.ok(system.includes(r.name)&&!system.includes("时间限定")&&system.includes(r.notes))
  assert.doesNotMatch(system,/蓝汐|霜星|\[gap:|\[walk\]/)
  answer=r.scenes[0].reply
  await context.send(topic)
  assert.equal(state.get('speech'),r.scenes[0].reply)
  assert.equal(JSON.parse(last.extraData).messages.length,2)
}
for(let i=0;i<cast.length;i++){
  state.set('reader',i)
  context.enterVoice(i)
  assert.equal(call('transcript.length'),2)
  assert.equal(state.get('speech'),cast[i].scenes[0].reply)
}
context.configure('离线','','')
state.set('reader',0)
context.enterVoice(0)
assert.equal(call('transcript.length'),0)
await context.send('千锻要敲一千下吗？')
assert.match(state.get('speech'),/质变/)
await context.send('然后呢')
assert.match(state.get('speech'),/沉银/)
for(const [i,text,pattern] of [[0,'娜儿是谁',/妹妹/],[1,'娜儿是谁',/都曾是我/],[1,'娜儿打赌谁赢了',/认了输/],[1,'打赌时娜儿赢了吗',/认了输/],[1,'万兽台为什么降价',/联邦/],[2,'你就是愚者吗',/谁/],[3,'苏茜会说话吗',/用得着开口/],[4,'你怎么看克莱恩',/主角/],[5,'小乌鸦是谁',/阿蒙/],[6,'眼镜戴在哪边',/右眼/],[6,'哪个是你的分身',/阿蒙/]]) {
  assert.match(context.readerReply(i,text,0),pattern,text)
}
for(const [i,question] of ['你亲生爸爸是谁','蓝轩宇在哪','你是格尔曼吗','世界先生是谁','星星先生你好','你现在是三合一吗','你成神之后呢','你是古月娜吗'].entries()){
  assert.doesNotMatch(context.readerSystem(i,question),/未经历|时间限定|尚未晋升/)
  assert.ok(context.readerSystem(i,question).includes(cast[i].name))
}
console.log('PASS  56 topic pairs, context-specific prompts, eight full-story checks, private identities, idle voices')
await context.send('今天有点累')
assert.equal(state.get('speech'),cast[0].comfort)
console.log('PASS  eight character voices, scene boundaries, profile-aware offline answers, per-role history, service reset')

const localNames=vm.runInContext('names',context)
const profileTexts=[]
for(let role=0;role<10;role++){
  const base=context.characterProfile(role)
  const partner=role===2?9:role===9?2:(role+1)%10
  assert.ok(base.includes(localNames[role]))
  const prompts=[]
  const meetings=[]
  for(const [provider,model] of [['DeepSeek','model-a'],['DeepSeek','model-b'],['OpenAI','model-c'],['Luna','luna']]){
    const recent=Array.from({length:22},(_,n)=>({role:n%2?'assistant':'user',content:'turn '+n}))
    const chat=JSON.parse(context.requestBody(provider,model,recent,'你好',role===1,false,role-2,'','简短、少反问','对话背景'))
    const scene=JSON.parse(context.sceneBody(provider,model,role,partner,[],'简短、少反问','','约好一起散步'))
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
const lunaScript=readFileSync(new URL('luna.mjs',import.meta.url),'utf8')
const conversation=vm.runInNewContext('('+lunaScript.slice(lunaScript.indexOf('function conversation('),lunaScript.indexOf('async function talk('))+')')
const identity=profileTexts.join('\n').slice(0,6500)+'-end'
const transferred=conversation([{role:'system',content:identity},...Array.from({length:16},()=>({role:'user',content:'old'}))])
assert.equal(transferred.length,12)
assert.equal(transferred[0].content,identity)
console.log('PASS  10 app profiles, direct and encounter prompts invariant across 4 model configurations, full Luna system profile')

const store=new Map()
const settings={getSync:(k,d)=>store.get(k)??d, putSync:(k,v)=>store.set(k,v), flushSync(){}}
context.loadChoices(settings)
for(let role=0;role<10;role++){
  state.set('reader',role<2?-1:role-2);state.set('whale',role===1)
  context.enterVoice(role-2)
  context.learn(role,role%2?'简短':'少反问')
  const taste=context.tasteOf(role)
  let firstPrompt
  for(const [service,model,key] of [['DeepSeek','alpha','test-only-A'],['DeepSeek','alpha','test-only-B'],['DeepSeek','beta','test-only-B'],['OpenAI','gamma','test-only-C']]){
    context.configure(service,model,key)
    assert.equal(call('transcript.length'),0)
    assert.equal(context.actorId(),role)
    assert.equal(context.tasteOf(role),taste)
    await context.send('今天过得怎么样')
    const payload=JSON.parse(last.extraData)
    assert.equal(last.header.Authorization,'Bearer '+key)
    assert.equal(payload.model,model)
    assert.ok(payload.messages[0].content.includes(context.characterProfile(role)))
    assert.ok(payload.messages[0].content.includes(taste))
    assert.equal(payload.messages.length,2)
    firstPrompt??=payload.messages[0].content
    assert.equal(payload.messages[0].content,firstPrompt)
    assert.ok(!last.extraData.includes(key))
  }
}
for(let role=0;role<10;role++)state.delete('taste'+role)
context.loadChoices(settings)
for(let role=0;role<10;role++)assert.equal(context.tasteOf(role),role%2?'简短':'少反问')
console.log('PASS  40 mocked sends, key rotation, model replacement, provider change, local preferences after reload, isolated transcripts')




