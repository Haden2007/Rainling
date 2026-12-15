import {trio,ui,trioHarmony} from './Trio.mjs'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {makeProfile} from '../profiles.mjs'
const here=fileURLToPath(new URL('.',import.meta.url))
const read=p=>readFileSync(p,'utf8').replaceAll('\r\n','\n')
const data=JSON.parse(read(join(here,'../research.json')))
const persona=['soryu','shikinami'].map((v,i)=>makeProfile(data,v).system+(i?
 '桌面上你是戴黑色猫耳帽、穿红外套的像素式波，双眼可见。说话落在判断和下一步。看人犹豫时先替对方省掉一件麻烦，关心往往放在句末。有时只用一句干脆的认可。低头把手缩回领口是你放松的习惯。':
 '桌面上你是穿蓝色校服、系红领结的像素惣流。常主动定下一个有趣的小目标，说清怎样算赢。你会叉腰眨眼示意对方跟上；别人沮丧时会把比赛悄悄改成合作。记住对方值得夸奖的具体努力。')+
 '控制标记只在系统要求时用一次。桌宠相遇时仅依据本轮桌面聊天认识另一个明日香，不借用对方版本的人际关系。')
const cn=['我是惣流·明日香。说吧，今天想先挑战哪件事？','式波·明日香。这里我来照看，你先忙。']
const taps=[['看到没？我就说我能行！','这一局算你快。再来？','喂，别光看着。一起试试！'],['嗯，我在。','慢一点。我又没走远。','别急，先顾好眼前这一步。']]
const en=[['Soryu','Asuka Soryu here. What’s our first challenge?','Did you see that?','You win this round.','Keep up with me!','We can try again tomorrow. Sleep well.','No contest today. We can do it together.'],['Shikinami','Shikinami here. I’ll stay close.','I’m here.','Easy. I’m not going anywhere.','One step at a time.','That’s enough for today. Get some sleep.','Take a break. I’ll stay.']]
const rel='你和对方是不同世界的明日香。只有桌面上的相遇是共同记忆。惣流爱出挑战，盼着别人认真应战；式波会拆解难点、给出干脆的判断。可以较劲，也可以互相补台。回应上一句的新信息，避免重复自报姓名和比较身份。'
function common(s){
 return s.replace(/identity='你是小龙娘.*/,()=> 'identity='+JSON.stringify(persona[0]))
 .replace(/identity='你是鲸鱼娘.*/,()=> 'identity='+JSON.stringify(persona[1]))
 .replace('住在云海边的好伙伴，常常交换贝壳和宝石。',rel)
 .replace(/const looks[^=\n]*=\['珍珠白龙角.*$/m, m=>m.slice(0,m.indexOf('='))+"=['蓝色校服与红领结','黑色猫耳帽和红外套']")
 .replace('我叫霜星。要一起去云上散步吗？',cn[0]).replace('我是蓝汐，来听听海里的悄悄话？',cn[1])
 .replace(/\['(?:咕噜咕噜|听，贝壳)[^\]]+\]/g,JSON.stringify(taps[1]))
 .replace(/\['角有点痒[^\]]+\]/g,JSON.stringify(taps[0]))
 .replace(/  \["Frost",.*/,'  '+JSON.stringify(en[0])+',').replace(/  \["Tide",.*/,'  '+JSON.stringify(en[1])+',')
 .replace('I tucked a little starlight under my wing.','One more thing I did well today.').replace('A tiny bubble to keep today in.','A quick note before I turn in.')
 .replace('今天的星光，我悄悄收进翅膀里了。','今天的成绩单，由我自己来写！').replace('咕噜，把今天装进一颗小泡泡。','今天的记录，趁还记得先写下来。')
 .replace('你是桌宠，聪明、俏皮、体贴，','你是桌宠，遵循自己的说话习惯，')
 .replace(/(function localReply\([^\n]+\n)[\s\S]*?\n}/,(_,a)=>a+
 "  if (/走走|散步/.test(prompt)) return whale?'[walk]走吧。慢点也行。':'[walk]跟上我，沿着这里走一圈！'\n"+
 "  if (/困|晚安|休息/.test(prompt)) return whale?'[rest]今天到这里。放心睡。':'[rest]明天再分胜负。晚安！'\n"+
 "  if (/难过|伤心|累|烦/.test(prompt)) return whale?'[sit]先坐一会。我不走。':'[heart]今天不比赛。我陪你慢慢来。'\n"+
 "  if (/你好|早|嗨|你是谁/.test(prompt)) return whale?'[wave]"+cn[1]+"':'[wave]"+cn[0]+"'\n"+
 "  if (/加油|鼓励/.test(prompt)) return whale?'[nod]只做最小的一步。够了。':'[cheer]先拿下一分，后面我们一起想！'\n"+
 "  return whale?'现在离线。聊天设置里接好 AI，我再听你说。':'还没连上呢。去聊天设置接好 AI，我们再聊！'\n}")
 .replace('支持龙娘霜星和鲸鱼娘蓝汐。点「大小」试动作。','开启 AI 表情和动作预览。点「大小」试试两人的招牌动作。')
 .replace('Frost and Tide. Try gestures under Size.','AI gestures and previews. Try signature poses under Size.')
 .replaceAll('骨骼动画 · 试用','像素动作 · AI 联动').replaceAll('Skeletal motion · Beta','Pixel gestures · AI')
 .replaceAll('换龙娘','换惣流').replaceAll('换鲸娘','换式波').replaceAll('龙娘 · 霜星','校服 · 惣流').replaceAll('鲸鱼娘 · 蓝汐','运动服 · 式波')
 .replaceAll('霜星','惣流').replaceAll('蓝汐','式波').replaceAll('小龙娘','明日香').replaceAll('鲸鱼娘','Asuka')
 .replaceAll('Frost','Soryu').replaceAll('Tide','Shikinami').replaceAll('Rainling Duo','Rainling Pixel')
 .replace(/const start = this.closed > 0 \? \(this.mirror \? 112 : 96\) : \(this.mirror \? 80 : 8\)/,'const start = this.mirror ? 80 : 8')
 .replace("    const row = this.pose === 'special'",
 "    const extra=['nod','tilt','shake','sit'].indexOf(this.pose)\n"+
 "    if(extra>=0)return 96+extra*8+(extra===3?Math.floor(this.phase/320)%8:Math.min(7,Math.floor(this.poseProgress()*8)))\n"+
 "    const row = this.pose === 'special'")
 .replace("this.pose === 'special' ? 9 :", "this.pose === 'special' ? 9 :")
 .replace('    if (row === 3) return','    if (row === 9) return 72+Math.min(7,Math.floor(this.poseProgress()*8))\n    if (row === 3) return')
 .replace(/(  (?:play|solve)\(slot[^\n]+\{\n)/g,'$1    if(slot===7||slot===8)return []\n')
 .replace('nod|tilt|shake|wave|hold|hug','nod|tilt|shake|wave|special|sit|hold|hug')
 .replace('、[pose:wave] 挥手。','、[pose:wave] 挥手、[pose:special] 招牌动作、[pose:sit] 坐下。')
 .replace('walk|rest|wave|heart|stretch|cheer|nap','walk|rest|wave|heart|stretch|cheer|nap|sit|special')
 .replace("['rest','walk','heart','stretch','cheer','nap']","['rest','walk','heart','stretch','cheer','nap','sit','special','nod']")
 .replace(/按心情选择动作，在回复开头加一个动作标记：.*?标记后必须有正文。/,'')
 .replace('this.faceRight?8:24','this.faceRight?8:80')
}
function sheets(dest){
 for(const [from,to] of [[7,10],[8,11],[9,9]])copyFileSync(join(here,'out/guest_'+from+'.webp'),join(dest,'guest_'+to+'.webp'))
 for(const i of [7,8])copyFileSync(join(here,'../../../tools/animation/duo/bones_'+i+'.png'),join(dest,'bones_'+i+'.png'))
}
function patch(file,transform=common){writeFileSync(file,transform(read(file)))}
export function harmony(root){
 const dir=join(root,'entry/src/main/ets')
 const apply=(name,fn=x=>x)=>patch(join(dir,name),s=>ui(fn(trio(common(s)))))
 trioHarmony(apply)
 for(const f of ['Language.ts','Readers.ts','Friends.ts','Protocol.ts','Motion.ts','Playground.ts','PetJournal.ts','Skeleton.ts','Chat.ets'])apply('core/'+f)
 apply('pages/ChatPanel.ets')
 patch(join(root,'entry/build-profile.json5'),s=>{
   const config=JSON.parse(s)
   config.buildOption.resOptions.ignoreResourcePattern=config.buildOption.resOptions.ignoreResourcePattern.filter(v=>!['**/guest_9.webp','**/guest_10.webp','**/guest_11.webp'].includes(v))
   config.buildOption.resOptions.ignoreResourcePattern.push(...['dragon','whale','dragon_steps','whale_steps'].map(v=>'**/'+v+'.png'))
   return JSON.stringify(config,null,2)
 })
 // These legacy components have no imports in this edition.
 for(const name of ['Lift','Whale'])apply('pages/'+name+'.ets',()=> 'export {}\n')
 apply('pages/RigCanvas.ets',s=>s.replace('[7,8].indexOf','[7,8,9,10,11].indexOf')
   .replace("app.media.guest_8')]","app.media.guest_8'),$r('app.media.guest_9'),$r('app.media.guest_10'),$r('app.media.guest_11')]")
   .replace('const rig=this.parts.length>0','const rig=this.slot<9&&this.parts.length>0')
   .replace('ctx.clearRect','ctx.imageSmoothingEnabled=this.slot<9\n    ctx.clearRect'))
 apply('pages/Index.ets',s=>s.replace("['nod','tilt','shake','wave','sit']","['nod','tilt','shake','wave','sit','special']").replace("['Nod','Tilt','Shake','Wave','Sit']","['Nod','Tilt','Shake','Wave','Sit','Pose']").replace("['点头','歪头','摇头','挥手','坐下']","['点头','歪头','摇头','挥手','坐下','招牌']"))

 apply('pages/ParkView.ets',s=>s.replace('@State parts:number[][]=[]','@State frame:number=0\n  @State parts:number[][]=[]').replace('this.parts=this.rig.play','this.frame=p.frame;this.parts=this.rig.play').replace('parts:this.parts','frame:this.frame,parts:this.parts'))
 sheets(join(root,'entry/src/main/resources/base/media'))
}
export function android(dest){
 sheets(dest)
 patch(join(dest,'logic.js'),s=>trio(common(s),true))
 patch(join(dest,'app.js'),s=>trio(common(s),true)
 .replace('parts:useBones()?','parts:slot<9&&useBones()?')
 .replace('sheets:[art.parts]','sheets:[art.parts||art.still]')
 .replace('renderParts(c,img,rig.play(d.slot,actor,p))','if(d.slot<9){c.imageSmoothingEnabled=true;renderParts(c,img,rig.play(d.slot,actor,p));c.restore();return}c.imageSmoothingEnabled=false;const edge=img.naturalWidth/8;c.drawImage(img,p.frame%8*edge,Math.floor(p.frame/8)*edge,edge,edge,0,0,418,418)')
 .replace('  c.drawImage(img,a*col','  c.imageSmoothingEnabled=role>=3||!!art.skin\n  c.drawImage(img,a*col')
 .replace("['sit','坐下','Sit']","['sit','坐下','Sit'],['special','招牌','Pose']"))
 patch(join(dest,'style.css'),s=>s+'\ncanvas,.actorPic{image-rendering:pixelated}\n.rigActions{flex-wrap:wrap}\n')
 new vm.Script(read(join(dest,'app.js')))
 const code=read(join(dest,'logic.js'))
 assert.doesNotMatch(code+read(join(dest,'app.js')),/唐舞麟|古月娜|克莱恩/)
 const sandbox=vm.createContext({})
 const run=src=>vm.runInContext(src,sandbox)
 run(code)
 assert.equal(run('names.join()'),'惣流,式波,绫波丽,霜星,蓝汐')
 assert.equal(run('costume(2,0)'),9)
 assert.equal(run("new Skeleton().solve(9,new Motion(),false).length"),0)
 assert.ok(JSON.parse(run("requestBody(DEEP,'deepseek-flash',[],'你好',false,false,0)")).messages[0].content.includes('绫波丽'))
 assert.ok(run("sceneBody(DEEP,'deepseek-flash',2,1,[],'','')").includes('另一条故事线'))
 const group=run('new Gathering(mobileMask,false)')
 group.tick(50,2,7,400,740,108,30,740,true,false,30)
 assert.equal(group.members.map(p=>p.id).sort().join(),'0,1,2')
 for(const lead of [2,0,1,2]){
   group.tick(50,lead,7,400,740,108,30,740,false,true,30)
   assert.equal(group.members.length,3)
   for(const actor of group.members)for(const peer of group.members)if(actor!==peer)assert.ok(Math.abs(actor.x-peer.x)>85)
 }
 for(const provider of ['DEEP',"'Water555'"]){
   const req=JSON.parse(run("requestBody("+provider+",defaultModel("+provider+"),[],'你好',false,false,0)"))
   assert.ok(req.messages[0].content.includes('绫波丽')&&req.messages[0].content.includes('零号机'))
 }
 assert.ok(run("readerReply(0,'谢谢你。',0)").includes('自己想'))
 assert.equal(run("guestAction('我明白了')"),'special')
 assert.ok(run("enGreeting(2)").includes('Rei'))
 assert.ok(run("rigged(9)"))
 assert.ok(run("(()=>{const c=new DuoCopy(),j=new PetJournal();return c.read(c.capture(j,j,'','',j,'',j,'',j,''))&&c.books.length===5})()"))
 for(const width of [200,254,340,780]){
   const narrow=run('new Gathering(mobileMask,false)')
   narrow.tick(50,3,31,width,680,108,width*.28,680,false,true,60)
   for(const a of narrow.members)for(const b of narrow.members)if(a!==b)
     assert.ok(Math.abs(a.x-b.x)>85||Math.abs(a.y-b.y)>92,'overlapping spawns')
 }
 assert.ok(run("(()=>{const r=new ModelRoutes();r.enabled=true;r.assign(3,DEEP,'deepseek-flash');r.assign(4,'Water555','gpt-6-luna');return r.pick(3).provider===DEEP&&r.pick(4).model==='gpt-6-luna'&&r.pick(2).provider===LOCAL})()"))
 const cast=run('new Gathering(mobileMask,false)')
 for(const id of [0,1,2,3,4]){
   cast.tick(50,id,31,800,740,108,311,740,true,false,30)
   assert.equal(cast.members.map(p=>p.id).sort().join(),'0,1,2,3,4')
 }
 assert.equal(run('mobileRoles.map(i=>costume(i,0)).join()'),'10,11,9,7,8')
 for(const id of [3,4]){
   const who=id===3?'小龙娘霜星':'鲸鱼娘蓝汐'
   assert.ok(run("new Skeleton().solve("+(id+4)+",new Motion(),false).length")>0)
   for(const service of ['DEEP',"'Water555'"]){
     const body=JSON.parse(run("requestBody("+service+",defaultModel("+service+"),[],'你好',false,false,"+(id-2)+")"))
     assert.ok(body.messages[0].content.includes(who))
   }
   assert.ok(run("sceneBody(DEEP,'deepseek-flash',"+id+","+(7-id)+",[],'','')").includes('老朋友'))
   assert.ok(run("sceneBody(DEEP,'deepseek-flash',"+id+",2,[],'','')").includes('不同世界'))
 }
 for(const id of [0,1]){
   for(const provider of ['DEEP',"'Water555'"]){
     const body=JSON.parse(run("requestBody("+provider+",defaultModel("+provider+"),[],'你好',"+Boolean(id)+")"))
     assert.ok(body.messages[0].content.includes(persona[id]))
     assert.ok(!body.messages[0].content.includes(persona[1-id]))
   }
   assert.ok(run("sceneBody(DEEP,'deepseek-flash',"+id+","+(1-id)+",[],'','')").includes('共同记忆'))
   assert.equal(run("new Skeleton().solve("+(10+id)+",new Motion(),false).length"),0)
 }
 for(const [pose,row] of Object.entries({nod:12,tilt:13,shake:14,sit:15,special:9,wave:3,heart:4,nap:6,cheer:7,stretch:5})){
   assert.equal(run("(()=>{let m=new Motion();m.react('"+pose+"');m.tick(80,1,96,false,false);return m.guestFrame(false)>>3})()"),row,pose)
 }
 assert.equal(run("rigAction('[pose:special]来吧')"),'special')
 console.log('PASS pixel roles, model requests, dialogue and motion dispatch')
}