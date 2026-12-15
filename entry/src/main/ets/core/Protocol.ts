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

interface Choice { message: Message }
interface Result { choices: Choice[] }
interface Thinking { type: string }
interface Body {
  model: string
  messages: Message[]
  stream: boolean
  thinking?: Thinking
}

export function requestBody(provider: string, model: string, history: Message[], prompt: string, whale: boolean): string {
  const persona = whale ? '你是鲸鱼娘蓝汐，爱收集贝壳、做甜点、吐泡泡。' : '你是小龙娘霜星，喜欢飞行、宝石和云海。'
  const intro = new Message('system', persona + '你是桌宠，聪明、俏皮、体贴，不自称看到了屏幕。用用户的语言回答。默认一两句短话，除非对方需要详细说明。避免 Markdown。按心情选择动作，在回复开头加一个动作标记：[wave] 挥手、[rest] 闭眼休息、[walk] 散步。标记后必须有正文。')
  const body: Body = {
    model: model, stream: false,
    messages: [intro].concat(history.slice(-10)).concat([new Message('user', prompt)])
  }
  if (provider === DEEP) body.thinking = { type: 'disabled' }
  return JSON.stringify(body)
}

export function actionOf(text: string): string {
  if (text.startsWith('[rest]')) return 'rest'
  if (text.startsWith('[walk]')) return 'walk'
  return 'wave'
}

export function spokenPart(text: string): string {
  return text.replace(/^\[(walk|rest|wave)\]\s*/, '').trim() || '我在呢。'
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
