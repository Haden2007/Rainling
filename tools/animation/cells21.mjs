import {createCanvas,loadImage} from '@napi-rs/canvas'
import {existsSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export const characters=['boy','silver','kleinFix','audrey','leonard','medici','amon','frost','tide','academy','scarf','moon']
import {pearlMaterial} from './pearl.mjs'
export const duoBuild=process.argv.includes('--duo')
export const cells=[]
const s=418
for(const [id,name] of characters.entries()){
 const file='art/'+name+'21.png'
 if(!existsSync(file)){if(process.argv.includes('--guides'))continue;throw Error(file)}
 const img=await loadImage(file)
 assert.equal(img.width,img.height,name)
 const d=img.width/3
 const bounds=[]
 cells[id]=Array.from({length:9},(_,i)=>{
   const c=createCanvas(s,s),g=c.getContext('2d')
   g.drawImage(img,i%3*d,Math.floor(i/3)*d,d,d,0,0,s,s)
   if(duoBuild&&id===7)pearlMaterial(g,i)
   const data=g.getImageData(0,0,s,s).data
   // Ignore fragments at row boundaries if separated from the character by a transparent band.
   const ink=new Uint16Array(s)
   for(let p=3;p<data.length;p+=4)if(data[p]>74)ink[Math.floor(p/4/s)]++
   for(let y=1;y<21;y++){
     if(!ink[y])g.clearRect(0,0,s,y)
     if(!ink[s-1-y])g.clearRect(0,s-y,s,y)
   }
   data.set(g.getImageData(0,0,s,s).data)
   let top=s,foot=0,min=s,max=0,count=0
   for(let y=0;y<s;y++)for(let x=0;x<s;x++)if(data[4*(s*y+x)+3]>138){
    min=Math.min(x,min);max=Math.max(x,max);top=Math.min(y,top);foot=Math.max(y,foot);count++
   }
   bounds.push([min,top,max,foot].join(','))
   assert(count>12000&&count<145000,name+'/'+i+' cell alpha')
   return {c,top,foot,mid:(min+max)/2,min,max}
 })
 if(process.argv.includes('--guides'))console.log(name,img.width,bounds.join(' '))
}
if(process.argv.includes('--guides')){
 for(const [j,ids] of [[0,[0,9,10,11]],[1,[1,2,3,4]],[2,[5,6,7,8]]]){
  const c=createCanvas(s*4,650),g=c.getContext('2d')
  g.fillStyle='#dbddf3';g.fillRect(0,0,c.width,c.height)
  for(const [n,id] of ids.entries()){
    if(!cells[id])continue
    g.save();g.translate(n*s,0)
    g.drawImage(cells[id][1].c,0,0)
    g.drawImage(cells[id][0].c,0,s)
    g.fillStyle='#200328';g.font='12px sans-serif'
    for(let x=0;x<418;x+=20){g.fillStyle='#6954a03f';g.fillRect(x,0,1,650);g.fillStyle='#071b60';if(x%40===0)g.fillText(x,x+1,14)}
    for(let y=0;y<650;y+=20){g.fillStyle='#6954a03f';g.fillRect(0,y,418,1);g.fillStyle='#4b195f';g.fillText(y>=418?y-418:y,4,y-1)}
    g.restore()
  }
  writeFileSync('../../docs/joints21-'+j+'.jpg',c.toBuffer('image/jpeg',94))
 }
}
const reverse=await loadImage('art/amonFar21.png')
export const bare=createCanvas(418,418)
const f=reverse.width/3
bare.getContext('2d').drawImage(reverse,f,0,f,f,0,0,418,418)

