import { saveChoice } from '../core/Choices'
import { handleCopy, snapshotDate } from '../core/LocalCopy'
import { quietText } from '../core/PetJournal'
import { todayCalls } from '../core/Meter'

@Component
export struct CarePanel {
  @StorageLink('english') en:boolean=false
  @StorageLink('quietUntil') until:number=0
  @StorageLink('callLimit') limit:number=0
  @StorageLink('saver') saver:boolean=false
  @StorageLink('meterRevision') @Watch('refresh') rev:number=0
  @State calls:number=0
  @State now:number=Date.now()
  @State saved:number=0
  @State action:number=0
  @State note:string=''
  private path:string=''
  private timer:number=-1
  private refresh():void{
    this.calls=todayCalls()
    this.now=Date.now()
  }
  aboutToAppear():void{
    const context=this.getUIContext().getHostContext()
    if(context){
      this.path=context.filesDir+'/pair-v1.json'
      this.saved=snapshotDate(this.path)
    }
    this.refresh()
    this.timer=setInterval(()=>this.refresh(),15000)
  }
  aboutToDisappear():void{clearInterval(this.timer)}
  private copy(code:number):void{
    if(!this.path)return
    if(this.action!==code&&(code!==1||this.saved!==0)){
      this.note=''
      this.action=code
      return
    }
    const ok=handleCopy(this.path,code)
    this.action=0
    this.saved=snapshotDate(this.path)
    this.note=ok?(this.en?'Done':'已完成'):(this.en?'Failed. Finish the current chat and try again.':'未完成。请结束当前对话并检查存储空间。')
  }
  private focus(minutes:number):void{
    this.refresh()
    saveChoice('quietUntil',minutes?this.now+60000*minutes:0)
  }
  @Builder
  chip(label:string,selected:boolean,run:()=>void){
    Button(label).fontSize(13).height(35).padding({left:11,right:11}).fontColor(selected?'#FFFFFF':'#513885')
      .backgroundColor(selected?'#6045AD':'#F1EDFB').onClick(()=>run())
  }
  build(){
    Column({space:10}){
      Text(this.en?'Focus & battery':'专注与省电').fontColor('#302A49').fontSize(16).fontWeight(FontWeight.Bold)
      Text(quietText(this.until,this.limit,this.calls,this.en,this.now)).fontSize(14).fontColor('#5E47A7')
      Row({space:6}){
        if(this.until>this.now){
          this.chip(this.en?'End focus':'结束专注',true,()=>this.focus(0))
        }else{
          this.chip(this.en?'25 min':'专注 25 分钟',false,()=>this.focus(25))
          this.chip(this.en?'50 min':'专注 50 分钟',false,()=>this.focus(50))
        }
        Button(this.en?(this.saver?'Saver on':'Saver'):(this.saver?'省电中':'省电模式')).fontSize(13).height(35)
          .padding({left:11,right:11}).fontColor(this.saver?'#FFFFFF':'#513885')
          .backgroundColor(this.saver?'#6045AD':'#F1EDFB').onClick(()=>saveChoice('saver',!this.saver))
      }
      Text(this.en?'Daily API budget · Beijing time. Auto chats pause at the limit. Saver targets 12 fps.':'每日 API 预算按北京时间重置。达到上限只暂停自动发言，手动聊天和提醒照常。省电模式约 12 帧/秒。').fontSize(13).fontColor('#706888')
      Row({space:6}){
        ForEach([0,10,30,100],(n:number)=>{
          Button(n?n.toString()+(this.en?'':' 次'):(this.en?'Off':'不限')).fontSize(13).height(35)
            .padding({left:11,right:11}).fontColor(this.limit===n?'#FFFFFF':'#513885')
            .backgroundColor(this.limit===n?'#6045AD':'#F1EDFB').onClick(()=>saveChoice('callLimit',n))
        },(n:number)=>n.toString())
      }
      Divider().color('#EEEAF6')
      Text(this.en?'Local backup':'本机备份').fontColor('#302A49').fontSize(16).fontWeight(FontWeight.Bold)
      Text(this.en?'Both journals and preferences only. Removed on uninstall.':'只保存两只桌宠的手记与偏好，不含密钥和聊天记录。卸载会清除。').fontSize(13).fontColor('#706888')
      if(this.saved!==0){
        Text(this.saved>0?new Date(this.saved).toLocaleString():(this.en?'Unreadable copy':'备份无法读取')).fontSize(13).fontColor('#706888')
      }
      if(this.action===0){
        Row({space:6}){
          this.chip(this.en?'Back up':'立即备份',false,()=>this.copy(1))
          if(this.saved>0){this.chip(this.en?'Restore':'恢复',false,()=>this.copy(2))}
          if(this.saved!==0){this.chip(this.en?'Delete':'删除备份',false,()=>this.copy(3))}
        }
      }else{
        Row({space:6}){
          this.chip(this.en?['','Replace backup?','Replace journals?','Delete backup?'][this.action]:
            ['','确认覆盖备份？','确认替换两本手记和偏好？','确认删除备份？'][this.action],true,()=>this.copy(this.action))
          this.chip(this.en?'Cancel':'取消',false,()=>{this.action=0})
        }
      }
      if(this.note){Text(this.note).fontSize(13).fontColor('#5E47A7')}
    }.alignItems(HorizontalAlign.Start).width('100%').padding(14).borderRadius(20).backgroundColor('#FFFFFF')
  }
}
