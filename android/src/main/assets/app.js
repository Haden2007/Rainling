'use strict'
const $=id=>document.getElementById(id)
const floating=Phone.floating()
let state, mem, role=-1, reader, page='', topic=0, stageMode='pet', side=108, trackWidth=0
let held=false,pressing=false, timer, localText='', pending=null, motion=new Motion(), art={}, skinVersion=0
let last=performance.now(), lastPaint='', variation=0, oldSize=0
const canvas=document.createElement('canvas'), c=canvas.getContext('2d')
canvas.width=canvas.height=418
document.body.classList.toggle('float',floating)
$(floating?'pet':'stage').append(canvas)
const num=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const pick=(a)=>a[(variation++)%a.length]
function getImg(name){
  const i=new Image()
  i.onload=()=>lastPaint=''
  i.src=name
  return i
}
function loadArt(){
  if(reader)art={still:getImg('guest_'+(role-2)+'.webp')}
  else if(state.skin)art={skin:getImg('skin'+role+'?v='+skinVersion)}
  else{
    const prefix=role?'whale':'dragon'
    art={still:getImg(prefix+'.png'),move:getImg(prefix+'_steps.png')}
  }
  lastPaint=''
}
function tile(img,col,row,cols,rows,x=0,y=0,w=418,h=418){
  if(!img?.naturalWidth)return
  const a=img.naturalWidth/cols,b=img.naturalHeight/rows
  c.drawImage(img,a*col,b*row,a,b,x,y,w,h)
}
function piece(img,col,row,x,y,w,h,angle=0,dy=0){
  if(!img?.naturalWidth)return
  const k=img.naturalWidth/1254
  c.save()
  c.translate(x+w/2,y+dy);c.rotate(angle*Math.PI/180)
  c.drawImage(img,(col*418+x)*k,(row*418+y)*k,w*k,h*k,-w/2,0,w,h)
  c.restore()
}
function lifted(beat){
  c.save()
  c.translate(209,80+2*Math.cos(beat));c.rotate(.12*Math.sin(beat/2));c.scale(.88,.88);c.translate(-209,-67)
  const cut=role?336:334, left=role?192:204, knee=role?333:331, w=role?37:33
  const kick=18*Math.sin(beat)
  piece(art.move,2,0,0,cut,left,79)
  piece(art.move,2,0,left+w*2,cut,418-left-w*2,79)
  piece(art.move,2,0,left,knee,w,78,14+kick)
  piece(art.move,2,0,left+w,knee,w,78,-14+kick)
  piece(art.move,2,0,0,0,418,cut+1)
  c.restore()
  c.fillStyle='#ffc44b';c.font='54px sans-serif';c.fillText('✦',15,65+9*Math.cos(beat))
}
function draw(now){
  const f=motion.frame
  const guest=reader?motion.guestFrame(held,role===8):0
  const key=reader?'guest'+guest+motion.mirror:held?now:role===1&&motion.walking?motion.cycle:f+'-'+motion.mirror
  if(lastPaint===key)return
  lastPaint=key;c.clearRect(0,0,418,418)
  if(reader){
    c.save()
    if(motion.mirror&&role!==8){c.translate(418,0);c.scale(-1,1)}
    tile(art.still,guest%8,Math.floor(guest/8),8,10)
    c.restore()
    return
  }
  if(art.skin){
    const rows=sheetRows(art.skin.naturalWidth,art.skin.naturalHeight)
    if(rows)tile(art.skin,f%8,Math.floor(f/8),8,rows,16,0,386,418)
    return
  }
  if(held){lifted(now*Math.PI/240);return}
  c.save()
  if(motion.mirror){c.translate(418,0);c.scale(-1,1)}
  const feet=role?[405,405,405,392,393,394,396,396,394,402,392,401]:[403,403,403,396,396,395,394,394,393,401,397,401]
  const whale=role===1&&motion.walking
  c.translate(0,(floating?417:405)-(whale?394:feet[f]))
  if(whale){
    const t=motion.cycle,b=bounce(t)
    drawLeg(c,t+.5,false,b);drawLeg(c,t,true,b)
    piece(art.move,1,1,0,0,418,312,0,b);piece(art.move,1,1,0,311,206,42,0,b)
  }else tile(f>=3?art.move:art.still,f%3,Math.floor(f%9/3),3,3)
  c.restore()
}
function frame(){
  const now=performance.now(),dt=now-last;last=now
  if(document.hidden||(!floating&&page&&page!=='size'))return
  if(!floating){
    const stage=page==='size'?$('preview'):$('stage')
    if(!stage||!stage.offsetWidth)return
    side=page==='size'?Math.round(108*state.size/100):Math.min(stage.offsetHeight-3,stage.offsetWidth*.65,reader?156:215)
    trackWidth=Math.max(0,stage.offsetWidth-side)
  }
  if(oldSize!==side){
    canvas.style.width=canvas.style.height=side+'px';oldSize=side
  }
  const walk=state.walk&&!held&&!pressing&&stageMode==='pet'&&!page
  motion.tick(dt,trackWidth,side,walk,!!art.skin,state.auto&&mem.gap||state.gap)
  if(!floating)canvas.style.left=Math.round(trackWidth*(page?0.5:motion.x))+'px'
  else if(motion.walking)Phone.move(motion.x)
  draw(now)
}
function geometry(data){
  if(!floating||!data)return
  const [mode,s,e,left,track,x]=data.split(',')
  stageMode=mode;side=+s;trackWidth=+track;motion.x=+x
  $('pet').style.left=left+'px'
  $('pet').style.width=$('pet').style.height=s+'px'
  document.body.style.setProperty('--extra',e+'px')
  if(mode!=='chat')$('input').blur()
  $('talk').hidden=mode!=='chat'
  $('bubble').hidden=mode!=='bubble'
  $('calculator').hidden=mode!=='calc'
  $('composer').hidden=mode!=='chat'
  if(mode==='bubble'){clearTimeout(timer);timer=setTimeout(()=>{if(stageMode==='bubble')Phone.mode('pet')},12000)}
  frame()
}
function nameOf(id){return id<2?['霜星','蓝汐'][id]:readers[id-2].name}
function greeting(){return reader?.greeting||(role?'我是蓝汐，来听听海里的悄悄话？':'我叫霜星。要一起去云上散步吗？')}
function sync(){
  const old=state
  state=JSON.parse(Phone.state())
  mem=state.mem
  mem.books??={}
  mem.lines??={}
  if(role!==state.role){
    role=state.role;reader=readers[role-2];topic=variation=0;localText=''
    $('input').value=''
    motion=new Motion()
    if(floating)geometry(Phone.geometry())
  }
  if(old?.role!==role||old?.skin!==state.skin)loadArt()
  if(pending&&pending.gen!==state.generation)pending=null
  const text=state.busy?'正在处理…':localText||mem.lines[role]||greeting()
  for(const id of ['speech','say','bubble'])if($(id).textContent!==text){$(id).textContent=text;$(id).scrollTop=0}
  document.body.style.setProperty('--brand',reader?.accent||(role?'#236bb5':'#6651ae'))
  document.body.style.setProperty('--tint',reader?.tint||(role?'#b5e3ff':'#d6ceff'))
  $('send').disabled=state.busy
  $('pause').textContent=state.walk?'停下':'散步'
  $('home').hidden=floating||!!page
  if(floating)return
  $('sheet').hidden=!page||page==='calc'
  $('composer').hidden=!!page&&!['history','device'].includes(page)
  $('calculator').hidden=page!=='calc'
  $('service').textContent=state.provider===DEEP&&state.model===defaultModel(DEEP)?'DeepSeek V4.1 Flash':state.provider+(state.model?' · '+state.model:'')
  document.querySelectorAll('#tabs button').forEach((b,i)=>b.classList.toggle('active',i===Math.min(role,2)))
  $('caption').textContent=reader?.era||''
  $('name').textContent=reader?reader.name+' · '+reader.title:nameOf(role)
  $('dress').hidden=!!reader;$('pace').hidden=false
  $('topics').hidden=!reader
  $('ask').textContent=reader?.scenes[topic]?.question||''
  $('ask').disabled=state.busy
  $('idle').checked=!!mem.idle
  $('automatic').hidden=state.provider===LOCAL
  $('calls').textContent='本次已用 '+(mem.count||0)+' / 4 次'
  $('walk').checked=state.walk
  $('seconds').textContent=state.auto?'AI 节奏':'间隔 '+state.gap+' 秒'
  $('start').textContent=state.float?'收回桌宠':'放到桌面散步'
  if(['history','device'].includes(page))panel(page)
}
function receive(event,data){
  if(event==='geometry')return geometry(data)
  if(event==='hold'){held=data==='1';if(!held)motion.dropped();return}
  if(event==='pressed'){pressing=data==='1';Phone.touch();return}
  if(event==='tap')return tap()
  if(event==='response')return response(data)
  if(event==='skin'){skinVersion++;sync();loadArt();return}
  if(['reply','announce','clear'].includes(event))localText=''
  sync()
  if(event==='reply'||event==='announce'){
    motion.react(mem.action||'wave')
    if(floating&&event==='announce'&&stageMode==='pet')Phone.mode('bubble')
  }
}
function tap(){
  Phone.touch()
  motion.tap(!!reader)
  if((reader||!floating)&&!state.busy){
    localText=reader?pick(reader.lines):pick(role?['听，贝壳里藏着海风。','咕噜！接住这串泡泡。','我带了一小块蓝莓蛋糕。']:['角有点痒，轻一点啦。','藏了颗星星，送你！','翅膀准备好啦！'])
    sync()
    if(floating)Phone.mode('bubble')
  }
}
const historyFor=()=>mem.books[role]||[]
function commit(kind){Phone.commit(state.generation,JSON.stringify(mem),kind)}
function finish(answer,failure=false){
  if(!pending)return
  const req=pending;pending=null
  const line=spokenPart(answer)
  if(!failure){
    const messages=req.auto?[]:[new Message('user',req.text)]
    messages.push(new Message('assistant',line))
    mem.books[role]=historyFor().concat(messages).slice(-40)
    mem.action=reader?guestAction(line):actionOf(answer)
    if(state.auto&&aiInterval(answer))mem.gap=aiInterval(answer)
  }else if(req.auto)mem.idle=false
  mem.lines[role]=line
  commit(req.auto||(floating&&stageMode==='pet')?'announce':'reply')
}
function response(data){
  if(!pending)return
  const i=data.indexOf('|')
  if(+data.slice(0,i)!==pending.gen)return
  try{
    const raw=data.slice(i+1)
    if(/^\d+$/.test(raw))return finish(state.provider===LUNA?'Luna 未连接，请启动安卓电脑助手。':+raw?'请求失败（'+raw+'）。'+explain(+raw):'连接失败，请检查网络和密钥。',true)
    const app=requestedApp(raw,pending.proposal)
    if(app)return runSteps([app])
    finish(readAnswer(raw))
  }catch(e){finish('没有收到有效回复，请检查模型设置。',true)}
}
async function runSteps(steps){
  const req=pending,done=[]
  if(!steps.length||steps.length>3||!steps.every(stepTitle))return finish('指令暂不支持。',true)
  for(const step of steps){
    if(pending!==req)return
    if(step.startsWith('calc:')){
      openCalc(step.slice(5))
      done.push(formulaText(formula)+' = '+calculate(formula));continue
    }
    if(floating&&['up','down','back','home'].includes(step)){
      Phone.mode('pet');await new Promise(r=>setTimeout(r,180))
      if(pending!==req)return
    }
    const result=Phone.operate(step)
    if(step==='battery'){done.push('当前电量 '+result+'%');continue}
    if(result==='ok'){done.push('已'+stepTitle(step));if(steps.length>1)await new Promise(r=>setTimeout(r,550));continue}
    if(step==='calculator'){openCalc('');done.push('已打开桌宠计算器');continue}
    done.push(result==='access'?'请先在「设备」启用无障碍导航。':'无法'+stepTitle(step)+'，请检查设备是否有对应应用。');break
  }
  if(pending===req)finish(done.join('，'))
}
function send(input,auto=false){
  const text=input.trim().slice(0,1500)
  if(!text||pending||!Phone.acquire(state.generation))return
  const proposal=!auto&&state.provider===DEEP?suggestedApp(text):''
  pending={text,auto,gen:state.generation,proposal}
  const steps=auto?[]:directPlan(text)
  if(steps.length)return runSteps(steps)
  if(state.provider===LOCAL){
    const prev=historyFor().at(-2)?.content||''
    return finish(reader?readerReply(role-2,text,variation++,prev):localReply(text,role===1))
  }
  Phone.request(requestBody(state.provider,state.model,historyFor(),text,role===1,state.auto,role-2,proposal),state.generation)
}
function idleCheck(){
  if(state.provider===LOCAL||!mem.idle||state.busy||pressing||stageMode!=='pet'||page||document.activeElement===$('input'))return
  if(Date.now()-(mem.lastIdle||0)<900000||!Phone.idle())return
  mem.lastIdle=Date.now();mem.count=(mem.count||0)+1
  if(mem.count>=4)mem.idle=false
  const idea=reader?readerIdle(role-2,mem.count-1):'说一句新的、有趣或温柔的陪伴短句。'
  send('现在是本地时间'+new Date().getHours()+'点。'+idea+'不要假装知道我在做什么，不超过三十个字。',true)
}
let formula='',computed=false,oldPage=''
function openCalc(expression){
  formula=expression;computed=false;keypad()
  if(floating)Phone.mode('calc')
  else{oldPage=page;page='calc';sync()}
}
function keypad(){
  $('expr').textContent=formulaText(formula)||'0'
  $('expr').scrollLeft=$('expr').scrollWidth
  $('value').textContent=formula?calculate(formula):'0'
}
for(const key of '789/456*123-.0=+'){
  const b=document.createElement('button');b.textContent=formulaText(key);b.dataset.key=key;$('keys').append(b)
}
function elem(tag,text,parent=$('body'),cls=''){
  const el=document.createElement(tag);if(text)el.textContent=text;el.className=cls;parent.append(el);return el
}
function btn(label,fn,parent=$('body'),cls=''){
  const b=elem('button',label,parent,cls);b.onclick=fn;return b
}
function selectRole(id){
  if(id!==role)Phone.change('role',id)
  if(!floating)closePanel()
}
function slider(label,key,min,max,step){
  const title=elem('h3'),input=elem('input')
  Object.assign(input,{type:'range',min,max,step,value:state[key]})
  const update=()=>title.textContent=label+' · '+input.value+(key==='size'?'%':' 秒')
  input.oninput=()=>{update();Phone.change(key,+input.value)}
  update()
  for(const v of (key==='size'?[60,100,150,200]:[15,45,90,180]))btn(v+(key==='size'?'%':' 秒'),()=>{input.value=v;input.oninput()})
}
function panel(which){
  const titles={library:'书中来客',history:'聊天记录',prefs:'聊天设置',size:'桌宠大小',gap:'散步节奏',skin:'换装',device:'设备操作'}
  $('title').textContent=titles[which]
  $('body').replaceChildren()
  $('sheet').scrollTop=0
  if(which==='library'){
    for(const [heading,ids] of [['龙王传说',[2,3]],['诡秘之主',readers.slice(2).map((_,i)=>i+4)]]){
      elem('h3',heading)
      const grid=elem('div','',$('body'),'grid')
      for(const id of ids){
        const r=readers[id-2],card=btn('',()=>selectRole(id),grid,'card')
        card.style.background='linear-gradient('+r.tint+',white)'
        if(id===role)card.style.borderColor=r.accent
        const portrait=elem('i','',card)
        if(id===8)portrait.style.background="url('amon.png') center / contain no-repeat"
        else portrait.style.backgroundPosition=((id-2)%3)*50+'% '+Math.floor((id-2)/3)*100+'%'
        elem('b',r.name,card).style.color=r.accent
        elem('small',r.title,card)
      }
    }
    elem('p','轻触选人。每人有七组话题，可追问「然后呢」。每人有自己的专属动作。轻触互动，双击聊天，长按提起。')
  }else if(which==='size'){
    const preview=elem('div');preview.id='preview';preview.append(canvas)
    slider('当前大小','size',60,200,5)
    elem('p','拖动即可预览。大小在所有角色间通用，聊天框字号保持不变。')
  }else if(which==='gap'){
    const label=elem('label','由 AI 决定间隔'),check=elem('input','',label)
    check.type='checkbox';check.checked=state.auto;check.onchange=()=>Phone.change('auto',+check.checked)
    slider('最短休息时间','gap',5,300,5)
    elem('p','每次慢走约 5 秒。AI 回复可以给出 15 到 300 秒的休息时间，暂未给出时使用手动间隔。')
  }else if(which==='skin'){
    elem('h3',nameOf(role))
    elem('p','导入 1536 × 1872 或 1536 × 2288 的八列 PNG / WebP 动作图集，只保存在本机。')
    btn('选择图集',()=>Phone.command('pick'))
    btn('恢复默认',()=>Phone.command('reset'))
  }else if(which==='history'){
    btn('清空本次对话',()=>{delete mem.books[role];delete mem.lines[role];commit('clear')})
    for(const m of historyFor())elem('div',m.content,$('body'),'message'+(m.role==='user'?' me':''))
    if(state.busy)elem('p','正在回复…')
    requestAnimationFrame(()=>$('sheet').scrollTop=$('sheet').scrollHeight)
  }else if(which==='device'){
    elem('div',$('speech').textContent,$('body'),'message')
    elem('h3','本机操作')
    for(const cmd of ['打开计算器','查看电量','打开设置','打开日历','打开文件管理','打开浏览器','打开时钟','打开备忘录'])btn(cmd,()=>send(cmd))
    elem('h3','无障碍导航 · '+(state.nav?'已连接':'未启用'))
    elem('p','仅响应你给出的指令，不读取页面。打开应用取决于本机安装情况与系统限制。')
    if(!state.nav)btn('前往无障碍设置',()=>Phone.command('access'))
    for(const cmd of ['回到桌面','返回上一页','向上翻页','向下翻页'])btn(cmd,()=>send(cmd))
  }else if(which==='prefs'){
    elem('h3','聊天服务')
    const select=elem('select')
    for(const p of [DEEP,GPT,LUNA,LOCAL])elem('option',p,select).value=p
    select.value=state.provider===LOCAL?DEEP:state.provider
    const group=elem('div')
    elem('h3','模型名称',group)
    const model=elem('input','',group);model.maxLength=120
    elem('h3','API Key',group)
    const token=elem('input','',group);token.type='password';token.autocomplete='off';token.maxLength=512
    const forget=btn('移除已保存的密钥',()=>{Phone.removeKey(select.value);closePanel()},group)
    const help=elem('p'),note=elem('p')
    select.onchange=()=>{
      const s=select.value,saved=s===DEEP?state.deep:state.open
      group.hidden=s===LOCAL||s===LUNA
      token.value='';token.placeholder=saved?'已加密保存，留空沿用':'请输入 API Key'
      forget.hidden=!saved
      model.value=s===state.provider&&state.model?state.model:defaultModel(s)
      help.textContent=s===LOCAL?'使用本机问答，不消耗 API 额度。':s===LUNA?'需要电脑端安卓 Luna 助手及已登录的 Codex。通过 ADB 交换最近 5 轮对话。':'密钥在此设备使用 Android Keystore 加密。联网请求会向所选服务发送最近 5 轮对话，可能消耗额度。'+(s===DEEP?'默认使用 DeepSeek V4.1 Flash。':'')
    }
    select.onchange()
    btn('应用设置并新建对话',()=>{
      const err=Phone.configure(select.value,select.value===LOCAL?'':model.value,token.value.trim())
      if(err){note.textContent=err;return}
      token.value='';localText='';closePanel()
    },$('body'),'primary')
    elem('p','主动陪伴默认关闭。开启后空闲 2 分钟才发起请求，间隔至少 15 分钟，每次最多 4 次。')
  }
}
function closePanel(){
  page='';$('stage').append(canvas);$('body').replaceChildren();sync()
}
function goBack(){
  if(!page)return false
  if(page==='calc'&&oldPage){page=oldPage;sync()}else closePanel()
  return true
}
function nextTopic(){topic=(topic+1)%reader.scenes.length;$('ask').textContent=reader.scenes[topic].question}
function handle(action){
  switch(action){
    case 'close':return closePanel()
    case 'toggle':case 'stop':case 'bottom':return Phone.command(action)
    case 'pause':return Phone.change('walk',+!state.walk)
    case 'hide':return Phone.mode('pet')
    case 'chat':return Phone.mode('chat')
    case 'switch':return selectRole(reader?2+(role-1)%readers.length:1-role)
    case 'next':return nextTopic()
    case 'ask':send(reader.scenes[topic].question);return nextTopic()
    case 'calc':return send('打开计算器')
    case 'uncalc':return floating?Phone.mode('chat'):goBack()
    default:page=action;sync();if(!['device','history'].includes(page))panel(page)
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act],[data-id],[data-key]')
  if(!el)return
  Phone.touch()
  const {act,id,key}=el.dataset
  if(id!=null)return selectRole(+id)
  if(key){
    formula=pressKey(computed&&/[0-9.]/.test(key)?'':formula,key)
    computed=key==='='&&/^-?\d/.test(calculate(formula))
    return keypad()
  }
  if(act)handle(act)
})
$('composer').onsubmit=e=>{
  e.preventDefault()
  const input=$('input')
  if(!state.busy&&input.value.trim()){send(input.value);input.value='';input.blur()}
}
$('walk').onchange=e=>Phone.change('walk',+e.target.checked)
$('idle').onchange=e=>{mem.idle=e.target.checked;if(mem.idle&&mem.count>=4)mem.count=0;Phone.touch();commit('sync')}
if(!floating)canvas.onclick=tap
if(floating)$('composer').hidden=true
sync()
if(floating)geometry(Phone.geometry())
setInterval(frame,50)
setInterval(idleCheck,15000)
