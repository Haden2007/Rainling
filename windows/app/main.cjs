'use strict'
const {app, BrowserWindow, ipcMain, screen, Menu, Tray, nativeImage, safeStorage, shell, net}=require('electron')
const path=require('node:path'),fs=require('node:fs'),{execFile}=require('node:child_process')
const {endpoint,defaultModel,apiReceipt,addReceipt,names,tr}=require('./logic.js')
const qa=process.argv.includes('--rainling-qa') && fs.existsSync(path.join(__dirname,'qa.cjs'))
if(qa)app.setPath('userData',path.join(app.getPath('temp'),'RainlingChatQA-'+process.pid))
if(!app.requestSingleInstanceLock()){app.quit();return}
app.setAppUserModelId('Rainling.Desktop')
const home=app.getPath('userData'),file=path.join(home,'settings.json'),ledger=path.join(home,'usage.json')
const read=(f,fallback)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return fallback}}
function write(f,value){fs.writeFileSync(f+'.tmp',JSON.stringify(value));fs.renameSync(f+'.tmp',f)}
const cfg={role:0,mask:0,size:100,gap:45,auto:false,walk:true,bones:true,uniform:0,play:false,social:true,continuous:true,share:false,idle:true,
 english:false,provider:'离线',model:'',keys:{},positions:{},tastes:Array(10).fill(''),...read(file,{})}
const usage=read(ledger,[])
let overlay,panel,tray,icon,shown=true,closing=false,tab='chat',focus=cfg.role,geometry=[],dragging=false,ignored=true,lastPulse=0
let anchor,usable=[],scanning=false,inFlight=0,controller=new AbortController()
const t=(zh,en)=>cfg.english?en:zh
const valid=id=>Number.isInteger(id)&&id>=0&&id<10
const send=(w,k,v)=>{if(w&&!w.isDestroyed())w.webContents.send('update',k,v)}
const view=()=>({...cfg,keys:Object.keys(cfg.keys),shown,focus})
const tell=()=>{send(overlay,'config',view());send(panel,'config',view())}
function persist(){write(file,cfg);tell();menu()}
const protect=s=>safeStorage.encryptString(s).toString('base64')
function importLocal(){
 if(!process.argv.includes('--use-local')||cfg.keys.DeepSeek||fs.existsSync(file))return
 const source=path.join(process.env.LOCALAPPDATA,'Rainling','deepseek.dpapi')
 if(!fs.existsSync(source))return
 const script="$ErrorActionPreference='Stop';$env:PSModulePath=Join-Path $PSHOME 'Modules';$v=ConvertTo-SecureString (Get-Content -LiteralPath (Join-Path $env:LOCALAPPDATA 'Rainling\\deepseek.dpapi') -Raw);$p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($v);try{[Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($p))}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}"
 try{
   const token=require('node:child_process').execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',windowsHide:true,timeout:7000,stdio:['ignore','pipe','ignore']})
   if(/^sk-[\w-]{20,128}$/.test(token.trim())){cfg.keys.DeepSeek=protect(token.trim());cfg.provider='DeepSeek';cfg.model=defaultModel(cfg.provider);write(file,cfg)}
 }catch(e){if(qa)console.log('local import error',e.name,e.code,e.status)}
}
function create(options,page){
 const w=new BrowserWindow({show:false,icon,...options,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,devTools:false,spellcheck:false}})
 w.removeMenu()
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.webContents.session.setPermissionRequestHandler((_wc,_p,cb)=>cb(false))
 w.loadFile(path.join(__dirname,page+'.html'))
 return w
}
const area=()=>screen.getPrimaryDisplay().workArea
function open(page='chat',id=cfg.role,pos){
 if(!valid(id))return
 focus=id; tab=page
 const a=area(),[w,h]=panel.getSize()
 const x=(pos?.x??a.width-20)+a.x,y=(pos?.y??a.height-20)+a.y
 panel.setPosition(Math.round(Math.max(a.x,Math.min(a.x+a.width-w,x-w-12))),Math.round(Math.max(a.y,Math.min(a.y+a.height-h,y-h+40))))
 tell();send(panel,'page',page);panel.show();panel.moveTop();panel.focus();send(overlay,'talk',page==='chat'?id:-1)
}
function hide(){if(panel.isVisible())panel.hide();send(overlay,'talk',-1)}
function visible(value){
 shown=value
 if(shown){overlay.showInactive();overlay.setAlwaysOnTop(true,'floating');if(panel.isVisible())panel.moveTop()}
 else{overlay.hide();hide()}
 tell();menu()
}
function change(key,value){
 if(['walk','play','idle','bones','share','social','continuous','auto','english'].includes(key)&&typeof value==='boolean')cfg[key]=value
 else if(key==='role'&&valid(value)){cfg.mask&=~(1<<value);cfg.role=value;focus=value}
 else if(key==='mask'&&Number.isInteger(value))cfg.mask=value&1023&~(1<<cfg.role)
 else if(key==='uniform'&&[0,1,2].includes(value))cfg.uniform=value
 else if(key==='size'&&value>=60&&value<=200)cfg.size=Math.round(value)
 else if(key==='gap'&&value>=5&&value<=300)cfg.gap=Math.round(value)
 else return
 if(key==='play')scan()
 if(key==='role'&&!shown)visible(true)
 persist()
}
function menu(id=cfg.role,pos=null){
 const items=[
 {label:tr(names[id],cfg.english)+'  ·  '+t('聊天','Chat'),click:()=>open('chat',id,pos)},
 {label:t('角色与换装','Characters'),click:()=>open('roles',id,pos)},
 {label:t('设置与用量','Settings & usage'),click:()=>open('settings',id,pos)},
 {type:'separator'},
 {label:t('自动散步','Walk'),type:'checkbox',checked:cfg.walk,click:()=>change('walk',!cfg.walk)},
 {label:t('回到任务栏上方','Return to taskbar'),click:()=>{cfg.positions={};write(file,cfg);send(overlay,'bottom');visible(true)}},
 {label:shown?t('隐藏桌宠','Hide pets'):t('显示桌宠','Show pets'),click:()=>visible(!shown)},
 {type:'separator'},{label:t('退出 Rainling','Quit Rainling'),click:()=>app.quit()}]
 const m=Menu.buildFromTemplate(items)
 if(pos)m.popup({window:overlay});else tray?.setContextMenu(m)
}
function scan(){
 if(!cfg.play){usable=[];send(overlay,'boxes',[]);return}
 if(scanning||!shown)return
 scanning=true
 execFile(path.join(__dirname,'Bounds.exe'),[String(process.pid)],{windowsHide:true,timeout:3000},(err,out)=>{
   scanning=false
   if(!cfg.play||closing)return
   try{
     const a=area(),scale=screen.getPrimaryDisplay().scaleFactor
     usable=err?[]:JSON.parse(out).map(b=>b.map((v,i)=>Math.round(v/scale)-(i%2?a.y:a.x)))
   }catch{usable=[]}
   send(overlay,'boxes',usable)
 })
}
function hitTest(){
 if(!shown||!overlay||overlay.isDestroyed())return
 const a=area(),pt=screen.getCursorScreenPoint(),x=pt.x-a.x,y=pt.y-a.y
 const id=geometry.findIndex(([u,v,w,h])=>x>=u&&y>=v&&x<u+w&&y<v+h)
 const pass=Date.now()-lastPulse>1800||(!dragging&&id<0)
 if(ignored!==pass){overlay.setIgnoreMouseEvents(pass);ignored=pass}
 if(id>=0&&!pass&&!dragging&&(!anchor||anchor.x!==x||anchor.y!==y)){anchor={x,y};send(overlay,'look',[x,y])}
}
function resetProvider(){
 controller.abort();controller=new AbortController()
 send(overlay,'reset');send(panel,'reset');persist()
}
ipcMain.on('event',({sender},key,d)=>{
 const desk=sender===overlay.webContents
 if(!desk&&sender!==panel.webContents)return
 if(key==='change')change(d[0],d[1])
 if(key==='ready'){send(desk?overlay:panel,'config',view());if(desk){send(overlay,'boxes',usable);overlay.setIgnoreMouseEvents(true);ignored=true;if(shown)overlay.showInactive()}}
 if(desk){
  if(key==='hit'){geometry=d;lastPulse=Date.now()}
  if(key==='drag')dragging=d
  if(key==='position'&&valid(d.id)){cfg.positions[d.id]=d.xy;write(file,cfg)}
  if(key==='open')open('chat',d.id,d)
  if(key==='menu'&&valid(d.id))menu(d.id,d)
  if(key==='reply')send(panel,'reply',d)
  if(key==='taste'&&valid(d.id)){cfg.tastes[d.id]=d.text;write(file,cfg)}
 }else{
  if(key==='hide')hide()
  if(key==='page'){tab=d;send(overlay,'talk',tab==='chat'?focus:-1)}
  if(key==='message'&&typeof d==='string'&&d.trim())send(overlay,'message',{id:focus,text:d.slice(0,1500)})
  if(key==='visible')visible(!shown)
  if(key==='bottom'){cfg.positions={};write(file,cfg);send(overlay,'bottom')}
  if(key==='forget'&&['DeepSeek','OpenAI'].includes(d)){delete cfg.keys[d];if(cfg.provider===d){cfg.provider='离线';cfg.model=''}resetProvider()}
 }
})
ipcMain.handle('invoke',async({sender},key,d)=>{
 if(sender===panel.webContents){
   if(key==='usage')return usage
   if(key==='save'){
    if(!['离线','DeepSeek','OpenAI'].includes(d.provider))return false
    if(d.provider!=='离线'){
     if(!/^[\w.:/-]{1,120}$/.test(d.model)||d.model.startsWith('sk-'))return false
     if(d.token){
       if(!/^[\x21-\x7e]{12,512}$/.test(d.token))return false
       try{cfg.keys[d.provider]=protect(d.token)}catch{return false}
     }
     if(!cfg.keys[d.provider])return false
    }
    cfg.provider=d.provider;cfg.model=d.provider==='离线'?'':d.model;resetProvider();return true
   }
   return
 }
 if(sender!==overlay.webContents)return
 if(key==='operate'){
   const files={calculator:'calc.exe',notepad:'notepad.exe',filemanager:'explorer.exe'}
   if(Object.hasOwn(files,d)){
      const exe=d==='filemanager'?path.join(process.env.SystemRoot,files[d]):path.join(process.env.SystemRoot,'System32',files[d])
      return await shell.openPath(exe)===''
   }
   if(d==='settings'){try{await shell.openExternal('ms-settings:');return true}catch{}}
   return false
 }
 if(key!=='ask'||inFlight>=2)return {error:429}
 const {provider,model}=cfg
 if(!cfg.keys[provider]||!['DeepSeek','OpenAI'].includes(provider))return {error:401}
 const started=Date.now()
 let status=0,raw=''
 inFlight++
 try{
   const body=JSON.parse(d.body)
   if(body.model!==model||!Array.isArray(body.messages)||body.messages.length>14||d.body.length>100000)throw Error()
   const token=safeStorage.decryptString(Buffer.from(cfg.keys[provider],'base64'))
   const r=await net.fetch(endpoint(provider),{method:'POST',redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(30000)]),
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:d.body})
   status=r.status
   if(status===200)raw=await r.text()
 }catch{}finally{inFlight--}
 const b=apiReceipt(provider,model,d.scene,started,status,raw)
 const same=usage.find(a=>a.hour===b.hour&&a.scene===b.scene&&a.service===b.service&&a.model===b.model&&a.tier===b.tier)
 if(same)addReceipt(same,b);else usage.push(b)
 try{write(ledger,usage)}catch{}
 send(panel,'usage')
 return status===200?{raw}:{error:status}
})
app.on('second-instance',()=>{if(panel){visible(true);open()}})
app.on('before-quit',()=>{closing=true;controller.abort()})
app.whenReady().then(()=>{
 importLocal()
 icon=nativeImage.createFromPath(path.join(__dirname,'frost.png')).resize({width:128})
 const a=area()
 overlay=create({...a,transparent:true,frame:false,hasShadow:false,resizable:false,movable:false,skipTaskbar:true,focusable:false,alwaysOnTop:true,backgroundColor:'#00000000'},'desktop')
 overlay.setIgnoreMouseEvents(true)
 panel=create({width:448,height:Math.min(594,a.height),minWidth:372,minHeight:Math.min(432,a.height),frame:false,alwaysOnTop:true,skipTaskbar:true,backgroundColor:'#faf9fd'},'panel')
 panel.setAlwaysOnTop(true,'pop-up-menu')
 panel.on('close',e=>{if(!closing){e.preventDefault();hide()}})
 panel.on('blur',()=>{
   if(tab!=='chat'||closing)return
   // The desktop overlay is non-focusable. Let its pointer-down reach us before closing.
   setTimeout(()=>{
     if(closing||panel.isDestroyed()||panel.isFocused()||!panel.isVisible()||tab!=='chat')return
     if(dragging){panel.focus();return}
     hide()
   },90)
 })
 overlay.webContents.on('render-process-gone',()=>{overlay.setIgnoreMouseEvents(true);dragging=false;overlay.reload()})
 screen.on('display-metrics-changed',()=>{overlay.setBounds(area());scan()})
 tray=new Tray(icon.resize({width:24}));tray.setToolTip('Rainling');tray.on('click',()=>{visible(true);open('roles')});menu()
 setInterval(hitTest,22);setInterval(scan,4200);scan()
 if(qa)require('./qa.cjs')({app,overlay,panel,open,change,hide,cfg,send})
})
