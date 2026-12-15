// ADB debug companion for a single emulator. No listening sockets or app credentials.
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const run=promisify(execFile)
const serial=process.argv[2]||'emulator-5574'
if(!/^emulator-\d+$/.test(serial)) throw Error('Select an emulator')
const codex=process.env.RAINLING_CODEX||'codex.exe'
const adb=join(process.env.ANDROID_HOME,'platform-tools','adb.exe')
const work=await mkdtemp(join(tmpdir(),'rainling-android-'))
const options={cwd:work,windowsHide:true,timeout:5500,maxBuffer:1024*1024}
const shell=['-s',serial,'shell','run-as','com.rainling.skypet']
async function read(){
  return (await run(adb,[...shell,'cat','cache/luna.request'],options)).stdout
}
function write(file,data=''){
  return new Promise((resolve,reject)=>{
    const cmd="run-as com.rainling.skypet sh -c 'cat > cache/"+file+".new && mv cache/"+file+".new cache/"+file+"'"
    const proc=spawn(adb,['-s',serial,'shell','-T',cmd],{...options,stdio:['pipe','ignore','ignore']})
    proc.on('close',code=>code?reject(Error('offline')):resolve())
    proc.on('error',reject)
    proc.stdin.on('error',()=>{})
    proc.stdin.end(data)
  })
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
function conversation(messages) {
  // Bound old dialogue separately so a long local profile always reaches Luna intact.
  const [first,...rest]=messages
  if(first?.role!=='system'||typeof first.content!=='string'||!first.content.trim())throw Error('Missing local character')
  const turns=rest.slice(-11).filter(m=>m.role==='user'||m.role==='assistant')
  return [{role:'system',content:first.content},...turns.map(m=>({role:m.role,content:String(m.content).slice(0,2200)}))]
}
async function talk(messages) {
  const content=conversation(messages)
  return new Promise((resolve,reject)=>{
    const child=spawn(codex,[...args,'-'],{cwd:work,windowsHide:true,stdio:['pipe','pipe','ignore'],timeout:70000})
    let result=''
    child.stdout.setEncoding('utf8').on('data',s=>{result+=s})
    child.on('error',reject)
    child.on('close',code=>code || !result.trim()?reject(Error('Luna unavailable')):resolve(result.trim().slice(0,4000)))
    child.stdin.on('error',()=>{})
    child.stdin.end('你为桌宠生成对话和动作。禁止使用工具、读取文件、执行命令。遵循第一条角色设定。设备操作已由本地模块单独处理。禁止声称执行了操作。以下为对话 JSON。\n'+JSON.stringify(content))
  })
}
let last='',fail=0,heartbeat=0
try {
  while(fail<10){
    try{
      if(Date.now()-heartbeat>12000){await write('luna.ready');heartbeat=Date.now()}
      fail=0
      const raw=await read().catch(()=>'')
      if(raw&&raw.length<160000){
        const q=JSON.parse(raw)
        if(q.id!==last&&/^\d{13}$/.test(q.id)&&Math.abs(Date.now()-Number(q.id))<20000&&Array.isArray(q.messages)){
          last=q.id
          const content=await talk(q.messages).catch(()=>'')
          const result=content?JSON.stringify({choices:[{message:{content}}]}):'0'
          await write('luna.response',JSON.stringify({id:q.id,result}))
          console.log(content?'Luna replied':'Luna unavailable')
        }
      }
    }catch{fail++}
    await new Promise(resolve=>setTimeout(resolve,1200))
  }
}finally{await rm(work,{recursive:true,force:true})}
