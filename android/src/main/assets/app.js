'use strict'
const $=id=>document.getElementById(id)
const floating=Phone.floating(),chatOnly=floating&&Phone.chatOnly()
Motion.minimumSleepMs=12000
Motion.life=mobileMask===3
let nextRhythm=0
let state, mem, role=-1, reader, page='', topic=0, stageMode='pet', side=108, trackWidth=0
let held=false,pressing=false, timer, localText='', pending=null, motion=new Motion(), art={}, skinVersion=0
let last=performance.now(), lastPaint='', variation=0, oldSize=0
// Commit only completed frames. The old pose stays visible while a sheet decodes.
const canvas=document.createElement('canvas'), buffer=document.createElement('canvas')
buffer.width=buffer.height=418
const c=buffer.getContext('2d'), screenCtx=canvas.getContext('2d')
function present(key){
  screenCtx.globalCompositeOperation='copy'
  screenCtx.drawImage(buffer,0,0)
  lastPaint=key
}
canvas.width=canvas.height=418
document.body.classList.toggle('float',floating)
$(floating?'pet':'stage').append(canvas)
const num=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const pick=(a)=>a[(variation++)%a.length]
function getImg(name){
  const i=new Image()
  i.onload=async()=>{
    try{if(i.decode)await i.decode()}catch{if(!i.complete||!i.naturalWidth)return}
    i.decoded=true
    lastPaint=''
  }
  i.src=name
  return i
}
const rig=new Skeleton()
function useBones(){return state.bones&&(role>=2||!state.skin)&&rigged(costume(role,state.uniform))}
function loadArt(){
  if(!reader&&state.skin)art={skin:getImg('skin'+role+'?v='+skinVersion)}
  else{
    const slot=costume(role,state.uniform)
    art={still:getImg('guest_'+slot+'.webp'),parts:useBones()?getImg('bones_'+slot+'.png'):null}
  }
  lastPaint=''
}
function tile(img,col,row,cols,rows,x=0,y=0,w=418,h=418){
  if(!img?.naturalWidth)return
  const a=img.naturalWidth/cols,b=img.naturalHeight/rows
  c.drawImage(img,a*col,b*row,a,b,x,y,w,h)
}
let parkPreview=null,parkIndex=0
function renderParts(ctx,sheet,nodes){
  const d=sheet.naturalWidth/5
  const joined=portrait(ctx,sheet,nodes)
  for(const [i,x,y,a,sx,sy,u,v] of nodes){
    if(joined&&i!==21&&i!==22)continue
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(sx,sy)
    ctx.drawImage(sheet,i%5*d,Math.floor(i/5)*d,d,d,-u,-v,418,418)
    ctx.restore()
  }
}
function stopPreview(){
  if(!parkPreview)return
  if($('parkToggle'))$('parkToggle').textContent=state.english?'Desktop tricks · Preview':'桌面预览 · 攀爬与绳桥'
  parkPreview.stage.remove();parkPreview=null;canvas.hidden=false
  lastPaint=''
}
function renderPark(c,d,img,rig,actor){
  const p=d.play,r=p.ladder,s=d.side
  c.save();c.scale(2,2);c.clearRect(0,0,360,240)
  for(const [i,[x,y]] of d.boxes.entries()){
    c.fillStyle=['#659ee2','#78946d','#7668bc'][i]
    c.beginPath();c.roundRect(x,y,40,40,12);c.fill()
    c.save();c.translate(x+20,y+20);c.fillStyle='#fffbed';c.beginPath()
    if(!i){
      c.arc(-3,6,5,0,Math.PI*2);c.fill();c.fillRect(-1,-11,3,18)
      c.beginPath();c.moveTo(-1,-11);c.quadraticCurveTo(11,-9,7,0);c.lineTo(-1,-6)
    }else if(i===1){
      for(let j=0;j<5;j++){
        const angle=j*Math.PI*.4
        c.moveTo(0,0);c.ellipse(6*Math.sin(angle),-6*Math.cos(angle),4.1,6,angle,0,Math.PI*2)
      }
    }else{
      c.moveTo(0,-13);c.quadraticCurveTo(2,-2,13,0);c.quadraticCurveTo(2,2,0,13)
      c.quadraticCurveTo(-2,2,-13,0);c.quadraticCurveTo(-2,-2,0,-13)
    }
    c.fill();c.restore()
  }
  if(r.length){
    c.save();c.translate(r[0],r[1]);c.lineCap='round'
    for(const [k,x,y,u,v,w,h] of propLines(r[2],r[3],r[4]===1,r[5],r[6])){
      c.beginPath()
      if(k){c.fillStyle=propColors[h];c.arc(x,y,w,0,Math.PI*2);c.fill()}
      else{c.strokeStyle=propColors[h];c.lineWidth=w;c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
    }
    c.restore()
  }
  c.translate(p.x,p.y);c.scale(s/418,s/418)
  transformPlay(c,p);renderParts(c,img,rig.play(d.slot,actor,p));c.restore()
}
function togglePark(){
  if(parkPreview)return stopPreview()
  stopPreview()
  const stage=elem('canvas','',$('preview'),'pairStage')
  stage.width=720;stage.height=480
  const slot=costume(role,state.uniform),display=new ParkPreview(parkIndex++)
  display.play.explore=Motion.life
  display.slot=slot
  parkPreview={stage,sheets:[art.parts],display,ctx:stage.getContext('2d'),rig:new Skeleton(),actor:new Motion()}
  $('parkToggle').textContent=state.english?'Stop preview':'结束预览'
  canvas.hidden=true
}
function framePreview(dt){
  const {display,sheets,ctx}=parkPreview
  if(!sheets.every(sheet=>sheet.naturalWidth))return
  if(!display.tick(dt))return stopPreview()
  parkPreview.actor.tick(dt,1,94,false,false)
  renderPark(ctx,display,sheets[0],parkPreview.rig,parkPreview.actor)
}
function transformPlay(c,play){
  const swing=play.phase==='swing'
  c.translate(209,swing?0:209);c.rotate(play.angle*Math.PI/180);c.translate(-209,swing?0:-209)
  if(!swing)return
  for(const [color,size] of [['#543666',12],['#ffdc91',6]]){
    c.lineCap='round';c.lineWidth=size;c.strokeStyle=color;c.beginPath()
    c.moveTo(174,0);c.lineTo(121,307);c.lineTo(297,307);c.lineTo(244,0);c.stroke()
  }
  c.translate(209,370);c.scale(.74,.74);c.translate(-209,-418)
}
function draw(){
  if(art.parts?.decoded&&useBones()){
    const bones=playing&&play.phase?rig.play(costume(role,state.uniform),motion,play):rig.solve(costume(role,state.uniform),motion,held)
    if(bones.length){
      c.clearRect(0,0,418,418)
      c.save()
      if(playing)transformPlay(c,play)
      renderParts(c,art.parts,bones);c.restore();present('bones')
      return
    }
  }
  const f=art.skin?motion.frame:motion.guestFrame(held)
  const sprite=playing&&!art.skin?play.frame:f
  const key=playing?sprite+'|'+play.phase+'|'+play.angle:sprite
  const sheet=art.skin||art.still
  if(lastPaint===key||!sheet?.decoded)return
  const rows=art.skin?sheetRows(sheet.naturalWidth,sheet.naturalHeight):16
  if(!rows||!Number.isInteger(sprite)||sprite<0||sprite>=8*rows)return
  c.clearRect(0,0,418,418)
  c.save()
  if(playing)transformPlay(c,play)
  tile(sheet,sprite%8,Math.floor(sprite/8),8,rows,art.skin?16:0,0,art.skin?386:418,418)
  c.restore()
  present(key)
}
const crew=new Gathering(mobileMask,false),play=new Playground()
let icons=[],playing=false,playWait=0
function desktopBoxes(){
  const w=trackWidth+side,h=floorY+side
  const markers=state?.manual||state?.marking?markedBoxes(state.landmarks,w,h):[]
  crew.desks=!state?.play||state.marking?[]:state.manual?markers:state.deskReady?platforms(icons,state.density,w,h):[]
  $('markHint').hidden=!state?.marking||chatOnly
  if(state?.marking){
    $('markHint').textContent=state.english?'Tap to finish · '+markers.length:'点我完成 · '+markers.length
    play.release()
  }
}
let leadY=0,floorY=0,lastGroup=''
function canMeet(){return state.perPet?state.routes.every(r=>r.provider!==LOCAL):state.provider!==LOCAL}
function requestMeeting(){
  const id=crew.who,route=state.perPet?state.routes[id]:state
  if(!route||route.provider===LOCAL){crew.stop();return}
  Phone.meet(crew.body(route.provider,route.model,state.tastes[id],bookFor(id).socialHint(crew.other,crew.share)),crew.ticket,id,state.generation)
}
function updateGroup(dt){
  // A focused conversation pauses encounters, but never removes another actor.
  const hide=state.selecting && stageMode==='pet'
  const paused=stageMode!=='pet'||hide||state.marking
  crew.playing=!!play.phase||motion.sleeping()||motion.directing()
  crew.continuous=state.continuous
  crew.bones=state.bones;crew.uniform=state.uniform
  crew.enabled=!paused&&!quiet()&&state.social&&canMeet()
  if(crew.share!==state.share){crew.stop();crew.events=[];crew.shared=[];crew.share=state.share}
  crew.events=state.share?mem.common||[]:[]
  crew.tick(Math.min(dt,120),role,state.mask,trackWidth,floorY,side,motion.x*trackWidth,leadY,
    state.walk&&!paused,state.busy||held||pressing||paused,Motion.stillSeconds)
  crew.drive(motion)
  if(crew.request)requestMeeting()
  const active=crew.find(crew.pending?crew.who:crew.speaker)
  const ladders=paused?[]:crew.members.map(p=>p.id===role?play.ladder:p.play.ladder).filter(a=>a.length)
  // Keep the promoted native sprite until the WebView can show its replacement.
  const leadAtlas=costume(role,state.uniform)
  const retain=art.skin?.decoded||art.still?.decoded||art.parts?.decoded?-1:role
  const data=JSON.stringify({leadAtlas,retain,ladders,pets:crew.members.filter(p=>p.id!==role&&!hide).map(p=>[p.id,p.x,p.y,p.frame,costume(p.id,state.uniform),p.play.angle,p.play.phase==="swing",state.bones?(p.play.phase?p.rig.play(costume(p.id,state.uniform),p.motion,p.play):p.rig.solve(costume(p.id,state.uniform),p.motion,p.held)):[]]),
    line:crew.talking&&active?nameOf(active.id)+'  '+(crew.line||'…'):'',cx:active?active.x+side/2:0,cy:active?.y||0})
  if(data!==lastGroup){Phone.paint(data);lastGroup=data}
}
function frame(){
  const now=performance.now(),dt=now-last;last=now
  if(document.hidden||(!floating&&page&&page!=='size'))return
  if(parkPreview)return framePreview(dt)
  if(!floating){
    const stage=page==='size'?$('preview'):$('stage')
    if(!stage||!stage.offsetWidth)return
    side=page==='size'?Math.round(108*state.size/100):Math.min(stage.offsetHeight-3,stage.offsetWidth*.65,reader?156:215)
    trackWidth=Math.max(0,stage.offsetWidth-side)
  }
  if(oldSize!==side){
    canvas.style.width=canvas.style.height=side+'px';oldSize=side
  }
  Motion.stillSeconds=Math.max(Number(state.gap)||60,state.auto&&mem.gap||0)
  if(Motion.life&&now>=nextRhythm){
    nextRhythm=now+10000
    Motion.hour=new Date().getHours()
    Motion.feelings=[bookFor(0).mood(),bookFor(1).mood()]
    motion.actor=role
  }
  const directed=motion.directing()
  if(floating)updateGroup(dt)
  const walk=!state.marking&&!crew.involved(role)&&state.walk&&!held&&!pressing&&stageMode==='pet'&&!page
  playWait=Math.max(0,playWait-dt)
  play.acrobatics=useBones()
  play.explore=Motion.life
  if(Motion.life&&crew.desks.length)play.others=crew.members.filter(p=>p.id!==role).map(p=>[p.x,p.y,p.x+side,p.y+side])
  playing=floating&&!state.marking&&!directed&&!motion.sleeping()&&playWait<=0&&stageMode==='pet'&&!held&&play.tick(dt,crew.desks,trackWidth,floorY,side,motion.x*trackWidth,leadY,state.walk&&state.play,
    pressing||crew.involved(role)||state.busy||playWait>0,5,motion.readyToAct())
  if(playing){
    motion.x=play.x/Math.max(1,trackWidth);leadY=play.y
    Phone.playAt(play.x,play.y)
    if(!play.phase)motion.dropped()
  }
  motion.tick(dt,trackWidth,side,walk&&!playing,!!art.skin,Motion.stillSeconds,held||pressing||!!page||state.marking||stageMode==='calc')
  if(!floating)canvas.style.left=Math.round(trackWidth*(page?0.5:motion.x))+'px'
  else if(motion.walking||motion.partner||(directed&&!held&&!pressing))Phone.move(motion.x)
  draw(now)
}
// One model reply, several speech bubbles. Never replace the full chat transcript.
let pages=[],bubbleNo=0
function splitBubbles(text){
  const chunks=[]
  for(const part of text.split(/(?<=[。！？!?])|(?<=\.)\s+|\n+/)){
    let rest=part.trim()
    while(rest){
      let width=0,end=0,space=0
      for(const ch of rest){
        width+=ch.codePointAt(0)>255?2:1
        if(width>60)break
        end+=ch.length
        if(/\s/.test(ch))space=end
      }
      if(end<rest.length&&space>end/2)end=space
      chunks.push(rest.slice(0,end).trim())
      rest=rest.slice(end).trim()
    }
  }
  return chunks
}
function nextBubble(){
  clearTimeout(timer)
  if(stageMode!=='bubble')return
  const text=pages[bubbleNo]
  if(!text){Phone.mode('pet');return}
  $('bubble').textContent=text
  if(bubbleNo)motion.say(text)
  timer=setTimeout(()=>{bubbleNo++;nextBubble()},Math.min(9500,3500+text.length*115))
}
function stopBubbles(){
  clearTimeout(timer)
  pages=[];bubbleNo=0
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
  $('talk').hidden=!chatOnly||mode!=='chat'
  $('pet').hidden=chatOnly
  $('bubble').hidden=mode!=='bubble'
  $('calculator').hidden=mode!=='calc'
  $('composer').hidden=!chatOnly||mode!=='chat'
  if(mode!=='bubble')stopBubbles()
  else if(pages.length)nextBubble()
  else{clearTimeout(timer);timer=setTimeout(()=>{if(stageMode==='bubble')Phone.mode('pet')},12000)}
  if(!chatOnly)frame()
}
const t=text=>tr(text,!!state?.english)
function nameOf(id){return t(names[id])}
function topicText(){const q=reader?.scenes[topic]?.question||'';return state.english?englishTopic(q):q}
// Store only static HTML nodes. Do not run translation over chat or form values.
const captions=[]
for(const el of document.querySelectorAll('button,label,span,small,b,input')){
  for(const node of el.childNodes)if(node.nodeType===3&&/[一-龥]/.test(node.data))captions.push([node,'data',node.data])
  for(const key of ['placeholder','aria-label'])if(el.hasAttribute(key))captions.push([el,key,el.getAttribute(key)])
}
function localize(){
  document.documentElement.lang=state.english?'en':'zh-CN'
  for(const [el,key,source] of captions){
    if(key==='data')el.data=t(source)
    else el.setAttribute(key,t(source))
  }
}
function greeting(){if(state.english)return enGreeting(role);return reader?.greeting||(role?'我是蓝汐，来听听海里的悄悄话？':'我叫霜星。要一起去云上散步吗？')}
function sync(){
  const old=state
  state=JSON.parse(Phone.state())
  nextRhythm=0
  if(old?.english!==state.english){
    localize()
    crew.english=!!state.english
    if(old){crew.stop();localText=''}
  }
  if(old&&(old.generation!==state.generation||old.share!==state.share))crew.stop()
  if(floating)desktopBoxes()
  mem=state.mem
  mem.books??={}
  mem.lines??={}
  if(role!==state.role){
    stopBubbles()
    role=state.role;reader=readers[role-2];topic=variation=0;localText=''
    $('input').value=''
    motion=new Motion()
  }
  if(!chatOnly&&(old?.role!==role||old?.skin!==state.skin||old?.uniform!==state.uniform||old?.bones!==state.bones))loadArt()
  if(floating&&old?.role!==role)geometry(Phone.geometry())
  if(pending&&pending.gen!==state.generation)pending=null
  const text=state.busy?t('正在处理…'):localText||(!!mem.languages?.[role]===!!state.english&&mem.lines[role])||greeting()
  for(const id of pages.length?['speech','say']:['speech','say','bubble'])if($(id).textContent!==text){$(id).textContent=text;$(id).scrollTop=0}
  document.body.style.setProperty('--brand',reader?.accent||(role?'#236bb5':'#6651ae'))
  document.body.style.setProperty('--tint',reader?.tint||(role?'#b5e3ff':'#d6ceff'))
  $('chatName').textContent=nameOf(role)
  $('mic').textContent=state.english?'Voice':'语音'
  updateSend()
  $('pause').textContent=t(state.walk?'停下':'散步')
  if(!floating)Phone.selecting(page==='friends'&&!document.hidden)
  $('home').hidden=floating||!!page
  if(floating)return
  $('sheet').hidden=!page||page==='calc'
  $('composer').hidden=!!page&&!['history','device'].includes(page)
  $('calculator').hidden=page!=='calc'
  $('service').textContent=state.provider===DEEP&&state.model===defaultModel(DEEP)?'DeepSeek V4.1 Flash':(state.provider===WATER?'Luna · Water555':t(state.provider))+(state.model?' · '+state.model:'')
  $('current').textContent=nameOf(role)
  $('together').textContent=state.mask?t('和同伴一起'):''
  $('caption').textContent=''
  $('name').textContent=nameOf(role)
  $('journalLabel').textContent=state.english?'Pet journal':'陪伴手记'
  const journal=bookFor(role)
  $('journalMood').textContent=(journal.enabled?petMood(journal.mood(),state.english):(state.english?'Paused':'已暂停'))+'  ›'
  $('dress').hidden=!!reader&&role!==2;$('pace').hidden=false
  $('topics').hidden=!reader
  $('ask').textContent=topicText()
  $('ask').disabled=state.busy
  $('idle').checked=state.idle
  $('automatic').hidden=state.provider===LOCAL
  $('calls').textContent=t('本次已用 '+(mem.count||0)+' / 4 次')
  $('manualIcons').textContent=state.english?'Manual':'手动'
  $('play').checked=state.play&&(state.deskReady||state.manual)
  $('playInfo').textContent=t(!$('play').checked?'抓边、走绳桥、翻跃和荡秋千':state.walk?'仅在桌面读取图标位置':'请打开自动散步')
  if(state.manual||state.marking)$('playInfo').textContent=state.english?'Manual · '+readMarks(state.landmarks).length:'手动标记 · '+readMarks(state.landmarks).length
  $('walk').checked=state.walk
  $('seconds').textContent=String(state.gap).length>6?(state.english?'Still time':'静止时间'):t('间隔 '+state.gap+' 秒')
  $('start').textContent=t(state.float?'收回桌宠':'放到桌面散步')
  if(page==='prefs')carePanel()
  if(page==='skin'&&role<2&&(old?.skin!==state.skin||old?.hasSkin!==state.hasSkin))panel(page)
  if(['history','device','friends'].includes(page)){
    const pos=$('sheet').scrollTop;panel(page);if(page==='friends')$('sheet').scrollTop=pos
  }
}
const WATER='Water555'
let waterTicket=0,waterCallback=null
function clearWaterList(){
  ++waterTicket
  waterCallback=null
}
function submitMotion(words){
  const action=petCommand(words)
  if(!action)return false
  $('input').blur()
  Phone.dismissIme()
  Phone.quickGesture(state.generation,action)
  return true
}
function receive(event,data){
  if(event==='voiceUnavailable'){
    $('input').placeholder=state.english?'Use keyboard dictation':'请使用输入法语音'
    $('input').focus()
    return
  }
  if(event==='petVoice'){
    const words=data.trim().slice(0,1500)
    if(!words||submitMotion(words))return
    // Only actions run immediately. A spoken message or device task stays a draft.
    const input=$('input')
    input.value=(input.value+words).slice(0,1500)
    updateSend()
    return
  }
  if(event==='systemReply'){
    const split=data.indexOf('|')
    if(!pending?.systemTask||+data.slice(0,split)!==pending.gen)return
    const gen=pending.gen
    pending=null
    localText=data.slice(split+1)
    Phone.releaseTask(gen)
    return
  }
  if(event==='dictation'){
    if(submitMotion(data.trim()))return
    if(state.busy)return
    closePanel()
    const words=data.trim().slice(0,1500)
    if(deskTask(words).op||localTimer(words)||directPlan(words).length)send(words)
    else{$('input').value=words;$('input').focus()}
    return
  }
  if(event==='stopped'){
    pending=null
    localText=state.english?'Stopped. Completed steps remain in effect.':'已停止，已完成的步骤仍然生效。'
    sync();return
  }
  if(event==='waterModels'){
    const split=data.indexOf('|')
    if(!waterCallback||+data.slice(0,split)!==waterTicket)return
    const update=waterCallback
    clearWaterList()
    update(data.slice(split+1))
    return
  }
  if(event==='modelsChanged'){crew.stop();crew.events=[];crew.shared=[];localText='';stopBubbles();sync();return}
  if(event==='billing'){careDay=-1;if(page==='prefs'){renderBill();carePanel()}return}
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
    const first=crew.firstLine()
    crew.answer(ticket,answer)
    if(crew.talking&&crew.line&&(first||crew.share)){
      for(const id of [crew.who,crew.other]){
        const book=bookFor(id),peer=id===crew.who?crew.other:crew.who
        if(!book.enabled)continue
        if(first)book.meet(peer)
        if(Motion.life&&crew.share)book.together(peer,crew.line)
        persistBook(id,book)
      }
    }
    if(state.share)mem.common=crew.events
    mem.meetFailed=!answer
    commit('sync')
    return
  }
  if(event==='gesture'){
    if(pending)pending.gesture=data
    if(!floating&&page&&page!=='size')closePanel()
    localText=petReceipt(data)
    if(!state.busy)for(const id of ['speech','say'])$(id).textContent=localText
    if(chatOnly)return
    if(floating&&stageMode==='bubble'){stopBubbles();Phone.mode('pet')}
    crew.stop()
    play.release();playing=false;playWait=1950
    motion.react(data)
    return
  }
  if(event==='geometry')return geometry(data)
  if(event==='markSpot'){
    if(floating&&!chatOnly&&state.marking){
      const [x,y]=data.split(',').map(Number)
      state.landmarks=markSpot(state.landmarks,x,y,trackWidth+side,floorY+side)
      Phone.saveMarks(state.landmarks)
      desktopBoxes()
    }
    return
  }
  if(event==='pull'){const [x,y]=data.split(',');motion.pull(+x,+y);return}
  if(event==='look'){const [x,y]=data.split(',');motion.look(+x,+y);return}
  if(event==='hold'){held=data==='1';if(held)play.release();if(!held){motion.dropped();crew.drop(role)};return}
  if(event==='pressed'){pressing=data==='1';Phone.touch();return}
  if(event==='tap'){playWait=1950;playing=false;return tap()}
  if(event==='response')return response(data)
  if(event==='skin'){skinVersion++;sync();if(!chatOnly)loadArt();return}
  if(['reply','announce','clear'].includes(event))localText=''
  sync()
  if(event==='reply'||event==='announce'){
    if(mem.action!=='voiceOnly'){
      if(!mem.proactive)motion.react(mem.action||'wave')
      else if(!motion.sleeping())motion.autoReact(mem.action||'wave')
    }
    if(motion.sleeping())play.release()
    const text=mem.lines[role]||''
    stopBubbles()
    if(floating&&event==='announce'&&stageMode==='pet'){
      if(mem.proactive)pages=splitBubbles(text)
      $('bubble').textContent=pages[0]||text
      Phone.mode('bubble')
    }
    motion.say(pages[0]||text)
  }
}
function tap(){
  Phone.touch()
  motion.tap(!art.skin)
  if(motion.sleeping())play.release()
  if(!floating&&!state.busy){
    localText=state.english?enTap(role,variation++):reader?pick(reader.lines):pick(role?['听，贝壳里藏着海风。','咕噜！接住这串泡泡。','我带了一小块蓝莓蛋糕。']:['角有点痒，轻一点啦。','藏了颗星星，送你！','翅膀准备好啦！'])
    motion.say(localText)
    sync()
    if(floating)Phone.mode('bubble')
  }
}
function bookFor(id){return new PetJournal(Phone.journal(id))}
function persistBook(id,book){Phone.saveJournal(id,JSON.stringify(book))}
const historyFor=()=>mem.books[role]||[]
function commit(kind){Phone.commit(state.generation,JSON.stringify(mem),kind)}
function finish(answer,failure=false){
  if(!pending)return
  const req=pending;pending=null
  const line=spokenPart(answer,state.english)
  if(req.isolated)mem.action='nod'
  if(!failure&&!req.isolated){
    const messages=req.auto?[]:[new Message('user',req.text)]
    messages.push(new Message('assistant',line))
    if(state.share&&!req.auto&&!req.privateTurn&&!directPlan(req.text).length&&!req.proposal){
      mem.common=remember(remember(mem.common||[],'用户对'+nameOf(role),req.text),nameOf(role),line)
    }
    mem.books[role]=historyFor().concat(messages).slice(-transcriptLimit)
    mem.action=(useBones()&&rigAction(answer))||(reader?guestAction(line):actionOf(answer))
    if(!req.auto&&!req.proposal&&!req.device){
      const book=bookFor(role)
      if(book.enabled){
        book.chat(req.text)
        if(!answer.trim().startsWith('['))mem.action=book.gesture(mem.action)
        persistBook(role,book)
      }
    }
    if(state.auto&&aiInterval(answer))mem.gap=aiInterval(answer)
  }
  mem.languages??={};mem.languages[role]=!!state.english
  if(req.gesture)mem.action='voiceOnly'
  mem.proactive=req.auto&&!failure
  mem.lines[role]=line
  commit(!req.gesture&&(req.auto||(floating&&stageMode==='pet'))?'announce':'reply')
}
function response(data){
  if(!pending)return
  const i=data.indexOf('|')
  if(+data.slice(0,i)!==pending.gen)return
  try{
    const raw=data.slice(i+1)
    if(/^\d+$/.test(raw)&&state.english)return finish(state.provider===LUNA?'Connect the Luna desktop helper.':+raw?'Request failed ('+raw+'). '+t(explain(+raw)):'Check your connection and key.',true)
    if(/^\d+$/.test(raw))return finish(state.provider===LUNA?'Luna 未连接，请启动安卓电脑助手。':+raw?'请求失败（'+raw+'）。'+explain(+raw):'连接失败，请检查网络和密钥。',true)
    if(pending.isolated)return finish(readAnswer(raw))
    const app=requestedApp(raw,pending.proposal)
    if(app)return runSteps([app])
    finish(readAnswer(raw))
  }catch(e){finish(state.english?'Check the model settings.':'没有收到有效回复，请检查模型设置。',true)}
}
async function runSteps(steps){
  const req=pending,done=[]
  if(!steps.length||steps.length>3||!steps.every(stepTitle))return finish(state.english?'Unsupported command.':'指令暂不支持。',true)
  for(const step of steps){
    if(pending!==req)return
    if(steps.length>1){
      const progress=(done.length+1)+' / '+steps.length+'  '+t(stepTitle(step))
      for(const id of ['speech','say'])$(id).textContent=progress
      await new Promise(r=>setTimeout(r,600))
      if(pending!==req||!Phone.validRequest(req.gen))return
    }
    if(step.startsWith('calc:')){
      openCalc(step.slice(5))
      done.push(formulaText(formula)+' = '+calculate(formula));continue
    }
    if(floating&&['up','down','back','home'].includes(step)){
      Phone.mode('pet');await new Promise(r=>setTimeout(r,180))
      if(pending!==req)return
    }
    if(!Phone.validRequest(req.gen))return
    const result=Phone.operate(step)
    if(step==='battery'){done.push('当前电量 '+result+'%');continue}
    if(result==='ok'){done.push('已'+stepTitle(step));if(steps.length>1)await new Promise(r=>setTimeout(r,550));continue}
    if(step==='calculator'){openCalc('');done.push('已打开桌宠计算器');continue}
    if(state.english){done.push(result==='access'?'Enable accessibility navigation in Device.':'App unavailable. Check that it is installed.');break}
    done.push(result==='access'?'请先在「设备」启用无障碍导航。':'无法'+stepTitle(step)+'，请检查设备是否有对应应用。');break
  }
  if(pending===req)finish(done.map(t).join(state.english?'. ':'，'))
}
function send(input,auto=false){
  const text=input.trim().slice(0,1500)
  if(!text||pending||!Phone.acquire(state.generation))return
  const proposal=!auto&&state.provider===DEEP?suggestedApp(text):''
  pending={text,auto,gen:state.generation,proposal}
  const task=auto?null:deskTask(text)
  if(task?.op){
    pending.systemTask=true
    if(task.op==='invalid'){
      const old=pending.gen;pending=null
      localText=state.english?'Check the time. For alarms, choose the next occurrence.':'请检查时间。闹钟只支持下一次响铃或每天重复。'
      return Phone.releaseTask(old)
    }
    return Phone.scheduleTask(JSON.stringify(task),pending.gen)
  }
  const excerpt=auto?[]:documentTask(text),timer=auto?0:localTimer(text)
  if(timer){
    pending.isolated=true
    if(timer>=-1)Phone.reminder(timer)
    return finish(timerReply(timer,state.english))
  }
  if(excerpt.length){
    pending.isolated=true
    if(state.provider===LOCAL)return finish(state.english?'Choose an online model first.':'请先选择在线模型。',true)
    return Phone.request(excerptBody(state.model,excerpt,state.english),pending.gen,0)
  }
  const steps=auto?[]:directPlan(text)
  const book=bookFor(role)
  pending.privateTurn=book.privateTurn(text)
  const note=auto?'':noteCommand(text)
  if(note){
    const saved=book.put(note)
    if(saved)persistBook(role,book)
    mem.lines[role]=saved?(state.english?'Saved to my journal.':'记好啦，放在我的陪伴手记里了。'):(state.english?'Not saved. Check the journal settings, length or sensitive content.':'未保存，请检查手记开关、容量、长度或敏感信息。')
    mem.languages??={};mem.languages[role]=!!state.english
    mem.action=saved?'heart':'wave';mem.proactive=false;pending=null
    return commit('reply')
  }
  if(steps.length){pending.device=true;return runSteps(steps)}
  pending.gesture=auto?'':petCommand(text)
  if(pending.gesture)Phone.gesture(pending.gen,pending.gesture)
  const taste=auto?state.tastes[role]:preference(state.tastes[role],text)
  if(taste!==state.tastes[role])Phone.taste(role,taste)
  if(state.provider===LOCAL){
    const prev=historyFor().at(-2)?.content||''
    return finish(pending.gesture?petReceipt(pending.gesture):book.recall(text,state.english)||(state.english?enReply(role,text,variation++):reader?readerReply(role-2,text,variation++,prev):localReply(text,role===1)))
  }
  const recent=chatWindow(historyFor(),state.chatRounds)
  const shared=state.share?sharedWindow(mem.common||[],names[role],recent):''
  let body=requestBody(state.provider,state.model,recent,text,role===1,state.auto,role-2,proposal,taste,shared,!!state.english,useBones(),dialogueGuide,book.context(Date.now(),text))
  if(auto){
    const payload=JSON.parse(body)
    const rule=state.english?'Share a small thought in 2 or 3 connected sentences, one per line, at most 9 words each.':'这次主动说两到三句连贯的短话，每句一行，每句不超过二十字。'
    payload.messages[0].content=payload.messages[0].content.replace('默认一两句短话','保持日常语气')+'\n'+rule
    body=JSON.stringify(payload)
  }
  Phone.request(body,state.generation,auto?1:proposal?2:0)
}
function idleCheck(){
  if(!state.busy&&Phone.takeReminder()&&Phone.acquire(state.generation)){
    pending={text:'',gen:state.generation,isolated:true,auto:true}
    return finish(state.english?'Time is up. Take a short break.':'时间到了，休息一下吧。')
  }
  if(Motion.life&&(Motion.hour>=23||Motion.hour<6))return
  if(state.marking||quiet()||motion.sleeping()||state.provider===LOCAL||!state.idle||mem.count>=4||state.busy||pressing||stageMode!=='pet'||page||document.activeElement===$('input'))return
  if(Date.now()-(mem.lastIdle||0)<900000||!Phone.idle())return
  mem.lastIdle=Date.now();mem.count=(mem.count||0)+1
  const idea=reader?readerIdle(role-2,mem.count-1):'按你的性格分享一件新鲜小事，再自然地接上一两句。'
  send('现在是本地时间'+new Date().getHours()+'点。'+idea+(state.english?'Do not guess what I am doing. Keep a single train of thought.':'不要假装知道我在做什么。只用一个开头动作标记，不要编号。'),true)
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
  $('value').textContent=formula?t(calculate(formula)):'0'
}
for(const key of '789/456*123-.0=+'){
  const b=document.createElement('button');b.textContent=formulaText(key);b.dataset.key=key;$('keys').append(b)
}
function elem(tag,text,parent=$('body'),cls=''){
  const el=document.createElement(tag);if(text)el.textContent=cls.startsWith('message')?text:t(String(text));el.className=cls;parent.append(el);return el
}
function btn(label,fn,parent=$('body'),cls=''){
  const b=elem('button',label,parent,cls);b.onclick=fn;return b
}
function selectRole(id){
  if(id!==role||state.emptyTeam)Phone.change('role',id)
  if(!floating)closePanel()
}
function slider(label,key,min,max,step){
  const title=elem('h3'),input=elem('input')
  Object.assign(input,{type:'range',min,max,step,value:state[key]})
  const update=()=>title.textContent=t(label)+' · '+input.value+(key==='size'?'%':t(' 秒'))
  input.oninput=()=>{update();Phone.change(key,+input.value)}
  update()
  for(const v of (key==='size'?[60,100,150,200]:[15,45,90,180]))btn(v+(key==='size'?'%':' 秒'),()=>{input.value=v;input.oninput()})
}
let careDay=-1,careCalls=0,careStamp='',careMessage=''
function todayCalls(){
  const day=Math.floor((Date.now()+28800000)/86400000)
  if(day!==careDay){
    careCalls=Phone.callsToday()
    careDay=day
  }
  return careCalls
}
function quiet(){
  return quietReason(state.quietUntil,state.callLimit,state.callLimit?todayCalls():0)>0
}
function carePanel(){
  const box=$('carePanel')
  if(!box)return
  const en=state.english,focus=state.quietUntil>Date.now()
  const summary=quietText(state.quietUntil,state.callLimit,todayCalls(),en)
  const stamp=[summary,state.saver,en,careMessage].join('|')
  if(stamp===careStamp)return
  careStamp=stamp
  box.replaceChildren()
  elem('h3',en?'Focus & battery':'专注与省电',box)
  elem('small',summary,box)
  const row=elem('div','',box)
  for(const n of focus?[0]:[25,50])btn(n?(en?'Focus '+n+' min':'专注 '+n+' 分钟'):(en?'End focus':'结束专注'),()=>Phone.change('quietUntil',n),row,focus?'selected':'')
  btn(en?(state.saver?'Saver on':'Battery saver'):(state.saver?'省电中':'省电模式'),()=>Phone.change('saver',+!state.saver),row,state.saver?'selected':'')
  elem('small',en?'Daily API budget · Beijing time. At the limit, only automatic chats pause. Saver targets 12 fps.':'每日 API 预算按北京时间重置。达到上限只暂停自动发言，手动聊天和提醒照常。省电模式约 12 帧/秒。',box)
  const budget=elem('div','',box)
  for(const n of [0,10,30,100])btn(n?String(n)+(en?' calls':' 次'):(en?'Off':'不限'),()=>Phone.change('callLimit',n),budget,state.callLimit===n?'selected':'')
  const saved=Phone.localCopy(),copy=new DuoCopy(),ok=copy.read(saved)
  elem('h3',en?'Local backup':'本机备份',box)
  elem('small',en?'Both journals and preferences only. Removed on uninstall.':'只保存两只桌宠的手记与偏好，不含密钥和聊天记录。卸载会清除。',box)
  if(ok)elem('small',new Date(copy.made).toLocaleString(),box)
  const actions=elem('div','',box)
  const ask=(label,confirm,fn)=>{
    const b=btn(label,()=>{
      if(confirm&&b.dataset.ready!=='yes'){
        const status=$('copyResult');if(status)status.textContent=''
        b.textContent=confirm;b.dataset.ready='yes'
        setTimeout(()=>{b.textContent=label;b.dataset.ready=''},6000)
        return
      }
      careMessage=fn()?(en?'Done':'已完成'):(en?'Failed. Finish any active chat and retry.':'未完成，请结束当前对话再试。')
      careStamp='';carePanel()
    },actions)
  }
  ask(en?'Back up':'立即备份',saved?(en?'Replace backup?':'确认覆盖备份？'):'',()=>{
    const row=new DuoCopy(),current=JSON.parse(Phone.state())
    const data=row.capture(bookFor(0),bookFor(1),current.tastes[0],current.tastes[1])
    return row.read(data)&&Phone.keepCopy(data)
  })
  if(ok)ask(en?'Restore':'恢复',en?'Replace journals?':'确认替换现有手记？',()=>Phone.restoreCopy(...copy.books,...copy.styles))
  if(saved)ask(en?'Delete':'删除备份',en?'Delete backup?':'确认删除备份？',()=>Phone.keepCopy(''))
  if(careMessage)elem('small',careMessage,box).id='copyResult'
}
if(!floating)setInterval(()=>{if(page==='prefs')carePanel()},30000)
let billPeriod=1,billOpen=false
function renderBill(){
  const box=$('apiBill')
  if(!box)return
  const report=billReport(JSON.parse(Phone.usage()),billPeriod),sum=report.total
  box.replaceChildren()
  const head=elem('div','',box,'billHead')
  const intro=elem('div','',head)
  elem('small','API 费用  ·  '+periods[billPeriod]+'预估',intro)
  elem('strong',sum.money(),intro)
  if(sum.calls)elem('small',sum.detail(),intro)
  const toggle=btn(billOpen?'收起':'查看明细',()=>{billOpen=!billOpen;renderBill()},head)
  toggle.setAttribute('aria-expanded',String(billOpen))
  if(Phone.usageProblem())elem('small','本机统计保存异常，数据可能不完整。',box)
  if(!billOpen)return
  const tabs=elem('div','',box,'billTabs')
  periods.forEach((v,i)=>btn(v,()=>{billPeriod=i;renderBill()},tabs,billPeriod===i?'selected':''))
  const numbers=elem('div','',box,'billNums')
  for(const [label,value] of [['输入',sum.input],['其中缓存',sum.cached],['输出',sum.output]]){
    const cell=elem('div','',numbers)
    elem('small',label,cell);elem('b',units(value),cell)
  }
  if(!sum.calls)elem('small','这段时间还没有 API 调用。',box)
  else for(const [title,items] of [['按模型',report.models],['按用途',report.scenes]]){
    elem('h3',title,box)
    for(const item of items){
      const line=elem('div','',box,'billLine')
      elem('span',item.label,line);elem('b',item.money(),line)
      elem('small',item.detail(),box)
    }
  }
  if(sum.noCacheInfo)elem('small',sum.noCacheInfo+' 次请求缺少缓存明细。',box)
  elem('small',state.waterEnabled?(state.english?
    'DeepSeek and OpenAI use estimated prices. Water555 shows calls and reported tokens only. See the gateway bill for charges.':
    'DeepSeek、OpenAI 按标准文本价格预估。Water555 仅统计调用和返回的 Token 用量，实际费用以中转站账单为准。'):costNote,box,'billNote')
}
function journalPage(diary=false){
  const en=state.english,id=role,book=bookFor(id),host=$('body')
  host.replaceChildren()
  $('sheet').scrollTop=0
  const render=(tab=diary)=>journalPage(tab)
  const refresh=(next)=>{persistBook(id,next);render()}
  const box=elem('div','',host,'logCard logHero')
  const line=elem('div','',box,'line')
  elem('strong',nameOf(id)+' · '+petMood(book.mood(),en),line)
  const active=elem('input','',line)
  active.type='checkbox';active.checked=book.enabled
  active.setAttribute('aria-label',en?'Use journal':'使用陪伴手记')
  active.onchange=()=>{const next=bookFor(id);next.enabled=active.checked;refresh(next)}
  elem('small',en?book.totalDays+' days together':'已相伴 '+book.totalDays+' 天',box)
  elem('p',book.enabled?(en?'Each pet has a local journal. Online chats use up to 5 pinned or relevant notes. Pin up to 3 to include them every time. Turn off to pause recording and recall.':'每个角色各自保存。在线聊天最多发送 5 条置顶或相关笔记。最多置顶 3 条，每次都会发送。关闭手记可暂停记录和回忆。'):(en?'Journal paused. Saved data is kept on this device.':'已暂停记录和回忆，原有手记仍保存在本机。'))
  const tabs=elem('div','',host,'line logTabs')
  btn((en?'Memory ':'记忆 ')+book.notes.length+'/24',()=>render(false),tabs,!diary?'logActive':'')
  btn(en?'Diary':'日记',()=>render(true),tabs,diary?'logActive':'')
  if(diary){
    elem('p',en?'Written locally for the last 14 active days. No extra API calls.':'保留最近 14 个有互动的日子，在本机整理，不额外调用 API。')
    if(!book.days.length)elem('p',en?'Chat with me to start our diary.':'聊上几句，我们就有第一篇日记了。')
    for(const d of book.days){
      const card=elem('div','',host,'logCard')
      elem('strong',d.date+' · '+petMood(d.feeling,en),card)
      elem('div','',card).textContent=book.diary(d,id,d.friend>=0?nameOf(d.friend):'',en)
    }
  }else{
    let input,save,warning,cancel,index=-1
    if(book.enabled){
      const label=elem('label',en?'Learn preferences and plans':'自动记住偏好和计划')
      const check=elem('input','',label)
      check.type='checkbox';check.checked=book.learn
      check.onchange=()=>{const next=bookFor(id);next.learn=check.checked;persistBook(id,next)}
      input=elem('input','',host,'logInput')
      input.placeholder=en?'Try: I like jasmine tea':'也可以在聊天中说「记住我喜欢茉莉茶」'
      input.maxLength=80;input.autocomplete='off'
      const row=elem('div','',host,'line')
      cancel=btn(en?'Cancel':'取消',()=>render(),row)
      cancel.hidden=true
      save=btn(en?'Remember':'记住这件事',()=>{
        const next=bookFor(id)
        if(index>=0&&book.notes[index]?.text!==next.notes[index]?.text){render();return}
        if(!next.put(input.value,index)){
          warning.textContent=en?'Use 1–80 characters, no secrets, up to 24 notes.':'请填写 1–80 字，不能包含密钥等敏感信息，最多 24 条。'
          return
        }
        refresh(next)
      },row,'logSave')
      save.disabled=true
      warning=elem('small','',host,'logWarn')
      input.oninput=()=>{warning.textContent='';save.disabled=!input.value.trim()}
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click()}
    }
    book.notes.forEach((n,i)=>{
      const card=elem('div','',host,'logCard')
      elem('div','',card).textContent=n.text
      const row=elem('div','',card,'line')
      elem('small',book.label(n,en),row)
      if(book.enabled)btn(n.pinned?(en?'Unpin':'取消置顶'):(en?'Pin':'置顶'),()=>{
        const next=bookFor(id)
        if(next.notes[i]?.text!==n.text){render();return}
        if(!next.pin(i)){warning.textContent=en?'Unpin a note first.':'最多置顶 3 条，请先取消一条。';return}
        refresh(next)
      },row)
      if(book.enabled)btn(en?'Edit':'修改',()=>{
        index=i;input.value=n.text;input.focus();input.select()
        save.disabled=false;save.textContent=en?'Save':'保存修改';cancel.hidden=false
        input.scrollIntoView({block:'center'})
      },row)
      btn(en?'Forget':'忘记',()=>{
        const next=bookFor(id)
        if(next.notes[i]?.text!==n.text){render();return}
        next.notes.splice(i,1)
        refresh(next)
      },row,'logWarn')
    })
  }
  let confirmed=false
  const clear=btn(en?'Clear this journal':'清空此角色的手记',()=>{
    if(!confirmed){confirmed=true;clear.textContent=en?'Confirm clearing this journal':'确认清空此角色的记忆和日记';return}
    const next=new PetJournal(),old=bookFor(id)
    next.enabled=old.enabled;next.learn=old.learn;refresh(next)
  },host,'logWarn')
}
function panel(which,editId){
  const titles={journal:'陪伴手记',friends:'角色',history:'聊天记录',prefs:'聊天设置',size:'桌宠大小',gap:'散步节奏',skin:'换装',device:'设备操作'}
  $('title').textContent=t(titles[which])
  $('body').replaceChildren()
  $('sheet').scrollTop=0
  if(which==='marks'){
    const en=state.english,n=readMarks(state.landmarks).length
    $('title').textContent=en?'Manual icon play':'手动标记图标'
    elem('h3',en?n+' saved positions':'已标记 '+n+' 个位置')
    elem('p',en?'Drag a pet onto an icon and release. Repeat to remove a mark. Tap the pet once to finish. Portrait and landscape are stored separately.':'长按桌宠，将手指拖到图标中心再松开。重复标记同一位置可移除。单击桌宠完成并贴底。横竖屏分别记录。')
    elem('p',en?'No accessibility required. Marks stay active across apps while icon play and walking are on.':'无需无障碍权限。开启桌面互动和自动散步时，标记在其他应用上方也会生效。')
    btn(state.float?(en?'Start marking':'开始标记'):(en?'Show pets first':'先放出桌宠'),()=>{closePanel();Phone.command('markIcons')},$('body'),'primary')
    if(state.manual||state.marking)btn(en?'Return to automatic mode':'切回自动模式',()=>{Phone.command('autoIcons');closePanel()})
    if(n)btn(en?'Clear positions':'清空标记',e=>{
      const b=e.currentTarget
      if(!b.dataset.confirm){b.dataset.confirm='1';b.textContent=en?'Confirm clear':'确认清空';return}
      Phone.command('clearIcons');closePanel()
    })
    return
  }
  if(which==='journal')return journalPage()
  if(which==='friends'){
    elem('h3','一起散步 · '+(state.emptyTeam?0:1+names.filter((_,id)=>state.mask&(1<<id)).length)+' / '+mobileRoles.length)
    btn('全部加入',()=>Phone.change('mask',mobileMask))
    btn('只留当前',()=>Phone.change('mask',0))
    const row=elem('div','',$('body'),'actors')
    for(const id of mobileRoles){
      const current=!state.emptyTeam&&id===role, on=!!(state.mask&(1<<id))
      const line=elem('div','',row,'actor'+(current?' selected':''))
      const select=btn(names[id],()=>selectRole(id),line)
      const pic=elem('i','',select)
      const slot=costume(id,state.uniform)
      pic.style.background='url(faces21.png) no-repeat '+(slot%4)*100/3+'% '+Math.floor(slot/4)*50+'% / 400% 300%'
      const toggle=btn(current?'收回':on?'✓':'＋',()=>{
        if(state.emptyTeam)return Phone.change('role',id)
        if(current){
          const next=mobileRoles.find(other=>state.mask&(1<<other))
          return Phone.change('removeLeader',next??-1)
        }
        Phone.change('mask',state.mask^(1<<id))
      },line,on?'joined':'')
      toggle.setAttribute('aria-label',t(current||on?'收回':'加入')+' '+nameOf(id))
    }
    elem('p','点名字切换角色，点 ＋ 加入，点 ✓ 或「收回」退出散步。')
    for(const [k,t] of [['social','相遇时 AI 对话'],['continuous','持续自动交流'],['share','角色共享最近 10 条聊天']]){
      if(k==='continuous'&&!state.social)continue
      const line=elem('label',t),box=elem('input','',line)
      box.type='checkbox';box.checked=state[k]
      box.onchange=()=>{if(k==='share'&&!box.checked){mem.common=[];commit('clear')}Phone.change(k,+box.checked)}
    }
    elem('p',!canMeet()?'当前离线，相遇时不会生成对话。':(mem.meetFailed?'上次相遇请求失败，请检查模型设置。':'')+'每次相遇调用模型 2 次，舞麟和古月 4 次。持续交流默认开启，不限次数，自动相遇至少间隔 90 秒，会消耗 API 额度。关闭持续交流后最多自动相遇 4 次。手动拖近另计。共享包括你与角色的聊天，关闭即清空。')
    elem('h3',nameOf(role)+'的表达偏好')
    elem('p',state.tastes[role]||'聊天时告诉 TA 你喜欢的说话方式，也可以点下面的词。')
    for(const word of ['简短','温柔一点','少反问','甜一点','清空偏好'])btn(word,()=>Phone.taste(role,preference(state.tastes[role],word)))
    if(!state.float)btn('放到桌面散步',()=>{closePanel();Phone.command('toggle')},$('body'),'primary')
  }else if(which==='size'){
    const preview=elem('div');preview.id='preview';preview.append(canvas)
    slider('当前大小','size',60,200,5)
    if(useBones()){
      const actions=elem('div','',$('body'),'rigActions')
      for(const [key,cn,en] of [['nod','点头','Nod'],['tilt','歪头','Tilt'],['shake','摇头','Shake'],['wave','挥手','Wave'],['sit','坐下','Sit']]){
        if(key==='sit'&&!Motion.life)continue
        btn(state.english?en:cn,()=>{stopPreview();motion.react(key)},actions)
      }
    }
    if(useBones())btn(state.english?'Desktop tricks · Preview':'桌面预览 · 攀爬与绳桥',togglePark,$('body'),'primary').id='parkToggle'
    if(state.bones){
      $('body').querySelector('input[type=range]').addEventListener('input',stopPreview)
      $('body').querySelectorAll(':scope > button:not(#parkToggle)').forEach(button=>button.addEventListener('click',stopPreview))
    }
    elem('p','拖动即可预览。大小在所有角色间通用，聊天框字号保持不变。')
  }else if(which==='gap'){
    const en=state.english
    elem('h3',en?'Minimum still time':'最短静止时间')
    const line=elem('div','',$('body'),'line')
    const seconds=elem('input','',line)
    seconds.type='text';seconds.inputMode='numeric';seconds.value=state.gap
    seconds.style.cssText='min-width:0;flex:1;width:0;font-size:19px'
    seconds.setAttribute('aria-label',en?'Seconds':'静止秒数')
    elem('span',en?'sec':'秒',line)
    const save=btn(en?'Save':'保存',()=>{if(seconds.value){Phone.stillTime(seconds.value);closePanel()}},line,'primary')
    save.style.cssText='width:auto;flex:none;margin:0;padding:12px 24px'
    seconds.oninput=()=>{seconds.value=seconds.value.replace(/[^0-9]/g,'').replace(/^0+/,'');save.disabled=!seconds.value}
    seconds.onkeydown=e=>{if(e.key==='Enter')save.click()}
    const row=elem('div','',$('body'),'line')
    row.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0'
    for(const [n,cn,short] of [[15,'15 秒','15s'],[60,'1 分钟','1m'],[300,'5 分钟','5m'],[1800,'30 分钟','30m']]){
      btn(en?short:cn,()=>{seconds.value=n;save.disabled=false;Phone.stillTime(String(n))},row).style.cssText='margin:0;padding:10px 2px'
    }
    elem('p',en?'Default 60 seconds. Enter any positive whole number. All pets wait between actions. You can tap, drag or chat anytime.':'默认 60 秒，可输入任意正整数，不设上限。所有桌宠在自主动作之间至少静止这么久，点击、拖动和聊天不受影响。')
    const label=elem('label',en?'Let AI extend the pause':'允许 AI 延长静止时间'),check=elem('input','',label)
    check.type='checkbox';check.checked=state.auto;check.onchange=()=>Phone.change('auto',+check.checked)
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
    if(state.hasSkin)btn(state.english?(state.skin?'Wear built-in':'Wear imported'):(state.skin?'换回内置 · 保留图集':'穿回已导入图集'),()=>Phone.change('hideSkin',+state.skin))
    elem('small',state.english?'Importing replaces this pet’s saved sheet.':'导入新图集会替换当前角色上一次的图集。')
  }else if(which==='history'){
    btn('清空本次对话',()=>{mem.common=[];delete mem.books[role];delete mem.lines[role];commit('clear')})
    for(const m of historyFor())elem('div',m.content,$('body'),'message'+(m.role==='user'?' me':''))
    if(state.busy)elem('p','正在回复…')
    requestAnimationFrame(()=>$('sheet').scrollTop=$('sheet').scrollHeight)
  }else if(which==='device'){
    elem('div',$('speech').textContent,$('body'),'message')
    elem('p',state.english?'Try “Remind me in 15 minutes”. Only one timer runs at a time. Paste text after “Summarize:” or “Translate to English:”. Only this excerpt goes to the configured model.':'可说「15分钟后提醒我」或「取消提醒」。新提醒会替换旧的。输入「总结：」「翻译成英文：」「提取待办：」并粘贴选文，仅将选文交给所选模型。')
    elem('h3',state.english?'System assistant':'系统助手')
    btn(state.english?'Speak':'语音指令',()=>Phone.assist(false))
    btn(state.english?'Read aloud':'朗读这条',()=>Phone.readAloud($('speech').textContent.slice(0,2000)))
    btn(state.english?'Stop reading':'停止朗读',()=>Phone.readAloud(''))
    btn(state.english?'Default assistant':'设为默认助手',()=>Phone.assist(true))
    btn(state.english?'Today’s agenda':'今天的日程',()=>send(state.english?'agenda today':'今天的日程'))
    btn(state.english?'Tomorrow’s agenda':'明天的日程',()=>send(state.english?'agenda tomorrow':'明天的日程'))
    btn(state.english?'Power menu':'电源菜单',()=>send('打开电源菜单'))
    elem('p',state.english?'Try “Set alarm for 07:30”, “Timer 10 minutes”, “Add event tomorrow 09:00 Planning”. Calendar results stay here. Confirm power operations in the system menu.':'试试「设置早上七点半的闹钟」「倒计时十分钟」「添加日程 明天 09:00 开会」。日程只在本机显示。电源菜单需要导航授权，最终关机由你确认。')
    elem('h3','本机操作')
    for(const cmd of ['打开计算器','查看电量','打开设置','打开日历','打开文件管理','打开浏览器','打开时钟','打开备忘录'])btn(cmd,()=>send(t(cmd)))
    elem('h3','无障碍导航 · '+(state.nav?'已连接':'未启用'))
    elem('p','仅响应你给出的指令，不读取页面。打开应用取决于本机安装情况与系统限制。')
    if(!state.nav)btn('前往无障碍设置',()=>Phone.command('access'))
    for(const cmd of ['回到桌面','返回上一页','向上翻页','向下翻页'])btn(cmd,()=>send(t(cmd)))
  }else if(which==='prefs'){
    const lang=elem('div','',$('body'),'language')
    elem('b',state.english?'Language':'语言 · Language',lang)
    const changeLanguage=english=>{
      if(english===!!state.english)return
      const fields=[select.value,model.value,token.value]
      Phone.change('english',+english)
      sync();panel('prefs',editing)
      const service=$('providerChoice')
      service.value=fields[0];service.onchange()
      $('modelName').value=fields[1];$('providerKey').value=fields[2]
    }
    for(const en of [false,true]){
      const b=btn(en?'English':'中文',()=>changeLanguage(en),lang,en===!!state.english?'selected':'')
      b.setAttribute('aria-pressed',String(en===!!state.english))
    }
    elem('h3',state.english?'Conversation memory':'对话记忆')
    const rounds=elem('div','',$('body'),'rounds')
    for(const n of roundOptions){
      const b=btn(n+(state.english?' turns':' 轮'),()=>{
        Phone.change('chatRounds',n)
        for(const other of rounds.children)other.setAttribute('aria-pressed',String(other===b))
      },rounds)
      b.setAttribute('aria-pressed',String(n===roundLimit(state.chatRounds)))
    }
    elem('small',state.english?'Each pet remembers complete turns in this session, up to 24,000 characters. Longer history can cost more.':'各角色独立保留本次会话的完整轮次，最多 24,000 字。记忆越长，单次请求可能越贵。')
    elem('h3','聊天服务')
    let editing=state.perPet?(Number.isInteger(editId)?editId:role):-1
    const activeModel=()=>editing<0?state:state.routes[editing]
    let updateTabs=()=>{}
    if(state.duoRoutes){
      const box=elem('div','',$('body'),'modelRouting');box.id='modelRouting'
      const label=elem('label',state.english?'Different models per pet':'按角色选择模型',box)
      const toggle=elem('input','',label)
      toggle.type='checkbox';toggle.checked=state.perPet
      toggle.onchange=()=>{
        if(!Phone.splitModels(toggle.checked)){toggle.checked=state.perPet;note.textContent=state.english?'Unable to save':'保存设置失败';return}
        token.value='';localText='';sync();panel('prefs')
        $('modelRouting')?.scrollIntoView({block:'nearest'})
      }
      const tabs=elem('div','',box,'modelCards')
      updateTabs=()=>{
        tabs.replaceChildren()
        if(!state.perPet)return
        state.routes.forEach(({provider,model},id)=>{
          const card=btn('',()=>{
            if(editing===id)return
            editing=id;updateTabs()
            select.value=activeModel().provider
            select.onchange()
          },tabs,id===editing?'selected':'')
          elem('b',nameOf(id),card)
          const caption=provider===WATER&&model==='gpt-6-luna'?'Luna · Water555':provider===LUNA?'Codex · PC':provider===LOCAL?t(LOCAL):
            provider===DEEP&&model===defaultModel(DEEP)?'DeepSeek Flash':provider+' · '+model
          elem('span',caption,card)
        })
      }
      updateTabs()
      if(state.perPet)elem('small',state.english?'Save one pet at a time. Both must be online for encounters. One key per provider.':'点选角色后单独保存。两只都联网才会相遇对话，每句由发言者的模型生成。同一服务共用一份密钥。',box)
      elem('small',state.english?'Switching starts a new chat. Off restores the shared model. Shared context can reach both providers.':'切换会新建对话。关闭后恢复共用模型，独立设置保留。开启上下文共享时，两家服务都可能收到共享内容。',box)
    }
    const select=elem('select');select.id='providerChoice'
    const providers=state.waterEnabled?[DEEP,GPT,WATER,LUNA,LOCAL]:[DEEP,GPT,LUNA,LOCAL]
    for(const p of providers){
      const label=p===WATER?'Luna · Water555':p===LUNA?(state.english?'Luna · PC helper':'Luna · 电脑助手'):p
      elem('option',label,select).value=p
    }
    select.value=activeModel().provider
    const group=elem('div')
    elem('h3','模型名称',group)
    const model=elem('input','',group);model.maxLength=120;model.id='modelName'
    model.autocapitalize='none';model.spellcheck=false
    const keyTitle=elem('h3','API Key',group)
    const token=elem('input','',group);token.type='password';token.autocomplete='off';token.maxLength=512
    token.id='providerKey';token.autocapitalize='none';token.spellcheck=false
    const picker=elem('div','',group,'relayPicker')
    const options=elem('select','',picker)
    const status=elem('small','',picker)
    const refresh=btn(state.english?'Load available models':'获取可用模型',()=>{
      const key=token.value.trim()
      if(!key&&!state.waterSaved){
        status.textContent=state.english?'Enter a Water555 token first.':'请先输入自己的 Water555 Token。'
        return
      }
      refresh.disabled=true
      status.textContent=state.english?'Loading…':'正在获取…'
      const ticket=++waterTicket
      waterCallback=raw=>{
        refresh.disabled=false
        if(select.value!==WATER||!picker.isConnected)return
        if(!raw.startsWith('[')){
          status.textContent=raw==='401'||raw==='403'?
            (state.english?'Check your Water555 token and access.':'请检查 Water555 Token 和访问权限。'):
            (state.english?'List unavailable. Enter the model ID manually.':'无法获取列表，可手填模型 ID。')
          return
        }
        const ids=JSON.parse(raw)
        options.replaceChildren()
        elem('option',state.english?'Select a model':'选择可用模型',options).value=''
        for(const id of ids){
          const option=elem('option','',options);option.textContent=id;option.value=id
        }
        options.hidden=!ids.length
        const available=ids.includes(model.value.trim())
        options.value=available?model.value.trim():''
        status.textContent=available?(state.english?'Model listed.':'当前模型已在列表中。'):
          (state.english?'Current ID not listed. Select a model or enter an ID.':'列表未包含当前模型，请选择或手填其他模型。')
      }
      if(!Phone.listWaterModels(ticket,key)){
        clearWaterList();refresh.disabled=false
        status.textContent=state.english?'Try again shortly.':'请稍后重试。'
      }
    },picker)
    options.onchange=()=>{if(options.value){model.value=options.value;status.textContent=''}}
    model.oninput=()=>{options.value='';status.textContent=''}
    const resetModels=()=>{
      clearWaterList();options.hidden=true;options.replaceChildren()
      status.textContent='';refresh.disabled=false
    }
    token.oninput=resetModels
    const forget=btn('移除已保存的密钥',()=>{Phone.removeKey(select.value);closePanel()},group)
    const help=elem('p'),note=elem('p')
    select.onchange=()=>{
      const s=select.value,relay=s===WATER&&state.waterEnabled
      const saved=relay?state.waterSaved:s===DEEP?state.deep:state.open
      resetModels();picker.hidden=!relay;note.textContent=''
      keyTitle.textContent=relay?'Water555 Token':'API Key'
      token.maxLength=relay?520:512
      group.hidden=s===LOCAL||s===LUNA
      token.value='';token.placeholder=t(saved?'已加密保存，留空沿用':'请输入 API Key')
      forget.hidden=!saved
      if(editing>=0)saveService.textContent=(state.english?'Save for ':'保存给')+nameOf(editing)
      const selected=activeModel()
      model.value=s===selected.provider&&selected.model?selected.model:relay?(state.waterModel||'gpt-6-luna'):defaultModel(s)
      if(relay){
        if(!saved)token.placeholder=state.english?'Your Water555 API token':'粘贴你自己的 Water555 API Token'
        help.textContent=state.english?
          'ai.water555.com · Responses API. Use your own token. Load models or type an ID. The token is encrypted on this device. Messages and character context go to this third party and may incur charges.':
          '百川阁 · ai.water555.com。使用自己的 API Token，可拉取可用模型或手填 ID。Token 在本机加密保存，聊天和角色上下文会发给该中转站，可能产生费用。'
        return
      }
      help.textContent=state.english?(s===LOCAL?'Offline replies use no API credits.':s===LUNA?'Requires the Android Luna helper and Codex sign-in on your computer. The last five exchanges are sent over ADB.':'Android Keystore protects the saved key. The selected provider receives the last five exchanges. API charges may apply.') :s===LOCAL?'使用本机问答，不消耗 API 额度。':s===LUNA?'需要电脑端安卓 Luna 助手及已登录的 Codex。通过 ADB 交换最近 5 轮对话。':'密钥在此设备使用 Android Keystore 加密。联网请求会向所选服务发送最近 5 轮对话，可能消耗额度。'+(s===DEEP?'默认使用 DeepSeek V4.1 Flash。':'')
    }
    elem('p','人设和表达偏好保存在本机，换密钥或模型后继续使用。应用设置会开始新对话，不转发之前的聊天。')
    const saveService=btn('应用设置并新建对话',()=>{
      if(select.value===WATER&&!state.waterSaved&&!token.value.trim()){
        note.textContent=state.english?'Enter your Water555 token.':'请填写自己的 Water555 Token。';return
      }
      const err=Phone.configurePet(editing,select.value,select.value===LOCAL?'':model.value,token.value.trim())
      if(err){note.textContent=t(err);return}
      token.value='';localText=''
      if(editing<0)return closePanel()
      sync();updateTabs();select.onchange()
      note.textContent=nameOf(editing)+(state.english?' · Saved':' · 已保存')
    },$('body'),'primary')
    select.onchange()
    if(typeof state.showOnOpen==='boolean'){
      const group=elem('div','',$('body'),'rigSetting')
      const label=elem('label',state.english?'Show pets when Rainling opens':'打开应用时放出桌宠',group)
      const show=elem('input','',label)
      show.type='checkbox';show.checked=state.showOnOpen
      show.onchange=()=>Phone.change('showOnOpen',+show.checked)
      elem('small',state.english?'If you dismiss your pets, they stay hidden until you reopen Rainling.':'手动收回后，下次打开 Rainling 时再放出。',group)
    }
    const box=elem('div','',$('body'),'rigSetting')
    const toggle=elem('label',state.english?'Skeletal motion · Beta':'骨骼动画 · 试用',box)
    const enabled=elem('input','',toggle)
    enabled.type='checkbox';enabled.checked=state.bones
    enabled.onchange=()=>Phone.change('bones',+enabled.checked)
    elem('small',state.english?'5 characters and 7 built-in looks. Try gestures under Size.':'支持 5 名角色、7 套内置造型。点「大小」试动作。',box)
    elem('div','',$('body'),'apiBill').id='carePanel'
    careStamp='';careMessage='';carePanel()
    elem('div','',$('body'),'apiBill').id='apiBill'
    billPeriod=1;billOpen=false;renderBill()
    elem('p',state.english?'Check-ins are on by default. One request generates 2–3 sentences after 2 minutes of idle time. At least 15 minutes between rounds, up to 4 per session.':'主动陪伴默认开启，可随时关闭。空闲 2 分钟后会主动聊两三句，每轮只请求一次，间隔至少 15 分钟，每次开启最多 4 轮。')
  }
}
function closePanel(){
  clearWaterList()
  stopPreview()
  page='';$('stage').append(canvas);$('body').replaceChildren();sync()
}
function goBack(){
  if(!page)return false
  if(page==='calc'&&oldPage){page=oldPage;sync()}else closePanel()
  return true
}
function nextTopic(){topic=(topic+1)%reader.scenes.length;$('ask').textContent=topicText()}
function handle(action){
  switch(action){
    case 'close':return closePanel()
    case 'toggle':case 'stop':case 'bottom':if(action==='bottom')play.release();return Phone.command(action)
    case 'pause':return Phone.change('walk',+!state.walk)
    case 'hide':return Phone.mode('pet')
    case 'chat':return Phone.mode('chat')
    case 'switch':return selectRole(reader?2+nextMobileReader(role-2):1-role)
    case 'next':return nextTopic()
    case 'ask':send(topicText());return nextTopic()
    case 'main':return Phone.command('main')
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
function updateSend(){
  const cancel=state.busy&&!petCommand($('input').value)
  $('send').textContent=cancel?'■':'↑'
  $('send').setAttribute('aria-label',cancel?(state.english?'Stop':'停止'):t('发送'))
}
$('input').oninput=updateSend
$('mic').onclick=()=>{ $('input').blur();Phone.dismissIme();Phone.voice() }
$('composer').onsubmit=e=>{
  e.preventDefault()
  const input=$('input')
  if(state.busy){
    if(submitMotion(input.value)){input.value='';updateSend();return}
    Phone.stopRequest(state.generation);return
  }
  if(input.value.trim()){
    if(petCommand(input.value))Phone.dismissIme()
    send(input.value);input.value='';input.blur();updateSend()
  }
}
$('play').onchange=e=>{
  if(e.target.checked&&!state.manual&&!state.deskReady){
    e.target.checked=false
    Phone.command('desktopAccess')
  }else Phone.change('play',+e.target.checked)
}
$('walk').onchange=e=>Phone.change('walk',+e.target.checked)
$('idle').onchange=e=>{if(e.target.checked&&mem.count>=4){mem.count=0;commit('sync')}Phone.change('idle',+e.target.checked)}
if(!floating)document.addEventListener('visibilitychange',()=>{Phone.selecting(page==='friends'&&!document.hidden);if(!document.hidden)sync()})
if(!floating){
  canvas.onclick=tap
  const look=e=>{
    const r=canvas.getBoundingClientRect()
    if(r.width&&r.height)motion.look((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  }
  canvas.onpointerdown=look
  canvas.onpointermove=look
}
if(floating)$('composer').hidden=true
sync()
document.body.classList.remove('launching')
if(floating){geometry(Phone.geometry());if(!chatOnly&&state.play&&state.walk&&state.deskReady)Phone.command('scan')}
// Animate the rig on display ticks. Keep the original cadence for atlas-only pets.
function nextFrame(now){
  const wait=state?.saver?84:useBones()? (floating?30:15):48
  if(now-last>=wait){if(document.hidden||(!floating&&page&&page!=='size'))last=now;else frame()}
  requestAnimationFrame(nextFrame)
}
if(!chatOnly){requestAnimationFrame(nextFrame);setInterval(idleCheck,15000)}
