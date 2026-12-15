import { textToSpeech } from '@kit.CoreSpeechKit'

let engine:textToSpeech.TextToSpeechEngine|undefined
let serial:number=0
export function stopVoice():void{
  serial++
  const old=engine
  engine=undefined
  if(old){
    try{old.stop()}catch(_){}
    try{old.shutdown()}catch(_){}
  }
}
export async function sayLocal(words:string,en:boolean,status:(msg:string)=>void):Promise<void>{
  stopVoice()
  const id=serial
  const failure=():void=>{
    if(id!==serial)return
    stopVoice()
    status(en?'Offline voice unavailable. Check the system voice pack.':'离线朗读不可用，请检查系统语音包。')
  }
  setTimeout(()=>{if(id===serial&&!engine)failure()},12000)
  try{
    status(en?'Preparing voice…':'正在准备离线朗读…')
    const tts=await textToSpeech.createEngine({language:en?'en-US':'zh-CN',person:en?8:13,online:1})
    if(id!==serial){tts.shutdown();return}
    engine=tts
    let speaking=false
    setTimeout(()=>{if(id===serial&&!speaking)failure()},10000)
    tts.setListener({
      onStart:()=>{speaking=true;if(id===serial)status(en?'Reading…':'正在朗读…')},
      onStop:()=>{if(id===serial)status('')},
      onComplete:(_request:string,info:textToSpeech.CompleteResponse)=>{if(id===serial&&info.type===1){status('');stopVoice()}},
      onError:()=>failure()
    })
    tts.speak(words.slice(0,500),{requestId:'rainling'+Date.now()})
  }catch(_){failure()}
}
