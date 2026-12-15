// Local HarmonyOS emulator fallback. Only a fresh opt-in heartbeat can trigger a launcher query.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)
const serial=process.argv[2]||'127.0.0.1:5555'
if(!/^127\.0\.0\.1:\d+$/.test(serial))throw Error('Only local emulators are supported')
const hdc=process.env.RAINLING_HDC||'hdc.exe'
const bundle='com.rainling.skypet',cache='data/storage/el2/base/haps/entry/cache/desk.'
async function shell(...args){
 const {stdout}=await run(hdc,['-t',serial,'shell',...args],{windowsHide:true,timeout:5000,maxBuffer:10000})
 return stdout.trim()
}
const readBounds="set -e; f=/data/local/tmp/rainPlay22_$.json; trap 'rm -f \"$f\"' EXIT; uitest dumpLayout -i -b com.ohos.sceneboard -p \"$f\" >/dev/null; if grep -q '\"id\":\"SCBDesktop_Flex_Desktop\"' \"$f\"; then grep -o '\"bounds\"[^}]*' \"$f\" | grep -E '\"id\":\"(AppIcon_Image_|[^\"]*[Ff]older[^\"]*)' | grep '\"visible\":\"true\"' | sed -n 's/.*\"origBounds\":\"\\(\\[[0-9,]*\\]\\[[0-9,]*\\]\\)\".*/\\1/p' | head -n 100; fi"
let misses=0
while(misses<10){
 let delay=1150
 try{
   const request=Number(await shell('-b',bundle,'cat',cache+'on'))
   if(Number.isFinite(request)&&Math.abs(Date.now()-request)<2100){
     const data=await shell(readBounds)
     const icons=data.split(/\r?\n/).filter(x=>/^\[\d+,\d+\]\[\d+,\d+\]$/.test(x)).map(x=>x.match(/\d+/g).map(Number))
     const packet=JSON.stringify([[Date.now()],...icons])
     await shell('-b',bundle,"echo '"+packet+"' > "+cache+'boxes')
     delay=340
   }
   misses=0
 }catch{misses++}
 await new Promise(r=>setTimeout(r,delay))
}
