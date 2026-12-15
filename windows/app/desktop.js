'use strict'
const crew=new Gathering(),images=new Map(),views=new Map(),books=Array.from({length:10},()=>[])
const bubble=document.querySelector('#bubble'),actors=document.querySelector('#actors')
let cfg,role,leadX,leadY,floor,track,side,prev=0,held,tapJob,lastTap=-1,talkingTo=-1,active=false,announce,epoch=0
let idleAt=Date.now()+120000,idleCount=0,chosenGap=0,variation=0,lastHit='',lastPulse=0,boxes=[]
const bound=(x,hi)=>Math.max(0,Math.min(hi,x))
const title=id=>tr(names[id],cfg.english)
const label=(zh,en)=>cfg.english?en:zh
function resize(reset=false){
 const old=side
 side=Math.min(Math.round(150*cfg.size/100),innerWidth,innerHeight)
 track=innerWidth-side;floor=innerHeight-side
 if(reset){
   const xy=cfg.positions[role]||[.77,1]
   leadX=xy[0]*track;leadY=xy[1]*floor
 }else{leadX=bound(leadX+(old-side)/2,track);leadY=bound(leadY+old-side,floor)}
 crew.desks=cfg.play?platforms(boxes,1,innerWidth,innerHeight):[]
}
window.onresize=()=>{if(cfg)resize()}
function imageFor(name){
 if(!images.has(name)){const i=new Image();i.src=name;images.set(name,i)}
 return images.get(name)
}
function surface(cls){
 const c=document.createElement('canvas');c.className=cls;actors.append(c);return c
}
function place(el,x,y){el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'}
function prop(v,r){
 if(!r.length){if(v.prop)v.prop.hidden=true;return}
 const el=v.prop??=surface('prop')
 el.hidden=false
 const [left,top,w,h,bridge,delta,sag]=r
 const pad=10
 el.width=Math.ceil(w+2*pad);el.height=Math.ceil(h+2*pad+Math.abs(delta||0)+Math.abs(sag||0))
 place(el,left-pad,top-pad)
 const g=el.getContext('2d');g.translate(pad,pad);g.lineCap='round'
 for(const [spot,x,y,u,z,size,color] of propLines(w,h,!!bridge,delta,sag)){
  g.beginPath()
  if(spot){g.fillStyle=propColors[color];g.arc(x,y,size,0,Math.PI*2);g.fill()}
  else{g.strokeStyle=propColors[color];g.lineWidth=size;g.moveTo(x,y);g.lineTo(u,z);g.stroke()}
 }
}
function paint(p){
 const id=p.id,m=p.motion,slot=costume(id,cfg.uniform),play=p.play
 if(!views.has(id)){
   const c=surface('actor');c.dataset.id=id;c.width=c.height=418
   views.set(id,{canvas:c,ctx:c.getContext('2d')})
   const xy=cfg.positions[id]
   if(id!==role&&xy){p.x=xy[0]*track;p.y=xy[1]*floor}
 }
 const v=views.get(id),canvas=v.canvas,g=v.ctx
 if(v.side!==side){v.side=side;canvas.style.width=canvas.style.height=side+'px'}
 place(canvas,p.x,p.y);prop(v,play.ladder)
 const rig=cfg.bones&&rigged(slot)?imageFor('bones_'+slot+'.png'):null
 if(rig&&!rig.complete)return
 const nodes=rig?.naturalWidth?(play.phase?p.rig.play(slot,m,play):p.rig.solve(slot,m,p.held)):[]
 const img=nodes.length?rig:imageFor('guest_'+slot+'.webp')
 if(!img.naturalWidth)return
 g.clearRect(0,0,418,418)
 g.save()
 if(play.phase){
   const swing=play.phase==='swing'
   g.translate(209,swing?0:209);g.rotate(play.angle*Math.PI/180);g.translate(-209,swing?0:-209)
   if(swing){
     for(const [color,w] of [['#543666',12],['#ffdc91',6]]){
       g.lineCap='round';g.lineWidth=w;g.strokeStyle=color;g.beginPath()
       g.moveTo(174,0);g.lineTo(121,307);g.lineTo(297,307);g.lineTo(244,0);g.stroke()
     }
     g.translate(209,370);g.scale(.74,.74);g.translate(-209,-418)
   }
 }
 if(nodes.length){
   const d=img.naturalWidth/5
   for(const [i,x,y,a,sx,sy,u,z] of nodes){
     g.save();g.translate(x,y);g.rotate(a);g.scale(sx,sy)
     g.drawImage(img,i%5*d,Math.floor(i/5)*d,d,d,-u,-z,418,418);g.restore()
   }
 }else{
   const f=play.phase?play.frame:m.guestFrame(p.held),w=img.naturalWidth/8,h=img.naturalHeight/16
   g.drawImage(img,f%8*w,Math.floor(f/8)*h,w,h,0,0,418,418)
 }
 g.restore()
}
function speak(id,text,ms=9000){announce={id,text,until:Date.now()+ms}}
function showBubble(){
 let id,text
 if(crew.talking){id=crew.pending?crew.who:crew.speaker;text=title(id)+'  '+(crew.line||'…')}
 else if(announce&&announce.until>Date.now()){id=announce.id;text=announce.text}
 const p=crew.find(id)
 bubble.hidden=!p||!text
 if(bubble.hidden)return
 if(bubble.textContent!==text)bubble.textContent=text
 bubble.style.left=bound(p.x+(side-bubble.offsetWidth)/2,innerWidth-bubble.offsetWidth)+'px'
 bubble.style.top=bound(p.y<bubble.offsetHeight+10?p.y+side+4:p.y-bubble.offsetHeight-3,innerHeight-bubble.offsetHeight)+'px'
}
async function meet(){
 const key=crew.ticket
 const body=crew.body(cfg.provider,cfg.model,cfg.tastes[crew.who])
 let text=''
 try{const r=await desk.call('ask',{body,scene:'角色相遇'});if(r.raw)text=readAnswer(r.raw)}catch{}
 if(key!==crew.ticket)return
 if(!text)speak(crew.who,label('相遇对话未连接，请检查模型设置。','Check the model settings.'))
 crew.answer(key,text)
}
function tick(now){
 if(!cfg?.shown||now-prev<32)return
 const dt=Math.min(100,now-prev);prev=now
 const blocked=talkingTo>=0||active||!!held
 const gap=cfg.auto&&chosenGap||cfg.gap
 crew.continuous=cfg.continuous;crew.enabled=cfg.social&&cfg.provider!==LOCAL;crew.bones=cfg.bones;crew.uniform=cfg.uniform
 crew.english=cfg.english;crew.share=cfg.share;crew.playing=!!crew.find(role)?.play.phase
 crew.tick(dt,role,cfg.mask,track,floor,side,leadX,leadY,cfg.walk&&!blocked,blocked,gap)
 const p=crew.find(role),m=p.motion,play=p.play
 if(crew.request)meet()
 crew.drive(m)
 m.x=p.x/Math.max(track,1);play.acrobatics=cfg.bones
 const busy=blocked||p.down||crew.involved(role)
 if(!p.held&&play.tick(dt,crew.desks,track,floor,side,p.x,p.y,cfg.walk&&cfg.play,busy,gap)){
   p.x=play.x;p.y=play.y;m.x=p.x/Math.max(track,1);m.tick(dt,track,side,false,false,gap)
   if(!play.phase)m.dropped()
 }else{m.tick(dt,track,side,cfg.walk&&!busy,false,gap);p.x=m.x*track}
 leadX=p.x;leadY=p.y
 for(const [id,v] of views)if(!crew.find(id)){v.canvas.remove();v.prop?.remove();views.delete(id)}
 const hits=[]
 for(const actor of crew.members){
   paint(actor)
   hits.push([Math.round(actor.x+side*.13),Math.round(actor.y+side*.05),Math.round(side*.74),Math.round(side*.93)])
 }
 const key=JSON.stringify(hits)
 if(key!==lastHit||now-lastPulse>600){lastHit=key;lastPulse=now;desk.send('hit',hits)}
 showBubble()
 if(cfg.idle&&cfg.provider!==LOCAL&&Date.now()>=idleAt&&idleCount<4&&!blocked&&!crew.talking){
   idleAt=Date.now()+900000;idleCount++
   chat(role,(readers[role-2]?readerIdle(role-2,idleCount-1):'说一句新的温柔的陪伴短句。')+'不要猜测用户正在做什么。'+label('不超过三十字。','In 15 English words or fewer.'),true)
 }
}
function loop(now){requestAnimationFrame(loop);tick(now)}
function resetIdle(){idleAt=Math.max(idleAt,Date.now()+120000)}
document.oncontextmenu=e=>{
 e.preventDefault();const id=Number(e.target.dataset.id)
 if(crew.find(id))desk.send('menu',{id,x:e.clientX,y:e.clientY})
}
document.onpointerdown=e=>{
 const id=Number(e.target.dataset.id),p=crew.find(id)
 if(e.button!==0||held||!p)return
 e.target.setPointerCapture(e.pointerId);resetIdle()
 crew.touch(id,'down');desk.send('drag',true)
 held={id,x:e.clientX,y:e.clientY,dx:0,dy:0}
 held.job=setTimeout(()=>{if(held?.id===id)drag()},260)
}
function drag(){
 const {id,dx,dy}=held
 crew.touch(id,'drag',dx,dy)
 if(id===role){const p=crew.find(id);leadX=p.x;leadY=p.y}
}
document.onpointermove=e=>{
 if(!held)return
 held.dx=e.clientX-held.x;held.dy=e.clientY-held.y
 if(talkingTo>=0&&Math.hypot(held.dx,held.dy)>5&&!crew.find(held.id)?.held){
   clearTimeout(held.job);drag()
 }else if(crew.find(held.id)?.held)drag()
}
function release(e){
 if(!held)return
 const {id,job}=held;clearTimeout(job);held=null;desk.send('drag',false)
 const p=crew.find(id)
 if(!p)return
 const moved=p.held
 crew.touch(id,'up')
 if(moved){
   const xy=[p.x/Math.max(track,1),p.y/Math.max(floor,1)]
   cfg.positions[id]=xy;desk.send('position',{id,xy});return
 }
 if(e.type!=='pointerup')return
 if(tapJob&&lastTap===id){
   clearTimeout(tapJob);tapJob=null
   desk.send('open',{id,x:p.x,y:p.y+side})
 }else{
   lastTap=id
   tapJob=setTimeout(()=>{crew.touch(id,'tap');tapJob=null},285)
 }
}
document.onpointerup=document.onpointercancel=release
window.onblur=()=>release({type:'cancel'})
async function chat(id,text,auto=false){
 const gen=epoch
 if(active){desk.send('reply',{id,error:true,line:label('上一条还没说完。','Still replying.')});return}
 active=true;crew.stop();resetIdle()
 const lines=books[id],reader=readers[id-2],taste=auto?cfg.tastes[id]:preference(cfg.tastes[id],text)
 if(taste!==cfg.tastes[id]){cfg.tastes[id]=taste;desk.send('taste',{id,text:taste})}
 let result='',failed=false
 const steps=auto?[]:/^(请|请帮我|帮我)?(打开|启动)(一下)?记事本[。！! ]*$/.test(text.trim())?['notepad']:directPlan(text)
 try{
  if(steps.length){
    for(const step of steps){
      if(step.startsWith('calc:'))result+=step.slice(5)+' = '+calculate(step.slice(5))+' '
      else result+=await desk.call('operate',step)?label('已'+stepTitle(step)+'。','Opened '+step+'. '):label('Windows 版暂不支持这个操作。','This action is unavailable on Windows.')
    }
  }else if(cfg.provider===LOCAL){
    result=cfg.english?enReply(id,text,variation++):reader?readerReply(id-2,text,variation++,lines.at(-2)?.content||''):localReply(text,id===1)
  }else{
    const body=requestBody(cfg.provider,cfg.model,lines,text,id===1,cfg.auto,id-2,'',taste,cfg.share?background(crew.events):'',cfg.english,cfg.bones)
    const response=await desk.call('ask',{body,scene:auto?'主动陪伴':'手动聊天'})
    if(!response.raw){failed=true;result=label('连接失败 '+(response.error||'')+'。'+explain(response.error),'Request failed. Check your connection and key.')}
    else result=readAnswer(response.raw)
  }
 }catch{failed=true;result=label('未收到回复，请检查模型设置。','Check your model settings.')}
 if(gen!==epoch)return
 active=false
 const line=spokenPart(result,cfg.english)
 if(!failed){
  if(!auto)lines.push(new Message('user',text))
  lines.push(new Message('assistant',line))
  if(lines.length>40)lines.splice(0,lines.length-40)
  if(cfg.share&&!auto&&!steps.length)crew.events=remember(remember(crew.events,'用户对'+title(id),text),title(id),line)
  const m=crew.find(id)?.motion
  m?.react((cfg.bones&&rigAction(result))||(reader?guestAction(line):actionOf(result)))
  m?.say(line)
  if(cfg.auto&&aiInterval(result))chosenGap=aiInterval(result)
 }else if(auto)idleCount=4
 if(talkingTo!==id)speak(id,line.slice(0,110))
 desk.send('reply',{id,line,auto,error:failed})
}
desk.listen((k,d)=>{
 if(k==='config'){
   const old=cfg;cfg=d
   if(!cfg.share)crew.events=[]
   if(!old||role!==cfg.role){role=cfg.role;crew.members=[];crew.stop();resize(true)}
   else if(old.size!==cfg.size||old.play!==cfg.play)resize()
   if(!old?.idle&&cfg.idle){idleCount=0;idleAt=Date.now()+120000}
   if(!old||old.mask!==cfg.mask||old.role!==cfg.role||old.uniform!==cfg.uniform){
     const keep=new Set()
     for(let i=0;i<10;i++)if(i===role||(cfg.mask&(1<<i))){
       const n=costume(i,cfg.uniform);keep.add('bones_'+n+'.png');keep.add('guest_'+n+'.webp')
     }
     for(const key of images.keys())if(!keep.has(key))images.delete(key)
   }
   if(!cfg.shown){crew.stop();release({type:'cancel'})}
 }
 if(k==='reset'){epoch++;active=false;crew.stop();crew.events=[];books.forEach(b=>b.length=0)}
 if(k==='boxes'){boxes=d;if(cfg)crew.desks=cfg.play?platforms(d,1,innerWidth,innerHeight):[]}
 if(k==='bottom'){cfg.positions={};crew.members=[];crew.stop();resize(true)}
 if(k==='talk'){talkingTo=d;if(d>=0){crew.stop();announce=null}resetIdle()}
 if(k==='look')for(const p of crew.members)p.motion.look((d[0]-p.x)/side,(d[1]-p.y)/side)
 if(k==='message')chat(d.id,d.text)
})
desk.send('ready')
requestAnimationFrame(loop)
