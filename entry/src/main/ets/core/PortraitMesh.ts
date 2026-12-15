// All standing attachments use the same 418 px bind space. The neck and shoulder
// share vertices, so even a long strand crossing the collar has no moving cut edge.
export const meshColumns:number=16
export const meshRows:number=32
function ramp(value:number):number{
  const t=Math.max(0,Math.min(1,value))
  return t*t*(3-2*t)
}
// Precompute once per bone. The per-vertex loop must not repeatedly read ArkUI proxies.
function affine(part:number[]):number[]{
  const c=Math.cos(part[3]),s=Math.sin(part[3])
  const a=part[4]*c,b=part[4]*s,d=-part[5]*s,e=part[5]*c
  return [a,d,part[1]-a*part[6]-d*part[7],b,e,part[2]-b*part[6]-e*part[7],part[6],part[7]]
}
function mappedX(t:number[],x:number,y:number):number{
  return t[0]*x+t[1]*y+t[2]
}
function mappedY(t:number[],x:number,y:number):number{
  return t[3]*x+t[4]*y+t[5]
}
export function portraitVertices(torso:number[],face:number[],tips:number[],armL:number[],armR:number[],limbs:number[][]=[]):number[]{
  const body=affine(torso),head=affine(face),detail=affine(tips),left=affine(armL),right=affine(armR)
  const points:number[]=[]
  const feet=limbs.map((part:number[])=>affine(part))
  const neck=head[7],span=body[7]-neck
  for(let row=0;row<=meshRows;row++){
    const y=418*row/meshRows
    const shoulder=ramp((y-neck-8)/(span*.47))
    for(let col=0;col<=meshColumns;col++){
      const x=418*col/meshColumns
      let tx=mappedX(body,x,y),ty=mappedY(body,x,y)
      if(shoulder>0&&y<body[7]){
        const arm=x<head[6]?left:right
        const reach=ramp((y-arm[7]+24)/65)*ramp((body[7]-y-20)/60)
        const sleeve=reach*ramp((Math.abs(x-head[6])-15)/32)
        tx+=sleeve*(mappedX(arm,x,y)-tx)
        ty+=sleeve*(mappedY(arm,x,y)-ty)
        // Let the outer tips follow the secondary spring, fading before the feet.
        const hair=ramp((Math.abs(x-head[6])-72)/48)*ramp((body[7]-y)/56)*.66
        tx+=hair*(mappedX(detail,x,y)-tx)
        ty+=hair*(mappedY(detail,x,y)-ty)
      }
      if(feet.length===2){
        // Cross-fade the two ankles across the centre instead of switching
        // transforms within one grid cell when the feet kick inward.
        const mid=(feet[0][6]+feet[1][6])*.5
        const rightShare=ramp((x-mid+40)/80)
        const baseX=tx,baseY=ty
        for(let i=0;i<2;i++){
          const foot=feet[i]
          const weight=(i===0?1-rightShare:rightShare)*ramp((y-foot[7]+18)/60)*ramp((90-Math.abs(x-foot[6]))/45)
          tx+=weight*(mappedX(foot,x,y)-baseX)
          ty+=weight*(mappedY(foot,x,y)-baseY)
        }
      }
      points.push(mappedX(head,x,y)*(1-shoulder)+tx*shoulder,
        mappedY(head,x,y)*(1-shoulder)+ty*shoulder)
    }
  }
  return points
}
