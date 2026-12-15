// Run on Node 24+ from the source checkout. Standalone packages include shared/.
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const base='../entry/src/main/'
mkdirSync('shared',{recursive:true})
for(const f of ['dragon.png','dragon_steps.png','whale.png','whale_steps.png','bookplate.png','guyue.png','amon.png','suit_0.png','suit_1.png','suit_2.png','faces21.png','horizon.svg',...Array.from({length:12},(_,n)=>'guest_'+n+'.webp')]){
  copyFileSync(base+'resources/base/media/'+f,'shared/'+f)
}
function script(name,part=false){
  let raw=readFileSync(base+'ets/'+name,'utf8')
  if(part) raw=raw.split('@Component')[0]
  return stripTypeScriptTypes(raw).replace(/^import .+$/gm,'').replace(/^export /gm,'')
}
const shared=['Motion','Playground','Friends','Readers','Arithmetic','Protocol'].map(n=>script('core/'+n+'.ts')).join('\n')
writeFileSync('shared/logic.js',shared+'\n'+script('pages/Whale.ets',true))
