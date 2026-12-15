import { quietReason } from './PetJournal'
import { preferences } from '@kit.ArkData'
import { common } from '@kit.AbilityKit'
import { ApiBucket, apiReceipt, addReceipt, billReport, BillReport } from './Billing'

let ledger:preferences.Preferences|undefined
let buckets:Map<string,ApiBucket>=new Map()
function bucketKey(b:ApiBucket):string {
  return [b.hour.toString(),b.service,b.model,b.scene,b.tier].join('|')
}
export function openMeter(ctx:common.UIAbilityContext):void{
  try{
    ledger=preferences.getPreferencesSync(ctx,{name:'rainlingUsageV1'})
    knownRevision=-1
    const data=ledger.getAllSync() as Record<string,string>
    for(const k of Object.keys(data)){
      try{
        const row=JSON.parse(data[k] as string) as ApiBucket
        if(bucketKey(row)===k)buckets.set(k,row)
      }catch(_){}
    }
  }catch(_){AppStorage.setOrCreate('meterProblem',true)}
}
export function meterReport(period:number):BillReport{
  return billReport(Array.from(buckets.values()),period)
}
export function meterRecord(service:string,model:string,scene:string,start:number,status:number,body:string):void{
  try{
    const row=apiReceipt(service,model,scene,start,status,body)
    const key=bucketKey(row)
    const old=buckets.get(key)
    if(old)addReceipt(old,row)
    else buckets.set(key,row)
    ledger?.putSync(key,JSON.stringify(old||row))
    ledger?.flush().catch(()=>{AppStorage.setOrCreate('meterProblem',true)})
    AppStorage.setOrCreate('meterRevision',(AppStorage.get<number>('meterRevision')||0)+1)
  }catch(_){AppStorage.setOrCreate('meterProblem',true)}
}
let knownRevision:number=-1
let knownDay:number=-1
let dayCalls:number=0
export function todayCalls():number{
  const day=Math.floor((Date.now()+28800000)/86400000)
  const rev=AppStorage.get<number>('meterRevision')||0
  if(day!==knownDay||rev!==knownRevision){
    knownRevision=rev
    knownDay=day
    dayCalls=meterReport(0).total.calls
  }
  return dayCalls
}
export function quiet():boolean{
  const budget=AppStorage.get<number>('callLimit')||0
  return quietReason(AppStorage.get<number>('quietUntil')||0,budget,budget?todayCalls():0)>0
}
