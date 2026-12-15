import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const script=name=>stripTypeScriptTypes(readFileSync(new URL('../entry/src/main/ets/core/'+name,import.meta.url),'utf8')).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const billing=script('Billing.ts')
const synced=readFileSync(new URL('../android/shared/logic.js',import.meta.url),'utf8')
assert.ok(synced.includes(billing))
const store=new Map(),flags=new Map()
const preferences={getPreferencesSync:()=>({
  getAllSync:()=>Object.fromEntries(store),putSync:(k,v)=>store.set(k,v),flush:async()=>{}
})}
const load=()=>runInNewContext(billing+'\n'+script('Meter.ets')+'\n;({apiReceipt,billReport,peakHour,openMeter,meterRecord,meterReport})',{preferences,AppStorage:{get:k=>flags.get(k),setOrCreate:(k,v)=>flags.set(k,v)}})
const meter=load()
const {apiReceipt,billReport,peakHour}=meter
const t=date=>Date.parse(date+':00+08:00')
const now=t('2026-12-14T11:30')
for(const [time,peak] of [['2026-12-14T08:59',false],['2026-12-14T09:00',true],['2026-12-14T11:59',true],['2026-12-14T12:00',false],['2026-12-14T14:00',true],['2026-12-14T18:00',false],['2026-12-13T10:00',false],['2027-02-08T10:00',false]])assert.equal(peakHour(t(time)/3600000),peak)
const sample=JSON.stringify({choices:[{message:{content:'SENSITIVE_TEST_ONLY'}}],usage:{prompt_tokens:1000,prompt_cache_hit_tokens:800,prompt_cache_miss_tokens:200,completion_tokens:100,completion_tokens_details:{reasoning_tokens:35}}})
const openai=JSON.stringify({usage:{prompt_tokens:1000,prompt_tokens_details:{cached_tokens:800},completion_tokens:100}})
const args=['DeepSeek','deepseek-flash','手动聊天',now,200,sample]
const a=apiReceipt(...args)
const b=apiReceipt('OpenAI','gpt-4.1-mini-2025-04-14','主动陪伴',now,200,openai)
const c=apiReceipt('DeepSeek','deepseek-flash','角色相遇',t('2026-12-13T11:30'),200,sample)
const d=apiReceipt('OpenAI','unlisted','设备操作',now,200,openai)
const e=apiReceipt('DeepSeek','deepseek-flash','手动聊天',now,429,'error')
const f=apiReceipt('DeepSeek','deepseek-flash','手动聊天',now,200,'{}')
const last=apiReceipt('DeepSeek','deepseek-flash','角色相遇',t('2026-11-30T23:59'),200,sample)
const rows=[a,b,c,d,e,f,last]
const today=billReport(rows,0,now)
assert.equal(today.total.calls,5)
assert.equal(today.total.cny,1232000)
assert.equal(today.total.usd,320000)
assert.equal(today.total.money(),'¥0.001232  ·  $0.00032')
assert.equal(today.total.failed,1)
assert.equal(today.total.unknown,2)
assert.equal(today.total.cached,2400)
assert.equal(today.total.output,300)
assert.equal(today.scenes.length,3)
assert.equal(today.models.length,3)
assert.equal(billReport(rows,1,now).total.cny,1848000)
assert.equal(billReport(rows,2,now).total.cny,2464000)
assert.equal(billReport([d],0,now).total.money(),'未计价')
assert.equal(billReport([],0,now).total.money(),'暂无调用')
meter.openMeter({})
meter.meterRecord(...args);meter.meterRecord(...args)
assert.equal(store.size,1)
assert.ok(!JSON.stringify(Array.from(store)).includes('SENSITIVE_TEST_ONLY'))
const reloaded=load()
reloaded.openMeter({})
assert.equal(reloaded.meterReport(2).total.calls,2)
assert.equal(reloaded.meterReport(2).total.cny,2464000)
assert.ok(!flags.get('meterProblem'))
console.log('PASS  synchronized tariff, peak/off-peak, cache billing, reasoning, currencies, four uses, date boundaries, unknown and failed calls, restart and redaction')
