import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const source=f=>readFileSync(new URL(f,import.meta.url),'utf8')
new vm.Script(source('src/main/assets/app.js'))
const ctx=vm.createContext({})
vm.runInContext(source('shared/logic.js'),ctx)
const roles=vm.runInContext('readers',ctx)
assert.equal(roles.length,6)
roles.forEach((r,i)=>{
  assert.equal(r.scenes.length,7)
  for(const s of r.scenes){
    assert.equal(ctx.readerReply(i,s.question,0),s.reply)
    assert.equal(ctx.readerReply(i,'然后呢',0,s.question),s.follow)
    assert.ok(ctx.readerSystem(i,s.question).includes(s.reply))
    assert.equal(ctx.directPlan(s.question).length,0)
  }
})
assert.equal(ctx.directPlan('请帮我打开计算器并查看电量').join(','),'calculator,battery')
assert.equal(ctx.directPlan('不要打开计算器').length,0)
assert.equal(ctx.suggestedApp('帮我唤起计算器'),'calculator')
assert.equal(ctx.calculate('12*34'),'408')
assert.equal(ctx.calculate('1/0'),'除数不能为零')
assert.equal(ctx.sheetRows(1536,2288),11)
assert.equal(ctx.sheetRows(1536,1872),9)
for(const custom of [true,false]){
  const m=vm.runInContext('new Motion()',ctx)
  for(let n=0;n<2400;n++){
    m.tick(50,240,108,true,custom,6)
    assert.ok(m.x>=0&&m.x<=1&&m.frame>=0&&m.frame<(custom?28:12))
    if(n%300===0)m.tap()
  }
}
console.log('PASS  shared motion, six characters, 42 topics and follow-ups, native commands, calculator')
