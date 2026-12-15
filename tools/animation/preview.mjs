import {createCanvas,loadImage} from '@napi-rs/canvas'
import gifenc from 'gifenc'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const names=['唐舞麟','古月娜','克莱恩','奥黛丽','伦纳德','梅迪奇','阿蒙']
const sheets=await Promise.all(names.map((_,i)=>loadImage('../../entry/src/main/resources/base/media/guest_'+i+'.webp')))
const {GIFEncoder,quantize,applyPalette}=gifenc
const w=720,h=502,canvas=createCanvas(w,h),ctx=canvas.getContext('2d'),gif=GIFEncoder()
for(const sheet of sheets){
  assert.equal(sheet.width,2048);assert.equal(sheet.height,2560)
  for(let j=0;j<80;j++){
    ctx.clearRect(0,0,64,64)
    ctx.drawImage(sheet,j%8*256,Math.floor(j/8)*256,256,256,0,0,64,64)
    const data=ctx.getImageData(0,0,64,64).data
    let area=0
    for(let i=3;i<data.length;i+=4)if(data[i]>128) area++
    assert(area>350&&area<3700,'blank or opaque frame '+j)
  }
}
console.log('Checked',sheets.length*80,'frames')
const gestures=[['慢走',1,16,80],['专属动作',9,16,120],['爱心',4,8,120],['挥手',3,8,120],['伸懒腰',5,8,120],['打盹',6,8,250],['欢呼',7,8,120],['提起',8,16,100],['待机',0,8,175]]
const label=(s,x,y,style,color)=>{ctx.font=style+' "Microsoft YaHei", sans-serif';ctx.fillStyle=color;ctx.fillText(s,x,y)}
const solo=process.argv.includes('--amon')
if(solo)gestures.push(['往回走',1,16,80])
for(const [action,row,count,delay] of gestures)for(let j=0;j<count;j++){
  if(solo){
    const back=action==='往回走'
    const frame=row===1?8+(back?(16-j)%16:j):row*8+j%8
    const x=row===1?(back?50-6.25*j:-50+6.25*j):50
    ctx.fillStyle='#f3eee3';ctx.fillRect(0,0,376,342)
    ctx.textAlign='left';label('阿蒙    /    时天使',20,31,'bold 16px','#4b3942')
    ctx.textAlign='right';label(row===9?'扶镜 · 时钟倒转':action,357,31,'15px','#765730')
    ctx.fillStyle='#e6dccb';ctx.beginPath();ctx.ellipse(188+x,305,75,6,0,0,Math.PI*2);ctx.fill()
    ctx.drawImage(sheets[6],frame%8*256,Math.floor(frame/8)*256,256,256,60+x,50-(row===8?15:0),256,256)
    const raw=ctx.getImageData(0,0,376,342).data,palette=quantize(raw,256,{format:'rgb565'})
    gif.writeFrame(applyPalette(raw,palette,'rgb565'),376,342,{palette,delay,repeat:0})
    continue
  }
  ctx.fillStyle='#f4f3fa';ctx.fillRect(0,0,w,h)
  ctx.textAlign='left';label('云海桌宠   /   书中来客',24,35,'bold 20px','#34304c')
  ctx.textAlign='right';label(action,694,35,'bold 18px','#614697')
  ctx.textAlign='center'
  for(let i=0;i<6;i++){
    const x=128+(i%3)*232,y=Math.floor(i/3)*222+56,foot=y+173
    ctx.fillStyle=['#f3ede3','#ebe5fa','#e5e6f1','#e3efe7','#deebf4','#f5e4e4'][i]
    ctx.beginPath();ctx.roundRect(x-111,y,222,211,20);ctx.fill()
    ctx.fillStyle='#ffffff80';ctx.beginPath();ctx.ellipse(x,foot-3,92,7,0,0,Math.PI*2);ctx.fill()
    const frame=row*8+j%(row===1?16:8)
    const dx=row===1?(j-7.5)*4:0,dy=row===8?9:0
    ctx.drawImage(sheets[i],frame%8*256,Math.floor(frame/8)*256,256,256,x-82+dx,foot-164-dy,164,164)
    label(names[i],x,y+197,'bold 16px','#393755')
  }
  const raw=ctx.getImageData(0,0,w,h).data,palette=quantize(raw,256,{format:'rgb565'})
  gif.writeFrame(applyPalette(raw,palette,'rgb565'),w,h,{palette,delay,repeat:0})
}
gif.finish()
writeFileSync(solo?'../../docs/amon.gif':'../../docs/guests.gif',gif.bytes())
