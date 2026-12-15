// Local material and a small brooch for the original nine animation keys.
// The UVs follow the original gold cuffs, including the profile and sleeping key.
// Never modify art/ or the full-edition sheets.
import {Path2D,createCanvas} from '@napi-rs/canvas'
const attachments=[
 [183,108,0,'M183 8 C215 3 235 35 212 69 L210 88 Q184 93 175 75 C175 54 223 42 183 8Z M310 8 C278 2 270 44 300 70 L305 87 Q328 86 337 69 C326 47 284 38 310 8Z'],
 [236,107,.1,'M201 8 C232 3 261 29 259 65 L257 85 Q235 87 221 72 C218 58 246 29 201 8Z M246 8 C273 6 290 24 293 54 L261 52 Q267 23 246 8Z'],
 [151,112,0,'M148 10 C180 5 204 34 182 75 L177 91 Q153 93 145 78 C150 56 191 39 148 10Z M280 8 C243 6 239 47 272 68 L282 84 Q305 87 309 68 C291 46 252 32 280 8Z'],
 [177,112,.03,'M166 10 C198 4 226 32 206 74 L202 92 Q178 93 166 77 C167 53 217 45 166 10Z M299 7 C261 5 260 46 290 68 L296 83 Q315 86 327 65 C317 47 270 38 299 7Z'],
 [151,108,-.09,'M131 11 C162 4 188 31 172 66 L169 87 Q145 88 132 73 C135 48 181 34 131 11Z M265 3 C228 1 223 45 257 58 L270 73 Q290 74 295 56 C285 35 238 40 265 3Z'],
 [167,141,-.28,'M142 31 C179 23 208 52 191 97 L186 114 Q161 120 149 102 C154 78 191 70 142 31Z M190 10 Q231 5 247 32 Q274 34 287 54 Q283 75 267 77 L233 58 Q218 21 190 10Z'],
 [170,111,-.12,'M148 9 C176 4 209 28 190 65 L189 83 Q166 87 157 73 C159 49 196 33 148 9Z M270 5 C236 3 230 46 264 57 L278 69 Q301 73 306 52 C298 36 248 35 270 5Z'],
 [138,111,-.15,'M117 8 C152 3 174 32 159 66 L156 86 Q133 89 121 74 C126 50 165 34 117 8Z M243 1 C212 -2 202 37 236 55 L253 65 Q271 68 276 49 C262 29 222 33 243 1Z'],
 [145,117,-.12,'M130 6 C163 1 182 35 165 70 L162 86 Q138 89 128 76 C132 56 174 37 130 6Z M249 2 C217 1 217 38 246 56 L256 74 Q278 76 283 56 C273 35 229 34 249 2Z']
]
export function pearlMaterial(g,index){
 const [x,y,angle,d]=attachments[index]
 g.save()
 // Four luminance bands preserve the specular facets and the original ink.
 const mask=new Path2D(d)
 g.clip(mask)
 g.globalCompositeOperation='source-atop'
 g.drawImage(pearlMap(g),0,0)
 g.restore()
 // A braided ornament just below the near horn, separate from the crescent.
 g.save();g.translate(x,y);g.rotate(angle)
 g.scale(index===1?.82:1,1)
 const rim=g.createLinearGradient(-14,-14,10,12)
 ;['#fff9c7','#eca965','#fff4bb','#ab6546'].forEach((c,i)=>rim.addColorStop(i/3,c))
 function ring(r,c){g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fillStyle=c;g.fill()}
 ring(15.5,'#67365e');ring(14.4,rim);ring(12.6,'#634585')
 g.lineJoin='round';g.lineCap='round'
 const petal=new Path2D('M-3 -5 Q-1 -13 5 -9 Q9 -6 4 -1 L0 2')
 const thread=new Path2D('M-3 -5 Q-1 -13 5 -9')
 for(const path of [petal,thread])for(let i=0;i<6;i++){
  g.rotate(Math.PI/3)
  g.lineWidth=3.2;g.strokeStyle='#503467';g.stroke(path)
  g.lineWidth=1.86;g.strokeStyle='#fffeef';g.stroke(path)
 }
 ring(1.35,'#ffd183')
 g.restore()
}
function pearlMap(g){
 const tile=g.getImageData(0,0,418,146)
 const a=tile.data
 for(let i=0;i<a.length;i+=4){
   const violet=a[i+2]-a[i+1],lum=(.34*a[i]+.45*a[i+1]+.21*a[i+2])/255
   const k=Math.min(1,Math.max(0,(violet-6)/38))*Math.min(1,Math.max(0,(lum-.17)*6))
   const v=255*(1-Math.pow(1-lum,2.45))
   for(let c=0;c<3;c++)a[i+c]+=k*(Math.min(255,v+[0,1,19][c])-a[i+c])
 }
 const canvas=createCanvas(418,146)
 canvas.getContext('2d').putImageData(tile,0,0)
 return canvas
}

