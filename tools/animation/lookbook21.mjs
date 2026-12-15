// Use packaged frames so the portrait sheet reflects the installed art.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const tiles=[
 [0,75,'唐舞麟 · 经典白衣','#e0effd'],[9,0,'唐舞麟 · 史莱克校服','#e1f1e7'],[10,26,'唐舞麟 · 红围巾','#f9e8e4'],[11,75,'古月','#e1f2f3'],
 [1,75,'古月娜','#ece5fb'],[2,74,'克莱恩','#ebe5de'],[3,0,'奥黛丽','#ecf3db'],[4,73,'伦纳德','#dfefed'],
 [5,76,'梅迪奇','#f6dfdf'],[6,74,'阿蒙','#e5e6f2'],[7,75,'霜星','#f2e3fb'],[8,74,'蓝汐','#dcedff']
]
const c=createCanvas(1096,972),g=c.getContext('2d')
g.fillStyle='#fffdfa';g.fillRect(0,0,c.width,c.height)
for(const [idx,[id,frame,label,tint]] of tiles.entries()){
 const img=await loadImage('../../entry/src/main/resources/base/media/guest_'+id+'.webp')
 g.save();g.translate(18+268*(idx%4),18+316*Math.floor(idx/4))
 const shade=g.createLinearGradient(90,0,160,304)
 shade.addColorStop(0,tint);shade.addColorStop(.85,'#ffffff');shade.addColorStop(1,tint)
 g.beginPath();g.roundRect(0,0,256,304,23);g.fillStyle=shade;g.fill()
 g.strokeStyle=tint;g.lineWidth=1.6;g.stroke()
 g.beginPath();g.ellipse(128,253,85,7,0,0,2*Math.PI);g.fillStyle='#54416611';g.fill()
 g.drawImage(img,frame%8*256,Math.floor(frame/8)*256,256,256,0,0,256,256)
 g.textAlign='center';g.font='bold 19px "Microsoft YaHei",sans-serif';g.fillStyle='#352d49'
 g.fillText(label,128,285);g.restore()
}
writeFileSync('../../docs/lineup21.png',c.toBuffer('image/png'))
