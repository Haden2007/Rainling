// Stage a separately signed build. Never edit the full edition or share its signing profile.
import {cpSync,copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const pixel=process.argv.includes('--pixel')
const phone=pixel&&process.argv.includes('--phone')
const root=resolve(phone?'build/RainlingPhone':pixel?'build/RainlingPixel':'build/RainlingDuo')
const src='entry/src/main/ets/', core=src+'core/', pages=src+'pages/'
const read=f=>readFileSync(root+'/'+f,'utf8').replaceAll('\r\n','\n')
const save=(f,s)=>writeFileSync(root+'/'+f,s)
const patch=(f,fn)=>save(f,fn(read(f)))
for(const dir of ['entry','tools'])mkdirSync(root+'/'+dir,{recursive:true})
for(const name of ['AppScope','hvigor','oh-package.json5','hvigorfile.ts','entry/src','entry/build-profile.json5','entry/hvigorfile.ts','entry/oh-package.json5','tools/devecocli.cmd']){
  cpSync(name,root+'/'+name,{recursive:true,filter:path=>basename(path)!=='rainling_default.bin'})
}
if(!existsSync(root+'/build-profile.json5'))copyFileSync('build-profile.example.json5',root+'/build-profile.json5')
patch('tools/devecocli.cmd',s=>s.replace(/set "PROJECT_PATH=.*"/,'set "PROJECT_PATH=%CD%"').replaceAll('\n','\r\n'))
patch('AppScope/app.json5',s=>s.replace('"com.rainling.skypet"','"com.rainling.skypet.duo"'))
patch('AppScope/resources/base/element/string.json',s=>s.replaceAll('Rainling','Rainling Duo'))
patch('entry/build-profile.json5',s=>{
  const config=JSON.parse(s)
  const excludes=config.buildOption.resOptions.ignoreResourcePattern
  for(const n of [0,1,9,10,11])excludes.push('**/bones_'+n+'.png','**/guest_'+n+'.webp')
  for(const name of ['faces21','guyue','suit_0','suit_1','suit_2'])excludes.push('**/'+name+'.png')
  return JSON.stringify(config,null,2)
})
save(core+'MobileCast.ts',[
  'export const mobileRoles:number[]=[0,1]',
  'export const mobileMask:number=3',
  'export function mobileReader(index:number):boolean{return false}',
  'export function nextMobileReader(index:number):number{return -1}'
].join('\n'))
patch(core+'Roam.ets',s=>s.replace(' * 0.72)',' * 0.28)'))
patch(pages+'RigCanvas.ets',s=>s.replace('[0,1,7,8,9,10,11]','[7,8]')
  .replace(/\[\$r\('app.media.(bones|guest)_0'\).*?\]/g,(_,kind)=>"[$r('app.media."+kind+"_7'),$r('app.media."+kind+"_8')]"))
patch(pages+'Portrait.ets',s=>s.replace(/      Image\([\s\S]+?(?=    \}.width)/,
  "      Image(this.index===1?$r('app.media.guest_8'):$r('app.media.guest_7')).width(this.side*8).height(this.side*16)\n        .objectFit(ImageFit.Fill).draggable(false)\n"))
patch(pages+'Index.ets',s=>s
  .replace(/          } else if \(this.panel === '舞麟衣柜'\) \{[\s\S]*?(?=          } else if \(this.panel === '换装'\))/,'')
  .replace(/^.*this.panel = '舞麟衣柜'.*\n/m,'')
  .replace('5 characters and 7 built-in looks.','Frost and Tide.')
  .replace('支持 5 名角色、7 套内置造型。','支持龙娘霜星和鲸鱼娘蓝汐。')
  .replace('每次相遇请求 2 次，舞麟和古月 4 次。','每次相遇请求 2 次。')
  .replaceAll('Rainling ·','Rainling Duo ·'))
function section(s,start,end){
  const a=s.indexOf(start),b=s.indexOf(end,a+1)
  assert.ok(a>=0&&b>a,start)
  return s.slice(a,b)
}
patch(core+'Readers.ts',s=>section(s,'export class Scene','const voices')+
  section(s,'export class Reader','export const readers').replace(/this.notes = notes .*/,'this.notes = notes')+
  "export const readers:Reader[]=[]\nexport function activeReader():number{return -1}\n"+
  section(s,'export function characterProfile','export function readerSystem')+
  ['encounter(a:number,b:number,previous:string)','readerSystem(index:number,prompt:string="",previous:string="")',
    'readerReply(index:number,prompt:string,variation:number,previous:string="")','readerIdle(index:number,turn:number)']
  .map(sig=>"export function "+sig+":string{return ''}").join('\n'))
patch(core+'Friends.ts',s=>s.slice(0,s.indexOf('export const names'))+
  "export const names:string[]=['霜星','蓝汐']\n"+section(s,'export function preference','export function bond')+
  "export function bond(a:number,b:number):string{return '住在云海边的好伙伴，常常交换贝壳和宝石。'}\n"+
  "const looks:string[]=['紫晶龙角和小翅膀','海星帽和鲸尾']\n"+s.slice(s.indexOf('export function sceneBody')))
patch(core+'Language.ts',s=>s.replace(/  "唐舞麟":.*?\n}/s,'}')
  .replace(/  \["Tang Wulin",.*?export function englishTopic/s,']\nconst questions:string[][]=[]\nexport function englishTopic')
  .replace(/Use English names \(Frost, Tide,.*?\)/,'Use English names (Frost, Tide)')
  .replace(', or 4 for Wulin and Gu Yue',''))
patch(core+'Protocol.ts',s=>s.replace('唐舞麟|古月娜|克莱恩|奥黛丽|伦纳德|梅迪奇|',''))
assert.equal(JSON.parse(read('AppScope/app.json5')).app.bundleName,'com.rainling.skypet.duo')
for(const f of ['Readers.ts','Friends.ts'])patch(core+f,s=>s.replaceAll('紫晶龙角和小翅膀','珍珠白龙角、六瓣结发饰和小翅膀'))
for(const f of ['guest_7.webp','guest_8.webp','bones_7.png','bones_8.png'])
  copyFileSync('tools/animation/duo/'+f,root+'/entry/src/main/resources/base/media/'+f)
assert.doesNotMatch(read(pages+'RigCanvas.ets'),/(bones|guest)_(0|1|9)/)
assert.doesNotMatch(read(pages+'Index.ets')+read(core+'Readers.ts'),/舞麟|古月|StarGame/)
if(pixel){
  copyFileSync('tools/check-arkts.mjs',root+'/tools/check-arkts.mjs')
  patch('AppScope/app.json5',s=>s.replace('com.rainling.skypet.duo','com.rainling.skypet.pixel').replace('20908','21105').replace('2.9.8','2.11.5'))
  patch('AppScope/resources/base/element/string.json',s=>s.replaceAll('Rainling Duo','Rainling Pixel'))
  if(phone){
    // Install in-place on phones running the original bundle. Keep Pixel on tablets separate.
    patch('AppScope/app.json5',s=>s.replace('com.rainling.skypet.pixel','com.rainling.skypet'))
    patch('AppScope/resources/base/element/string.json',s=>s.replaceAll('Rainling Pixel','Rainling'))
    copyFileSync('build-profile.json5',root+'/build-profile.json5')
  }
  if(!process.argv.includes('--config'))(await import('../characters/asuka/pixel/edition.mjs')).harmony(root)
  if(phone){
    // Legacy ids 0/1 meant Frost/Tide, now 3/4. Migrate the team only once.
    patch(core+'Skin.ets',s=>s.replace("    const reader = prefs.getSync",`
    if(prefs.getSync('phonePixelCast',false)!==true){
      const whale=prefs.getSync('whaleActive',false)===true
      const oldMask=prefs.getSync('mask',0) as number
      prefs.putSync('reader',whale?2:1)
      prefs.putSync('mask',(oldMask&3)<<3)
      for(const field of ['journal','taste']){
        for(let i=0;i<2;i++){
          const prior=prefs.getSync(field+i,'') as string
          const archived=prefs.getSync(field+(i+3),'') as string
          if(archived)prefs.putSync('legacy_'+field+(i+3),archived)
          prefs.putSync(field+(i+3),prior)
          prefs.putSync(field+i,'')
        }
      }
      prefs.putSync('phonePixelCast',true)
      prefs.flushSync()
    }
    const reader = prefs.getSync`))
  }
}
console.log(pixel?'Pixel staged':'Rainling Duo staged')
