import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {characters} from './cells21.mjs'
import {gesture} from './poses21.mjs'

// Independent limits on the 256px tile. In particular, no rotated patches
// of bangs, eyes or ears should show up when the hand changes direction.
const bounds=[
 [68,96,109,130],[162,87,199,121],[65,102,109,136],[82,83,119,114],
 [69,91,112,126],[67,89,110,125],[69,97,110,131],[185,103,218,133],
 [174,117,207,144],[71,96,109,127],[77,95,117,127],[160,95,195,127]
]
assert.equal(bounds.length,characters.length)
for(const [id,name] of characters.entries()){
 const [x0,y0,x1,y1]=bounds[id]
 const sheet=await loadImage('../../entry/src/main/resources/base/media/guest_'+id+'.webp')
 const row=createCanvas(2048,256).getContext('2d')
 row.drawImage(sheet,0,768,2048,256,0,0,2048,256)
 const poses=[]
 for(let k=0;k<8;k++){
   const pixels=gesture(id,3,k).getContext('2d').getImageData(0,0,256,256).data
   const packed=row.getImageData(256*k,0,256,256).data
   for(let p=0;p<pixels.length;p+=4){
     if(packed[p+3]!==pixels[p+3])assert.fail(name+' outdated atlas at '+k)
     const x=(p>>2)%256,y=p>>10
     if(k&&(x<x0||x>x1||y<y0||y>y1)&&
       [0,1,2,3].some(c=>poses[0][p+c]!==pixels[p+c]))assert.fail(name+' unexpected motion at '+x+','+y)
   }
   for(const other of poses){
     let changed=0
     for(let p=0;p<pixels.length;p++)if(Math.abs(pixels[p]-other[p])>12)changed++
     assert.ok(changed>80,name+' repeated hand pose at '+k)
   }
   poses.push(pixels)
 }
}
console.log('PASS  12 waving hands, 96 frames, stationary faces and bodies, WebP alpha matches source')
