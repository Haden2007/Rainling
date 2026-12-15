// Node 24. Exercise the same poses that feed RigCanvas on HarmonyOS.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'

const source=['Motion','RigData','Skeleton','PortraitMesh'].map(file=>
  stripTypeScriptTypes(readFileSync(new URL('../entry/src/main/ets/core/'+file+'.ts',import.meta.url),'utf8'))
    .replace(/^import .+$/gm,'').replace(/^export /gm,'')).join('\n')
const {Motion,Skeleton,portraitVertices,meshColumns:w,meshRows:h}=runInNewContext(source+
  ';({Motion,Skeleton,portraitVertices,meshColumns,meshRows})')
let frames=0
for(const slot of [0,1,7,8,9,10,11]){
  const m=new Motion(),rig=new Skeleton()
  let blink=false
  for(const pose of ['tilt','shake','nod','shake']){
    m.react(pose)
    for(let i=0;i<60;i++){
      m.tick(32.5,400,108,false,false)
      const nodes=rig.solve(slot,m,false)
      const part=id=>nodes.find(n=>n[0]===id)
      const head=part(1)??part(2),body=part(0)
      blink ||= !!part(2)
      const v=portraitVertices(body,head,part(23),part(25),part(26))
      assert.equal(v.length,2*(w+1)*(h+1))
      const stride=2*(w+1)
      for(let row=0;row<=h;row++){
        for(let col=0;col<=w;col++){
          const j=row*stride+col*2,x=418*col/w,y=418*row/h
          // The whole face must stay rigid and soles must stay planted.
          if(y<=head[7]||row===h){
            const t=row===h?body:head,c=Math.cos(t[3]),s=Math.sin(t[3])
            const dx=(x-t[6])*t[4],dy=(y-t[7])*t[5]
            assert.ok(Math.abs(v[j]-(t[1]+dx*c-dy*s))<1e-6)
            assert.ok(Math.abs(v[j+1]-(t[2]+dx*s+dy*c))<1e-6)
          }
          if(row===h||col===w)continue
          // Both triangles sharing each edge must keep their winding through a reversal.
          const a=j,b=j+2,d=j+stride,e=d+2
          const area=(p,q,r)=>(v[q]-v[p])*(v[r+1]-v[p+1])-(v[q+1]-v[p+1])*(v[r]-v[p])
          assert.ok(area(a,b,d)>0&&area(b,e,d)>0)
        }
      }
      frames++
    }
  }
  assert.ok(blink)
}
console.log('PASS  '+frames+' frames, 7 outfits, rigid face, fixed soles, blink, continuous mesh')
