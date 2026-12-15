import { Gathering, names, remember, background } from './Friends'
import { actorId, learn, tasteOf } from './Choices'
import { guestAction } from './Motion'
import { activeReader, readers, readerReply, readerIdle } from './Readers'
import { runDevice } from './Device'
import { askLuna } from './Luna'
import { http } from '@kit.NetworkKit'
import { DEEP, suggestedApp, requestedApp, endpoint, Message, requestBody, readAnswer, explain, LOCAL, localReply, actionOf, spokenPart, LUNA, directPlan, aiInterval } from './Protocol'

export const GREETING = '我叫霜星。要一起去云上散步吗？'
export function welcome(): string {
  const reader = activeReader()
  if (reader >= 0) return readers[reader].greeting
  return AppStorage.get<boolean>('whale') ? '我是蓝汐，来听听海里的悄悄话？' : GREETING
}
export let transcript: Message[] = []
let voice: number = -2
let books: Map<number, Message[]> = new Map()
let speakerLine: number = 0
let provider: string = LOCAL
let model: string = ''
let secret: string = ''
let generation: number = 0
let inflight: http.HttpRequest | undefined = undefined

let idleTimer: number = -1
let lastActivity: number = Date.now()
let lastAuto: number = 0
let autoCount: number = 0
let pulse: number = 0
const AUTO_INTERVAL = 15 * 60 * 1000

// One scheduler for both windows. No screen, microphone or background data collection.
export function checkIdle(): void {
  if (AppStorage.get<string>('calcHost') || AppStorage.get<boolean>('expanded') || AppStorage.get<boolean>('dragging') || AppStorage.get<boolean>('typing')) return
  if (!AppStorage.get<boolean>('activeAI') || provider === LOCAL || (!secret && provider !== LUNA) ||
    AppStorage.get<boolean>('busy') || autoCount >= 4) return
  if (!AppStorage.get<boolean>('front') && AppStorage.get<string>('floating') !== 'on') return
  const now = Date.now()
  if (now - lastActivity < 120000 || now - lastAuto < AUTO_INTERVAL) return
  lastAuto = now
  autoCount++
  if (autoCount >= 4) AppStorage.setOrCreate('activeAI', false)
  AppStorage.setOrCreate('autoCount', autoCount)
  const reader = activeReader()
  const idea = reader >= 0 ? readerIdle(reader, autoCount - 1) : '说一句新的、有趣或温柔的陪伴短句。'
  send('现在是本地时间' + new Date().getHours() + '点。' + idea + '不要假装知道我在做什么，不超过三十个字。', true)
}

export function startIdle(): void {
  stopIdle()
  idleTimer = setInterval(() => checkIdle(), 15000)
}
export function stopIdle(): void {
  clearInterval(idleTimer)
  idleTimer = -1
}

function speak(text: string, action: string = 'wave'): void {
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
  const history = books.get(voice) || []
  clearChat(true)
  transcript = history
  speakerLine = 0
  if (history.length) speak(history[history.length - 1].content)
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

export function configure(service: string, name: string, key: string): void {
  books.clear()
  clearChat()
  AppStorage.setOrCreate('activeAI', false)
  provider = service
  secret = service === LOCAL ? '' : key.trim()
  model = service === LOCAL ? '' : name.trim()
  AppStorage.setOrCreate('provider', service)
  AppStorage.setOrCreate('model', model)
}

export function greet(): void {
  if (AppStorage.get<boolean>('busy')) return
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

export async function send(text: string, proactive: boolean = false): Promise<void> {
  const prompt = text.trim().slice(0, 1500)
  if (!prompt || AppStorage.get<boolean>('busy')) return
  const id = ++generation
  AppStorage.setOrCreate('busy', true)
  const user = new Message('user', prompt)
  const previous = transcript
  if (!proactive) transcript = previous.concat([user])
  const reader = activeReader()
  const taste=proactive?tasteOf(actorId()):learn(actorId(),prompt)
  const shared=AppStorage.get<boolean>('share')?background(commonLog):''
  const steps: string[] = proactive ? [] : directPlan(prompt)
  if (!proactive) speak(steps.length ? '正在操作设备…' : (reader >= 0 ? readers[reader].name + '正在回复…' : '让我想一想…'), 'rest')
  let answer = ''
  let failure = ''
  try {
    if (steps.length) {
      answer = await runDevice(steps, (): boolean => id === generation)
      if (!answer) failure = '设备未返回操作结果。'
    } else if (provider === LOCAL) {
      const prior = previous.length >= 2 ? previous[previous.length - 2] : undefined
      answer = reader >= 0 ? readerReply(reader, prompt, speakerLine++, prior?.role === 'user' ? prior.content : '') : localReply(prompt, AppStorage.get<boolean>('whale') === true)
    } else if (provider === LUNA) {
      answer = await askLuna(requestBody(provider, model, previous, prompt,
        AppStorage.get<boolean>('whale') === true, AppStorage.get<boolean>('aiWalk') === true, reader,'',taste,shared), (): boolean => id === generation)
      if (!answer) failure = 'Luna 暂时无法连接。请检查电脑上的调试连接和 Codex 登录状态。'
    } else {
      const proposal = !proactive && provider === DEEP ? suggestedApp(prompt) : ''
      const req = http.createHttp()
      inflight = req
      const response = await req.request(endpoint(provider), {
        method: http.RequestMethod.POST,
        header: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + secret },
        extraData: requestBody(provider, model, previous, prompt, AppStorage.get<boolean>('whale') === true, AppStorage.get<boolean>('aiWalk') === true, reader, proposal,taste,shared),
        expectDataType: http.HttpDataType.STRING, usingCache: false,
        maxRedirects: 0, connectTimeout: 12000, readTimeout: 50000, maxLimit: 1024 * 1024
      })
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
        if (proactive) AppStorage.setOrCreate('activeAI', false)
        speak(failure)
      } else {
        const line = spokenPart(answer)
        if(!proactive&&!steps.length&&!suggestedApp(prompt)&&AppStorage.get<boolean>('share')){
          commonLog=remember(remember(commonLog,'用户对'+names[actorId()],prompt),names[actorId()],line)
        }
        const duration = aiInterval(answer)
        if (duration && AppStorage.get<boolean>('aiWalk')) AppStorage.setOrCreate('aiGap', duration)
        transcript = transcript.concat([new Message('assistant', line)]).slice(-40)
        speak(line, reader >= 0 ? guestAction(line) : actionOf(answer))
        if (proactive || (AppStorage.get<string>('floating') === 'on' && (!AppStorage.get<boolean>('front') || AppStorage.get<boolean>('fromPet')))) {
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
  const body=g.body(provider,model,tasteOf(g.who))
  let req:http.HttpRequest|undefined
  let result=''
  try{
    if(provider===LUNA)result=await askLuna(body,valid)
    else if(provider!==LOCAL&&secret){
      req=http.createHttp()
      const response=await req.request(endpoint(provider),{
        method:http.RequestMethod.POST,extraData:body,usingCache:false,
        header:{'Content-Type':'application/json','Authorization':'Bearer '+secret},
        expectDataType:http.HttpDataType.STRING,maxRedirects:0,connectTimeout:12000,readTimeout:27000,maxLimit:1024*1024
      })
      if(response.responseCode===200)result=readAnswer(response.result as string)
    }
  }catch(_){}finally{req?.destroy()}
  if(!valid()){if(token===g.ticket)g.stop();return}
  g.answer(token,result)
  if(g.share&&AppStorage.get<boolean>('share'))commonLog=g.events
  AppStorage.setOrCreate('meetFailed',!result)
}

