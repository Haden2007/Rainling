import { AccessibilityExtensionAbility, GesturePath, GesturePoint } from '@kit.AccessibilityKit'
import { display } from '@kit.ArkUI'
import { emitter } from '@kit.BasicServicesKit'

export default class RainlingNavigation extends AccessibilityExtensionAbility {
  onConnect(): void {
    AppStorage.setOrCreate('gestureReady', true)
    emitter.on('rainling.scroll', (event: emitter.EventData) => {
      const direction = event.data?.direction as string
      if (direction === 'up' || direction === 'down') this.scroll(direction === 'down')
    })
  }
  onDisconnect(): void {
    AppStorage.setOrCreate('gestureReady', false)
    emitter.off('rainling.scroll')
  }
  private async scroll(down: boolean): Promise<void> {
    let ok = false
    try {
      const screen = display.getDefaultDisplaySync()
      const path = new GesturePath(380)
      const x = Math.round(screen.width * 0.45)
      for (let i = 0; i <= 10; i++) {
        const y = screen.height * (down ? 0.72 - 0.044 * i : 0.28 + 0.044 * i)
        path.points.push(new GesturePoint(x, Math.round(y)))
      }
      await this.context.injectGesture(path)
      ok = true
    } catch (_) {}
    emitter.emit('rainling.scrolled', { data: { ok: ok } })
  }
}
