// Local-only geometry detector. Input is a downsampled four-byte RGB(A) or BGR(A)
// frame. No OCR, app names, image hashes or pixel data survive the call.
function contrast(p:Uint8Array,i:number,j:number):number {
  const a=Math.abs(p[i]-p[j]), b=Math.abs(p[i+1]-p[j+1]), c=Math.abs(p[i+2]-p[j+2])
  return a+b+c>=52 || Math.max(a,b,c)>=30 ? 1 : 0
}
function nearby(a:number[],b:number[],tol:number):boolean {
  return Math.abs(a[0]-b[0])<=tol && Math.abs(a[1]-b[1])<=tol && Math.abs(a[2]-b[2])<=tol && Math.abs(a[3]-b[3])<=tol
}
// Re-check each known icon's contour directly, including partly occluded ones.
// A new screen with only the same bottom dock is not enough to keep a route.
function stillVisible(box:number[],scale:number,w:number,h:number,across:Uint16Array,down:Uint16Array):boolean{
  const l=Math.round(box[0]*scale),r=Math.round(box[2]*scale)
  const t=Math.round(box[1]*scale),b=Math.round(box[3]*scale)
  const cx=(l+r)>>1,cy=(t+b)>>1,d=Math.max(3,Math.floor((r-l)*.23))
  if(l<4||t<4||r>=w-4||b>=h-4)return false
  let left=0,top=0,right=0,bottom=0
  for(let offset=-3;offset<=3;offset++){
    const y1=(t+offset)*w+cx,y2=(b+offset)*w+cx
    const x1=cy*w+l+offset,x2=cy*w+r+offset
    top=Math.max(top,across[y1+d]-across[y1-d])
    bottom=Math.max(bottom,across[y2+d]-across[y2-d])
    left=Math.max(left,down[x1+d*w]-down[x1-d*w])
    right=Math.max(right,down[x2+d*w]-down[x2-d*w])
  }
  return [left,top,right,bottom].filter((n:number)=>n>=1.45*d).length>=3
}

// Sum thresholded color edges on each axis. A rounded square has four long,
// parallel strokes with a gap at each corner. Only test sizes plausible in vp.
export function iconVision(p:Uint8Array,w:number,h:number,vpWidth:number,vpHeight:number,
  known:number[][]=[],pets:number[][]=[]):number[][]{
  if(w<70||h<70||w*h>900000||p.length!==4*w*h||!(vpWidth>0&&vpHeight>0))return []
  const scale=w/vpWidth
  const min=Math.max(14,Math.round(35*scale)),max=Math.min(80,Math.round(79*scale))
  const across=new Uint16Array(w*h),down=new Uint16Array(w*h)
  for(let y=1;y<h-1;y++){
    let n=0
    for(let x=1;x<w-1;x++){
      const i=y*w+x
      n+=contrast(p,(i-w)*4,(i+w)*4)
      across[i]=n
      down[i]=down[i-w]+contrast(p,(i-1)*4,(i+1)*4)
    }
  }
  if(known.length>=3&&pets.length){
    const grid=known.filter((a:number[])=>a[1]<=vpHeight*.82)
    const seen=grid.filter((a:number[])=>stillVisible(a,scale,w,h,across,down))
    const hidden=grid.filter((a:number[])=>!seen.includes(a))
    const dockHits=known.filter((a:number[])=>a[1]>vpHeight*.82&&stillVisible(a,scale,w,h,across,down)).length
    if(seen.length>=2&&seen.length+dockHits>=3&&hidden.every((a:number[])=>pets.some((p:number[])=>
        a[2]+24>=p[0]&&a[0]-24<=p[2]&&a[3]+24>=p[1]&&a[1]-24<=p[3])))return known
  }
  const candidates:number[][]=[]
  const bins=new Map<number,number>()
  const half=Math.floor(min*.20)
  for(let y=Math.max(2,Math.floor(18*scale));y<h-min-2;y++){
    for(let x=min>>1;x<w-(min>>1);x+=2){
      const top=y*w+x
      if(across[top+half]-across[top-half]<half*1.6)continue
      for(let side=min;side<=max&&y+side<h-2;side++){
        const left=x-(side>>1), right=left+side
        if(left<=1||right>=w-2)break
        const span=Math.floor(side*.27),bot=top+side*w
        const up=across[top+span]-across[top-span]
        const low=across[bot+span]-across[bot-span]
        if(up<span*1.45||low<span*1.3)continue
        const start=(y+(side>>1)-span)*w, end=start+2*span*w
        let best=0,bx=left
        for(let s=-1;s<=1;s++){
          const l=left+s,r=right+s
          const ls=down[end+l]-down[start+l], rs=down[end+r]-down[start+r]
          if(ls>=span*1.3&&rs>=span*1.3&&ls+rs>best){best=ls+rs;bx=l}
        }
        if(!best)continue
        // Reject corners joined into rectangular UI panels and noisy textures.
        const edge=Math.max(2,Math.round(side*.10))
        let corner=0
        for(const row of [y*w,(y+side)*w]){
          corner+=across[row+bx+edge]-across[row+bx-1]+across[row+bx+side+1]-across[row+bx+side-edge]
        }
        if(corner>(edge+1)*2.6)continue
        const score=(up+low+best)/(8*span)-corner/(20*(edge+1))
        if(score<.75)continue
        const key=Math.floor((y+side*.5)/10)*2048+Math.floor((bx+side*.5)/10)
        const prior=bins.get(key)
        if(prior===undefined){
          bins.set(key,candidates.length)
          candidates.push([bx,y,bx+side,y+side,score,side])
        }else if(candidates[prior][4]+candidates[prior][5]*.006<score+side*.006){
          candidates[prior]=[bx,y,bx+side,y+side,score,side]
        }
      }
    }
  }
  candidates.sort((a:number[],b:number[])=>b[4]-a[4]+(b[5]-a[5])*.006)
  const boxes:number[][]=[]
  for(const c of candidates){
    if(!boxes.some((b:number[])=>Math.abs(c[0]-b[0])<min*.8&&Math.abs(c[1]-b[1])<min*.8))boxes.push(c)
    if(boxes.length>=180)break
  }
  // The persistent dock and a matching grid distinguish Home from an arbitrary
  // group of buttons. Do not infer a missing icon from an empty grid cell.
  const dock=boxes.filter((b:number[])=>b[1]>h*.82&&b[3]<h*.994)
  const rows=boxes.filter((b:number[])=>b[1]<=h*.82)
  // While the actor climbs, a foot, rope or wing can split a dock icon
  // into several unrelated contours. Validate the previous page directly
  // against raw contours before requiring a complete dock a second time.
  if(known.length>=3){
    const previousGrid=known.filter((b:number[])=>b[1]<=vpHeight*.82)
    const previousDock=known.filter((b:number[])=>b[1]>vpHeight*.82)
    const matches=(a:number[]):boolean=>boxes.some((b:number[])=>
      Math.abs((a[0]+a[2])*scale-b[0]-b[2])<=9&&Math.abs((a[1]+a[3])*scale-b[1]-b[3])<=9&&
      Math.abs((a[2]-a[0])*scale-b[5])<=6)
    const covered=(a:number[]):boolean=>pets.some((b:number[])=>a[2]+16>b[0]&&a[0]-16<b[2]&&
      a[3]+20>b[1]&&a[1]-20<b[3])
    const here=previousGrid.filter(matches).length
    const dockHere=previousDock.filter(matches).length
    const dockHidden=previousDock.some(covered)
    const gridStill=previousGrid.length>0&&previousGrid.every((a:number[])=>matches(a)||covered(a))
    if(gridStill&&here+dockHere>=2&&(here>0||dockHere>=2)&&
      (dockHere>0||dockHidden)&&
      (dockHidden||previousGrid.some(covered))&&
      (here>0||!rows.some((b:number[])=>b[4]>.85&&b[5]>=scale*48)))return known
  }
  let anchors:number[][]=[]
  for(const b of dock){
    const group=dock.filter((a:number[])=>Math.abs(a[1]-b[1])<=3&&Math.abs(a[5]-b[5])<=3&&
      (a===b||Math.abs(a[0]-b[0])>=b[5]*1.05))
    if(group.length>anchors.length)anchors=group
  }
  if(!anchors.length)return []
  const sizes=anchors.map((a:number[])=>a[5]).sort((a:number,b:number)=>a-b)
  const size=sizes[Math.floor(sizes.length/2)]
  // Two nearby strokes on a busy icon are not separate tiles. Keep the
  // strongest one. The dock's actual median size comes from this frame.
  const unique:number[][]=[]
  for(const a of anchors){
    if(!unique.some((b:number[])=>Math.abs((a[0]+a[2])-(b[0]+b[2]))<size*1.9))unique.push(a)
  }
  anchors=unique
  // Recover low-contrast tiles in an established dock only if at least three
  // of their edges are visible. Never extrapolate past its actual endpoints.
  if(anchors.length>=6){
    const line=anchors.slice().sort((a:number[],b:number[])=>a[0]-b[0])
    const gaps:number[]=[]
    for(let i=1;i<line.length;i++)gaps.push(line[i][0]-line[i-1][0])
    gaps.sort((a:number,b:number)=>a-b)
    const step=gaps[Math.floor(gaps.length/2)]
    if(step>size&&step<1.9*size){
      for(let i=1;i<line.length;i++){
        const a=line[i-1],gap=line[i][0]-a[0],n=Math.round(gap/step)
        if(n<2||n>4||Math.abs(gap/n-step)>3)continue
        for(let j=1;j<n;j++){
          const x=Math.round(a[0]+j*gap/n),y=a[1]
          const b=[x,y,x+size,y+size]
          if(stillVisible(b,1,w,h,across,down))anchors.push(b)
        }
      }
    }
  }
  let grid=rows.filter((a:number[])=>Math.abs(a[5]-size)<size*.30&&
    rows.some((b:number[])=>a!==b&&Math.abs(b[5]-size)<size*.30&&
      ((Math.abs(a[1]+a[3]-b[1]-b[3])<=6 && Math.abs(a[0]-b[0])>=size*1.12)||
      (Math.abs(a[0]+a[2]-b[0]-b[2])<=6 && Math.abs(a[1]-b[1])>=size*1.12))))
  if(anchors.length>=5||grid.length>=12){
    const real=rows.filter((a:number[])=>Math.abs(a[5]-size)<=4)
    const aligned=real.filter((a:number[])=>real.filter((b:number[])=>Math.abs(b[1]-a[1])<=3).length>=3)
    if(aligned.length>=6){
      grid=real.filter((a:number[])=>aligned.includes(a)||
        (real.some((b:number[])=>a!==b&&Math.abs(b[1]-a[1])<=3)&&
        aligned.some((b:number[])=>Math.abs(b[0]-a[0])<=3)))
    }else{
      grid=real.filter((a:number[])=>real.some((b:number[])=>a!==b&&
        (Math.abs(b[0]-a[0])<=3||Math.abs(b[1]-a[1])<=3)))
    }
  }
  if(grid.length>=12){
    // Repeated row/column centres form a grid. A square *inside* a busy
    // folder, or a piece of wallpaper between columns, is not an icon.
    const cols:number[]=[],lines:number[]=[]
    for(const a of grid){
      const x=Math.round((a[0]+a[2]-size)/2),y=Math.round((a[1]+a[3]-size)/2)
      if(!cols.some((k:number)=>Math.abs(k-x)<size*.65)&&
        grid.filter((b:number[])=>Math.abs(b[0]+b[2]-size-2*x)<=6).length>=2)cols.push(x)
      if(!lines.some((k:number)=>Math.abs(k-y)<size*.65)&&
        grid.filter((b:number[])=>Math.abs(b[1]+b[3]-size-2*y)<=6).length>=2)lines.push(y)
    }
    if(cols.length>=4&&lines.length>=3){
      const regular:number[][]=[]
      for(const y of lines){
        const row=grid.filter((a:number[])=>Math.abs(a[1]-y)<=4)
        const first=Math.min(...row.map((a:number[])=>a[0]))
        const last=Math.max(...row.map((a:number[])=>a[0]))
        for(const x of cols){
          const found=grid.find((a:number[])=>Math.abs(a[0]-x)<=4&&Math.abs(a[1]-y)<=4)
          const cell=[x,y,x+size,y+size]
          if(found)regular.push(found)
          else if(x>first&&x<last&&stillVisible(cell,1,w,h,across,down))regular.push(cell)
        }
      }
      if(regular.length>=grid.length*.65)grid=regular
    }
  }
  if(anchors.length<2&&grid.length<3)return []
  // A freshly installed tablet often has only one standalone icon beside
  // widgets. Use the dock size as evidence on those sparse pages.
  if(!grid.length&&anchors.length>=2){
    const singles=rows.filter((a:number[])=>Math.abs(a[5]-size)<=3&&a[4]>.80)
    if(singles.length===1)grid.push(singles[0])
  }
  if(!grid.length&&anchors.length<3)return []
  const result:number[][]=[]
  for(const a of grid.concat(anchors)){
    result.push([Math.round(a[0]/scale),Math.round(a[1]*vpHeight/h),Math.round(a[2]/scale),Math.round(a[3]*vpHeight/h)])
  }
  return result.sort((a:number[],b:number[])=>a[1]-b[1]||a[0]-b[0])
}

// Require two observations before starting. Keep small jitter or a single icon
// occluded by the pet from constantly cancelling climbing and swinging.
export class IconTracker {
  private pending:number[][]=[]
  private shown:number[][]=[]
  private misses:number=0
  update(boxes:number[][],pets:number[][]=[]):number[][] {
    if(!boxes.length){this.pending=[];this.shown=[];this.misses=0;return []}
    if(this.shown.length){
      const obscured=(a:number[]):boolean=>pets.some((p:number[])=>
        a[2]+8>=p[0]&&a[0]-8<=p[2]&&a[3]+8>=p[1]&&a[1]-8<=p[3])
      const missing=this.shown.filter((a:number[])=>!boxes.some((b:number[])=>nearby(a,b,7)))
      const added=boxes.filter((a:number[])=>!this.shown.some((b:number[])=>nearby(a,b,7)))
      if(this.shown.length-missing.length>=2&&missing.every(obscured)&&added.every(obscured)){
        this.misses=0
        return this.shown
      }
      const matches=this.shown.filter((a:number[])=>boxes.some((b:number[])=>nearby(a,b,5))).length
      if(matches===boxes.length&&matches===this.shown.length){this.misses=0;return this.shown}
      if(matches>=4&&matches===boxes.length&&matches+1===this.shown.length&&this.misses++<2)return this.shown
      // A newly revealed icon is safe to add between actions. Keep previously
      // chosen coordinates while the rest of the page is unchanged.
      if(matches===this.shown.length&&matches>=3&&added.length===1&&this.misses++<2)return this.shown
      this.shown=[]
      this.pending=[]
    }
    if(this.pending.length){
      const common=boxes.filter((a:number[])=>this.pending.some((b:number[])=>nearby(a,b,5)))
      const total=Math.max(boxes.length,this.pending.length)
      if(common.length===total||(total>=10&&common.length>=total*.9)){
        this.shown=common;this.misses=0
      }
    }
    this.pending=boxes
    return this.shown
  }
}
