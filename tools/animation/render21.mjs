import {createCanvas} from '@napi-rs/canvas'
import {profile} from './rig21.mjs'
import {gesture} from './poses21.mjs'
import {characters,duoBuild} from './cells21.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='../../entry/src/main/resources/base/media/'
const preview=process.argv.includes('--preview')
const frames=[0,7,8,12,16,20,84,101,26,36,44,52,60,66,76]
const tile=116
const overview=createCanvas(tile*frames.length,tile*12),grid=overview.getContext('2d')
grid.fillStyle='#dce6f4';grid.fillRect(0,0,overview.width,overview.height)
const faces=createCanvas(640,480),icons=faces.getContext('2d')
for(const [n,name] of characters.entries()){
 if(duoBuild&&n!==7&&n!==8)continue
 const atlas=createCanvas(2048,4096),panel=atlas.getContext('2d')
 for(let j=0;j<128;j++){
   const ui=frames.indexOf(j)
   if(preview&&ui<0)continue
   const frame=j>=80||j>=8&&j<24?profile(n,j<24?j-8:j%16,j>=80&&j<96||j>=112,j>=96):gesture(n,Math.floor(j/8),j%8)
   if(!j){
     icons.drawImage(frame,n%4*160,Math.floor(n/4)*160,160,160)
     if(!preview&&(n===0||n>=9))writeFileSync(dir+(n===11?'guyue':'suit_'+(n?n-8:0))+'.png',frame.toBuffer('image/png'))
   }
   panel.drawImage(frame,j%8*256,Math.floor(j/8)*256)
   if(ui>=0)grid.drawImage(frame,ui*tile,n*tile,tile,tile)
 }
 if(!preview){
   const out=atlas.toBuffer('image/webp',90)
   assert(out.length>50000)
   writeFileSync((duoBuild?'duo/':dir)+'guest_'+n+'.webp',out)
   console.log(name,out.length)
 }
}
if(!duoBuild&&!preview)writeFileSync(dir+'faces21.png',faces.toBuffer('image/png'))
if(!duoBuild)writeFileSync('../../docs/check21.png',overview.toBuffer('image/png'))
