import { journalOf, saveJournal } from '../core/Choices'
import { PetDay, PetJournal, PetNote, petMood } from '../core/PetJournal'
import { tr } from '../core/Language'
import { names } from '../core/Friends'

const ink:string='#302744'
const muted:string='#6C6281'
const violet:string='#674DAA'
@Component
export struct JournalPage {
  @Prop actor:number
  @Prop en:boolean
  @StorageLink('journalRevision') @Watch('reload') revision:number=0
  @State book:PetJournal=new PetJournal()
  @State text:string=''
  @State warning:string=''
  @State editIndex:number=-1
  @State confirm:boolean=false
  @State notesTab:boolean=true
  aboutToAppear():void { this.reload() }
  private reload():void { this.book=journalOf(this.actor) }
  private update(book:PetJournal):void {
    saveJournal(this.actor,book)
    this.reload()
    this.warning=''
    this.confirm=false
  }
  private reset():void {
    this.text=''
    this.editIndex=-1
    this.warning=''
  }
  private save():void {
    const b=journalOf(this.actor)
    if(this.editIndex>=0&&b.notes[this.editIndex]?.text!==this.book.notes[this.editIndex]?.text){this.reload();this.reset();return}
    if(!b.put(this.text,this.editIndex)){
      this.warning=this.en?'Use 1–80 characters, no secrets, up to 24 notes.':'请填写 1–80 字，不能包含密钥等敏感信息，最多 24 条。'
      return
    }
    this.update(b)
    this.reset()
  }
  @Builder
  tab(notes:boolean) {
    Button(notes?(this.en?'Memory ':'记忆 ')+this.book.notes.length+'/24':(this.en?'Diary':'日记')).layoutWeight(1).height(40).fontSize(15)
      .backgroundColor(this.notesTab===notes?violet:'#EEEAF9')
      .fontColor(this.notesTab===notes?'#FFFFFF':ink)
      .onClick(()=>{this.notesTab=notes;this.confirm=false})
  }
  @Builder
  item(n:PetNote,i:number) {
    Column({space:8}){
      Text(this.book.label(n,this.en)).fontSize(12).fontColor(muted).width('100%')
      Text(n.text).fontSize(16).lineHeight(23).fontColor(ink).width('100%')
      Row({space:12}){
        Button(n.pinned?(this.en?'Unpin':'取消置顶'):(this.en?'Pin':'置顶')).fontSize(13).height(32).fontColor(violet)
          .backgroundColor('#EEEAF9').enabled(this.book.enabled).onClick(()=>{
            const b=journalOf(this.actor)
            if(b.notes[i]?.text!==n.text){this.reload();return}
            if(!b.pin(i)){this.warning=this.en?'Unpin a note first.':'最多置顶 3 条，请先取消一条。';return}
            this.update(b)
            this.reset()
          })
        Blank()
        Button(this.en?'Edit':'修改').fontSize(13).height(32).backgroundColor('#EEEAF9').fontColor(violet).enabled(this.book.enabled)
          .onClick(()=>{this.editIndex=i;this.text=n.text;this.warning='';this.confirm=false})
        Button(this.en?'Forget':'忘记').fontSize(13).height(32).backgroundColor('#FFF0F3').fontColor('#9E4559')
          .onClick(()=>{
            const b=journalOf(this.actor)
            if(b.notes[i]?.text!==n.text){this.reload();return}
            b.notes.splice(i,1)
            this.update(b)
            this.reset()
          })
      }.width('100%')
    }.padding(14).borderRadius(18).backgroundColor('#FFFFFF').width('100%')
  }
  build(){
    Column({space:14}){
      Row({space:8}){
        Column({space:6}){
          Text(tr(names[this.actor],this.en)+' · '+petMood(this.book.mood(),this.en)).fontSize(20).fontWeight(FontWeight.Bold).fontColor(ink)
          Text(this.en?this.book.totalDays+' days together':'已相伴 '+this.book.totalDays+' 天').fontSize(14).fontColor(muted)
        }.alignItems(HorizontalAlign.Start).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.book.enabled}).selectedColor(violet).onChange((on:boolean)=>{
          const b=journalOf(this.actor)
          b.enabled=on
          this.update(b)
          this.reset()
        })
      }.width('100%').padding(18).backgroundColor('#EDE7FF').borderRadius(20)
      Text(this.book.enabled?(this.en?'Each pet has a local journal. Online chats use up to 5 pinned or relevant notes. Pin up to 3 to include them every time. Turn off to pause recording and recall.':'每个角色各自保存。在线聊天最多发送 5 条置顶或相关笔记。最多置顶 3 条，每次都会发送。关闭手记可暂停记录和回忆。'):(this.en?'Journal paused. Saved data is kept on this device.':'已暂停记录和回忆，原有手记仍保存在本机。')).fontColor(muted).fontSize(14).lineHeight(21)
      Row({space:8}){
        this.tab(true)
        this.tab(false)
      }.width('100%')
      if(this.notesTab){
        if(this.book.enabled){
          Row(){
            Text(this.en?'Learn preferences and plans':'自动记住偏好和计划').fontColor(ink).fontSize(15).layoutWeight(1)
            Toggle({type:ToggleType.Switch,isOn:this.book.learn}).selectedColor(violet).onChange((on:boolean)=>{
              const b=journalOf(this.actor)
              b.learn=on
              this.update(b)
            })
          }.width('100%')
          TextInput({text:this.text,placeholder:this.en?'Try: I like jasmine tea':'也可以在聊天中说「记住我喜欢茉莉茶」'})
            .height(48).fontSize(14).maxLength(80).backgroundColor('#FFFFFF')
            .onChange((v:string)=>{this.text=v;this.warning=''}).onSubmit(()=>this.save())
          Row({space:8}){
            if(this.editIndex>=0){
              Button(this.en?'Cancel':'取消').fontColor(violet).backgroundColor('#EEEAF9').onClick(()=>this.reset())
            }
            Button(this.editIndex>=0?(this.en?'Save':'保存修改'):(this.en?'Remember':'记住这件事')).backgroundColor(violet)
              .enabled(this.text.trim().length>0).layoutWeight(1).onClick(()=>this.save())
          }.width('100%')
          if(this.warning){Text(this.warning).fontSize(14).fontColor('#9E4559')}
        }
        ForEach(this.book.notes,(n:PetNote,i:number)=>{this.item(n,i)},(n:PetNote,i:number)=>String(i)+n.date+n.text+String(n.pinned))
      }else{
        Text(this.en?'Written locally for the last 14 active days. No extra API calls.':'保留最近 14 个有互动的日子，在本机整理，不额外调用 API。').fontSize(14).fontColor(muted)
        if(!this.book.days.length){Text(this.en?'Chat with me to start our diary.':'聊上几句，我们就有第一篇日记了。').fontColor(muted)}
        ForEach(this.book.days,(d:PetDay)=>{
          Column({space:8}){
            Text(d.date+'  ·  '+petMood(d.feeling,this.en)).fontColor(violet).fontSize(14).fontWeight(FontWeight.Medium)
            Text(this.book.diary(d,this.actor,tr(names[d.friend]||'',this.en),this.en)).fontSize(16).lineHeight(25).fontColor(ink)
          }.alignItems(HorizontalAlign.Start).width('100%').padding(16).borderRadius(18).backgroundColor('#FFFFFF')
        },(d:PetDay)=>JSON.stringify(d))
      }
      Button(this.confirm?(this.en?'Confirm clearing this journal':'确认清空此角色的记忆和日记'):(this.en?'Clear this journal':'清空此角色的手记'))
        .fontColor('#9E4559').fontSize(14).backgroundColor('#FFF0F3').onClick(()=>{
          if(!this.confirm){this.confirm=true;return}
          const b=new PetJournal()
          b.enabled=this.book.enabled
          b.learn=this.book.learn
          this.update(b)
          this.reset()
        })
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
