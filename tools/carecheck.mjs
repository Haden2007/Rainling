// Apply the same boundary checks to the HarmonyOS source and the Android Duo bundle.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { strict as check } from 'node:assert'
import vm from 'node:vm'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const shared=stripTypeScriptTypes(read('entry/src/main/ets/core/PetJournal.ts')).replace(/^export /gm,'')
for(const js of [shared,read('android/build/mascots/generated/mascotAssets/logic.js')]){
  const {DuoCopy,PetJournal,quietReason,quietText}=vm.runInNewContext(js+'\n;({DuoCopy,PetJournal,quietReason,quietText})')
  const a=new PetJournal(),b=new PetJournal()
  a.put('一起去看海')
  b.put('喜欢柠檬茶')
  a.pin(0)
  a.meet(1)
  b.meet(0)
  const data=new DuoCopy().capture(a,b,'少用表情','简洁')
  a.put('备份后更新')
  const copy=new DuoCopy()
  check.ok(copy.read(data))
  check.equal(new PetJournal(copy.books[0]).notes[0].text,'一起去看海')
  check.equal(new PetJournal(copy.books[1]).notes[0].text,'喜欢柠檬茶')
  check.equal(new PetJournal(copy.books[0]).notes[0].pinned,true)
  check.equal(copy.styles[0],'少用表情')
  for(const bad of ['{}',data.slice(0,-10),data.replace('少用表情','password'),data.replace('喜欢柠檬茶','密钥'),data.replace('"version":1','"version":99')])check.equal(new DuoCopy().read(bad),false)
  check.equal(quietReason(1500,10,9,1499),1)
  check.equal(quietReason(1500,10,9,1500),0)
  check.equal(quietReason(0,10,10),2)
  check.equal(quietReason(0,0,900),0)
  check.match(quietText(0,30,32,false),/已达预算/)
  check.match(quietText(0,30,32,true),/Limit reached/)
}
console.log('PASS both journals, snapshot isolation, damaged backups, focus expiry, budget threshold in both runtimes')
