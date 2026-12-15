// No network or secrets required. Run after building Android Duo.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const base='android/build/mascots/generated/mascotAssets/'
const logic=read(base+'logic.js')
const ts=f=>stripTypeScriptTypes(read('entry/src/main/ets/core/'+f).replace(/^import .*$/gm,'').replace(/^export /gm,''))
const log=[],calls=[],ledger=[],storage=new Map()
const http={RequestMethod:{POST:'POST'},HttpDataType:{STRING:'STRING'},createHttp:()=>({
  destroy(){},
  async request(url,options){
    const body=JSON.parse(options.extraData)
    const relay=url.includes('water555')
    assert.equal(options.header.Authorization,'Bearer '+(relay?'second':'first'))
    calls.push({url,body})
    return {responseCode:200,result:JSON.stringify(relay?{output_text:'看见蓝色海星啦'}:{choices:[{message:{content:'有一朵云'}}]})}
  }
})}
const ctx=vm.createContext({http,console,log,calls,ledger,
  AppStorage:{get:k=>storage.get(k),setOrCreate:(k,v)=>storage.set(k,v)},
  meterRecord:(vendor,model,scene)=>ledger.push([vendor,model,scene]),setTimeout,clearTimeout})
vm.runInContext(logic+'\n;'+ts('ChatWindow.ts')+'\n;'+ts('Water.ts')+`
const actorId=()=>AppStorage.get('whale')?1:0,activeReader=()=>-1,learn=()=>'',tasteOf=()=>''
const journalOf=()=>new PetJournal(),saveJournal=()=>{},quiet=()=>false
`+ts('Chat.ets'),ctx)
const run=s=>vm.runInContext(s,ctx)
assert.equal(run('routes.enabled'),false)
run("configure(DEEP,'deepseek-flash','first');configure(WATER,'gpt-6-luna','second',1)")
assert.equal(run('routes.pick(1).provider'),'DeepSeek')
run('changeRouting(true)')
assert.equal(run('routes.pick(1).provider'),'Water555')
assert.equal(run('routes.pick(0).provider'),'DeepSeek')
for(const id of [0,1]){
  storage.set('whale',!!id)
  run('enterVoice('+(id-2)+')')
  await run("send('看看天空')")
  await run("send('分享一句心情',true)")
  await run("send('总结：今天的天空是蓝色')")
  assert.equal(storage.get('provider'),id?'Water555':'DeepSeek')
}
assert.deepEqual(calls.map(x=>x.body.model),['deepseek-flash','deepseek-flash','deepseek-flash','gpt-6-luna','gpt-6-luna','gpt-6-luna'])
const meeting=run('new Gathering(3,false)')
meeting.enabled=true;meeting.share=true
const wait=()=>{for(let n=0;n<160&&!meeting.request;n++)meeting.tick(60,0,3,300,610,90,120,610,false,false,60);assert.ok(meeting.request)}
for(let i=0;i<2;i++){
  wait()
  const id=meeting.who
  await ctx.mingle(meeting)
  assert.equal(calls.at(-1).body.model,id?'gpt-6-luna':'deepseek-flash')
  assert.equal(ledger.at(-1)[0],id?'Water555':'DeepSeek')
  assert.equal(ledger.at(-1)[2],'角色相遇')
  if(i)assert.match(JSON.stringify(calls.at(-1).body),id?/有一朵云/:/看见蓝色海星啦/)
}
assert.notEqual(calls.at(-1).body.model,calls.at(-2).body.model)
run("configure(DEEP,'another-model','first',1)")
assert.equal(run("routes.pick(0).model"),'deepseek-flash')
assert.equal(run("routes.pick(1).model"),'another-model')
run("forgetRoute(DEEP)")
assert.equal(run("routes.canMeet()"),false)
assert.equal(run("routes.pick(1).provider"),'离线')
const app=read(base+'app.js')
const js=vm.createContext({log,Phone:{meet:(body,ticket,id,gen)=>log.push([JSON.parse(body).model,id,gen])}})
vm.runInContext(logic+`
const crew=new Gathering(3,false),bookFor=()=>new PetJournal()
const state={generation:83,tastes:['',''],perPet:true,provider:DEEP,model:'base',routes:[{provider:DEEP,model:'flash'},{provider:'Water555',model:'luna'}]}
`+app.slice(app.indexOf('function canMeet()'),app.indexOf('function updateGroup('))+`
crew.who=0;crew.other=1;requestMeeting()
crew.who=1;crew.other=0;requestMeeting()
state.perPet=false;requestMeeting()
`,js)
assert.deepEqual(log,[['flash',0,83],['luna',1,83],['base',1,83]])
console.log('PASS shared default, custom models, manual and proactive chat, excerpts, both encounter speakers, ledger and removed credentials')
