// Read only the selected local device's launcher after explicit opt-in in Rainling.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {pathToFileURL} from 'node:url'
const run=promisify(execFile)
const hdc=process.env.RAINLING_HDC||'hdc.exe'
const bundle='com.rainling.skypet',cache='data/storage/el2/base/haps/entry/cache/desk.'
const readBounds="set -e; umask 077; d=$(mktemp -d /data/local/tmp/rlDesk.XXXXXX); f=$d/home.json; trap 'rm -f \"$f\"; rmdir \"$d\"' EXIT; uitest dumpLayout -i -b com.ohos.sceneboard -p \"$f\" >/dev/null; if grep -q '\"id\":\"SCBDesktop_Flex_Desktop\"' \"$f\"; then grep -o '\"bounds\"[^}]*' \"$f\" | grep -E '\"id\":\"(AppIcon_Image_|FolderComponent_group_|ContractedFolder_background_|ExpandedFolder_background_|FolderIcon_)' | grep '\"visible\":\"true\"' | sed -n 's/.*\"origBounds\":\"\\(\\[[0-9,]*\\]\\[[0-9,]*\\]\\)\".*/\\1/p' | head -n 500; fi"

export function iconBoxes(data,minSide){
  const icons=[],seen=new Set()
  for(const line of data.split(/\r?\n/)){
    if(seen.has(line)||!/^\[\d{1,5},\d{1,5}\]\[\d{1,5},\d{1,5}\]$/.test(line))continue
    const box=line.match(/\d+/g).map(Number)
    if(Math.min(box[2]-box[0],box[3]-box[1])<minSide)continue
    seen.add(line);icons.push(box)
    if(icons.length===100)break
  }
  return icons
}
export function activeRequest(text,now){
  const [stamp,session,side]=text.split(' ').map(Number)
  return Number.isSafeInteger(stamp)&&Math.abs(now-stamp)<2100&&Number.isSafeInteger(session)&&session>0&&
    Number.isInteger(side)&&side>=22&&side<=220?{session,side}:null
}
async function serve(serial){
  if(!/^127\.0\.0\.1:\d+$/.test(serial)){
    if(!/^[A-Za-z0-9_-]{6,64}$/.test(serial))throw Error('Select a local device')
    const targets=await run(hdc,['list','targets','-v'],{windowsHide:true,timeout:5000})
    if(!targets.stdout.split(/\r?\n/).some(row=>row.trim().split(/\s+/).slice(0,3).join(' ')===serial+' USB Connected'))
      throw Error('Connect the selected USB device and approve debugging')
  }
  async function shell(...args){
    const {stdout}=await run(hdc,['-t',serial,'shell',...args],{windowsHide:true,timeout:6000,maxBuffer:36000})
    if(/\[Fail\]|device not found|connect failed/i.test(stdout))throw Error('HDC unavailable')
    return stdout.trim()
  }
  const app=command=>shell('-b',bundle,command)
  let misses=0,lastReady=0
  while(misses<8){
    let delay=980
    try{
      const now=Date.now()
      const ping=now-lastReady>4000
      const msg=await app((ping?'date +%s%3N > '+cache+'ready; ':'')+'date +%s%3N; if test -f '+cache+'on;then cat '+cache+'on; fi')
      const [clock,request='']=msg.split(/\r?\n/)
      if(!/^\d{13}$/.test(clock))throw Error('Device unavailable')
      if(ping)lastReady=now
      const active=activeRequest(request,Number(clock))
      if(active){
        const data=await shell(readBounds)
        const icons=iconBoxes(data,active.side)
        const tail=JSON.stringify(icons).slice(1,-1)
        const packet='"[[$(date +%s%3N),'+active.session+']'+(tail?','+tail:'')+']"'
        await app('if test -f '+cache+'on && grep -q " '+active.session+' " '+cache+'on;then echo '+packet+' > '+cache+'boxes;fi')
        delay=360
      }
      misses=0
    }catch{misses++}
    await new Promise(r=>setTimeout(r,delay))
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await serve(process.argv[2]||'127.0.0.1:5555')
