// Optional Android duo package. Build directly from the sources, never edit android/shared.
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import vm from 'node:vm'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out=resolve(process.argv[2])
const main='../entry/src/main/'
mkdirSync(out,{recursive:true})
function read(path){return readFileSync(path,'utf8').replaceAll('\r\n','\n')}
function core(name){return read(main+'ets/core/'+name+'.ts')}
function cut(text,start,end){
  const i=text.indexOf(start),j=text.indexOf(end,i+1)
  if(i<0||j<=i)throw Error('Missing source boundary: '+start)
  return text.slice(i,j)
}
function compile(s){return stripTypeScriptTypes(s).replace(/^import .+$/gm,'').replace(/^export /gm,'')}
const cast=`
const readers=[], mobileRoles=[0,1], mobileMask=3
function encounter(){return ''}
function nextMobileReader(){return -1}
`
const profiles=cut(core('Readers'),'export function characterProfile','export function readerSystem').replaceAll('紫晶龙角','珍珠白龙角和六瓣结发饰')
const original=core('Friends')
const friends=`
export const names=['霜星','蓝汐']
`+cut(original,'export function preference','export function bond')+`
function bond(){return '住在云海边的好伙伴，常常交换贝壳和宝石。'}
const looks=['珍珠白龙角、六瓣结发饰和小翅膀','海星帽和鲸尾']
`+original.slice(original.indexOf('export function sceneBody'))
const language=core('Language')
  .replace(/^\s*"小游戏":.*$/m,'')
  .replace(/^\s*"舞麟衣柜":.*$/m,'')
  .replace(/  "唐舞麟":.*?\n}/s,'}')
  .replace(/  \["Tang Wulin",.*?export function englishTopic/s,']\nconst questions:string[][]=[]\nexport function englishTopic')
  .replace(/Use English names \(Frost, Tide,.*?\)/,'Use English names (Frost, Tide)')
  .replace(', or 4 for Wulin and Gu Yue','')
const logic=[language,core('PetJournal'),core('ChatWindow'),core('Landmarks'),core('Motion'),core('RigData'),core('Skeleton'),core('PortraitMesh'),core('Playground'),
  friends,cast,profiles,core('Arithmetic'),core('Protocol').replace('唐舞麟|古月娜|克莱恩|奥黛丽|伦纳德|梅迪奇|',''),core('Billing'),
  read(main+'ets/pages/Whale.ets').split('@Component')[0]].map(compile).join('\n')
const app=read('src/main/assets/app.js')
  .replace(/^      pic.style.background='url\(faces21.png\).*$/m,
    "      pic.style.background='url(guest_'+slot+'.webp) no-repeat 0 0 / 800% 1600%'")
  .replace(/  }else if\(which==='skin'&&role===2\)\{[\s\S]*?(?=  }else if\(which==='skin'\)\{)/,'')
  .replace('每次相遇调用模型 2 次，舞麟和古月 4 次。','每次相遇调用模型 2 次。')
  .replace('5 characters and 7 built-in looks.','Frost and Tide.')
  .replace('支持 5 名角色、7 套内置造型。','支持龙娘霜星和鲸鱼娘蓝汐。')
new vm.Script(app)
assert.doesNotMatch(app,/faces21|suit_|舞麟|古月|StarArcade/)
assert.ok(app.includes('state.waterEnabled?[DEEP,GPT,WATER,LUNA,LOCAL]:[DEEP,GPT,LUNA,LOCAL]'))
assert.ok(app.includes('Luna · Water555'))
assert.ok(app.includes('portrait(ctx,sheet,nodes)'))
const ctx=vm.createContext({})
vm.runInContext(logic,ctx)
const run=code=>vm.runInContext(code,ctx)
assert.equal(run('mobileRoles.join()'),'0,1')
assert.equal(run('names.join()'),'霜星,蓝汐')
assert.equal(run('readers.length'),0)
assert.equal(run('mobileMask'),3)
for(const id of [0,1]){
  assert.equal(run('costume('+id+',2)'),7+id)
  assert.ok(run('enGreeting('+id+')'))
  const req=JSON.parse(run("requestBody(DEEP,defaultModel(DEEP),[],'你好',"+(id===1)+")"))
  assert.equal(req.model,'deepseek-flash')
  const cloud=JSON.parse(run("requestBody('Water555','gpt-6-luna',[],'你好',"+(id===1)+")"))
  assert.equal(cloud.model,'gpt-6-luna')
  assert.ok(cloud.messages[0].content.includes(id?'鲸鱼娘蓝汐':'小龙娘霜星'))
  assert.ok(req.messages[0].content.includes(id?'鲸鱼娘蓝汐':'小龙娘霜星'))
  const group=run('new Gathering(mobileMask,false)')
  group.tick(50,id,1023,400,740,108,30,740,true,false,30)
  assert.equal(group.members.map(p=>p.id).sort().join(),'0,1')
  assert.ok(JSON.parse(run("sceneBody(DEEP,'deepseek-flash',"+id+","+(1-id)+",[],'','')")).messages[0].content.includes('贝壳'))
}
for(const file of ['guest_7.webp','guest_8.webp','bones_7.png','bones_8.png','horizon.svg'])
  if(!process.argv.includes('--pixel')||!file.startsWith('bones_'))copyFileSync((file==='horizon.svg'?main+'resources/base/media/':'../tools/animation/duo/')+file,join(out,file))
for(const file of ['index.html','style.css','portrait.js'])copyFileSync('src/main/assets/'+file,join(out,file))
writeFileSync(join(out,'logic.js'),logic)
writeFileSync(join(out,'app.js'),app)
console.log('PASS duo: Frost and Tide only, two-way encounters, DeepSeek Flash and Water555 Luna profiles, joined portraits')

if(process.argv.includes('--pixel'))(await import('../characters/asuka/pixel/edition.mjs')).android(out)
