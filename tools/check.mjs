// Run with Node 24+. Executes production logic with an isolated HTTP adapter, no credentials or network.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import vm from 'node:vm'
const src = name => readFileSync(new URL('../entry/src/main/ets/core/' + name, import.meta.url),'utf8')
const js = name => stripTypeScriptTypes(src(name)).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const state = new Map()
let t = Date.now(), count = 0, status = 200, last
const context = vm.createContext({
  AppStorage:{ get:key=>state.get(key), setOrCreate:(key,x)=>state.set(key,x) },
  http: { RequestMethod:{POST:'POST'}, HttpDataType:{STRING:1}, createHttp() {
    return { destroy(){}, async request(url, opts) {
      count++
      last = {url,...opts}
      return { responseCode:status, result: JSON.stringify({choices:[{message:{content:'[rest] 好梦'}}]}) }
    }}
  }},
  Date:class extends Date {static now(){return t}}
})
vm.runInContext(['Motion.ts','Protocol.ts','Chat.ets'].map(js).join('\n'), context)
const call = expression => vm.runInContext(expression, context)
for(const custom of [true,false]) {
  const pet=call('new Motion()')
  const frames=new Set()
  for(let i=0;i<3000;i++){
    pet.tick(50,170,110,true,custom)
    assert.ok(pet.x>=0 && pet.x<=1)
    assert.ok(pet.frame>=0 && pet.frame<(custom?28:9))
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
