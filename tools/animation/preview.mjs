import {createCanvas,loadImage} from '@napi-rs/canvas'
import gifenc from 'gifenc'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const names=['唐舞麟','古月娜','克莱恩','奥黛丽','伦纳德','梅迪奇','阿蒙','霜星','蓝汐','史莱克校服','红围巾','古月']
const sheets=[]
const {GIFEncoder,quantize,applyPalette}=gifenc
const check=createCanvas(64,64).getContext('2d')
for(let i=0;i<names.length;i++){
  const sheet=await loadImage('../../entry/src/main/resources/base/media/guest_'+i+'.webp')
  assert.equal(sheet.width,2048);assert.equal(sheet.height,4096)
  sheets.push(sheet)
  const quad=createCanvas(256,256).getContext('2d')
  for(const [open,closed] of [[8,96],[80,112]])for(let n=0;n<16;n++){
    const frames=[open+n,closed+n].map(f=>{
      quad.clearRect(0,0,256,256)
      quad.drawImage(sheet,f%8*256,Math.floor(f/8)*256,256,256,0,0,256,256)
      const data=quad.getImageData(0,0,256,256).data
      let p=data.length-1
      while(p>0&&data[p]<165)p-=4
      assert.ok(Math.abs((p>>10)-253)<=1,'floor '+i+' '+f)
      return data
    })
    let affected=0
    for(let p=0;p<256*145*4;p+=4)if(Math.abs(frames[0][p]-frames[1][p])>55)affected++
    assert.ok(affected>=6,'missing blink '+i+' '+n)
  }
  for(let j=0;j<128;j++){
    check.clearRect(0,0,64,64)
    check.drawImage(sheet,j%8*256,Math.floor(j/8)*256,256,256,0,0,64,64)
    const data=check.getImageData(0,0,64,64).data
    let area=0
    for(let p=3;p<data.length;p+=4)if(data[p]>128)area++
    assert(area>260&&area<3700,'empty or opaque '+i+' / '+j)
  }
}
console.log('Verified',128*sheets.length,'frames')
const seq=[[0,8,155],[8,16,80],[72,8,122],[24,8,122],[32,8,122],[40,8,122],[48,8,200],[56,8,122],[64,8,100],[80,16,80]]
for(const all of [false,true]){
  const w=all?660:732,h=all?862:272,c=createCanvas(w,h),g=c.getContext('2d'),gif=GIFEncoder()
  const order=all?[0,11,1,2,3,4,5,6,7,8]:[0,9,10]
  for(const [base,count,delay] of seq)for(let j=0;j<count;j++){
    g.fillStyle='#f6f5f9';g.fillRect(0,0,w,h)
    for(const [k,i] of order.entries()){
      const x=(k%3+.5)*w/3,y=Math.floor(k/3)*214+7,box=all?204:228,sz=all?152:192
      const ground=y+sz+9
      g.fillStyle=['#e0efee','#e9e2f4','#e6e7f1','#e2f0e1','#dde9f5','#f7e1df','#ece6d9','#ece0fd','#d8edff','#e1efe1','#f7e4e0','#eae2fb'][i]
      g.beginPath();g.roundRect(x-box/2,y,box,all?204:255,18);g.fill()
      g.fillStyle='#ffffff99';g.beginPath();g.ellipse(x,ground-1,box*.42,7,0,0,Math.PI*2);g.fill()
      const walk=base===8||base===80
      const blink=walk&&[0,1].includes(j-(4+i%7))
      const frame=walk?(blink?base===8?96:112:base)+(j+4)%16:base+j
      const dx=!walk?0:(j-7.5)*sz*.025*(base===8?1:-1)
      g.drawImage(sheets[i],frame%8*256,Math.floor(frame/8)*256,256,256,x-sz/2+dx,ground-sz,sz,sz)
      g.fillStyle='#3c354b';g.textAlign='center';g.font='bold 16px "Microsoft YaHei",sans-serif'
      g.fillText(!all&&i===0?'经典白衣':names[i],x,ground+(all?30:35))
    }
    const data=g.getImageData(0,0,w,h).data,palette=quantize(data,256,{format:'rgb565'})
    gif.writeFrame(applyPalette(data,palette,'rgb565'),w,h,{palette,delay,repeat:0})
  }
  gif.finish();writeFileSync('../../docs/'+(all?'cast21':'wardrobe21')+'.gif',gif.bytes())
}
