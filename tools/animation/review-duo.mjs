import { readFileSync,writeFileSync } from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const base='android/build/mascots/generated/mascotAssets/'
const read=f=>readFileSync(base+f,'utf8')
const app=read('app.js')
const {Motion,Skeleton,renderParts,portraitVertices}=vm.runInNewContext([read('logic.js'),read('portrait.js'),app.slice(app.indexOf('function renderParts'),app.indexOf('function stopPreview')), '({Motion,Skeleton,renderParts,portraitVertices})'].join('\n;'),{document:{createElement:()=>createCanvas(418,418)}})
Motion.life=true;Motion.minimumSleepMs=12000;Motion.stillSeconds=60
const S=153,grid=createCanvas(8*S,4*S),g=grid.getContext('2d')
g.fillStyle='#e8e7ef';g.fillRect(0,0,grid.width,grid.height)
for(const id of [0,1]){
  const image=await loadImage(base+'bones_'+(id+7)+'.png')
  const still=await loadImage(base+'guest_'+(id+7)+'.webp')
  const steps=['','blink','tilt','shake','nod','wave','talk','sit','held','walkL','walkR','nap','heart','stretch','cheer','special']
  const seen=new Set()
  let count=0,min=Infinity
  for(const [i,p] of steps.entries()){
    const m=new Motion(),rig=new Skeleton();m.actor=id
    if(p==='talk')m.say('今天一起出去走走吧！')
    else if(!['','blink','walkL','walkR','held'].includes(p))m.react(p)
    const view=createCanvas(418,418),c=view.getContext('2d')
    for(let t=0;t<=2000;t+=40){
      if(p==='held')m.pull(Math.sin(t/110)*48,Math.cos(t/160)*50)
      m.tick(40,1100,110,false,false,60)
      if(p==='blink')m.closed=100
      if(p.startsWith('walk')){m.walking=true;m.direction=p==='walkL'?-1:1;m.cycle=t%1000/1000}
      const nodes=rig.solve(id+7,m,p==='held')
      const find=n=>nodes.find(a=>a[0]===n)
      if(find(0)||find(31)||find(32)){
        const points=portraitVertices(find(0)||nodes[0],find(1)||find(2),find(23),find(25),find(26),find(0)?[]:nodes.slice(5))
        for(let y=0;y<32;y++)for(let x=0;x<16;x++){
          const j=(y*17+x)*2
          for(const [a,b,k] of [[j,j+2,j+34],[j+2,j+36,j+34]]){
            const area=(points[b]-points[a])*(points[k+1]-points[a+1])-(points[k]-points[a])*(points[b+1]-points[a+1])
            min=Math.min(min,area)
            assert.ok(area>0,id+' folded '+p+' '+t)
          }
        }
      }
      assert.ok(nodes.flat().every(Number.isFinite))
      count++
      if(!nodes.length){
        const f=m.guestFrame(false)
        assert.ok(Number.isInteger(f)&&f>=0&&f<128)
        if(!seen.has(f)){
          const w=still.width/8,h=still.height/16
          const temp=createCanvas(48,48).getContext('2d')
          temp.drawImage(still,f%8*w,Math.floor(f/8)*h,w,h,0,0,48,48)
          const pixels=temp.getImageData(0,0,48,48).data
          assert.ok(pixels.filter((v,j)=>j%4===3&&v>128).length>160,'missing '+p+' frame '+f)
          seen.add(f)
        }
      }
      if(p==='tilt'&&t===960)assert.ok(Math.abs((find(1)||find(2))[3])>.08)
      if(t!==(p==='talk'?320:p==='nod'?760:p.startsWith('walk')?200:960))continue
      if(nodes.length)renderParts(c,image,nodes)
      else {
        const f=m.guestFrame(false),w=still.width/8,h=still.height/16
        c.drawImage(still,f%8*w,Math.floor(f/8)*h,w,h,0,0,418,418)
      }
      assert.ok(c.getImageData(0,0,418,418).data.some(n=>n>0),p)
      g.drawImage(view,i%8*S,(id*2+Math.floor(i/8))*S,S,S)
    }
  }
  console.log('PASS',id,count,'frames, minimum triangle area',Math.round(min))
}
if(process.argv[2])writeFileSync(process.argv[2],grid.toBuffer('image/png'))
