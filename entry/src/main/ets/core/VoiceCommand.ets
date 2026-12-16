import { abilityAccessCtrl, common } from '@kit.AbilityKit'
import { speechRecognizer } from '@kit.CoreSpeechKit'
import { stopVoice } from './ReadAloud'

export function micGranted(context:common.UIAbilityContext):boolean {
  try{
    return abilityAccessCtrl.createAtManager().checkAccessTokenSync(
      context.applicationInfo.accessTokenId,'ohos.permission.MICROPHONE')===0
  }catch(_){return false}
}

// Never initiate the permission UI against a background or floating window.
export async function requestMic(context:common.UIAbilityContext):Promise<boolean>{
  if(micGranted(context))return true
  if(!AppStorage.get<boolean>('front'))return false
  let timer:number=-1
  try{
    const timeout=new Promise<boolean>((resolve)=>{timer=setTimeout(()=>resolve(false),18000)})
    const result=abilityAccessCtrl.createAtManager().requestPermissionsFromUser(context,['ohos.permission.MICROPHONE'])
      .then((auth):boolean=>auth.authResults[0]===0)
    return await Promise.race([timeout,result])
  }catch(_){return false}
  finally{clearTimeout(timer)}
}

// One utterance per tap. Never dispatch partial results or retain microphone data.
export class VoiceCommand {
  private session:string=''
  private engine?:speechRecognizer.SpeechRecognitionEngine
  private timer:number=-1
  private grace:number=-1

  cancel():void {
    const session=this.session
    this.session=''
    clearTimeout(this.timer)
    clearTimeout(this.grace)
    const engine=this.engine
    this.engine=undefined
    if(engine){
      try{engine.cancel(session)}catch(_){}
      try{engine.shutdown()}catch(_){}
    }
  }
  async start(context:common.UIAbilityContext,en:boolean,status:(s:string)=>void,
    done:(words:string,error:string)=>void):Promise<void>{
    this.cancel()
    stopVoice()
    const id='pet'+Date.now()
    this.session=id
    let words=''
    const denied=en?'Allow microphone access in Rainling first.':'请先在 Rainling 应用内允许麦克风权限。'
    const missing=en?'No speech detected. Tap to try again.':'没有听清，请再点一次语音。'
    const unavailable=en?'Offline recognition unavailable. Try keyboard dictation.':'离线识别暂不可用，可用输入法语音输入。'
    const finish=(error:string):void=>{
      if(this.session!==id)return
      this.cancel()
      done(error?'':words,error||(!words?missing:''))
    }
    if(!micGranted(context)){
      status(en?'Allow microphone access':'请允许麦克风权限')
      const allowed=await requestMic(context)
      if(id!==this.session)return
      if(!allowed){finish(denied);return}
    }
    status(en?'Starting…':'启动识别…')
    this.timer=setTimeout(()=>finish(unavailable),6500)
    try{
      const engine=await speechRecognizer.createEngine({language:'zh-CN',online:1,
        extraParams:{'recognizerMode':'short','sysGeneralLexicon':['往左走','往右走','比心','停下','霜星','蓝汐']}})
      if(id!==this.session){engine.shutdown();return}
      this.engine=engine
      engine.setListener({
        onStart:()=>{
          if(id!==this.session)return
          status(en?'Listening in Chinese…':'请说「往左走」或「比心」…')
          clearTimeout(this.timer)
          this.timer=setTimeout(()=>{
            if(id!==this.session)return
            this.grace=setTimeout(()=>finish(missing),2200)
            try{engine.finish(id)}catch(_){finish(missing)}
          },9000)
        },
        onEvent:()=>{},
        onResult:(_sid:string,r:speechRecognizer.SpeechRecognitionResult)=>{
          if(id!==this.session)return
          const text=r.result.trim()
          if(text)status(text)
          if((r.isFinal||r.isLast)&&text)words=text
          if(r.isLast)finish('')
        },
        onComplete:()=>finish(''),
        onError:(_sid:string,code:number)=>finish(code===1002200012?denied:(en?'Voice error ':'语音识别失败 ')+code)
      })
      engine.startListening({sessionId:id,audioInfo:{audioType:'pcm',sampleRate:16000,soundChannel:1,sampleBit:16},
        extraParams:{'recognitionMode':0,'vadBegin':5500,'vadEnd':850}})
    }catch(_){finish(unavailable)}
  }
}
