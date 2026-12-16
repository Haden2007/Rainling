// Run on Node 24+ from the source checkout. Standalone packages include shared/.
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const base='../entry/src/main/'
mkdirSync('shared',{recursive:true})
for(const f of [...Array.from({length:12},(_,n)=>'bones_'+n+'.png'),'suit_0.png','suit_1.png','suit_2.png','faces21.png','horizon.svg',...Array.from({length:12},(_,n)=>'guest_'+n+'.webp')]){
  copyFileSync(base+'resources/base/media/'+f,'shared/'+f)
}
function script(name,part=false){
  let raw=readFileSync(base+'ets/'+name,'utf8')
  if(part) raw=raw.split('@Component')[0]
  // Keep Harmony-only UI strings out of the Android assets.
  if(name==='core/Language.ts')raw=raw.replace(/^\s*"小游戏"\s*:\s*"Games",\s*$/m,'')
  return stripTypeScriptTypes(raw).replace(/^import .+$/gm,'').replace(/^export /gm,'')
}
const shared=['Language','PetJournal','ChatWindow','Landmarks','Motion','RigData','Skeleton','PortraitMesh','Playground','Friends','MobileCast','Readers','Arithmetic','Protocol','Billing'].map(n=>script('core/'+n+'.ts')).join('\n')
writeFileSync('shared/logic.js',shared+'\n'+script('pages/Whale.ets',true))
