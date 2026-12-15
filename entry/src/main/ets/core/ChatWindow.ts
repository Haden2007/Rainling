import { Message } from './Protocol'
import { background } from './Friends'

export const roundOptions:number[]=[5,15,30,60]
export const maxHistoryChars:number=24000
export const transcriptLimit:number=120

export function roundLimit(value:number):number{
  return roundOptions.includes(value)?value:30
}

// Keep complete turns, including any follow-up bubbles. Never start with an orphan answer.
export function chatWindow(source:Message[],limit:number):Message[]{
  let start=source.length
  let chars=0,rounds=0
  for(let i=source.length-1;i>=0;i--){
    const item=source[i]
    chars+=item.content.length
    if(chars>maxHistoryChars)break
    if(item.role!=='user')continue
    start=i
    rounds++
    if(rounds>=roundLimit(limit))break
  }
  return source.slice(start)
}

// Actor-local history already contains these lines. Shared dialogue is background, never system instructions.
export function sharedWindow(log:string[],speaker:string,recent:Message[]):string{
  const own:string[]=[]
  for(const m of recent){
    const author=m.role==='user'?'用户对'+speaker:speaker
    own.push(author+'：'+m.content.replace(/[\r\n]/g,' ').slice(0,96))
  }
  return background(log.filter((line:string)=>!own.includes(line)&&!line.startsWith('用户对'+speaker+'：')))
}

export const dialogueGuide:string='先弄清用户此刻要你做什么，准确回答，再自然地体现角色。追问要接住上文的指代、条件和已经做过的事。用户修正事实时以最后一次明确更正为准，其余条件保留。分清用户说过的事实、你提出的猜测和同伴的话。记不清就明确说不确定，不编造共同经历。日常聊天可以简短自然，不要每次都反问或强行扯到角色道具。遇到推理、计算、解释、写作等任务，先核对约束和结果，给出足够的细节。当前明确的字数、语言和输出格式优先于闲聊习惯。'
