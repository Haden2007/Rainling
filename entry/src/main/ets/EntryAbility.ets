import { Motion } from './core/Motion'
import { UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'
import { openMeter } from './core/Meter'
import { initDesk } from './core/Desk'
import { endVision, pauseVision } from './core/LocalDesk'
import { initBridge } from './core/Luna'
import { restoreService } from './core/Vault'
import { startIdle, stopIdle } from './core/Chat'
import { loadSkin } from './core/Skin'
import { bindDevice } from './core/Device'
import { dismiss } from './core/Roam'

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    Motion.minimumSleepMs = 12000
    bindDevice(this.context)
    openMeter(this.context)
    initDesk(this.context.cacheDir)
    loadSkin(this.context)
    restoreService(this.context, initBridge(this.context.cacheDir))
    startIdle()
    try {
      stage.loadContent('pages/Index').catch(() => { console.error('Failed to load home page') })
    } catch (_) { console.error('Invalid home page') }
  }
  onForeground(): void { AppStorage.setOrCreate('front', true); pauseVision() }
  onBackground(): void { AppStorage.setOrCreate('front', false) }
  onDestroy(): void { endVision(); bindDevice(); stopIdle(); dismiss() }
}
