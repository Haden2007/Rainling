import { fileIo as fs } from '@kit.CoreFileKit'
import { Message } from './Protocol'

interface Reply { id: string; reply: string }
interface Heartbeat { time: number }
interface Question { id: string; kind: string; steps: string[]; messages: Message[] }
interface Payload { messages: Message[] }
let dir: string = ''

export function initBridge(cache: string): boolean {
  dir = cache + '/luna.'
  return online()
}

export function online(): boolean {
  try {
    const stamp = JSON.parse(fs.readTextSync(dir + 'ready')) as Heartbeat
    return Math.abs(Date.now() - stamp.time) < 45000
  } catch (_) { return false }
}

function remove(path: string): void {
  try { if (fs.accessSync(path)) fs.unlinkSync(path) } catch (_) {}
}

export async function askLuna(body: string, valid: () => boolean, steps: string[] = []): Promise<string> {
  if (!online()) return ''
  const id = Date.now().toString()
  const payload: Question = {
    id: id, kind: steps.length ? 'device' : 'chat', steps: steps,
    messages: steps.length ? [] : (JSON.parse(body) as Payload).messages
  }
  try {
    const file = fs.openSync(dir + 'request', fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC)
    try { fs.writeSync(file.fd, JSON.stringify(payload)) } finally { fs.closeSync(file) }
    for (let i = 0; i < (steps.length ? 30 : 160); i++) {
      await new Promise<void>((resolve) => { setTimeout(() => { resolve() }, 500) })
      if (!valid()) return ''
      try {
        if (fs.accessSync(dir + 'response')) {
          const result = JSON.parse(fs.readTextSync(dir + 'response')) as Reply
          if (result.id === id) return result.reply.trim()
        }
      } catch (_) {} // File may still be arriving via hdc.
    }
  } catch (_) { return '' }
  finally {
    if (valid()) {
      remove(dir + 'request')
      remove(dir + 'response')
    }
  }
  return ''
}
