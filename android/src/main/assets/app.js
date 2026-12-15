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
  if(!reader&&state.skin)art={skin:getImg('skin'+role+'?v='+skinVersion)}
  else{
    const slot=costume(role,state.uniform)
    art={still:getImg('guest_'+slot+'.webp')}
  }
  lastPaint=''
}
function tile(img,col,row,cols,rows,x=0,y=0,w=418,h=418){
  if(!img?.naturalWidth)return
  const a=img.naturalWidth/cols,b=img.naturalHeight/rows
  c.drawImage(img,a*col,b*row,a,b,x,y,w,h)
}
function draw(){
  const f=art.skin?motion.frame:motion.guestFrame(held)
  const sprite=playing&&!art.skin?play.frame:f
  const key=playing?sprite+'|'+play.phase+'|'+play.angle:sprite
  if(lastPaint===key)return
  lastPaint=key;c.clearRect(0,0,418,418)
  c.save()
  if(playing){
    const swing=play.phase==='swing'
    c.translate(209,swing?0:209);c.rotate(play.angle*Math.PI/180);c.translate(-209,swing?0:-209)
    if(swing){
      for(const [color,size] of [['#543666',12],['#ffdc91',6]]){
        c.lineCap='round';c.lineWidth=size;c.strokeStyle=color;c.beginPath()
        c.moveTo(174,0);c.lineTo(121,307);c.lineTo(297,307);c.lineTo(244,0);c.stroke()
      }
      c.translate(209,370);c.scale(.74,.74);c.translate(-209,-418)
    }
  }
  if(!art.skin)tile(art.still,sprite%8,Math.floor(sprite/8),8,16)
  else{
    const rows=sheetRows(art.skin.naturalWidth,art.skin.naturalHeight)
    if(rows)tile(art.skin,f%8,Math.floor(f/8),8,rows,16,0,386,418)
  }
  c.restore()
}
const crew=new Gathering(),play=new Playground()
let icons=[],playing=false,playWait=0
function desktopBoxes(){
  crew.desks=state?.play&&state.deskReady?platforms(icons,state.density,trackWidth+side,floorY+side):[]
}
let leadY=0,floorY=0,lastGroup=''
function updateGroup(dt){
  const hide=stageMode!=='pet'||state.selecting
  crew.playing=!!play.phase
  crew.continuous=state.continuous
  crew.enabled=!hide&&state.social&&state.provider!==LOCAL
  crew.share=state.share
  crew.events=state.share?mem.common||[]:[]
  crew.tick(Math.min(dt,120),role,state.mask,trackWidth,floorY,side,motion.x*trackWidth,leadY,
    state.walk,state.busy||held||pressing||stageMode!=='pet',state.auto&&mem.gap||state.gap)
  if(crew.action)motion.react(crew.action)
  if(crew.request)Phone.meet(crew.body(state.provider,state.model,state.tastes[crew.who]),crew.ticket)
  const active=crew.find(crew.pending?crew.who:crew.speaker)
  const ladders=hide?[]:crew.members.map(p=>p.id===role?play.ladder:p.play.ladder).filter(a=>a.length)
  const data=JSON.stringify({ladders,pets:crew.members.filter(p=>p.id!==role&&!hide).map(p=>[p.id,p.x,p.y,p.frame,costume(p.id,state.uniform),p.play.angle,p.play.phase==="swing"]),
    line:crew.talking&&active?names[active.id]+'  '+(crew.line||'…'):'',cx:active?active.x+side/2:0,cy:active?.y||0})
  if(data!==lastGroup){Phone.paint(data);lastGroup=data}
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
  if(floating)updateGroup(dt)
  const walk=!crew.involved(role)&&state.walk&&!held&&!pressing&&stageMode==='pet'&&!page
  playWait=Math.max(0,playWait-dt)
  playing=floating&&playWait<=0&&stageMode==='pet'&&!held&&play.tick(dt,crew.desks,trackWidth,floorY,side,motion.x*trackWidth,leadY,state.walk&&state.play,
    pressing||crew.involved(role)||state.busy||playWait>0,state.auto&&mem.gap||state.gap)
  if(playing){
    motion.x=play.x/Math.max(1,trackWidth);leadY=play.y
    Phone.playAt(play.x,play.y)
    if(!play.phase)motion.dropped()
  }
  motion.tick(dt,trackWidth,side,walk&&!playing,!!art.skin,state.auto&&mem.gap||state.gap)
  if(!floating)canvas.style.left=Math.round(trackWidth*(page?0.5:motion.x))+'px'
  else if(motion.walking)Phone.move(motion.x)
  draw(now)
}
function geometry(data){
  if(!floating||!data)return
  const [mode,s,e,left,track,x,y,limit]=data.split(',')
  leadY=+y;floorY=+limit;stageMode=mode;side=+s;trackWidth=+track;motion.x=+x
  desktopBoxes()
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
  if(old&&(old.generation!==state.generation||old.share!==state.share))crew.stop()
  if(floating)desktopBoxes()
  mem=state.mem
  mem.books??={}
  mem.lines??={}
  if(role!==state.role){
    role=state.role;reader=readers[role-2];topic=variation=0;localText=''
    $('input').value=''
    motion=new Motion()
    if(floating)geometry(Phone.geometry())
  }
  if(old?.role!==role||old?.skin!==state.skin||old?.uniform!==state.uniform)loadArt()
  if(pending&&pending.gen!==state.generation)pending=null
  const text=state.busy?'正在处理…':localText||mem.lines[role]||greeting()
  for(const id of ['speech','say','bubble'])if($(id).textContent!==text){$(id).textContent=text;$(id).scrollTop=0}
  document.body.style.setProperty('--brand',reader?.accent||(role?'#236bb5':'#6651ae'))
  document.body.style.setProperty('--tint',reader?.tint||(role?'#b5e3ff':'#d6ceff'))
  $('chatName').textContent=nameOf(role)
  $('send').disabled=state.busy
  $('pause').textContent=state.walk?'停下':'散步'
  if(!floating)Phone.selecting(page==='friends'&&!document.hidden)
  $('home').hidden=floating||!!page
  if(floating)return
  $('sheet').hidden=!page||page==='calc'
  $('composer').hidden=!!page&&!['history','device'].includes(page)
  $('calculator').hidden=page!=='calc'
  $('service').textContent=state.provider===DEEP&&state.model===defaultModel(DEEP)?'DeepSeek V4.1 Flash':state.provider+(state.model?' · '+state.model:'')
  $('current').textContent=nameOf(role)
  $('together').textContent=state.mask?'和同伴一起':''
  $('caption').textContent=''
  $('name').textContent=nameOf(role)
  $('dress').hidden=!!reader&&role!==2;$('pace').hidden=false
  $('topics').hidden=!reader
  $('ask').textContent=reader?.scenes[topic]?.question||''
  $('ask').disabled=state.busy
  $('idle').checked=!!mem.idle
  $('automatic').hidden=state.provider===LOCAL
  $('calls').textContent='本次已用 '+(mem.count||0)+' / 4 次'
  $('play').checked=state.play&&state.deskReady
  $('playInfo').textContent=!$('play').checked?'识别图标位置，攀爬、跳跃和荡秋千':state.walk?'仅在桌面读取图标位置':'请打开自动散步'
  $('walk').checked=state.walk
  $('seconds').textContent=state.auto?'AI 节奏':'间隔 '+state.gap+' 秒'
  $('start').textContent=state.float?'收回桌宠':'放到桌面散步'
  if(['history','device','friends'].includes(page)){
    const pos=$('sheet').scrollTop;panel(page);if(page==='friends')$('sheet').scrollTop=pos
  }
}
function receive(event,data){
  if(event==='desks'){icons=JSON.parse(data);desktopBoxes();return}
  if(event==='friend'){
    const [who,op,x,y]=data.split(','),p=crew.find(+who)
    if(!p)return
    Phone.touch()
    if(op==='chat'){crew.stop();p.down=p.held=false;Phone.focus(p.id,p.x,p.y)}
    else crew.touch(+who,op,+x,+y)
    return
  }
  if(event==='socialResult'){
    const split=data.indexOf('|'),ticket=+data.slice(0,split)
    if(ticket!==crew.ticket||!crew.pending||state.busy)return
    let answer=''
    try{answer=readAnswer(data.slice(split+1))}catch{}
    crew.answer(ticket,answer)
    if(state.share)mem.common=crew.events
    mem.meetFailed=!answer
    commit('sync')
    return
  }
  if(event==='geometry')return geometry(data)
  if(event==='hold'){held=data==='1';if(held)play.release();if(!held){motion.dropped();crew.drop(role)};return}
  if(event==='pressed'){pressing=data==='1';Phone.touch();return}
  if(event==='tap'){playWait=1950;playing=false;return tap()}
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
  motion.tap(!art.skin)
  if(!floating&&!state.busy){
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
    if(state.share&&!req.auto&&!directPlan(req.text).length&&!req.proposal){
      mem.common=remember(remember(mem.common||[],'用户对'+nameOf(role),req.text),nameOf(role),line)
    }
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
  const taste=auto?state.tastes[role]:preference(state.tastes[role],text)
  if(taste!==state.tastes[role])Phone.taste(role,taste)
  if(state.provider===LOCAL){
    const prev=historyFor().at(-2)?.content||''
    return finish(reader?readerReply(role-2,text,variation++,prev):localReply(text,role===1))
  }
  Phone.request(requestBody(state.provider,state.model,historyFor(),text,role===1,state.auto,role-2,proposal,taste,state.share?background(mem.common||[]):''),state.generation)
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
  const titles={friends:'角色',history:'聊天记录',prefs:'聊天设置',size:'桌宠大小',gap:'散步节奏',skin:'换装',device:'设备操作'}
  $('title').textContent=titles[which]
  $('body').replaceChildren()
  $('sheet').scrollTop=0
  if(which==='friends'){
    elem('h3','一起散步 · '+(1+names.filter((_,id)=>state.mask&(1<<id)).length)+' / 10')
    btn('全部加入',()=>Phone.change('mask',1023))
    btn('只留当前',()=>Phone.change('mask',0))
    const row=elem('div','',$('body'),'actors')
    for(const id of [2,9,3,4,5,6,7,8,0,1]){
      const on=!!(state.mask&(1<<id))
      const line=elem('div','',row,'actor'+(id===role?' selected':''))
      const select=btn(names[id],()=>selectRole(id),line)
      const pic=elem('i','',select)
      const slot=costume(id,state.uniform)
      pic.style.background='url(faces21.png) no-repeat '+(slot%4)*100/3+'% '+Math.floor(slot/4)*50+'% / 400% 300%'
      const toggle=btn(id===role?'当前':on?'✓':'＋',()=>Phone.change('mask',state.mask^(1<<id)),line,on?'joined':'')
      toggle.disabled=id===role
      toggle.setAttribute('aria-label',(on?'收回':'加入')+names[id])
    }
    elem('p','点名字切换，点 ＋ 一起散步。双击桌宠聊天，长按拖近让两位相遇。')
    for(const [k,t] of [['social','相遇时 AI 对话'],['continuous','持续自动交流'],['share','角色共享最近 10 条聊天']]){
      if(k==='continuous'&&!state.social)continue
      const line=elem('label',t),box=elem('input','',line)
      box.type='checkbox';box.checked=state[k]
      box.onchange=()=>{if(k==='share'&&!box.checked){mem.common=[];commit('clear')}Phone.change(k,+box.checked)}
    }
    elem('p',state.provider===LOCAL?'当前离线，相遇时不会生成对话。':(mem.meetFailed?'上次相遇请求失败，请检查模型设置。':'')+'每次相遇调用模型 2 次，舞麟和古月 4 次。默认最多自动相遇 4 次，持续模式不限次数，至少间隔 90 秒。手动拖近另计。共享包括你与角色的聊天，关闭即清空。')
    elem('h3',nameOf(role)+'的表达偏好')
    elem('p',state.tastes[role]||'聊天时告诉 TA 你喜欢的说话方式，也可以点下面的词。')
    for(const word of ['简短','温柔一点','少反问','甜一点','清空偏好'])btn(word,()=>Phone.taste(role,preference(state.tastes[role],word)))
    if(!state.float)btn('放到桌面散步',()=>{closePanel();Phone.command('toggle')},$('body'),'primary')
  }else if(which==='size'){
    const preview=elem('div');preview.id='preview';preview.append(canvas)
    slider('当前大小','size',60,200,5)
    elem('p','拖动即可预览。大小在所有角色间通用，聊天框字号保持不变。')
  }else if(which==='gap'){
    const label=elem('label','由 AI 决定间隔'),check=elem('input','',label)
    check.type='checkbox';check.checked=state.auto;check.onchange=()=>Phone.change('auto',+check.checked)
    slider('最短休息时间','gap',5,300,5)
    elem('p','每次慢走约 5 秒。AI 回复可以给出 15 到 300 秒的休息时间，暂未给出时使用手动间隔。')
  }else if(which==='skin'&&role===2){
    elem('h3','舞麟衣柜')
    const grid=elem('div','',$('body'),'grid')
    for(const [i,title] of ['经典白衣','史莱克校服','红围巾'].entries()){
      const card=btn('',()=>{Phone.change('uniform',i);closePanel()},grid,'card')
      card.style.background='linear-gradient(#e2f3ef,white)'
      if(state.uniform===i)card.style.borderColor=reader.accent
      elem('i','',card).style.background='url(suit_'+i+'.png) center / contain no-repeat'
      elem('b',title,card).style.color=reader.accent
      elem('small',state.uniform===i?'已穿戴':'换上',card)
    }
  }else if(which==='skin'){
    elem('h3',nameOf(role))
    elem('p','导入 1536 × 1872 或 1536 × 2288 的八列 PNG / WebP 动作图集，只保存在本机。')
    btn('选择图集',()=>Phone.command('pick'))
    btn('恢复默认',()=>Phone.command('reset'))
  }else if(which==='history'){
    btn('清空本次对话',()=>{mem.common=[];delete mem.books[role];delete mem.lines[role];commit('clear')})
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
    elem('p','人设和表达偏好保存在本机，换密钥或模型后继续使用。应用设置会开始新对话，不转发之前的聊天。')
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
    case 'toggle':case 'stop':case 'bottom':if(action==='bottom')play.release();return Phone.command(action)
    case 'pause':return Phone.change('walk',+!state.walk)
    case 'hide':return Phone.mode('pet')
    case 'chat':return Phone.mode('chat')
    case 'switch':return selectRole(reader?2+(role-1)%readers.length:1-role)
    case 'next':return nextTopic()
    case 'ask':send(reader.scenes[topic].question);return nextTopic()
    case 'calc':return send('打开计算器')
    case 'uncalc':return floating?Phone.mode('chat'):goBack()
    default:page=action;sync();if(!['device','history','friends'].includes(page))panel(page)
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
$('play').onchange=e=>{
  if(e.target.checked&&!state.deskReady){
    e.target.checked=false
    Phone.command('desktopAccess')
  }else Phone.change('play',+e.target.checked)
}
$('walk').onchange=e=>Phone.change('walk',+e.target.checked)
$('idle').onchange=e=>{mem.idle=e.target.checked;if(mem.idle&&mem.count>=4)mem.count=0;Phone.touch();commit('sync')}
if(!floating)document.addEventListener('visibilitychange',()=>{Phone.selecting(page==='friends'&&!document.hidden);if(!document.hidden)sync()})
if(!floating)canvas.onclick=tap
if(floating)$('composer').hidden=true
sync()
if(floating){geometry(Phone.geometry());if(state.play&&state.walk&&state.deskReady)Phone.command('scan')}
setInterval(frame,50)
setInterval(idleCheck,15000)
