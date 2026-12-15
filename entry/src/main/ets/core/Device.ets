import { tr } from './Language'
import { common, Want, wantConstant } from '@kit.AbilityKit'
import { batteryInfo, BusinessError, emitter } from '@kit.BasicServicesKit'
import { askLuna, online } from './Luna'
import { runSystemTask } from './SystemTasks'
import { DeskTask, stepTitle } from './Protocol'
import { calculate, formulaText } from './Arithmetic'
import { refreshPanel } from './Roam'

let host: common.UIAbilityContext | undefined = undefined
export function bindDevice(context?: common.UIAbilityContext): void {
  host = context
}

export async function scheduleTask(task:DeskTask,valid:()=>boolean):Promise<string>{
  if(!host)return '请先打开 Rainling。'
  return runSystemTask(host,task,valid)
}

function scroll(direction: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const timeout = setTimeout(() => {
      emitter.off('rainling.scrolled')
      resolve(false)
    }, 1800)
    emitter.once('rainling.scrolled', (event: emitter.EventData) => {
      clearTimeout(timeout)
      resolve(event.data?.ok === true)
    })
    emitter.emit('rainling.scroll', { data: { direction: direction } })
  })
}

async function launch(step: string): Promise<number> {
  const context = host
  if (!context) return -1
  const pkg = 'com.huawei.hmos.' + step
  const entry = step === 'settings' ? pkg + '.MainAbility' : step === 'calculator' ? 'CalculatorAbility' :
    step === 'clock' ? pkg + '.phone' : 'MainAbility'
  const want: Want = { bundleName: pkg, abilityName: entry }
  try {
    await context.startAbility(want)
    return 0
  } catch (error) {
    const code = (error as BusinessError).code
    if (code !== 16000001) return code || -1
  }
  // A different system version may use a different entry ability.
  try {
    await context.startAbility({ bundleName: pkg, action: 'ohos.want.action.home', flags: wantConstant.Flags.FLAG_START_WITHOUT_TIPS })
    return 0
  } catch (error) {
    return (error as BusinessError).code || -1
  }
}

async function miniCalculator(formula: string, fromPet: boolean): Promise<string> {
  const value = formula ? formulaText(formula) + ' = ' + calculate(formula) : ''
  if (fromPet && (!AppStorage.get<boolean>('expanded') || AppStorage.get<boolean>('bubble'))) {
    return value || '聊天框已收起，请重新打开计算器。'
  }
  AppStorage.setOrCreate('formula', formula)
  AppStorage.setOrCreate('calcHost', fromPet ? 'float' : 'main')
  if (fromPet) await refreshPanel()
  return value || '已打开桌宠计算器'
}

// Only the validated local plan can reach system APIs. Never forward chat text.
export async function runDevice(steps: string[], valid: () => boolean): Promise<string> {
  if (!steps.length || steps.length > 3 || !steps.every((key: string) => stepTitle(key).length > 0)) {
    return '操作不在支持范围内。'
  }
  const done: string[] = []
  const fromPet = AppStorage.get<boolean>('fromPet') === true
    for (const step of steps) {
      if (!valid()) break
      if(steps.length>1){
        AppStorage.setOrCreate('speech',String(done.length+1)+' / '+steps.length+'  '+tr(stepTitle(step),AppStorage.get<boolean>('english')===true))
        await new Promise<void>((resolve)=>{setTimeout(()=>resolve(),600)})
        if(!valid())break
      }
    if (step === 'battery') {
      try {
        const percent = batteryInfo.batterySOC
        if (percent >= 0 && percent <= 100) {
          done.push('当前电量 ' + percent + '%')
          continue
        }
      } catch (_) {}
      done.push('系统未提供电量')
      break
    }
    if (step.startsWith('calc:')) {
      done.push(await miniCalculator(step.slice(5), fromPet))
      continue
    }
    const turn = step === 'up' || step === 'down'
    const navigation = turn || step === 'home' || step === 'back'
    if (turn && AppStorage.get<boolean>('gestureReady')) {
      if (!await scroll(step)) {
        done.push('无障碍服务未确认翻页')
        break
      }
      done.push('已' + stepTitle(step))
      continue
    }
    let code = 0
    if (!navigation) {
      code = await launch(step)
      if (!valid()) break
      if (code === 0) {
        done.push('已' + stepTitle(step))
        continue
      }
      if (step === 'calculator' && (code === 16000001 || !online())) {
        done.push(await miniCalculator('', fromPet))
        continue
      }
    }
    if (online()) {
      const reply = await askLuna('', valid, [step])
      if (!valid()) break
      if (reply.startsWith('已')) {
        done.push(reply)
        continue
      }
      if (step === 'calculator') {
        done.push(await miniCalculator('', fromPet))
        continue
      }
      done.push(reply || '电脑助手未响应，请检查调试连接')
    } else if (navigation) {
      done.push(stepTitle(step) + (turn ? '需要启用桌宠翻页服务或连接电脑助手' : '需要连接电脑助手'))
    } else {
      done.push('未能' + stepTitle(step) + '（' + code + '），请检查应用是否安装和跳转权限')
    }
    break
  }
  const en=AppStorage.get<boolean>('english')===true
  return done.map((result:string)=>tr(result,en)).join(en?'. ':'，')
}
