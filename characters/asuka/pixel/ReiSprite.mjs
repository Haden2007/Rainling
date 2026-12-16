// Rei • hand-authored stepped contours in reference coordinates.
// Each span is [top, left, right), extending to the next row's top.
// The 216px atlas is rendered from a common pivot, with no bitmap cutouts.
import assert from 'node:assert/strict'
const palette = {
  ink:'1c1c27', navy:'293558', tip:'405989', mid:'7399d7', blue:'abcaf6',
  light:'d9ebfc', skin:'fff2de', blush:'f6ceb9', lash:'321e27', iris:'852539',
  ruby:'bc3543', red:'ec5356', glint:'fffdf8', white:'f7f6f1', gray:'d3d6d7',
  shoe:'535761', gold:'f5b66e', teal:'579582', deep:'284744'
}
const color=Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,Buffer.from(v+'ff','hex').readUInt32LE()]))
const {round,sin,cos,PI,max,abs}=Math
const W=486, X0=389, Y0=1474
export function renderRei(f){
  const buf=new Uint32Array(W*W)
  const row=f>>3, i=f%8, walk=[1,2,10,11].includes(row), dir=walk?(row<3?1:-1):0
  const wave=row===3, love=row===4, stretch=row===5, rest=row===6, jump=row===7,
    drag=row===8, salute=row===9, seated=rest||row===15
  const phase=(walk?(f-8)%16:i*2)*PI/8, q=sin(phase), arc=sin(i*PI/7)
  const hop=jump?round(29*max(0,q)):0
  const sway=drag?round(q*15):walk?round(3*q):0
  const lift=drag?15:hop
  const bodyY=(seated?38:0)-lift-(walk?round(8*abs(q)):0)-(stretch?round(7*arc):0)
  const breath=round((1-cos(i*PI/4))*2)
  const headX=sway+dir*7+(row===14?round(16*q):rest?-12:salute?-round(7*arc):0)
  const headY=bodyY+(row===12||salute?round(14*arc):rest?7:stretch?-round(7*arc):0)-(walk||jump?0:breath)
  const tilt=row===13?.115*arc:rest?-.085:drag?.068*q:salute?.062*arc:wave?.036*arc:0
  let tx=0,ty=0,slope=0
  function joint(x,y,a=0){tx=round(x);ty=round(y);slope=a}
  function box(c,x,y,w,h){
    const l=x+tx-X0, t=y+ty-Y0, value=color[c]
    assert(value!==undefined&&l>0&&l+w<W,c+' horizontal overflow at frame '+f)
    function strip(a,b,j){
      assert(t+j>0&&t+h+j<W,c+' vertical overflow at frame '+f)
      for(let k=t+j;k<t+h+j;k++)buf.fill(value,k*W+a,k*W+b)
    }
    if(!slope){strip(l,l+w,0);return}
    // Quantize tilt by column so neighboring contours move in lockstep.
    for(let a=l;a<l+w;){
      const id=Math.floor((a+X0-632)/8), b=Math.min(l+w,632-X0+8*(id+1))
      strip(a,b,round((id+.5)*8*slope)); a=b
    }
  }
  function spans(c,...rows){
    for(let k=0;k+1<rows.length;k++){
      const [y,l,r]=rows[k]
      box(c,l,y,r-l,rows[k+1][0]-y)
    }
  }
  function chain(c,w,pts){
    for(let k=1;k<pts.length;k++){
      const [x,y]=pts[k-1],[u,v]=pts[k], n=max(1,round(max(abs(x-u),abs(y-v))/8))
      for(let j=0;j<=n;j++)box(c,round(x+(u-x)*j/n-w/2),round(y+(v-y)*j/n-w/2),w,w)
    }
  }
  // Bob silhouette, two levels of blue shadow and separate tips at the nape.
  joint(headX,headY,tilt)
  spans('ink',[1520,583,690],[1529,560,708],[1538,534,735],[1546,517,744],[1555,505,761],
    [1563,495,770],[1572,486,780],[1580,477,789],[1589,469,797],[1610,460,806],
    [1635,450,815],[1668,441,823],[1709,450,814],[1719,458,805],[1740,466,797],
    [1752,475,789],[1761,485,779],[1771,504,758],[1780,519,745],[1781])
  spans('mid',[1529,583,686],[1538,560,708],[1546,534,734],[1555,518,744],[1564,506,761],
    [1572,496,769],[1581,486,780],[1590,477,789],[1611,469,797],[1636,460,806],
    [1668,450,815],[1701,460,805],[1708,468,797],[1737,477,788],[1749,492,779],
    [1761,504,758],[1771,519,745],[1779])
  spans('blue',[1529,583,686],[1538,560,708],[1546,534,734],[1555,518,744],[1564,506,761],
    [1572,496,769],[1581,486,780],[1590,477,789],[1611,469,797],[1636,460,806],
    [1656,459,804],[1668,450,815],[1690,450,815],[1700,476,788],[1728,486,778],
    [1738,504,759],[1753,516,746],[1763,532,729],[1773])
  for(const side of [-1,1]){
    const b=(c,x,y,w,h)=>box(c,side===-1?x:1264-x-w,y,w,h)
    b('ink',542,1773,36,16);b('ink',550,1786,17,9)
    b('mid',540,1769,19,11);b('tip',559,1776,10,9)
    b('mid',581,1550,9,13);b('mid',587,1542,22,10)
    b('mid',487,1631,8,16);b('mid',478,1645,9,31)
    b('mid',468,1675,14,17);b('tip',459,1692,11,16)
    b('mid',512,1646,8,20);b('mid',504,1665,14,41)
    b('tip',514,1694,9,23);b('tip',522,1711,11,15);b('navy',531,1721,16,14)
    b('mid',504,1722,8,19);b('mid',511,1739,8,12);b('mid',519,1749,9,15)
    b('tip',485,1730,10,20);b('tip',496,1747,9,14)
    b('ink',485,1758,7,12);b('ink',520,1777,8,10)
    b('ink',528,1771,10,10);b('tip',538,1776,7,5)
    b('blue',478,1701,7,36);b('blue',486,1716,8,14)
    // Interface clips with dark red inset.
    for(const [x,y,w,h] of [[530,1564,31,32],[514,1572,37,35],[504,1582,39,36],[495,1591,37,37],[486,1601,36,26],[495,1618,28,18]])b('ink',x,y,w,h)
    b('iris',530,1591,22,16);b('ruby',534,1599,9,11)
    b('white',531,1573,25,9);b('white',522,1580,21,12);b('white',513,1587,20,13)
    b('white',505,1595,24,22);b('white',496,1602,25,24);b('gray',505,1624,13,4)
  }
  box('light',582,1591,18,12);box('light',571,1600,22,10);box('light',581,1607,9,7)
  box('light',619,1596,28,7);box('light',638,1590,9,19);box('light',627,1601,29,10)
  box('light',639,1608,7,12);box('light',651,1609,5,15)
  box('light',695,1603,10,13);box('light',684,1611,28,9);box('light',704,1619,15,8)
  // Legs have independent knee and ankle joints. One foot stays planted.
  for(const side of [-1,1]){
    const stride=walk?round(side*q*dir*19):drag?round(15*q*side):0
    const ankle=630+side*(seated?45:27)+stride
    const sole=1949-lift-(walk?round(16*max(0,-side*cos(phase))):drag?round(10+10*side*q):0)
    const knee=630+side*32+round(stride*.4), ky=1899+bodyY
    joint(sway,0)
    if(seated){
      box('ink',ankle-28,sole-53,56,53)
      box('white',ankle-19,sole-46,38,19)
      box('shoe',ankle-18,sole-17,36,10)
      continue
    }
    const points=[[630+side*29,1871+bodyY],[knee,ky],[ankle,sole-40]]
    chain('ink',65,points); chain('white',47,points)
    box('gray',ankle-14,sole-37,28,7)
    box('ink',ankle+side*22-4,sole-49,8,19)
    box('ink',ankle-24,sole-23,48,23); box('shoe',ankle-14,sole-16,28,8)
  }
  joint(sway,bodyY)
  // The nape is behind the shoulders. A continuous neck connects moving chin
  // and fixed suit, even at maximum head lift and sideways excursion.
  const neckTop=629+headX-sway, neckY=1756+headY-bodyY
  const neck=[[neckTop,neckY],[630,1784]]
  chain('ink',46,neck);chain('skin',29,neck)
  spans('ink',[1778,589,672],[1783,568,694],[1819,572,690],[1858,558,700],[1897])
  spans('white',[1782,595,665],[1791,583,679],[1839,580,681],[1865,568,692],[seated?1878:1889])
  box('gray',625,1848,10,seated?30:41);if(!seated)box('gray',608,1884,44,6)
  box('ink',625,1803,10,9); box('ink',619,1826,22,21);box('ink',624,1822,12,28)
  box('ruby',624,1830,12,14);box('red',625,1830,10,8)
  for(const s of [-1,1]){
    const x=630+27*s
    box('deep',x-6,1836,13,8);box('teal',x-10,1842,20,8)
    for(const [u,v] of [[52,1863],[42,1872],[57,1881],[43,1890]])if(!seated||v<1880)box('ink',625+s*u,v,9,8)
  }
  box('iris',608,1780,45,10);box('ruby',625,1787,11,8)
  box('red',618,1781,26,6)
  // Short sleeves and cuffed gloves. Lift by rotating the elbow, never stretching it out.
  function arm(s){
    let ex=68,ey=1827,hx=76,hy=1854
    if(walk){hx+=round(19*q*s);ex+=round(8*q*s);hy-=round(8*abs(q))}
    if(wave&&s===1){ex+=round(19*arc);ey-=round(12*arc);hx+=round((25+10*q)*arc);hy-=round(72*arc)}
    if(stretch){ex+=round(23*arc);ey-=round(29*arc);hx+=round(42*arc);hy-=round(70*arc)}
    if(drag){ex+=12;ey-=21+round(11*q*s);hx+=27;hy-=57+round(21*q*s)}
    if(jump){ex+=round(16*max(0,q));hy-=round(50*max(0,q));hx+=round(33*max(0,q))}
    if(love||salute||seated){
      const p=seated?1:arc
      ex-=round(17*p);ey+=round(10*p)
      hx-=round((seated?42:57)*p);hy-=round((seated?-17:salute?36:21)*p)
    }
    const hand=630+s*hx, pts=[[630+s*51,1809],[630+s*ex,ey],[hand,hy-12]]
    chain('ink',54,pts);chain('white',36,pts)
    box('ink',hand-24,hy-19,48,38);box('skin',hand-15,hy-11,30,22)
    box('ink',630+s*46-8,1786,16,29);box('gold',630+s*41-7,1788,14,16)
    box('gold',630+s*45-4,1802,9,9)
    box('ink',630+s*42-5,1811,10,24)
  }
  arm(-1);arm(1)
  joint(headX,headY,tilt)
  // Face, lashes and irises under the uneven fringe. No mouth line.
  spans('ink',[1650,583,598],[1658,575,684],[1672,559,713],[1684,548,721],
    [1702,540,723],[1749,549,714],[1759,558,705],[1767,567,696],[1781])
  spans('skin',[1658,584,592],[1669,576,676],[1681,560,711],[1702,549,714],
    [1749,558,704],[1759,567,695],[1766,576,686],[1773])
  box('skin',701,1670,9,17)
  const closed=rest||f===7||(salute&&i>=3&&i<=5)||(row===15&&i===6)
  for(const s of [-1,1]){
    const x=s===-1?582:681
    if(closed||jump&&q>.4){
      const u=jump?-1:1
      box('lash',x-21,1721,42,8);box('lash',x-13,1721+5*u,26,7)
    }else{
      box('lash',x-22,1701,43,14);box('lash',x-17,1692,34,12)
      box('ink',s<0?x-29:x+21,1692,9,19)
      box('iris',x-20,1712,40,25);box('ruby',x-11,1712,22,35)
      box('red',x-11,1723,22,20);box('glint',s<0?x+2:x-10,1702,10,10)
      box('blush',x-20,1737,8,7);box('blush',x+12,1737,8,7)
    }
  }
  // Four locks with stepped edges. Keep the two cream gaps above the lashes.
  spans('tip',[1640,552,598],[1658,550,584],[1669,549,576],[1680,542,568],[1688,541,559],[1695,539,549],[1719])
  spans('mid',[1630,572,598],[1645,565,590],[1656,550,580],[1672,546,574],[1684,541,561],[1692])
  spans('blue',[1627,549,595],[1638,548,589],[1646,549,573],[1660,549,569],[1674,549,561],[1684])
  box('mid',541,1648,8,41);box('tip',539,1671,6,25)
  spans('tip',[1633,592,673],[1659,592,665],[1683,600,666],[1695,607,662],[1704,614,657],[1713,621,653],[1721,623,631],[1729])
  spans('mid',[1620,599,673],[1641,598,664],[1677,600,664],[1692,609,658],[1701,616,658],[1711,623,653],[1719])
  spans('blue',[1611,598,665],[1647,599,663],[1668,600,662],[1678,614,658],[1687,616,656],[1697,622,652],[1706,623,633],[1718])
  box('mid',637,1669,7,28);box('tip',638,1695,6,18)
  box('tip',664,1646,9,14);box('mid',665,1602,6,36)
  spans('tip',[1640,672,709],[1660,677,710],[1672,682,701],[1684,690,701],[1693])
  spans('mid',[1627,672,706],[1654,679,705],[1673,683,700],[1684])
  spans('blue',[1625,672,715],[1647,678,701],[1664,682,699],[1676,691,696],[1683])
  spans('tip',[1662,707,736],[1679,713,735],[1693,719,731],[1713,723,730],[1726])
  spans('mid',[1647,702,739],[1656,711,736],[1676,717,734],[1693,722,729],[1701])
  box('blue',711,1642,24,19);box('blue',718,1658,16,18);box('blue',721,1676,9,14)
  // Small, optional motion cues outside the silhouette.
  joint(sway,bodyY)
  if(love&&arc>.3){
    const y=1814-round(arc*19)
    box('ruby',608,y,16,9);box('ruby',636,y,16,9)
    box('red',608,y+7,44,13);box('red',616,y+20,28,9);box('red',625,y+29,10,8)
    box('glint',615,y+6,7,7)
  }
  if(rest){
    joint(0,round(5*q))
    for(const [x,y]of [[785,1560],[815,1529]]){
      box('tip',x,y,26,7);box('tip',x+13,y+7,8,7);box('tip',x+6,y+14,8,7);box('tip',x,y+21,26,7)
    }
  }
  // Guard the full chin-to-collar overlap, including the two sampling margins.
  const hair=new Set([color.blue,color.mid,color.tip,color.navy,color.light])
  for(let y=1756+headY;y<=1796+bodyY;y++)for(let x=618+sway;x<642+sway;x++){
    const p=buf[(y-Y0)*W+x-X0]
    assert(p&&!hair.has(p),'neck gap or hair overlap at '+[f,x,y])
  }
  const out=Buffer.alloc(216*216*4)
  for(let y=0;y<216;y++)for(let x=0;x<216;x++)
    out.writeUInt32LE(buf[Math.floor((y+.5)*2.25)*W+Math.floor((x+.5)*2.25)],(y*216+x)*4)
  return out
}