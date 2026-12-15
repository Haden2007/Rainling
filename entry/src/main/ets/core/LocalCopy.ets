import { fileIo as fs } from '@kit.CoreFileKit'
import { DuoCopy } from './PetJournal'
import { journalOf, tasteOf, restorePair } from './Choices'

export function snapshotDate(path:string):number{
  try{
    if(!fs.accessSync(path))return 0
    const copy=new DuoCopy()
    return copy.read(fs.readTextSync(path))?copy.made:-1
  }catch(_){return -1}
}
export function handleCopy(path:string,action:number):boolean{
  const temp=path+'.new'
  try{
    if(action===3){fs.unlinkSync(path);return true}
    const copy=new DuoCopy()
    if(action===2){
      if(AppStorage.get<boolean>('busy')||!copy.read(fs.readTextSync(path)))return false
      return restorePair(copy)
    }
    if(action!==1)return false
    const raw=copy.capture(journalOf(0),journalOf(1),tasteOf(0),tasteOf(1))
    if(!copy.read(raw))return false
    const f=fs.openSync(temp,fs.OpenMode.WRITE_ONLY|fs.OpenMode.CREATE|fs.OpenMode.TRUNC)
    try{fs.writeSync(f.fd,raw);fs.fsyncSync(f.fd)}finally{fs.closeSync(f)}
    if(fs.readTextSync(temp)!==raw)return false
    fs.renameSync(temp,path)
    return true
  }catch(_){return false}
  finally{try{if(fs.accessSync(temp))fs.unlinkSync(temp)}catch(_){}}
}
