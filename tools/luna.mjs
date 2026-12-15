// Local simulator only. No network listener or exported account tokens.
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const run = promisify(execFile)
const hdc = process.env.RAINLING_HDC || 'hdc.exe'
const codex = process.env.RAINLING_CODEX || 'codex.exe'
const serial = process.argv[2] || '127.0.0.1:5555'
if (!/^127\.0\.0\.1:\d+$/.test(serial)) throw Error('Only local emulators are supported')
const bundle = 'com.rainling.skypet'
const cache = 'data/storage/el2/base/haps/entry/cache/'
const work = await mkdtemp(join(tmpdir(), 'rainling-'))
const pause = ms => new Promise(r=>setTimeout(r,ms))
const options = {cwd:work,windowsHide:true,timeout:5500,maxBuffer:1024*1024}
async function device(...args) {
  const result=await run(hdc,['-t',serial,...args],options)
  return result.stdout.trim()
}
async function deliver(file, value) {
  const path=join(work,file)
  await writeFile(path,JSON.stringify(value),'utf8')
  try {
    const out=await device('file','send','-b',bundle,path,cache+file)
    if (!out.includes('FileTransfer finish')) throw Error('Unable to deliver to emulator')
  } finally { await rm(path,{force:true}) }
}
const args=['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only',
  '--disable','apps','--disable','shell_tool','--disable','unified_exec','--disable','image_generation',
  '--disable','multi_agent','-c','web_search="disabled"','-c','model_reasoning_effort="low"',
  '-c','approval_policy="never"','-m','gpt-6-luna']
const servers=JSON.parse((await run(codex,['mcp','list','--json'],{...options,timeout:20000})).stdout)
for (const s of servers) {
  if (!/^[\w-]+$/.test(s.name)) throw Error('Unknown MCP configuration')
  args.push('-c','mcp_servers.'+s.name+'={command="codex.exe",enabled=false}')
}
function talk(messages) {
  const content=messages.slice(-12).map(m=>({role:m.role,content:String(m.content).slice(0,2200)}))
  return new Promise((resolve,reject)=>{
    const child=spawn(codex,[...args,'-'],{cwd:work,windowsHide:true,stdio:['pipe','pipe','ignore'],timeout:70000})
    let result=''
    child.stdout.setEncoding('utf8').on('data',s=>{result+=s})
    child.on('error',reject)
    child.on('close',code=>code || !result.trim()?reject(Error('Luna unavailable')):resolve(result.trim().slice(0,4000)))
    child.stdin.on('error',()=>{})
    child.stdin.end('仅作为桌宠进行纯文本聊天。禁止使用工具、访问文件或执行命令。以下 JSON 为对话，第一条是角色扮演设定。只输出角色的简短回复和动作前缀。\n'+JSON.stringify(content))
  })
}
let last='', failures=0, active=true, heartbeat=0
process.on('SIGINT',()=>{active=false})
process.on('SIGTERM',()=>{active=false})
try {
  while(active) {
    try {
      if(Date.now()-heartbeat>20000) {
        await deliver('luna.ready',{time:Date.now()})
        heartbeat=Date.now()
      }
      const input=await device('shell','-b',bundle,'cat',cache+'luna.request')
      if(input.includes('[Fail]')) throw Error('offline')
      failures=0
      if(input.startsWith('{') && input.length<65536) {
        const q=JSON.parse(input)
        if(q.id!==last && /^\d{13}$/.test(q.id) && Math.abs(Date.now()-Number(q.id))<20000 && Array.isArray(q.messages)) {
          last=q.id
          let reply=''
          try { reply=await talk(q.messages) } catch { console.warn('Luna request failed') }
          await deliver('luna.response',{id:q.id,reply})
          console.log(reply?'Luna replied':'Luna unavailable')
        }
      }
    } catch { failures++ }
    if(failures>12) break
    await pause(1250)
  }
} finally { await rm(work,{recursive:true,force:true}) }
