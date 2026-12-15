'use strict'
const $=s=>document.querySelector(s)
let cfg,page='chat',count=0,waiting=-1,period=1
const histories=Array.from({length:10},()=>[]),draft=Array(10).fill('')
const textOf=(z,e)=>cfg.english?e:z
const nameOf=id=>tr(names[id],cfg.english)
const set=(k,v)=>desk.send('change',[k,v])
function el(tag,parent,text='',cls=''){
 const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node
}
function btn(parent,text,fn,cls=''){const b=el('button',parent,text,cls);b.onclick=fn;return b}
function portrait(i,id){
 const n=costume(id,cfg.uniform)
 i.style.backgroundImage='url(faces21.png)';i.style.backgroundSize='400% 300%';i.style.backgroundPosition=n%4*100/3+'% '+Math.floor(n/4)*50+'%'
}
function navigate(key){
 page=key;desk.send('page',key)
 for(const b of document.querySelectorAll('nav button'))b.classList.toggle('current',b.dataset.page===key)
 for(const s of document.querySelectorAll('section'))s.hidden=s.id!==key
 render()
 if(key==='chat')$('#input').focus()
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>navigate(b.dataset.page)
$('#close').onclick=()=>desk.send('hide')
document.onkeydown=e=>{if(e.key==='Escape')desk.send('hide')}
$('#input').oninput=e=>draft[cfg.focus]=e.target.value
$('#input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey&&e.keyCode!==229){e.preventDefault();$('#compose').requestSubmit()}}
$('#compose').onsubmit=e=>{
 e.preventDefault()
 const input=$('#input'),text=input.value.trim()
 if(!text||waiting>=0)return
 waiting=cfg.focus
 histories[waiting].push({line:text,mine:true})
 input.value=draft[waiting]=''
 desk.send('message',text);drawChat();input.focus()
}
function modelName(){return cfg.provider===LOCAL?textOf('离线陪伴','Offline'):cfg.provider===DEEP&&cfg.model===defaultModel(DEEP)?'DeepSeek V4.1 Flash':cfg.provider+' · '+cfg.model}
function drawChat(){
 const id=cfg.focus,r=readers[id-2]
 portrait($('#person i'),id)
 $('#person b').textContent=nameOf(id)
 $('#person small').textContent=textOf('拖标题移窗 · 拖角色移动','Drag the title or pet to move')
 $('#next').textContent=textOf('打开应用','Open app')
 $('#next').onclick=()=>navigate('roles')
 const list=$('#messages');list.replaceChildren()
 el('div',list,cfg.english?enGreeting(id):r?.greeting||(id?'我是蓝汐，来听听海里的悄悄话？':'我叫霜星。要一起去云上散步吗？'),'msg')
 for(const entry of histories[id])el('div',list,entry.line,entry.mine?'msg mine':'msg')
 if(waiting===id)el('div',list,'…','msg')
 $('#submit').disabled=waiting>=0
 list.scrollTop=list.scrollHeight
 const input=$('#input');input.placeholder=textOf('和'+nameOf(id)+'说点什么…','Message '+nameOf(id)+'…')
 if(input.value!==draft[id])input.value=draft[id]
}
function box(root){return el('div',root,'','box')}
function row(parent,title){const r=el('div',parent,'','row');if(title)el('span',r,title);return r}
function toggle(parent,title,k){
 const r=el('label',parent,'','row');el('span',r,title)
 const c=el('input',r);c.type='checkbox';c.checked=cfg[k];c.onchange=()=>set(k,c.checked)
}
function range(parent,title,k,min,max,suffix){
 const r=row(parent,title),c=el('input',r),out=el('output',r,cfg[k]+suffix)
 Object.assign(c,{type:'range',min,max,value:cfg[k]})
 c.oninput=()=>out.textContent=c.value+suffix
 c.onchange=()=>set(k,+c.value)
}
function characters(){
 const root=$('#roles'),pos=root.scrollTop;root.replaceChildren()
 const head=row(root);el('b',head,textOf('角色','Characters'))
 btn(head,textOf('只留主角','Solo'),()=>set('mask',0));btn(head,textOf('全部加入','Add all'),()=>set('mask',1023))
 const grid=el('div',root,'','grid')
 for(const id of [0,1,2,9,3,4,5,6,7,8]){
   const main=cfg.role===id,on=!!(cfg.mask&(1<<id)),card=el('div',grid,'',main?'card chosen':'card')
   const pick=btn(card,'',()=>{set('role',id);navigate('chat')})
   portrait(el('i',pick),id);el('span',pick,nameOf(id))
   const sub=btn(card,main?textOf('主角','Lead'):on?'✓':'＋',()=>set('mask',cfg.mask^(1<<id)),on?'plus on':'plus')
   sub.disabled=main;sub.title=textOf('切换桌面同伴','Toggle companion')
 }
 el('small',root,textOf('点头像切换主角，点 ＋ 让同伴加入。长按拖动，双击任意角色聊天。','Choose a portrait to switch leads. Add companions with +. Hold to drag.'))
 el('h3',root,textOf('唐舞麟 · 换装','Tang Wulin · Outfit'))
 const suits=row(root)
 for(const [n,title] of (cfg.english?['Classic','School','Scarf']:['经典白衣','史莱克校服','红围巾']).entries()){
   const b=btn(suits,'',()=>set('uniform',n),'suit'+(cfg.uniform===n?' chosen':''))
   el('img',b).src='suit_'+n+'.png';el('span',b,title)
 }
 const r=row(root);r.style.marginTop='12px'
 btn(r,cfg.shown?textOf('隐藏桌宠','Hide pets'):textOf('显示桌宠','Show pets'),()=>desk.send('visible'))
 btn(r,textOf('回到任务栏上方','Reset positions'),()=>desk.send('bottom'))
 root.scrollTop=pos
}
async function usageView(){
 const a=$('#usage')
 if(!a)return
 const rows=await desk.call('usage'),report=billReport(rows,period),sum=report.total
 a.replaceChildren()
 const line=row(a);el('span',line,tr(sum.money(),cfg.english)).id='estimate'
 const sel=el('select',line);sel.style.width='102px'
 for(const [i,s] of (cfg.english?['Today','Month','All time']:periods).entries())sel.add(new Option(s,i,false,i===period))
 sel.onchange=()=>{period=+sel.value;usageView()}
 el('small',a,cfg.english?sum.calls+' calls · '+(sum.input+sum.output)+' tokens · '+sum.failed+' failed':sum.detail())
 for(const b of report.models)el('small',a,b.label+' · '+b.calls+' · '+tr(b.money(),cfg.english))
 el('small',a,textOf('按北京时间和标准文本价格估算，以服务商账单为准。','Estimated at standard rates, UTC+8. Check provider invoices.'))
}
function settings(){
 const root=$('#settings'),pos=root.scrollTop
 const form=root.querySelector('.ai')
 const draftService=form?.querySelector('select').value
 const draftModel=form?.querySelector('input[type=text]').value
 const draftToken=form?.querySelector('input[type=password]').value
 root.replaceChildren()
 const a=box(root)
 toggle(a,'English','english')
 range(a,textOf('桌宠大小','Size'),'size',60,200,'%')
 range(a,textOf('散步间隔','Walk interval'),'gap',5,300,textOf(' 秒',' s'))
 for(const [k,z,e] of [['walk','自动散步','Walk'],['bones','骨骼动画','Skeletal animation'],['play','桌面与窗口互动','Explore icons & windows'],['auto','AI 决定散步间隔','AI walk timing']])toggle(a,textOf(z,e),k)
 el('small',a,textOf('互动只读取可见桌面图标和窗口边缘的位置。','Exploration uses only visible icon and window geometry.'))
 el('h3',root,textOf('聊天服务','Chat provider'))
 const ai=box(root),service=el('select',ai)
 ai.classList.add('ai')
 for(const v of [LOCAL,DEEP,GPT])service.add(new Option(tr(v,cfg.english),v,false,v===cfg.provider))
 const fields=el('div',ai),model=el('input',fields),key=el('input',fields)
 model.type='text';model.placeholder=textOf('模型名称','Model ID');model.maxLength=120
 key.type='password';key.autocomplete='off';key.maxLength=512
 const bar=row(ai),forget=btn(bar,textOf('移除密钥','Remove key'),()=>{desk.send('forget',service.value);key.value=''})
 const save=btn(bar,textOf('保存配置','Save'),async()=>{
   const ok=await desk.call('save',{provider:service.value,model:model.value.trim(),token:key.value.trim()})
   if(ok){key.value='';navigate('chat')}
   else note.textContent=textOf('请检查模型名称和 API Key。','Check the model name and API key.')
 },'primary')
 const note=el('small',ai,textOf('密钥仅保存在本机，切换服务会清空当前聊天记录。','Keys stay on this PC. Changing providers clears chats.'))
 function fill(){
  fields.hidden=service.value===LOCAL
  model.value=service.value===cfg.provider?cfg.model:defaultModel(service.value)
  key.value='';forget.disabled=!cfg.keys.includes(service.value)
  key.placeholder=forget.disabled?'API Key':textOf('已加密保存，留空沿用','Saved · leave blank to keep')
 }
 if(draftService)service.value=draftService
 service.onchange=fill;fill()
 if(draftService){model.value=draftModel;key.value=draftToken}
 el('h3',root,textOf('主动陪伴','Conversation'))
 const social=box(root)
 toggle(social,textOf('AI 主动说话','Proactive chat'),'idle')
 toggle(social,textOf('相遇时 AI 对话','AI encounters'),'social')
 toggle(social,textOf('持续自动交流','Continuous encounters'),'continuous')
 toggle(social,textOf('角色共享最近 10 条对话','Share last 10 lines'),'share')
 el('small',social,textOf('持续交流默认开启，自动相遇不限次数，至少间隔 90 秒，会消耗 API 额度。关闭持续交流后每次启动最多自动相遇 4 次。主动陪伴最多 4 次。','Continuous encounters are on by default, at least 90 seconds apart, with no count limit. API fees apply. Turn off for a limit of four. Up to four check-ins per session.'))
 el('h3',root,textOf('API 费用','API usage'))
 box(root).id='usage';usageView();root.scrollTop=pos
}
function render(){
 document.documentElement.lang=cfg.english?'en':'zh-CN'
 $('#status').textContent=modelName()
 document.querySelectorAll('nav button').forEach((b,i)=>b.textContent=(cfg.english?['Chat','Characters','Settings']:['聊天','角色','设置'])[i])
 if(page==='roles')characters();else if(page==='settings')settings();else drawChat()
}
desk.listen((k,d)=>{
 if(k==='config'){cfg=d;render()}
 if(k==='page')navigate(d)
 if(k==='reset'){histories.forEach(a=>a.length=0);draft.fill('');waiting=-1}
 if(k==='reply'){
   if(!d.auto)waiting=-1
   const h=histories[d.id];h.push({line:d.line})
   if(h.length>80)h.splice(0,h.length-80)
   if(page==='chat')drawChat()
 }
 if(k==='usage'&&page==='settings')usageView()
})
document.querySelector('nav button').classList.add('current')
desk.send('ready')
