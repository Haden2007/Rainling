import { UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'
import { initBridge } from './core/Luna'
import { LUNA, defaultModel } from './core/Protocol'
import { startIdle, stopIdle, configure } from './core/Chat'
import { loadSkin } from './core/Skin'
import { dismiss } from './core/Roam'

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    loadSkin(this.context)
    if (initBridge(this.context.cacheDir)) configure(LUNA, defaultModel(LUNA), '')
    startIdle()
    try {
      stage.loadContent('pages/Index').catch(() => { console.error('Failed to load home page') })
    } catch (_) { console.error('Invalid home page') }
  }
  onForeground(): void { AppStorage.setOrCreate('front', true) }
  onBackground(): void { AppStorage.setOrCreate('front', false) }
  onDestroy(): void { stopIdle(); dismiss() }
}
