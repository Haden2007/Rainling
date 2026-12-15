// Exercise the actual paired pose with the original portrait on both renderers.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const root='dist/Windows/Rainling/resources/app/'
const {PairPreview}=vm.runInNewContext(readFileSync(root+'logic.js','utf8')+';({PairPreview})')
const game=new PairPreview()
game.actors.forEach(actor=>actor.blinkWait=4000)
const art=await Promise.all([0,11].map(id=>{
  const file='bones_'+id+'.png'
  assert.ok(readFileSync(root+file).equals(readFileSync('android/shared/'+file)))
  return loadImage(root+file)
}))
const view=createCanvas(612,452),ctx=view.getContext('2d')
const sky=ctx.createLinearGradient(0,0,0,452)
sky.addColorStop(0,'#e8e4fd');sky.addColorStop(1,'#fff7ef')
ctx.fillStyle=sky;ctx.fillRect(0,0,612,452)
for(let i=0;i<84;i++)game.tick(33)
assert.ok(game.poses[0].some(n=>n[0]===31))
for(const [idx,img] of art.entries()){
 const center=306+game.offsets[idx]*418
 const d=img.width/5
 ctx.fillStyle='#7757791a';ctx.beginPath();ctx.ellipse(center,424,85,9,0,0,Math.PI*2);ctx.fill()
 ctx.save();ctx.translate(center-209,10)
 for(const [i,x,y,a,sx,sy,u,v] of game.poses[idx]){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(sx,sy)
   ctx.drawImage(img,i%5*d,Math.floor(i/5)*d,d,d,-u,-v,418,418);ctx.restore()
 }
 ctx.restore()
}
writeFileSync('docs/Rainling-hold-282.png',view.toBuffer('image/png'))
