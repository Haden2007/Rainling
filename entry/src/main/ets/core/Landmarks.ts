// Manually placed icon centres. Keep portrait and landscape positions separate.
export function readMarks(data:string):number[][]{
  try{
    const raw=JSON.parse(data) as number[][]
    if(!Array.isArray(raw))return []
    return raw.filter((p:number[])=>Array.isArray(p)&&p.length===4&&p.every((v:number)=>Number.isFinite(v)&&v>=0)&&
      p[2]>0&&p[3]>0&&p[0]<=p[2]&&p[1]<=p[3]).slice(0,64)
  }catch(_){return []}
}
export function markSpot(data:string,x:number,y:number,w:number,h:number):string {
  const a=readMarks(data)
  const point=[Math.round(x),Math.round(y),Math.round(w),Math.round(h)]
  const existing=a.findIndex((p:number[])=>Math.abs(p[2]-w)<2&&Math.abs(p[3]-h)<2&&Math.hypot(p[0]-x,p[1]-y)<28)
  if(existing>=0)a.splice(existing,1)
  else if(a.length<64&&x>=0&&x<=w&&y>=32&&y<=h-20)a.push(point)
  return JSON.stringify(a)
}
export function markedBoxes(data:string,w:number,h:number):number[][] {
  const boxes:number[][]=[]
  for(const p of readMarks(data)){
    if(Math.abs(p[2]-w)>=2||Math.abs(p[3]-h)>=2)continue
    const left=Math.min(Math.max(0,p[0]-27),w-54)
    const top=Math.min(Math.max(8,p[1]-27),h-54)
    boxes.push([left,top,left+54,top+54])
  }
  return boxes
}
