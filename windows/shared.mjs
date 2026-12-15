import {stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const shared=['Language','Motion','RigData','Skeleton','Playground','Friends','Readers','Arithmetic','Protocol','Billing'].map(name=>{
 const src=readFileSync('../entry/src/main/ets/core/'+name+'.ts','utf8')
 return stripTypeScriptTypes(src).replace(/^import .+$/gm,'').replace(/^export /gm,'')
}).join('\n')
const code=shared+'\nif(typeof module!=="undefined") module.exports={endpoint,defaultModel,apiReceipt,addReceipt,names,tr};\n'
new Function(code)
writeFileSync(join(process.argv[2],'logic.js'),code)
