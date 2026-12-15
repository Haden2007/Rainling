import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const {Motion,Skeleton}=vm.runInNewContext(readFileSync('android/shared/logic.js','utf8')+';({Motion,Skeleton})')
const size=215,grid=createCanvas(size*5,size*4),g=grid.getContext('2d')
g.fillStyle='#b6d7d2';g.fillRect(0,0,grid.width,grid.height)
for(const [j,id] of [0,11].entries()){
  const img=await loadImage('android/shared/bones_'+id+'.png')
  const rig=new Skeleton(),m=new Motion()
  for(let n=0;n<10;n++){
    m.react(n===0?'tilt':n===1?'nod':n===2?'wave':'')
    m.tick(50,300,108,false,false)
    m.phase=n*450;m.pause=n===2?1700:975;m.walking=n>=5;m.cycle=(n-5)*.145
    const bones=rig.solve(id,m,n===3||n===4)
    g.save();g.translate(n%5*size,(2*j+Math.floor(n/5))*size)
    g.scale(size/418,size/418);g.beginPath();g.rect(0,0,418,418);g.clip()
    for(const [i,x,y,r,sx,sy,u,v] of bones){
      g.save();g.translate(x,y);g.rotate(r);g.scale(sx,sy)
      g.drawImage(img,i%5*320,Math.floor(i/5)*320,320,320,-u,-v,418,418)
      g.restore()
    }
    g.restore()
  }
}
writeFileSync('docs/rig26-check.png',grid.toBuffer('image/png'))
for(const slot of [0,11]){
  const m=new Motion(),rig=new Skeleton(),angles=new Set()
  for(let n=0;n<240;n++){
    m.walking=true;m.cycle=n/240;m.direction=1
    const right=rig.solve(slot,m,false)
    m.direction=-1
    const left=rig.solve(slot,m,false)
    assert.equal(right.length,11)
    for(let i=0;i<right.length;i++){
      assert.ok(right[i].every(Number.isFinite))
      assert.ok(Math.abs(left[i][1]+right[i][1]-418)<.0001)
      assert.equal(left[i][2],right[i][2])
    }
    angles.add(right[0][3].toFixed(4))
    // Segment end must agree with the following bone's pivot.
    for(const start of [0,3]){
      for(let j=0;j<2;j++){
        const [,x,y,a,,sy]=right[start+j]
        const next=right[start+j+1]
        const L=(slot===0?[Math.hypot(19,55),Math.hypot(27,57)]:[Math.hypot(33,36),Math.hypot(26,36)])[j]
        assert.ok(Math.hypot(x-Math.sin(a)*sy*L-next[1],y+Math.cos(a)*sy*L-next[2])<.001)
      }
      const p=(m.cycle+(start===0?.5:0))%1
      if(p<.53){
        const shoe=right[start+2]
        const origin=slot===0?211:171
        assert.ok(Math.abs(shoe[1]+p*418*.4-origin-.265*418*.4)<.001)
      }
    }
  }
  assert.ok(angles.size>150)
  assert.equal(rig.solve(slot,m,true).length,5)
  for(const action of ['nod','tilt','shake','wave']){
    m.react(action)
    const first=rig.solve(slot,m,false)
    m.tick(90,300,100,false,false)
    assert.notDeepEqual(first,rig.solve(slot,m,false))
  }
  for(const pose of ['special','heart','nap','stretch','cheer']){
    m.react(pose);assert.equal(rig.solve(slot,m,false).length,0)
  }
  assert.equal(rig.solve(-1,m,true).length,0)
}
console.log('PASS two rigs, bilateral 240-step IK, stance contact, gesture motion, held and atlas fallback')

