// Extra attachments on the existing project drawings, in 418px source units.
import {Path2D} from '@napi-rs/canvas'
export function detail(girl,front,side,parts,{layer,patch,without,clip,disk}){
 const fill=(g,d,color)=>{g.fillStyle=color;g.fill(new Path2D(d))}
 const eyes=girl?
 'M201 127Q208 124 218 129L219 135Q211 148 202 138Z M246 125Q255 119 262 125L261 133Q254 143 246 134Z':
 'M192 115Q198 112 207 116L208 125Q202 136 193 128Z M237 112Q245 108 253 112L253 124Q246 134 239 125Z'
 const mouth=girl?'M224 151H246V159H224Z':'M212 139H238V155H212Z'
 const tail=girl?'M59 199L179 139L196 185L190 214L185 221L176 266L178 310L206 333L202 390H69Z':
 'M257 150L265 139L304 167L300 213L273 201L271 175Z'
 const sleeves=girl?[
  'M197 189L210 206L211 234L199 254L183 286L175 315L158 311L158 280L150 264L180 232L190 214Z',
  'M267 188L282 201L287 220L326 257L317 294L306 315L294 314L280 285L263 253L259 229Z'
 ]:[
  'M162 176L181 177L193 191L194 221L178 268L173 281L175 304L164 311L143 301L141 256Z',
  'M254 184L269 176L300 239L304 286L286 311L271 305L272 279L256 243L251 218Z'
 ]
 const feet=girl?['M198 328L234 333L231 418H198Z','M234 333L263 329L266 418H231Z']:
 ['M192 325L215 325L211 418H153L158 372L182 370Z','M232 323L255 323L265 362L297 375V418H229Z']
 const sideHair=girl?'M0 0H140L132 102L140 137Q181 196 113 246L119 323L0 347Z':
 'M108 177L177 153L175 183L137 212H108Z'
 // Preserve the outline of the eyelid while allowing the iris to track a target.
 const pupils=patch(front,eyes)
 const lips=layer(g=>{
   if(girl){
     g.fillStyle='#873e51';g.beginPath();g.ellipse(234,155,6,3.8,0,0,Math.PI*2);g.fill()
     disk(g,234,156.4,4.6,1.9,'#e58280')
   }else g.drawImage(patch(front,mouth),0,0)
 })
 const backHair=layer(g=>{
    if(girl){
      g.drawImage(patch(without(front,sleeves),tail),0,0)
      g.save();clip(g,tail);g.globalCompositeOperation='destination-over'
      fill(g,'M125 265L184 180L196 206L200 330L172 337Z','#48374b')
      g.restore()
    }else g.drawImage(patch(front,tail),0,0)
 })
 const pony=patch(side,sideHair)
 const arms=sleeves.map(area=>patch(front,area))
 const boots=feet.map(area=>patch(front,area))
 parts[0]=layer(g=>{
   const core=without(parts[0],[...sleeves,...feet].concat([tail]))
   g.drawImage(core,0,0)
   g.globalCompositeOperation='destination-over'
   if(girl){
     const border='M176 310Q196 276 210 239L256 240Q275 286 295 310L270 326L200 326Z'
     fill(g,border,'#f9f0ef')
     g.lineWidth=2;g.strokeStyle='#6b4a48';g.stroke(new Path2D(border))
     disk(g,233,331,21,7,'#d3c8ce')
   }else{
     const coat='M151 313Q178 279 196 229L211 232L177 316Z M249 230Q271 278 297 317L274 317L242 239Z'
     fill(g,coat,'#e9ded9');g.lineWidth=2;g.strokeStyle='#735849';g.stroke(new Path2D(coat))
     g.globalCompositeOperation='source-over'
     for(const edge of ['M146 315Q169 275 189 246','M258 246Q276 285 298 318']){
       g.strokeStyle='#604036';g.lineWidth=2;g.stroke(new Path2D(edge))
     }
     disk(g,202,326,12,9,'#2b2935');disk(g,243,326,11,9,'#282836')
   }
 })
 // Keep the unmodified front portrait for paired scenes. No separate facial layers.
 const originalFace=girl?null:without(parts[1],[tail])
 for(const i of [1,2]){
   const face=parts[i]
   parts[i]=layer(g=>{
     g.drawImage(without(face,[tail]),0,0)
     if(i===1)fill(g,eyes,'#fff8f2')
     fill(g,mouth,girl?'#ffece4':'#ffd7c4')
   })
 }
 for(const i of [3,4,5])parts[i]=without(parts[i],[sideHair])
 // Preserve the hair root on top of the swinging ponytail.
 if(girl)for(const i of [4,5])parts[i]=layer(g=>{
   g.drawImage(parts[i],0,0)
   g.drawImage(patch(side,'M119 0H158L165 144L137 151L125 123Z'),0,0)
 })
 const torso=patch(parts[3],girl?'M206 156L236 145L344 272L292 347L125 337L141 293Q201 261 204 219Z':'M0 0H382L366 216L242 226L240 285L145 370H0Z')
 const smile=girl?'M203 150L225 149V163H203Z':'M199 143L221 138L224 151L203 155Z'
 const speaking=patch(parts[19],smile)
 const greeting=parts[19]
 parts[19]=layer(g=>{
   g.drawImage(greeting,0,0)
   fill(g,smile,girl?'#ffede3':'#ffdcc7')
 })
 parts.push(pupils,lips,backHair,pony,...arms,...boots,torso,speaking)
 if(originalFace)parts[31]=originalFace
}
