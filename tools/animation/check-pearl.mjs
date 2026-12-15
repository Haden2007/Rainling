import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {pearlMaterial} from './pearl.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const raw=await loadImage('art/frost21.png')
const out=createCanvas(836,418),p=out.getContext('2d')
p.fillStyle='#f4f2ff';p.fillRect(0,0,836,418)
let diffs=0
for(let i=0;i<9;i++){
 const key=createCanvas(418,418),ctx=key.getContext('2d')
 ctx.drawImage(raw,i%3*418,Math.floor(i/3)*418,418,418,0,0,418,418)
 if(!i)p.drawImage(key,0,0)
 const before=ctx.getImageData(0,0,418,418).data
 pearlMaterial(ctx,i)
 const after=ctx.getImageData(0,0,418,418).data
 const limit=i===5?158:135
 let changed=0
 for(let j=0;j<after.length;j++)if(before[j]!==after[j]){
    const u=(j>>2)%418,v=Math.floor(j/1672)
    assert.ok(v<limit&&u>110&&u<350,'outside material '+[i,u,v])
    changed++
 }
 assert.ok(changed>500)
 diffs+=changed
 if(!i)p.drawImage(key,418,0)
}
if(process.argv[2])writeFileSync(process.argv[2],out.toBuffer('image/png'))
console.log('PASS 9 animation keys, all changes confined to horn and brooch region')

