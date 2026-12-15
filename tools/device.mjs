// Only explicit user instructions are routed here. Only fixed HDC operations are supported.
const apps = new Map([
  ['calculator', '计算器'], ['clock','时钟'], ['calendar','日历'], ['settings','设置'],
  ['filemanager','文件管理'], ['notepad','备忘录'], ['browser','浏览器']
])
const wait = ms => new Promise(r => setTimeout(r,ms))
const calcPattern = /^calc:([0-9]{1,6}(?:\.[0-9]{1,3})?)([+*/-])([0-9]{1,6}(?:\.[0-9]{1,3})?)$/
const buttons = new Map([['.',11],['+',12],['/',13],['*',14],['-',15]])
export function validStep(step) {
  return typeof step==='string' && (apps.has(step) || ['home','back','up','down','battery'].includes(step) ||
    (step.length<=20 && calcPattern.test(step)))
}
async function launch(device,name) {
  const pkg='com.huawei.hmos.'+name
  const entry=name==='settings' ? pkg+'.MainAbility' : name==='calculator' ? 'CalculatorAbility' :
    name==='clock' ? pkg+'.phone' : 'MainAbility'
  let output=await device('shell','aa','start','-b',pkg,'-a',entry)
  if(!output.includes('start ability successfully') && output.includes('10104001')) {
    output=await device('shell','aa','start','-b',pkg,'-A','ohos.want.action.home')
  }
  if(!output.includes('start ability successfully')) throw Error('launch')
  for(let tries=0;tries<8;tries++){
    await wait(400)
    const dump=await device('shell','aa','dump','-a')
    const missions=dump.split('ExtensionRecords:')[0].split('Mission ID')
    if(missions.some(part=>part.includes('bundle name ['+pkg+']') && /\n\s*state #FOREGROUND/.test(part))) return
  }
  throw Error('not foreground')
}
function flatten(tree, result=[]) {
  if(tree.attributes) result.push(tree.attributes)
  for(const node of tree.children||[]) flatten(node,result)
  return result
}
async function calculatorUI(device) {
  const path='/data/local/tmp/rainling_calc_controls.json'
  const out=await device('shell','uitest','dumpLayout','-b','com.huawei.hmos.calculator','-p',path)
  if(!out.includes('saved to')) throw Error('calculator not available')
  try { return flatten(JSON.parse(await device('shell','cat',path))) }
  finally { await device('shell','rm','-f',path) }
}
async function arithmetic(device,step) {
  await launch(device,'calculator')
  const nodes=await calculatorUI(device)
  const field=nodes.find(n=>n.id==='id_global_exp')
  if(!field || field.text) return '计算器已有内容或不可用，已停止输入。'
  const expression=step.slice(5)
  const keys=[...expression].map(ch=>{
    const id=buttons.has(ch)?buttons.get(ch):Number(ch)
    const node=nodes.find(n=>n.id==='keyCode_'+id && n.type==='Button' && String(n.clickable)==='true')
    const bounds=node?.bounds.match(/^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/)
    if(!bounds) throw Error('missing button')
    const [,x,y,r,b]=bounds.map(Number)
    return [Math.floor((x+r)/2),Math.floor((y+b)/2)]
  })
  let size=''
  for(const [x,y] of keys) {
    const windows=await device('shell',"hidumper -s WindowManagerService -a '-a'")
    const focus=windows.match(/Focus window:\s*(\d+)/)?.[1]
    const calc=windows.match(/^calculator\d*\s+\d+\s+\d+\s+(\d+)\s+[^\[]*(\[.*?\])/m)
    if(!focus || calc?.[1]!==focus || (size && size!==calc[2])) throw Error('window changed')
    size=calc[2]
    const pet=windows.match(/^RainlingPet[^\[]*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/m)
    if(pet){
      const [,l,t,w,h]=pet.map(Number)
      if(x>=l && x<l+w && y>=t && y<t+h) return '桌宠挡住了按键，请移开后重试。'
    }
    const response=await device('shell','uitest','uiInput','click',String(x),String(y))
    if(!response.includes('No Error')) throw Error('input')
  }
  const final=await calculatorUI(device)
  const value=final.find(n=>n.id==='id_global_exp')?.text || ''
  const normalized=value.replace(/[\s,]/g,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-')
  return normalized===expression ? '已在计算器输入 '+expression+'，可以查看结果。' : '计算器已打开，未能确认完整算式。'
}

export async function runPlan(steps,device) {
  if(!Array.isArray(steps) || !steps.length || steps.length>3 || !steps.every(validStep)) return '操作不在支持范围内。'
  const done=[]
  for(const op of steps) {
    try {
      if(apps.has(op)){
        await launch(device,op)
        done.push('已打开'+apps.get(op))
      } else if(op==='battery') {
        const info=await device('shell',"hidumper -s 3302 -a '-i'")
        const percent=info.match(/capacity:\s*(\d{1,3})/)?.[1]
        if(!percent) throw Error('battery')
        done.push('当前电量 '+percent+'%')
      } else if(op.startsWith('calc:')){
        const result=await arithmetic(device,op)
        done.push(result)
        if(!result.startsWith('已在')) break
      } else {
        const args=op==='home'||op==='back' ? ['keyEvent',op==='home'?'Home':'Back'] :
          ['dircFling',op==='down'?'2':'3','1100']
        const out=await device('shell','uitest','uiInput',...args)
        if(!out.includes('No Error')) throw Error('navigation')
        done.push(({home:'已回到桌面',back:'已发送返回操作',up:'已向上翻页',down:'已向下翻页'})[op])
        await wait(450)
      }
    } catch { done.push('系统未确认操作成功，已停止后续步骤。');break }
  }
  return done.join('，')
}
