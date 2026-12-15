import { abilityAccessCtrl, common } from '@kit.AbilityKit'
import { calendarManager } from '@kit.CalendarKit'
import { notificationManager } from '@kit.NotificationKit'
import { reminderAgentManager } from '@kit.BackgroundTasksKit'
import { window } from '@kit.ArkUI'
import { BusinessError } from '@kit.BasicServicesKit'
import { DeskTask } from './Protocol'

function hhmm(ms:number):string{
  const d=new Date(ms)
  return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')
}
async function agenda(context:common.UIAbilityContext,task:DeskTask,en:boolean,valid:()=>boolean):Promise<string>{
  const result=await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(context,['ohos.permission.READ_CALENDAR'])
  if(result.authResults[0]!==0)return en?'Rainling calendar access was not granted.':'未获得日历读取权限。可在应用内授权，或直接说「打开日历」。'
  if(!valid())return ''
  const manager=calendarManager.getCalendarManager(context)
  const calendars=await manager.getAllCalendars()
  let entries:calendarManager.Event[]=[]
  let loaded=0
  for(const cal of calendars){
    if(!valid())return ''
    try{
      const list=await cal.queryEventInstances(task.at,task.end)
      entries=entries.concat(list)
      loaded++
    }catch(_){}
  }
  if(!loaded&&calendars.length)return en?'Calendar is unavailable.':'暂时无法读取系统日历。'
  entries.sort((a:calendarManager.Event,b:calendarManager.Event)=>(a.instanceStartTime??a.startTime)-(b.instanceStartTime??b.startTime))
  const lines:string[]=[]
  for(const item of entries){
    const at=item.instanceStartTime??item.startTime
    if(at>=task.end)continue
    const when=item.isAllDay?(en?'All day':'全天'):at<task.at?(en?'Ongoing':'进行中'):hhmm(at)
    lines.push(when+'  '+(item.title|| (en?'Untitled':'未命名')).slice(0,48).replace(/[\r\n]/g,' '))
    if(lines.length>=6)break
  }
  return (en?'Rainling events only. ':'仅显示 Rainling 创建的日程。')+(lines.length?'\n'+lines.join('\n'):en?'Open Calendar for all events.':'请打开系统日历查看全部。')
}
export async function runSystemTask(context:common.UIAbilityContext,task:DeskTask,valid:()=>boolean):Promise<string>{
  const en=AppStorage.get<boolean>('english')===true
  try{
    if(task.op==='power')return en?'Hold the power key and confirm in the system menu.':'鸿蒙未向普通应用开放关机。请长按电源键，在系统菜单确认。'
    if(task.op==='agenda')return await agenda(context,task,en,valid)
    if(task.op==='event'){
      const item:calendarManager.Event={title:task.title,type:calendarManager.EventType.NORMAL,startTime:task.at,endTime:task.end}
      const manager=calendarManager.getCalendarManager(context)
      const result=await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(context,['ohos.permission.READ_CALENDAR','ohos.permission.WRITE_CALENDAR'])
      if(!valid())return ''
      if(result.authResults[0]!==0||result.authResults[1]!==0){
        const id=await manager.editEvent(item)
        return id>0?(en?'Saved by Calendar.':'已通过系统日历保存。'):(en?'Event not saved.':'日程未保存。')
      }
      const cal=await manager.getCalendar()
      const chosen=await (await window.getLastWindow(context)).getUIContext().getPromptAction().showDialog({
        title:en?'Add to Calendar?':'将日程加入系统日历？',
        message: new Date(task.at).toLocaleString()+' · 60 min\n'+task.title,
        buttons:[{text:en?'Cancel':'取消',color:'#575369'},{text:en?'Save':'保存',color:'#6551AE'}]
      })
      if(chosen.index!==1||!valid())return en?'Canceled.':'已取消。'
      const id=await cal.addEvent(item)
      return id>0?(en?'Saved to Calendar.':'日程已保存。'):(en?'Event not saved.':'日程未保存。')
    }
    if(task.op!=='alarm'&&task.op!=='timer')return en?'Check the time. Choose the next occurrence or a daily alarm.':'请检查时间。闹钟支持下一次响铃或每天重复。'
    if(!(await notificationManager.isNotificationEnabled()))await notificationManager.requestEnableNotification(context)
    if(!valid())return ''
    if(!(await notificationManager.isNotificationEnabled()))return en?'Enable Rainling notifications first.':'请先允许 Rainling 发送通知。'
    const title='Rainling',content=en?'Time is up.':'时间到了。'
    if(task.op==='alarm'){
      const d=new Date(task.at)
      if(d.getTime()<=Date.now())return en?'That time has passed.':'已过指定时间，请重设。'
      const alarm:reminderAgentManager.ReminderRequestAlarm={
        reminderType:reminderAgentManager.ReminderType.REMINDER_TYPE_ALARM,
        title:title,content:content,notificationId:Math.floor(Date.now()%100000000),slotType:notificationManager.SlotType.OTHER_TYPES,hour:d.getHours(),minute:d.getMinutes(),
        daysOfWeek:task.repeat?[1,2,3,4,5,6,7]:[],ringDuration:30,snoozeTimes:0
      }
      await reminderAgentManager.publishReminder(alarm)
      return (en?'System reminder set for ':'已设置系统代理提醒 ')+(task.repeat?(en?'daily ':'每天 '):'')+hhmm(task.at)
    }
    const timer:reminderAgentManager.ReminderRequestTimer={
      reminderType:reminderAgentManager.ReminderType.REMINDER_TYPE_TIMER,
      title:title,content:content,notificationId:Math.floor(Date.now()%100000000),slotType:notificationManager.SlotType.OTHER_TYPES,triggerTimeInSeconds:task.seconds,ringDuration:15,snoozeTimes:0
    }
    await reminderAgentManager.publishReminder(timer)
    return (en?'System countdown started for ':'已启动系统倒计时 ')+task.seconds+(en?' s.':' 秒。')
  }catch(err){
    const code=(err as BusinessError).code
    if(code===1700002&&task.op==='timer')return 'local-countdown'
    if(code===1700002&&task.op==='alarm')return en?'No alarm was set. The system reminder quota is unavailable. Open Clock and set it there.':'系统代理提醒额度不可用，闹钟未设置。请打开系统时钟手动设置。'
    if(code)return (en?'System service unavailable. Error ':'系统未完成操作，错误码 ')+String(code)
    return en?'Not completed. Open Rainling and check notification or calendar access.':'操作未完成。请在 Rainling 主界面重试，检查通知或日历权限。'
  }
}
