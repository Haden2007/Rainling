import { PetJournal, DuoCopy } from './PetJournal'
import { roundLimit } from './ChatWindow'
import { preferences } from '@kit.ArkData'
import { preference } from './Friends'
import { mobileMask } from './MobileCast'
let settings:preferences.Preferences|undefined
export function actorId():number{
  const index=AppStorage.get<number>('reader')??-1
  return index>=0?index+2:AppStorage.get<boolean>('whale')?1:0
}
export function loadChoices(store:preferences.Preferences):void{
  settings=store
  AppStorage.setOrCreate('saver',store.getSync('saver',false) as boolean)
  AppStorage.setOrCreate('quietUntil',store.getSync('quietUntil',0) as number)
  AppStorage.setOrCreate('callLimit',store.getSync('callLimit',0) as number)
  for(let i=0;i<10;i++)AppStorage.setOrCreate('journal'+i,store.getSync('journal'+i,'') as string)
  AppStorage.setOrCreate('chatRounds',roundLimit(store.getSync('chatRounds',30) as number))
  AppStorage.setOrCreate('showOnOpen',store.getSync('showOnOpen',true) as boolean)
  AppStorage.setOrCreate('bones',store.getSync('bones',true) as boolean)
  AppStorage.setOrCreate('english',store.getSync('english',false) as boolean)
  AppStorage.setOrCreate('landmarks',store.getSync('landmarks','[]') as string)
  AppStorage.setOrCreate('deskHelper',store.getSync('deskHelper',false) as boolean)
  AppStorage.setOrCreate('play',store.getSync('play',false) as boolean)
  AppStorage.setOrCreate('chatWidth',store.getSync('chatWidth',344) as number)
  AppStorage.setOrCreate('chatHeight',store.getSync('chatHeight',274) as number)
  const saved=store.getSync('mask',0) as number
  const empty=store.getSync('emptyTeam',false) as boolean
  AppStorage.setOrCreate('emptyTeam',empty)
  const available=empty?0:saved&mobileMask&~(1<<actorId())
  saveChoice('mask',available)
  AppStorage.setOrCreate('activeAI',store.getSync('activeAI',true) as boolean)
  AppStorage.setOrCreate('continuous',store.getSync('continuous',true) as boolean)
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
export function journalOf(id:number):PetJournal {
  return new PetJournal(AppStorage.get<string>('journal'+id)||'')
}
export function saveJournal(id:number,book:PetJournal):void{
  saveChoice('journal'+id,JSON.stringify(book))
  AppStorage.setOrCreate('journalRevision',(AppStorage.get<number>('journalRevision')||0)+1)
}
export function tasteOf(id:number):string{return AppStorage.get<string>('taste'+id)||''}
export function learn(id:number,text:string):string{
  const old=tasteOf(id)
  const value=preference(old,text)
  if(value!==old)saveChoice('taste'+id,value)
  return value
}
export function restorePair(copy:DuoCopy):boolean{
  const store=settings
  if(!store)return false
  const keys=['journal0','journal1','taste0','taste1']
  const values=copy.books.concat(copy.styles)
  const prior=keys.map((k:string)=>AppStorage.get<string>(k)||'')
  try{
    for(let i=0;i<4;i++)store.putSync(keys[i],values[i])
    store.flushSync()
  }catch(_){
    try{
      for(let i=0;i<4;i++)store.putSync(keys[i],prior[i])
      store.flushSync()
    }catch(_){}
    return false
  }
  for(let i=0;i<4;i++)AppStorage.setOrCreate(keys[i],values[i])
  AppStorage.setOrCreate('journalRevision',(AppStorage.get<number>('journalRevision')||0)+1)
  return true
}
