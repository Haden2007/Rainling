import { ModelRoutes, ModelChoice } from './Protocol'
import { quiet } from './Meter'
import { WATER, WATER_URL, waterAnswer, waterBody } from './Water'
import { chatWindow, sharedWindow, dialogueGuide, transcriptLimit } from './ChatWindow'
import { rigAction } from './Skeleton'
import { enGreeting, enTap, enReply, tr } from './Language'
import { Gathering, names, remember, background } from './Friends'
import { noteCommand } from './PetJournal'
import { actorId, learn, tasteOf, journalOf, saveJournal } from './Choices'
import { Motion, guestAction, petCommand, petReceipt } from './Motion'
import { activeReader, readers, readerReply, readerIdle } from './Readers'
import { runDevice, scheduleTask } from './Device'
import { meterRecord } from './Meter'
import { askLuna } from './Luna'
import { http } from '@kit.NetworkKit'
import { deskTask, documentTask, excerptBody, localTimer, timerReply, DEEP, suggestedApp, requestedApp, endpoint, Message, requestBody, readAnswer, explain, LOCAL, localReply, actionOf, spokenPart, LUNA, directPlan, aiInterval } from './Protocol'

export const GREETING = '我叫霜星。要一起去云上散步吗？'
function inEnglish():boolean { return AppStorage.get<boolean>('english')===true }
export function welcome(): string {
  if(inEnglish())return enGreeting(actorId())
  const reader = activeReader()
  if (reader >= 0) return readers[reader].greeting
  return AppStorage.get<boolean>('whale') ? '我是蓝汐，来听听海里的悄悄话？' : GREETING
}
export let transcript: Message[] = []
let voice: number = -2
let books: Map<number, Message[]> = new Map()
let speakerLine: number = 0
let generation: number = 0
let inflight: http.HttpRequest | undefined = undefined

let idleTimer: number = -1
let lastActivity: number = Date.now()
let lastAuto: number = 0
let autoCount: number = 0
let pulse: number = 0
const AUTO_INTERVAL = 15 * 60 * 1000

// One scheduler for both windows. No screen, microphone or background data collection.
let reminderDue:number=0
let localCountdown:number=-1
function armCountdown(ms:number):void{
  if(localCountdown>=0)clearTimeout(localCountdown)
  reminderDue=ms>0?Date.now()+ms:0
  localCountdown=ms>0?setTimeout(()=>{if(reminderDue>0)checkIdle()},ms+20):-1
}
export function checkIdle(): void {
  if(reminderDue>0&&Date.now()>=reminderDue&&!AppStorage.get<boolean>('busy')){
    reminderDue=0
    speak(inEnglish()?'Time is up. Take a short break.':'时间到了，休息一下吧。','wave',true)
    return
  }
  if(quiet())return
  if(Motion.life&&(Motion.hour>=23||Motion.hour<6))return
  if (AppStorage.get<boolean>('petAsleep') || AppStorage.get<string>('calcHost') || AppStorage.get<boolean>('expanded') || AppStorage.get<boolean>('dragging') || AppStorage.get<boolean>('typing')) return
  const provider=routes.pick(actorId()).provider
  const secret=keys.get(provider)
  if (!AppStorage.get<boolean>('activeAI') || provider === LOCAL || (!secret && provider !== LUNA) ||
    AppStorage.get<boolean>('busy') || autoCount >= 4) return
  if (!AppStorage.get<boolean>('front') && AppStorage.get<string>('floating') !== 'on') return
  const now = Date.now()
  if (now - lastActivity < 120000 || now - lastAuto < AUTO_INTERVAL) return
  lastAuto = now
  autoCount++
  AppStorage.setOrCreate('autoCount', autoCount)
  const reader = activeReader()
  const idea = reader >= 0 ? readerIdle(reader, autoCount - 1) : '分享一件有趣或温柔的小事。'
  const style = inEnglish()?'Share a small thought in 2 or 3 connected sentences, one per line, at most 9 words each. Do not guess what I am doing.':'不要假装知道我在做什么。这次主动说两到三句连贯的短话，每句一行，每句不超过二十字。'
  send('现在是本地时间' + new Date().getHours() + '点。' + idea + style, true)
}

export function startIdle(): void {
  stopIdle()
  idleTimer = setInterval(() => checkIdle(), 15000)
}
export function stopIdle(): void {
  clearInterval(idleTimer)
  idleTimer = -1
}

function speak(text: string, action: string = 'wave', proactive:boolean=false): void {
  AppStorage.setOrCreate('proactive',proactive)
  lastActivity = Date.now()
  AppStorage.setOrCreate('action', action)
  AppStorage.setOrCreate('speech', text)
  AppStorage.setOrCreate('pulse', ++pulse)
}

export function enterVoice(next: number): void {
  const previous = transcript.slice()
  if (previous.length && previous[previous.length - 1].role === 'user') previous.pop()
  books.set(voice, previous)
  voice = next
  publishRoute()
  const history = books.get(voice) || []
  clearChat(true)
  transcript = history
  speakerLine = 0
  if (history.length && voiceLanguages.get(voice)===inEnglish()) speak(history[history.length - 1].content)
}

const voiceLanguages:Map<number,boolean>=new Map()
export function updateLanguage():void {
  socialGeneration++
  if(!AppStorage.get<boolean>('busy'))speak(welcome())
}
let commonLog:string[]=[]
let socialGeneration:number=0
export function forgetShared():void{
  commonLog=[]
  socialGeneration++
}
export function clearChat(switching:boolean=false): void {
  if(!switching)forgetShared()
  books.delete(voice)
  generation++
  if (inflight) inflight.destroy()
  inflight = undefined
  AppStorage.setOrCreate('aiGap', 0)
  AppStorage.setOrCreate('draft', '')
  transcript = []
  AppStorage.setOrCreate('busy', false)
  speak(welcome())
}

export const routes=new ModelRoutes()
const keys:Map<string,string>=new Map()
export function publishRoute():void{
  const pick=routes.pick(actorId())
  AppStorage.setOrCreate('provider',pick.provider)
  AppStorage.setOrCreate('model',pick.model)
  AppStorage.setOrCreate('perPet',routes.enabled)
  AppStorage.setOrCreate('bothOnline',routes.canMeet())
}
export function resetRouting():void{
  keys.clear()
  routes.choices.clear()
  routes.shared=new ModelChoice()
  routes.enabled=false
}
export function forgetRoute(service:string):void{
  keys.delete(service)
  routes.forget(service)
  changeRouting(routes.enabled)
}
export function changeRouting(on:boolean):void{
  routes.enabled=on
  books.clear()
  clearChat()
  publishRoute()
  AppStorage.setOrCreate('routeEpoch',(AppStorage.get<number>('routeEpoch')||0)+1)
}
export function configure(service:string,name:string,key:string,target:number=-1,restoring:boolean=false):void{
  if(service!==LOCAL&&service!==LUNA&&key)keys.set(service,key.trim())
  routes.assign(target,service,name.trim())
  if(!restoring)changeRouting(routes.enabled)
}

export function greet(): void {
  if (AppStorage.get<boolean>('busy')) return
  if(inEnglish()){speak(enTap(actorId(),speakerLine++),activeReader()>=0?'touch':'wave');return}
  const reader = activeReader()
  if (reader >= 0) {
    const lines = readers[reader].lines
    speak(lines[speakerLine++ % lines.length], 'touch')
    return
  }
  const lines = AppStorage.get<boolean>('whale') ?
    ['咕噜咕噜，接住这颗小泡泡！','这枚贝壳，留给你听海。','今天也想吃一口蓝莓蛋糕。'] :
    ['角有点痒，轻一点啦。', '藏了颗星星，送你！', '刚才巡逻了一圈，平安无事。', '翅膀准备好啦，随时能起飞！']
  speak(lines[Math.floor(Math.random() * lines.length)])
}

interface ChatResponse {responseCode:number;result:string}
async function apiCall(req:http.HttpRequest,body:string,scene:string,timeout:number,route:ModelChoice):Promise<ChatResponse>{
  const vendor=route.provider
  const selected=route.model
  const secret=keys.get(vendor)
  if(!secret)throw new Error('Missing credentials')
  const started=Date.now()
  try{
    const relay=vendor===WATER
    const response=await req.request(relay?WATER_URL:endpoint(vendor), {
      method:http.RequestMethod.POST,extraData:relay?waterBody(body):body,usingCache:false,
      header:{'Content-Type':'application/json','Accept':relay?'text/event-stream, application/json':'application/json','Authorization':'Bearer '+secret},
      expectDataType:http.HttpDataType.STRING,maxRedirects:0,connectTimeout:12000,readTimeout:relay&&scene!=='角色相遇'?Math.max(timeout,90000):timeout,maxLimit:relay?4194304:1048576
    })
    let status=response.responseCode
    let result=status===200?response.result as string:''
    if(relay&&status===200){
      try{result=waterAnswer(result)}catch(_){status=502;result=''}
    }
    meterRecord(vendor,selected,scene,started,status,result)
    return {responseCode:status,result:result}
  }catch(_){
    meterRecord(vendor,selected,scene,started,0,'')
    throw new Error('Network unavailable')
  }
}

export function stopRequest():void{
  if(!AppStorage.get<boolean>('busy'))return
  generation++
  if(inflight)inflight.destroy()
  inflight=undefined
  if(transcript.length&&transcript[transcript.length-1].role==='user')transcript=transcript.slice(0,-1)
  AppStorage.setOrCreate('busy',false)
  speak(inEnglish()?'Stopped. Completed steps remain in effect.':'已停止，已完成的步骤仍然生效。','nod')
}

// Dedicated voice path: only allow-listed pet movements. Other speech stays in the editor.
let lastPetOrder:number=0
export function performPetCommand(words:string):boolean {
  const action=petCommand(words)
  if(!action)return false
  lastPetOrder++
  speak(petReceipt(action),action)
  return true
}
export async function send(text: string, proactive: boolean = false): Promise<void> {
  const order=lastPetOrder
  const prompt = text.trim().slice(0, 1500)
  if (!prompt || AppStorage.get<boolean>('busy')) return
  const actor=actorId()
  const chosenRoute=routes.pick(actor)
  const provider=chosenRoute.provider,model=chosenRoute.model
  const journal=journalOf(actor)
  if(!proactive){
    const task=deskTask(prompt)
    if(task.op){
      const job=++generation
      AppStorage.setOrCreate('busy',true)
      try{
        const reply=await scheduleTask(task,():boolean=>job===generation)
        if(job===generation){
          if(reply==='local-countdown'){
            armCountdown(task.seconds*1000)
            speak(inEnglish()?'System timer unavailable. In-app timer started for '+task.seconds+' s. Keep Rainling running.':
              '系统代理不可用，已改为应用内倒计时 '+task.seconds+' 秒。请保持 Rainling 运行。','nod')
          }else speak(reply,'nod')
        }
      }finally{
        if(job===generation)AppStorage.setOrCreate('busy',false)
      }
      return
    }
  }
  const mins=proactive?0:localTimer(prompt)
  if(mins){
    if(mins>=-1)armCountdown(mins*60000)
    speak(timerReply(mins,inEnglish()),'nod')
    return
  }
  const excerpt:string[]=proactive?[]:documentTask(prompt)
  const note=proactive?'':noteCommand(prompt)
  if(note){
    const saved=journal.put(note)
    if(saved)saveJournal(actor,journal)
    speak(saved?(inEnglish()?'Saved to my journal.':'记好啦，放在我的陪伴手记里了。'):(inEnglish()?'Not saved. Check the journal settings, length or sensitive content.':'未保存，请检查手记开关、容量、长度或敏感信息。'),saved?'heart':'wave')
    return
  }
  const id = ++generation
  AppStorage.setOrCreate('busy', true)
  const user = new Message('user', prompt)
  const previous = transcript
  if (!proactive&&!excerpt.length) transcript = previous.concat([user])
  const reader = activeReader()
  const taste=proactive||excerpt.length?tasteOf(actorId()):learn(actorId(),prompt)
  const recent=chatWindow(previous,AppStorage.get<number>('chatRounds')??30)
  const shared=AppStorage.get<boolean>('share')?sharedWindow(commonLog,names[actorId()],recent):''
  const steps: string[] = proactive ? [] : directPlan(prompt)
  const requested=proactive||steps.length||excerpt.length?'':petCommand(prompt)
  const english=inEnglish()
  const bones=AppStorage.get<boolean>('bones')===true&&(reader>=0||AppStorage.get<number>('rows')===3)
  if (!proactive&&!(requested&&provider===LOCAL)) speak(english ? (steps.length?'Working…':'Thinking…') : steps.length ? '正在操作设备…' : (reader >= 0 ? readers[reader].name + '正在回复…' : '让我想一想…'), requested||'rest')
  let answer = ''
  let failure = ''
  try {
    if(excerpt.length){
      const data=excerptBody(model,excerpt,english)
      if(provider===LOCAL)failure=english?'Choose an online model first.':'请先选择在线模型。'
      else if(provider===LUNA)answer=await askLuna(data,():boolean=>id===generation)
      else{
        const req=http.createHttp()
        inflight=req
        const response=await apiCall(req,data,'手动聊天',50000,chosenRoute)
        if(response.responseCode===200)answer=readAnswer(response.result as string)
        else failure=explain(response.responseCode)
      }
    } else if (steps.length) {
      answer = await runDevice(steps, (): boolean => id === generation)
      if (!answer) failure = '设备未返回操作结果。'
    } else if (provider === LOCAL) {
      const prior = previous.length >= 2 ? previous[previous.length - 2] : undefined
      answer = requested?petReceipt(requested):journal.recall(prompt,english)||(english ? enReply(actorId(),prompt,speakerLine++) : reader >= 0 ? readerReply(reader, prompt, speakerLine++, prior?.role === 'user' ? prior.content : '') : localReply(prompt, AppStorage.get<boolean>('whale') === true))
    } else if (provider === LUNA) {
      answer = await askLuna(requestBody(provider, model, recent, prompt,
        AppStorage.get<boolean>('whale') === true, AppStorage.get<boolean>('aiWalk') === true, reader,'',taste,shared,english,bones,dialogueGuide,journal.context(Date.now(),prompt)), (): boolean => id === generation)
      if (!answer) failure = 'Luna 暂时无法连接。请检查电脑上的调试连接和 Codex 登录状态。'
    } else {
      const proposal = !proactive && provider === DEEP ? suggestedApp(prompt) : ''
      const req = http.createHttp()
      inflight = req
      const body=requestBody(provider, model, recent, prompt, AppStorage.get<boolean>('whale') === true, AppStorage.get<boolean>('aiWalk') === true, reader, proposal,taste,shared,english,bones,dialogueGuide,journal.context(Date.now(),prompt))
      const response=await apiCall(req,body,proactive?'主动陪伴':proposal?'设备操作':'手动聊天',50000,chosenRoute)
      if (response.responseCode !== 200) {
        failure = '请求失败（' + response.responseCode + '）。' + explain(response.responseCode)
      } else {
        const raw = response.result as string
        const app = requestedApp(raw, proposal)
        if (app && id === generation) {
          answer = await runDevice([app], (): boolean => id === generation)
        } else {
          answer = readAnswer(raw)
        }
      }
    }
  } catch (_) {
    failure = steps.length ? '设备操作失败，请在「设备」检查连接状态。' : '没有收到有效回复，请检查网络或模型设置。'
  } finally {
    if (id === generation) {
      if (inflight) inflight.destroy()
      inflight = undefined
      AppStorage.setOrCreate('busy', false)
      if (failure) {
        transcript = previous
        speak(tr(failure,english),requested||order!==lastPetOrder?'voiceOnly':'wave')
      } else if(excerpt.length){
        speak(spokenPart(answer,english),'nod')
      } else {
        const line = spokenPart(answer,english)
        voiceLanguages.set(voice,english)
        if(!proactive&&!steps.length&&!suggestedApp(prompt)&&!journal.privateTurn(prompt)&&AppStorage.get<boolean>('share')){
          commonLog=remember(remember(commonLog,'用户对'+names[actorId()],prompt),names[actorId()],line)
        }
        const duration = aiInterval(answer)
        if (duration && AppStorage.get<boolean>('aiWalk')) AppStorage.setOrCreate('aiGap', duration)
        transcript = transcript.concat([new Message('assistant', line)]).slice(-transcriptLimit)
        const latest=journalOf(actor)
        const personal=!proactive&&!steps.length&&!suggestedApp(prompt)
        if(personal&&latest.enabled){latest.chat(prompt);saveJournal(actor,latest)}
        const moodAction=personal&&!answer.trim().startsWith('[')?latest.gesture(''):''
        const chosen=moodAction||(bones ? rigAction(answer) : '')
        speak(line, order!==lastPetOrder?'voiceOnly':requested?(provider===LOCAL?requested:'voiceOnly'):chosen || (reader >= 0 ? guestAction(line) : actionOf(answer)),proactive)
        if (order===lastPetOrder&&!requested&&(proactive || (AppStorage.get<string>('floating') === 'on' && (!AppStorage.get<boolean>('front') || AppStorage.get<boolean>('fromPet'))))) {
          AppStorage.setOrCreate('announcement', id)
        }
      }
    }
  }
}

export async function mingle(g:Gathering):Promise<void>{
  const token=g.ticket
  const version=socialGeneration
  const valid=():boolean=>version===socialGeneration&&token===g.ticket&&g.pending&&!AppStorage.get<boolean>('busy')
  if(g.share&&g.events!==commonLog){
    g.events=commonLog
    if(!g.line)g.shared=commonLog.slice()
  }
  g.english=inEnglish()
  const speaker=routes.pick(g.who)
  const provider=speaker.provider,model=speaker.model
  const secret=keys.get(provider)
  const body=g.body(provider,model,tasteOf(g.who),journalOf(g.who).socialHint(g.other,g.share))
  let req:http.HttpRequest|undefined
  let result=''
  try{
    if(provider===LUNA)result=await askLuna(body,valid)
    else if(provider!==LOCAL&&secret){
      req=http.createHttp()
      const response=await apiCall(req,body,'角色相遇',provider===WATER?50000:27000,speaker)
      if(response.responseCode===200)result=readAnswer(response.result as string)
    }
  }catch(_){}finally{req?.destroy()}
  if(!valid()){if(token===g.ticket)g.stop();return}
  const first=g.firstLine()
  g.answer(token,result)
  if(g.talking&&g.line&&(first||g.share)){
    for(const id of [g.who,g.other]){
      const book=journalOf(id),peer=id===g.who?g.other:g.who
      if(!book.enabled)continue
      if(first)book.meet(peer)
      if(g.share&&id<2&&peer<2)book.together(peer,g.line)
      saveJournal(id,book)
    }
  }
  if(g.share&&AppStorage.get<boolean>('share'))commonLog=g.events
  AppStorage.setOrCreate('meetFailed',!result)
}
