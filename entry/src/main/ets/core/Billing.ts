// The native Android and Harmony ledgers contain hourly counters only.
// The same versioned tariff and display code are used on both clients.
export class ApiBucket {
  hour:number=0
  service:string=''
  model:string=''
  scene:string=''
  calls:number=0
  input:number=0
  cached:number=0
  output:number=0
  failed:number=0
  missing:number=0
  noCacheInfo:number=0
  tier:string=''
}
interface CacheDetails { cached_tokens?:number }
interface ChatUsage {
  prompt_tokens?:number
  completion_tokens?:number
  prompt_cache_hit_tokens?:number
  prompt_cache_miss_tokens?:number
  prompt_tokens_details?:CacheDetails
}
interface MeteredResult { usage?:ChatUsage; service_tier?:string }
function tokenNumber(n:number|undefined):boolean {
  return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=100000000
}
export function apiReceipt(service:string,model:string,scene:string,start:number,status:number,body:string):ApiBucket{
  const b=new ApiBucket()
  b.hour=Math.floor(start/3600000)
  b.service=service
  b.model=/^[a-zA-Z0-9._:/-]{1,120}$/.test(model)&&!/sk-[a-zA-Z0-9_-]{12,}/i.test(model)?model:'其他模型'
  b.scene=scene
  b.calls=1
  if(status!==200){b.failed=1;return b}
  let response:MeteredResult={}
  try{response=JSON.parse(body) as MeteredResult}catch(_){}
  const u=response?.usage
  if(!u||!tokenNumber(u.prompt_tokens)||!tokenNumber(u.completion_tokens)){b.missing=1;return b}
  b.input=u.prompt_tokens as number
  b.output=u.completion_tokens as number
  if(response.service_tier&&!['default','auto','standard'].includes(response.service_tier))b.tier='other'
  const hit=u.prompt_cache_hit_tokens??u.prompt_tokens_details?.cached_tokens
  if(tokenNumber(hit)&&(hit as number)<=b.input)b.cached=hit as number
  else if(tokenNumber(u.prompt_cache_miss_tokens)&&(u.prompt_cache_miss_tokens as number)<=b.input)b.cached=b.input-(u.prompt_cache_miss_tokens as number)
  else if(b.input>0)b.noCacheInfo=1
  return b
}
export function addReceipt(row:ApiBucket,b:ApiBucket):void{
  row.calls+=b.calls;row.input+=b.input;row.cached+=b.cached;row.output+=b.output
  row.failed+=b.failed;row.missing+=b.missing;row.noCacheInfo+=b.noCacheInfo
}
function beijingDate(hour:number):Date {return new Date((hour+8)*3600000)}
function dayKey(d:Date):number{return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate()}
export function peakHour(hour:number):boolean{
  const d=beijingDate(hour), h=d.getUTCHours(), wd=d.getUTCDay(), k=dayKey(d)
  if(wd===0||wd===6||!((h>=9&&h<12)||(h>=14&&h<18)))return false
  const holidays:number[][]=[[20260101,20260103],[20260215,20260223],[20260404,20260406],[20260501,20260505],
    [20260619,20260621],[20260925,20260927],[20261001,20261007],[20270101,20270103],[20270205,20270213],
    [20270403,20270405],[20270501,20270505],[20270609,20270609],[20270915,20270915],[20271001,20271007]]
  return !holidays.some((r:number[])=>k>=r[0]&&k<=r[1])
}
// Standard text prices per million tokens, 2026-12-14. Input, cache hits, output.
function tariff(b:ApiBucket):number[]{
  if(b.tier)return []
  const m=b.model.toLowerCase()
  if(b.service==='DeepSeek'){
    if(['deepseek-flash','deepseek-v4-flash','deepseek-v4-flash-vision-exp','deepseek-v4.1-flash','deepseek-v4.1-flash-1017'].includes(m))
      return peakHour(b.hour)?[2,0.04,8]:[1,0.02,4]
    if(m==='deepseek-v4-pro'||m==='deepseek-v4-pro-0813')return peakHour(b.hour)?[9,0.3,27]:[4.5,0.15,13.5]
  }
  if(b.service==='OpenAI'){
    switch(m.replace(/-\d{4}-\d{2}-\d{2}$/,'')){
      case 'gpt-4.1-mini':return [0.4,0.1,1.6]
      case 'gpt-4.1':return [2,0.5,8]
      case 'gpt-4o-mini':return [0.15,0.075,0.6]
      case 'gpt-4o':return [2.5,1.25,10]
      case 'gpt-5-mini':return [0.25,0.025,2]
      case 'gpt-5.4-mini':return [0.75,0.075,4.5]
    }
  }
  return []
}
export function units(n:number):string{return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function displayMoney(n:number):string{
  if(n>0&&n<1000)return '<0.000001'
  return (n/1e9).toFixed(n>=1e9?4:6).replace(/(\.\d\d)0+$/,'$1').replace(/(\.\d{2,}?[1-9])0+$/,'$1')
}
export class BillTotal {
  label:string=''
  calls:number=0
  input:number=0
  cached:number=0
  output:number=0
  failed:number=0
  unknown:number=0
  noCacheInfo:number=0
  cny:number=0
  usd:number=0
  cnyCalls:number=0
  usdCalls:number=0
  constructor(label:string){this.label=label}
  include(b:ApiBucket,rate:number[]):void{
    this.calls+=b.calls;this.failed+=b.failed
    this.input+=b.input;this.cached+=b.cached;this.output+=b.output
    this.noCacheInfo+=b.noCacheInfo
    this.unknown+=b.missing
    const measured=b.calls-b.failed-b.missing
    if(!rate.length){this.unknown+=measured;return}
    const amount=(b.input-b.cached)*Math.round(1000*rate[0])+b.cached*Math.round(1000*rate[1])+b.output*Math.round(1000*rate[2])
    if(b.service==='DeepSeek'){this.cny+=amount;this.cnyCalls+=measured}
    else{this.usd+=amount;this.usdCalls+=measured}
  }
  money():string{
    const items:string[]=[]
    if(this.cnyCalls)items.push('¥'+displayMoney(this.cny))
    if(this.usdCalls)items.push('$'+displayMoney(this.usd))
    return items.length?items.join('  ·  '):this.calls?'未计价':'暂无调用'
  }
  detail():string{return units(this.calls)+' 次 · '+units(this.input+this.output)+' tokens'+(this.unknown?' · '+this.unknown+' 次未计价':'')+(this.failed?' · '+this.failed+' 次失败':'')}
}
export class BillReport {
  total:BillTotal=new BillTotal('总计')
  models:BillTotal[]=[]
  scenes:BillTotal[]=[]
}
function billLine(list:BillTotal[],label:string):BillTotal{
  const line=list.find((item:BillTotal)=>item.label===label)
  if(line)return line
  const added=new BillTotal(label)
  list.push(added)
  return added
}
export const periods:string[]=['今日','本月','累计']
export const costNote:string='仅统计本机 Rainling 更新后的 DeepSeek 和 OpenAI 请求。按北京时间及标准文本价格估算，人民币和美元分列。缓存计入输入，缺少缓存明细时按未命中估算。未返回用量或价格未知的调用不计入金额。离线、Luna 和本地指令不计入，以服务商账单为准。'
export function billReport(rows:ApiBucket[],period:number,now:number=Date.now()):BillReport{
  const report=new BillReport()
  const today=dayKey(beijingDate(Math.floor(now/3600000)))
  for(const b of rows){
    const day=dayKey(beijingDate(b.hour))
    if(period===0&&day!==today||period===1&&Math.floor(day/100)!==Math.floor(today/100))continue
    const rate=tariff(b)
    report.total.include(b,rate)
    billLine(report.models,b.service+' · '+b.model).include(b,rate)
    billLine(report.scenes,b.scene).include(b,rate)
  }
  return report
}
