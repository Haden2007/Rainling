import { AccessibilityExtensionAbility, AccessibilityElement } from '@kit.AccessibilityKit'
import { nativeActive, nativeLayout } from './core/Desk'

// Optional on systems exposing third-party accessibility extensions. This service
// only inspects the launcher. Navigation remains a separate, gesture-only service.
export default class RainlingDesktop extends AccessibilityExtensionAbility {
  private timer:number=-1
  private alive:boolean=false
  onConnect():void {
    this.alive=true
    AppStorage.setOrCreate('desktopReady',true)
    this.poll()
  }
  onDisconnect():void {
    clearTimeout(this.timer)
    this.alive=false
    nativeLayout([])
    AppStorage.setOrCreate('desktopReady',false)
  }
  private async poll():Promise<void> {
    try{
      if(!nativeActive())return
      const root=await this.context.getWindowRootElement()
      const app=await root.attributeValue('bundleName')
      if(app!=='com.ohos.sceneboard' && app!=='com.ohos.launcher' && app!=='com.huawei.hmos.launcher'){
        nativeLayout([])
        return
      }
      const nodes:AccessibilityElement[]=[root]
      const icons:number[][]=[]
      let home=app!=='com.ohos.sceneboard'
      for(let i=0; i<nodes.length && i<320; i++){
        if(!this.alive||!nativeActive())return
        const item=nodes[i]
        const key=await item.attributeValue('inspectorKey') || ''
        if(key.startsWith('SCBDesktop_'))home=true
        if(key.startsWith('AppIcon_Image_')||/folder(icon|_image|_icon)/i.test(key)){
          if(await item.attributeValue('isVisible')){
            const b=await item.attributeValue('screenRect')
            icons.push([b.left,b.top,b.left+b.width,b.top+b.height])
          }
        }else{
          const children=await item.attributeValue('children')
          if(children)for(const child of children){ if(nodes.length<320)nodes.push(child) }
        }
      }
      if(this.alive&&nativeActive())nativeLayout(home?icons:[])
    }catch(_){nativeLayout([])}
    finally{ if(this.alive)this.timer=setTimeout(()=>this.poll(),750) }
  }
}
