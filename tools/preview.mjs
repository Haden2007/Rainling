import { readFileSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
const base=new URL('../entry/src/main/',import.meta.url)
const engine=stripTypeScriptTypes(readFileSync(new URL('ets/core/Motion.ts',base),'utf8')).replaceAll('export ','')
writeFileSync(new URL('../preview.html',import.meta.url),`<!doctype html><html lang=zh-CN><meta charset=utf-8>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>云海桌宠 · 动作预览</title>
<style>
*{box-sizing:border-box}body{margin:0;background:linear-gradient(158deg,#f0eaff,#f8f9ff 55%,#e3f1ff);height:100dvh;display:grid;place-items:center;color:#322946;font-family:system-ui,"Microsoft YaHei",sans-serif}
main{width:min(840px,94vw);padding:28px;background:#ffffffab;border:1px solid white;border-radius:32px;box-shadow:0 24px 80px #7561ad24}
header,nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between}h1{font-size:23px;margin:0}small{color:#716888;font-size:13px}button{font:inherit;font-size:14px;padding:10px 16px;border:0;border-radius:99px;background:#eae6f8;color:#513c8a;cursor:pointer}button[aria-pressed=true]{background:#6651b2;color:white}
section{margin:20px 0;background:linear-gradient(#c6bbfa,#ffede9);border-radius:20px;position:relative;overflow:hidden;height:clamp(230px,48vh,410px)}section.sea{background:linear-gradient(#9ad8ff,#ecfaff)}
section:before{position:absolute;inset:0;background:url('entry/src/main/resources/base/media/horizon.svg') center bottom/cover;content:''}
canvas{position:absolute;left:0;bottom:6%;cursor:grab;touch-action:none}canvas:active{cursor:grabbing}nav{justify-content:center}
</style><main><header><h1>云海桌宠</h1><small>动作预览 · 点击挥手，拖动换位置</small></header>
<section><canvas width=418 height=418></canvas></section>
<nav><button aria-pressed=true>龙娘 · 霜星</button><button>鲸鱼娘 · 蓝汐</button><button>暂停散步</button><button>小憩</button></nav></main>
<script>
${engine}
const pet=new Motion(), stage=document.querySelector('section'), sprite=document.querySelector('canvas'), ctx=sprite.getContext('2d')
const [dragon,whale,walk,sleep]=document.querySelectorAll('button')
let image=new Image(), sea=false, moving=true, time=0, drag=null
function choose(w){sea=w;image.src='entry/src/main/resources/base/media/'+(w?'whale':'dragon')+'.png';stage.classList.toggle('sea',w);dragon.ariaPressed=String(!w);whale.ariaPressed=String(w);pet.wave()}
dragon.onclick=()=>choose(false);whale.onclick=()=>choose(true);choose(false)
walk.onclick=()=>{moving=!moving;walk.textContent=moving?'暂停散步':'继续散步'}
sleep.onclick=()=>pet.react('rest')
sprite.onpointerdown=e=>{sprite.setPointerCapture(e.pointerId);drag=e.clientX;pet.wave()}
sprite.onpointermove=e=>{if(drag===null)return;pet.x=Math.max(0,Math.min(1,pet.x+(e.clientX-drag)/Math.max(1,stage.clientWidth-sprite.clientWidth)));drag=e.clientX}
sprite.onlostpointercapture=()=>drag=null
function draw(t){
 const side=Math.floor(Math.min(stage.clientHeight*.83,stage.clientWidth*.6)), track=stage.clientWidth-side
 pet.tick(t-time,track,side,moving&&drag===null,false);time=t
 sprite.style.width=side+'px';sprite.style.transform='translateX('+pet.x*track+'px) scaleX('+(pet.mirror?-1:1)+')'
 ctx.clearRect(0,0,418,418);let f=pet.frame
 if(image.naturalWidth)ctx.drawImage(image,f%3*418,Math.floor(f/3)*418-(sea&&f>=6?19:0),418,418,0,0,418,418)
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
</script></html>`)
