import { rigCue, rigText } from './Skeleton'
import { speechRule, cleanSpeech, englishCommand } from './Language'
import { readerSystem, characterProfile, expressionStyle } from './Readers'

export const DEEP = 'DeepSeek'
export const LUNA = 'Luna'
export const GPT = 'OpenAI'
export const LOCAL = '离线'
export function endpoint(provider: string): string {
  if (provider === DEEP) return 'https://api.deepseek.com/chat/completions'
  if (provider === GPT) return 'https://api.openai.com/v1/chat/completions'
  throw new Error('provider')
}

export function defaultModel(provider: string): string {
  if (provider === LUNA) return 'gpt-6-luna'
  return provider === DEEP ? 'deepseek-flash' : 'gpt-4.1-mini'
}

export class Message {
  role: string
  content: string
  constructor(role: string, content: string) {
    this.role = role
    this.content = content
  }
}

interface ToolAction { name: string; arguments: string }
interface ToolCall { type: string; function: ToolAction }
interface ModelAnswer { content: string; tool_calls?: ToolCall[] }
interface Choice { message: ModelAnswer }
interface Parameters { type: string; properties: Record<string, string>; additionalProperties: boolean }
interface ToolFunction { name: string; description: string; parameters: Parameters }
interface Tool { type: string; function: ToolFunction }
interface Result { choices: Choice[] }
interface Thinking { type: string }
interface Body {
  model: string
  messages: Message[]
  stream: boolean
  thinking?: Thinking
  tools?: Tool[]
}

export function requestBody(provider: string, model: string, history: Message[], prompt: string, whale: boolean, chooseGap: boolean = false, reader: number = -1, proposal: string = '', taste: string = '', shared: string = '', english: boolean = false, bones:boolean=false, guide:string=''): string {
  const lastQuestion = history.length >= 2 && history[history.length - 2].role === 'user' ? history[history.length - 2].content : ''
  const intro = new Message('system', reader >= 0 ? readerSystem(reader, prompt, lastQuestion) : characterProfile(whale?1:0) + '你是桌宠，聪明、俏皮、体贴，不自称看到了屏幕。默认一两句短话，除非对方需要详细说明。避免 Markdown。按心情选择动作，在回复开头加一个动作标记：[wave] 挥手、[rest] 闭眼休息、[walk] 散步、[heart] 比心、[stretch] 伸懒腰、[cheer] 欢呼、[nap] 打盹。标记后必须有正文。设备操作由本地指令模块处理，禁止假称已执行操作，不要输出设备指令。' +
    (chooseGap ? '在动作后添加[gap:60]，用15到300之间的整数指定下次散步前的休息秒数。按对话气氛决定，专注时多休息，活泼时多走动。' : ''))
  if(!guide&&shared)history=[new Message('user',shared)].concat(history.slice(-9))
  intro.content+=expressionStyle(taste)+speechRule(english)
  if(guide){
    intro.content=intro.content.replace('默认一两句短话，闲聊尽量在六十字以内，','').replace('默认一两句短话，除非对方需要详细说明。','')
    if(bones&&reader<0){
      const begin=intro.content.indexOf('按心情选择动作')
      const end=intro.content.indexOf('设备操作由本地指令模块处理',begin)
      if(begin>=0&&end>begin)intro.content=intro.content.slice(0,begin)+intro.content.slice(end)
    }
    intro.content+='\n'+guide
    if(shared)prompt=shared+'\n以下才是用户本轮的消息：\n'+prompt
  }
  if(bones)intro.content=intro.content.replace('舞台动作、标签、','舞台动作、')+rigCue
  const body: Body = {
    model: model, stream: false,
    messages: [intro].concat(guide?history:history.slice(-10)).concat([new Message('user', prompt)])
  }
  if (provider === DEEP) body.thinking = { type: 'disabled' }
  if (provider === DEEP && proposal && proposal === suggestedApp(prompt)) {
    const title = stepTitle(proposal)
    body.tools = [{ type: 'function', function: {
      name: 'open_' + proposal, description: '仅在用户要求现在' + title + '时调用。询问方法、举例、引用、条件句、否定或意图不明时只作文字回复。',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    } }]
    intro.content += '本轮若用户明确要求' + title + '，可调用提供的工具，不得用文字模拟调用。'
  }
  return JSON.stringify(body)
}

export function actionOf(text: string): string {
  for (const pose of ['rest','walk','heart','stretch','cheer','nap']) {
    if (text.startsWith('[' + pose + ']')) return pose
  }
  return 'wave'
}

export function spokenPart(text: string, english: boolean = false): string {
  const line = rigText(text).replace(/^\[(walk|rest|wave|heart|stretch|cheer|nap)\]\s*/, '').replace(/\[gap:\s*\d+\]/gi, '').replace(/^\[device:[^\]]*\]\s*/, '').trim()
  return cleanSpeech(line) || (english ? 'I’m here.' : '我在呢。')
}

// Offer at most one argument-free application launch. No navigation tool is exposed.
export function suggestedApp(input: string): string {
  const text = input.replace(/\s/g, '')
  if (text.length > 50 || /[不没别勿禁否假如若怎教为啥问说写译为何例如“”"'：:;；]|为什么|能不能|演示|取消|失败|打不开|然后|再|并|接着/.test(text)) return ''
  if (!/(打开|启动|调出|拉起|唤起|切换到|带我去|帮我开|帮我把.+开起来)/.test(text)) return ''
  const apps = ['calculator','clock','calendar','settings','filemanager','browser','notepad']
  const found = apps.filter((key: string) => text.includes(stepTitle(key).slice(2)))
  return found.length === 1 ? found[0] : ''
}

export function requestedApp(raw: string, proposal: string): string {
  const calls = (JSON.parse(raw) as Result).choices[0].message.tool_calls
  if (!calls || !calls.length) return ''
  if (!proposal || calls.length !== 1 || calls[0].type !== 'function' ||
    calls[0].function.name !== 'open_' + proposal || !/^\{\s*\}$/.test(calls[0].function.arguments)) {
    throw new Error('Unexpected tool call')
  }
  return proposal
}

export function readAnswer(raw: string): string {
  const data = JSON.parse(raw) as Result
  const answer = data.choices[0].message.content.trim()
  if (!answer) throw new Error('empty')
  return answer
}

export function explain(code: number): string {
  if (code === 401 || code === 403) return '请检查密钥、模型权限和服务可用地区。'
  if (code === 402 || code === 429) return '请检查余额、额度，或稍后再发。'
  if (code === 400 || code === 404) return '请检查模型名和聊天接口兼容性。'
  return '服务暂时不可用，请稍后重试。'
}

export function localReply(prompt: string, whale: boolean): string {
  if (/走走|散步/.test(prompt)) return '[walk]一起去散步，我先出发啦！'
  if (whale && /困|晚安|休息/.test(prompt)) return '[rest]海浪的声音像摇篮曲，祝你好梦。'
  if (whale && /你好|早|嗨/.test(prompt)) return '咕噜！今天的第一串泡泡送你。'
  if (/困|晚安|休息/.test(prompt)) return '[rest]翅膀借你当小毯子，睡醒再出发。'
  if (/难过|伤心|累|烦/.test(prompt)) return '先靠过来歇歇。今天有什么想说给我听的吗？'
  if (/你好|早|嗨/.test(prompt)) return '收到你的招呼啦！今天的云特别适合兜风。'
  if (/鼓励|加油/.test(prompt)) return '把事情分小一点，先迈一步。我陪你走！'
  return '现在是离线陪伴。去「聊天设置」连接 AI，就能和我自由聊天啦。'
}

// Model text is never treated as an HDC command. Render a local description first.
export function stepTitle(key: string): string {
  switch (key) {
    case 'calculator': return '打开计算器'
    case 'clock': return '打开时钟'
    case 'calendar': return '打开日历'
    case 'settings': return '打开设置'
    case 'filemanager': return '打开文件管理'
    case 'browser': return '打开浏览器'
    case 'notepad': return '打开备忘录'
    case 'home': return '回到桌面'
    case 'back': return '返回上页'
    case 'battery': return '读取电量'
    case 'up': return '向上翻页'
    case 'down': return '向下翻页'
  }
  if (key.length <= 20 && /^calc:[0-9]{1,6}(\.[0-9]{1,3})?[+*\/-][0-9]{1,6}(\.[0-9]{1,3})?$/.test(key)) {
    return '计算器输入 ' + key.slice(5)
  }
  return ''
}

// Only complete commands typed by the user are actionable. Model replies are never executed.
function instruction(raw: string): string {
  const part = raw.replace(/^(请|麻烦|能不能|能否|可以|你|帮我|给我|帮忙|替我|现在|先|再|顺便|把|一下|为我|我想要|我想|直接)+/, '')
    .replace(/(一下|吧|好吗|吗|可以吗|谢谢|呀|啦|呗|哦)+$/, '')
  if (/^(回到|返回|回)桌面$/.test(part)) return 'home'
  if (/^(返回|后退|返回上一页|退回上一页|返回上一步)$/.test(part)) return 'back'
  if (/^(看|查|查看|查询|读取|显示|看看|查查|检查|报告|告诉我|还剩)?(一下)?(当前|现在|我的|这台)?(平板|设备|手机)?(的)?(剩余)?电量(还剩多少|是多少|有多少|多少)?$/.test(part) ||
    /^(现在)?(还剩|剩余|还有)多少(电|电量)$/.test(part)) return 'battery'
  if (/^((向|往)?上(滑|翻)(一页|一屏)?|上一页)$/.test(part)) return 'up'
  if (/^((向|往)?下(滑|翻)(一页|一屏)?|下一页)$/.test(part)) return 'down'
  const calc = part.replace(/^(打开|用|使用)?计算器(帮我)?(算一下|计算一下|计算|算算|输入|算)?/, '').replace(/^(计算一下|计算|算算|算一下)/, '')
    .replace(/乘以|乘|×/g, '*').replace(/除以|÷/g, '/').replace(/加/g, '+').replace(/减/g, '-')
  if (calc !== part && stepTitle('calc:' + calc)) return 'calc:' + calc
  const verb = /^(打开|进入|调出|启动|切换到|去|开个|开一下|开启)(一下|一个|个)?/
  if (!verb.test(part) && !part.endsWith('打开')) return ''
  const name = part.replace(verb, '').replace(/打开$/, '')
    .replace(/^(手机上|平板上|设备上|手机里|平板里|手机|平板|系统|自带|默认|华为|鸿蒙|的)+/, '')
    .replace(/(app|应用|软件)$/i, '')
  switch (name) {
    case '计算器': return 'calculator'
    case '时钟': case '闹钟': return 'clock'
    case '日历': return 'calendar'
    case '设置': return 'settings'
    case '文件管理': case '文件管理器': return 'filemanager'
    case '浏览器': return 'browser'
    case '备忘录': return 'notepad'
  }
  return ''
}

export function directPlan(text: string): string[] {
  if (text.length > 128) return []
  const command = englishCommand(text)
  if (command) return [command]
  const parts = text.replace(/\s/g, '').replace(/[。！!？?]+$/, '')
    .replace(/^(小龙娘|鲸鱼娘|霜星|蓝汐|唐舞麟|古月娜|克莱恩|奥黛丽|伦纳德|梅迪奇|deepseek)[，,]?/i, '')
    .split(/[，,、。；;]*(?:然后再?|并且|接着|并|再)[，,、。；;]*|[，,、。；;]+/)
  if (parts.length > 3) return []
  const steps: string[] = []
  for (const part of parts) {
    const step = instruction(part)
    if (!step) return []
    steps.push(step)
  }
  return steps
}

export function aiInterval(answer: string): number {
  const found = answer.match(/\[gap:\s*(\d{1,3})\]/i)
  return found ? Math.max(15, Math.min(300, Number(found[1]))) : 0
}
