import { preferences } from '@kit.ArkData'
import { preference } from './Friends'
let settings:preferences.Preferences|undefined
export function actorId():number{
  const index=AppStorage.get<number>('reader')??-1
  return index>=0?index+2:AppStorage.get<boolean>('whale')?1:0
}
export function loadChoices(store:preferences.Preferences):void{
  settings=store
  AppStorage.setOrCreate('deskHelper',store.getSync('deskHelper',false) as boolean)
  AppStorage.setOrCreate('play',store.getSync('play',false) as boolean)
  AppStorage.setOrCreate('chatWidth',store.getSync('chatWidth',344) as number)
  AppStorage.setOrCreate('chatHeight',store.getSync('chatHeight',274) as number)
  AppStorage.setOrCreate('mask',(store.getSync('mask',0) as number)&1023&~(1<<actorId()))
  AppStorage.setOrCreate('continuous',store.getSync('continuous',false) as boolean)
  AppStorage.setOrCreate('social',store.getSync('social',true) as boolean)
  AppStorage.setOrCreate('share',store.getSync('share',true) as boolean)
  for(let i=0;i<10;i++)AppStorage.setOrCreate('taste'+i,store.getSync('taste'+i,'') as string)
}
export function saveChoice(key:string,value:number|boolean|string):void{
  AppStorage.setOrCreate(key,value)
  try{settings?.putSync(key,value);settings?.flushSync()}catch(_){}
}
export function replaceLeader(id:number):void{
  const mask=AppStorage.get<number>('mask')||0
  if(settings&&(mask&(1<<id)))saveChoice('mask',(mask&~(1<<id))|(1<<actorId()))
}
export function tasteOf(id:number):string{return AppStorage.get<string>('taste'+id)||''}
export function learn(id:number,text:string):string{
  const old=tasteOf(id)
  const value=preference(old,text)
  if(value!==old)saveChoice('taste'+id,value)
  return value
}
