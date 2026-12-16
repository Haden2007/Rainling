import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
const rei=readFileSync(new URL('Rei.ts',import.meta.url),'utf8')
const base=readFileSync(new URL('../../../entry/src/main/ets/core/Readers.ts',import.meta.url),'utf8')
const types=base.slice(base.indexOf('export class Scene'),base.indexOf('const voices'))+base.slice(base.indexOf('export class Reader'),base.indexOf('export const readers')).replace(/this.notes = notes .*/,'this.notes = notes')
const standalone=stripTypeScriptTypes(types+rei).replace(/^export /gm,'')
const en=['Rei','I’m Rei Ayanami. May I stay here?','I heard you.','Your hand is warm.','This time I said hello first.','Good night. Tomorrow is soon enough.','You can sit here. We don’t have to talk.']
const topics=[['你喜欢什么样的安静？','What kind of quiet do you like?','The kind where I can hear someone turning a page.'],['一起散步吗？','Shall we walk together?','Yes. I’ll keep pace with you.'],['今天有点累。','I’m tired today.','Let’s stop here. No need to explain.'],['谢谢你。','Thank you.','I wanted to do it.']]
const originalLanguage=readFileSync(new URL('../../../entry/src/main/ets/core/Language.ts',import.meta.url),'utf8')
const duoEnglish=originalLanguage.match(/^  \["(?:Frost|Tide)",.*$/gm).join('\n')
topics.push(['今天捡到了什么？','What did you find today?','A little stone that turns the clouds purple.'],['带我去散步吧。','Take me for a walk.','Let’s walk along the edge of that cloud!'],['想休息一下。','I need a rest.','Come sit by my wing.'],['贝壳里有什么声音？','What can you hear in the shell?','A whale song with a long last note.'],['去海边走走？','Walk along the beach?','Let’s follow the tide line.'],['今天想吃什么？','What would you like to eat?','A blueberry cupcake. Maybe two.'])
const bondRei="if(a>=3&&b>=3)return '霜星和蓝汐是云海边的老朋友，喜欢互换宝石和贝壳，知道彼此的小习惯。接着上一句聊，不重复介绍。' ;if(a>=3||b>=3)return '你们从不同世界来到同一张桌面，可以从上次聊天延续话题，没有共同的原作经历。主动回应对方的细节，保持自己的口吻。' ;if(a===2||b===2)return (a===0||b===0)?'绫波丽与惣流是同学和搭档。惣流在意自己的努力是否被看见，丽会留意具体的细节。可以对比赛、分工或安静的含义有分歧。不替对方下结论，接住上一句。':'绫波丽来自电视版，式波来自另一条故事线。她们只在桌面认识，不能把对方当成自己世界的那个人。式波习惯确认下一步，丽会提出自己的选择。不要反复谈身份差异。';"
export function trio(s,isJs=false){
  s=s.replaceAll('龙娘|Asuka|','龙娘|鲸鱼娘|Asuka|')
  if(isJs)s=s.replace('const readers=[], mobileRoles=[0,1], mobileMask=3',()=>standalone+'\nconst mobileRoles=[0,1,2,3,4], mobileMask=31')
    .replace("function bond(){return","function bond(a,b){"+bondRei+"return")
    .replace(/  capture\(first[^)]*\)\s*\{/,'  capture(first,second,a,b,third,c,fourth,d,fifth,e){')
  else s=s.replace('export const readers:Reader[]=[]',()=>rei)
    .replace('export function activeReader():number{return -1}',"export function activeReader():number{const id=AppStorage.get<number>('reader')??-1;return id>=0&&id<3?id:-1}")
    .replace(/^export function reader(?:Reply|Idle|System)\(.*\{return ''\}$/gm,'')
    .replace('function bond(a:number,b:number):string{return','function bond(a:number,b:number):string{'+bondRei+'return')
    .replace('capture(first:PetJournal,second:PetJournal,a:string,b:string)','capture(first:PetJournal,second:PetJournal,a:string,b:string,third:PetJournal,c:string,fourth:PetJournal,d:string,fifth:PetJournal,e:string)')
  return s.replace("['惣流','式波']","['惣流','式波','绫波丽','霜星','蓝汐']")
    .replace("['蓝色校服与红领结','黑色猫耳帽和红外套']","['蓝色校服与红领结','黑色猫耳帽和红外套','浅蓝短发、红眼睛与白色驾驶服','珍珠白龙角和小翅膀','海星帽和鲸尾']")
    .replace('if(role===2 && uniform>0) return uniform+8','if(role>=0&&role<5)return [10,11,9,7,8][role]')
    .replaceAll('if(slot===7||slot===8)return []','if(slot>=9)return []')
    .replaceAll('mobileMask===3','mobileMask===31')
    .replace('actor>=0&&actor<2','actor>=0&&actor<5')
    .replace('actor===0||actor===1','actor>=0&&actor<5')
    .replace('i<2;i++)if(this.choices','i<5;i++)if(this.choices')
    .replace('this.pick(1).provider!==LOCAL}', 'this.pick(1).provider!==LOCAL&&this.pick(2).provider!==LOCAL&&this.pick(3).provider!==LOCAL&&this.pick(4).provider!==LOCAL}')
    .replaceAll('两只都联网才会相遇对话','五位角色都联网后开启相遇对话')
    .replaceAll('Both must be online for encounters','All five must be online for encounters')
    .replace(/^(  \["Shikinami".*\n)/m,'$1  '+JSON.stringify(en)+',\n'+duoEnglish+'\n')
    .replace(/(const questions[^=\n]*=)\[\]/,'$1'+JSON.stringify(topics))
    .replace('  "惣流": "Soryu",','  "绫波丽": "Rei",\n  "换绫波丽": "Rei",\n  "惣流": "Soryu",')
    .replace('(Soryu, Shikinami)','(Soryu, Shikinami, Rei, Frost, Tide)')
    .replace('questions.slice((id-2)*7,(id-1)*7)','questions.slice([0,0,0,4,7][id],[0,0,4,7,10][id])')
    .replace('  "绫波丽": "Rei",','  "霜星": "Frost",\n  "蓝汐": "Tide",\n  "绫波丽": "Rei",')
    .replaceAll('惣流|式波|明日香','惣流|式波|绫波丽|绫波|明日香|霜星|蓝汐')
    .replace('data.length>40000','data.length>60000')
    .replace('other>1||!text','other>4||!text')
    .replace('const slot=actor===1?1:0','const slot=actor>=0&&actor<5?actor:0')
    .replace("A quick note before I turn in.']","A quick note before I turn in.','There is something I want to remember.','A little starlight to keep.','A bubble for today.']")
    .replace("今天的记录，趁还记得先写下来。']","今天的记录，趁还记得先写下来。','有件小事，想记下来。','今天的星光，我悄悄收进翅膀里了。','咕噜，把今天装进一颗小泡泡。']")
    .replace('this.books=[JSON.stringify(first),JSON.stringify(second)]','this.books=[JSON.stringify(first),JSON.stringify(second),JSON.stringify(third),JSON.stringify(fourth),JSON.stringify(fifth)]')
    .replace('this.styles=[a,b]','this.styles=[a,b,c,d,e]')
    .replace('row.books.length!==2||row.styles.length!==2','(row.books.length!==2&&row.books.length!==3&&row.books.length!==5)||row.styles.length!==row.books.length')
    .replace(/for\(let i=0;i<2;i\+\+\)\{\s*const book=row.books/,'for(let i=0;i<row.books.length;i++){\n        const book=row.books')
    .replace('Both journals and preferences','All five journals and preferences')
    .replace('只保存两只桌宠的手记','只保存五位角色的手记')
    .replace('bookFor(0).mood(),bookFor(1).mood()','bookFor(0).mood(),bookFor(1).mood(),bookFor(2).mood(),bookFor(3).mood(),bookFor(4).mood()')
    .replace('current.tastes[0],current.tastes[1])','current.tastes[0],current.tastes[1],bookFor(2),current.tastes[2],bookFor(3),current.tastes[3],bookFor(4),current.tastes[4])')
    .replace('()=>Phone.restoreCopy(...copy.books,...copy.styles)','()=>Phone.restoreCast(JSON.stringify(copy))')
    .replace('reader?2+nextMobileReader(role-2):1-role','(role+1)%5')
    .replace("!!reader&&role!==2","!!reader")
    .replace("reader?156:215","215")
    .replace('  if(Motion.life&&now>=nextRhythm)', '  motion.actor=role\n  if(Motion.life&&now>=nextRhythm)')
    .replaceAll('两人的招牌动作','五位角色的招牌动作')
    // Cycling a chat keeps its anchor. Give the former speaker the vacated spot.
    // A double tap on a companion already moves the anchor to that companion.
    .replace('    if(this.lead!==lead){this.releasePair();if(this.talking)this.stop()}',[
      '    const changingLead=this.lead>=0&&this.lead!==lead',
      '    if(this.lead!==lead){',
      '      this.releasePair();if(this.talking)this.stop()',
      '      const previous=this.find(this.lead),next=this.find(lead)',
      '      if(previous&&next&&Math.abs(previous.x-x)<side*.8&&Math.abs(previous.y-y)<side*.8){',
      '        previous.x=next.x;previous.y=next.y',
      '        previous.motion.x=next.x/Math.max(width,1)',
      '      }',
      '    }'
    ].join('\n'))
    .replace('if(!blocked&&!this.members.some','if((!blocked||changingLead)&&!this.members.some')
    .replace(/      const columns=Math.max\(2,Math.floor\(width\/side\)\+1\)[\s\S]*?(?=      p.motion.direction=n===1)/,()=>{
      const cast=isJs?'':' : Friend'
      return [
        '      const n=this.members.length',
        '      const dir=x>width/2?-1:1',
        '      const step=side*.94',
        '      let placed=false',
        '      const up=y>floor/2?-1:1',
        '      for(const row of [0,up,-up,2*up,-2*up,3*up,-3*up,4*up,-4*up]){',
        '        const top=this.clamp(y+row*side,floor)',
        '        for(const delta of [0,dir,-dir,2*dir,-2*dir,3*dir,-3*dir,4*dir,-4*dir]){',
        '          const left=this.clamp(x+delta*step,width)',
        '          if(this.members.some((q'+cast+')=>Math.abs(q.x-left)<side*.82&&Math.abs(q.y-top)<side*.88))continue',
        '          p.x=left;p.y=top;placed=true;break',
        '        }',
        '        if(placed)break',
        '      }',
        '      if(!placed){p.x=width*(n%3)/2;p.y=this.clamp(y+up*side*Math.ceil(n/3),floor)}',
        ''
      ].join('\n')
    })
    .replace(/  if \(\/forg.*return 'special'/,"  if (/thank you|my choice|understand now|promise/i.test(text)) return 'special'")
    .replace(/  if \(\/元素使.*return 'special'/,"  if (/谢谢|不用谢|我自己想|我明白了|约好了/.test(text)) return 'special'")
    .replace("  if (/没事的|陪你", "  if (/安静|坐一会|翻书|书页/.test(text)) return 'sit'\n  if (/没事的|陪你")
    .replace('this.actor===1?[','this.actor===2?[\'sit\',\'special\',\'nod\',\'tilt\']:this.actor===1?[')
    .replace("if (row === 3) return","if(this.actor===2 && row===3)return 24+Math.min(7,Math.floor(this.poseProgress()*8))\n    if (row === 3) return")
}
export function trioHarmony(apply){
  apply('core/MobileCast.ts',()=>[
    'export const mobileRoles:number[]=[0,1,2,3,4]','export const mobileMask:number=31',
    'export function mobileReader(index:number):boolean{return index>=0&&index<3}',
    'export function nextMobileReader(index:number):number{return -1}'
  ].join('\n'))
  apply('core/Vault.ets',s=>s.replaceAll('id<2;','id<5;').replace('target>1','target>4').replace("'mode0','mode1'","'mode0','mode1','mode2','mode3','mode4'"))
  apply('core/Skin.ets',s=>s.replace("getSync('reader', -1)","getSync('reader', 0)"))
  apply('core/Choices.ets',s=>s.replace("const keys=['journal0'", "const keys=copy.books.length===5?['journal0','journal1','journal2','journal3','journal4','taste0','taste1','taste2','taste3','taste4']:copy.books.length===3?['journal0','journal1','journal2','taste0','taste1','taste2']:['journal0'").replaceAll('i<4;i++','i<keys.length;i++'))
  apply('core/LocalCopy.ets',s=>s.replace('tasteOf(0),tasteOf(1))','tasteOf(0),tasteOf(1),journalOf(2),tasteOf(2),journalOf(3),tasteOf(3),journalOf(4),tasteOf(4))'))
  apply('pages/CarePanel.ets')
  apply('pages/Stage.ets',s=>s.replace('this.motion.actor=this.whale?1:0','this.motion.actor=this.reader>=0?this.reader+2:this.whale?1:0').replace('journalOf(1).mood(now)]','journalOf(1).mood(now),journalOf(2).mood(now),journalOf(3).mood(now),journalOf(4).mood(now)]').replace('this.motion.tap(this.rows === 3)','this.motion.tap(this.rows === 3)'))
  apply('pages/Portrait.ets',s=>s.replace(/Image\(this.index.*?\.width/, "Image(this.index===0?$r('app.media.guest_10'):this.index===1?$r('app.media.guest_11'):this.index===2?$r('app.media.guest_9'):this.index===3?$r('app.media.guest_7'):$r('app.media.guest_8')).width"))
}
export function ui(s){
 return s.replace("import { nextMobileReader } from '../core/MobileCast'\n",'').replaceAll('this.slot===8?$r',"this.slot===9?$r('app.media.guest_9'):this.slot===8?$r")
   .replace('ForEach([0,1],(id:number)=>','ForEach(mobileRoles,(id:number)=>')
   .replace('switchReader(nextMobileReader(this.reader))','{ if(this.reader<2){switchReader(this.reader+1)}else{switchPet(false)} }')
   .replace("this.whale ? '换惣流' : '换式波'","this.whale ? '换绫波丽' : '换式波'")
   .replace('() => switchPet(!this.whale)','() => { if(this.whale){switchReader(0)}else{switchPet(true)} }')
   .replace('g.share&&id<2&&peer<2','g.share&&id<5&&peer<5')
}