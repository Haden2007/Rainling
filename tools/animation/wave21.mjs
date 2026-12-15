import {createCanvas,Path2D} from '@napi-rs/canvas'

// Each outline follows the fingers on the greeting cell, in local coordinates.
// The wrist joint sits just above the cuff. Hair, ears and sleeves stay on
// the stationary layer even when an open palm overlaps them.
const hands=[
 [100,132,41,56,'M29 57L20 48L6 42Q2 36 10 36L22 39L9 27Q7 21 13 21L30 34L19 17Q18 10 25 13L38 31L35 15Q37 7 41 12L46 31L49 35Q55 23 60 27Q63 30 57 36L54 48L50 54Q40 65 29 57Z'],
 [260,116,23,56,'M15 53Q11 51 12 40L10 24Q15 18 20 34L26 28L33 11Q39 7 37 17L32 29L44 15Q51 11 48 19L39 31L50 22Q56 22 53 26L42 38L54 33Q60 33 55 39L42 46L38 52L30 59Q20 60 15 53Z'],
 [88,138,48,56,'M35 58L29 52L11 46Q7 39 14 39L29 41L13 27Q12 19 19 22L35 34L26 16Q26 9 33 13L45 30L43 14Q43 7 50 10L54 30L59 34Q67 22 71 27L71 32L65 42L63 51Q52 67 35 58Z'],
 [116,110,47,44,'M38 47L28 38L16 32Q11 26 19 29L29 33L18 25Q16 21 21 22L32 26L20 16Q18 10 24 13L35 21L30 10Q30 6 34 8L40 20L39 6Q41 2 43 6L47 21L51 27L56 20Q63 17 62 23L58 30L57 40L53 44Q47 51 38 47Z'],
 [96,120,43,60,'M38 64L30 56L28 53L11 45Q6 39 13 38L30 43L17 25Q17 17 24 20L39 36L42 34L38 15Q40 8 45 13L51 35L56 39L62 31Q68 29 68 36L62 46L59 54L55 59Q49 66 38 64Z'],
 [98,122,45,54,'M36 59L28 50L13 44Q8 39 15 38L28 41L16 30Q13 23 20 23L34 34L25 17Q24 9 30 12L42 31L42 14Q45 6 49 13L51 30L58 35Q66 24 70 29L69 34L63 42L60 50Q47 63 36 59Z'],
 [86,136,42,51,'M34 56L23 44L10 37Q7 28 15 31L26 36L14 24Q11 15 18 17L31 30L23 14Q22 7 29 10L40 26L38 8Q41 1 46 8L48 25L52 30Q61 18 66 23L65 27L59 34L57 45Q51 56 34 56Z'],
 [286,144,26,51,'M17 48L18 43L19 31L21 25L19 22Q21 15 26 23L27 29L38 16Q45 13 43 20L37 30L48 22Q55 20 54 25L45 32L54 30Q60 31 57 35L46 40L55 41Q58 46 52 47L44 47L39 51Q26 60 17 48Z'],
 [270,157,34,55,'M19 51L20 42L16 33Q17 28 21 31L26 38L35 24Q41 18 41 26L36 36L47 27Q54 24 52 31L43 40L54 36Q60 37 57 42L47 47L54 47Q59 50 55 52L46 54L40 59Q32 64 19 51Z'],
 [99,135,39,49,'M30 51L24 42L10 34Q6 28 14 29L26 34L14 21Q13 14 20 16L31 26L23 13Q21 5 28 9L38 24L36 10Q37 3 42 8L46 25L50 29Q56 19 60 23L60 27L55 34L53 44Q43 56 30 51Z'],
 [96,134,40,48,'M29 51L21 44L11 40Q6 34 13 34L25 37L12 25Q10 19 16 21L30 30L20 15Q19 7 26 10L39 24L37 10Q40 2 44 9L49 26L51 29Q59 16 63 24L57 33L55 44Q46 56 29 51Z'],
 [245,128,26,54,'M18 53L14 47L14 36L12 27Q15 21 21 35L25 32L33 13Q37 8 39 14L33 29L45 16Q49 13 49 19L40 31L51 23Q57 21 55 27L43 38L55 34Q60 35 56 39L44 46L39 53L33 58Q25 59 18 53Z']
]
// Clear the original silhouette including the antialiased fringe. The contour
// stops at the cuff so the joint remains attached as the palm turns.
const clear=[
 'M0 9H29L35 5L42 12L50 21L64 25L66 42L51 51L42 53L28 57L0 50Z',
 'M10 22L26 16L32 4H63V48L34 55L17 53L10 43Z',
 'M4 9H32L40 7L44 7Q56 23 76 26L72 45L63 52L53 54L34 57L4 49Z',
 'M11 27L18 15L26 12L42 2L50 16L66 20L55 43L41 47L14 34Z',
 'M1 15H32L44 7Q51 22 71 31L68 46L56 61L38 62L2 48Z',
 'M6 39L10 23L22 20L25 7L54 8L62 23L74 27L65 47L56 51L35 56L20 48Z',
 'M4 14L22 5L39 2L45 2Q55 18 69 22L64 38L54 49L33 54L5 41Z',
 'M17 17L24 20L39 12H62V52L43 53L29 52L17 45Z',
 'M15 30L34 18L44 21L60 36V55L40 59L20 50Z',
 'M5 13L28 3L37 4L46 11L65 21L60 39L50 46L30 49L4 36Z',
 'M4 16L25 6L42 3L49 12L68 22L59 37L54 45L50 48L29 49L6 42Z',
 'M10 23L24 28L30 6H65V45L36 56L17 50L13 43Z'
]
const backing={
 1:[['#b3a4ca','M7 10H29Q21 21 27 38L20 32L29 60H7Z']],
 2:[['#372930','M30 0H80V32Q65 30 57 21L58 26Q49 19 47 10L43 14Z']],
 3:[['#c38e58','M16 4H76V52H13Q27 41 19 32Z'],['#866345','M38 0Q46 26 53 27L68 16V50H49Z'],['#e5bb83','M26 0Q32 26 43 33Q29 22 26 0'],['#566645','M5 6H20L23 24L18 28Z']],
 4:[['#393039','M32 0H67L61 28L53 19L54 27Q43 19 42 12L39 21Q32 15 32 0Z']],
 5:[['#862634','M3 55Q27 44 20 29Q30 24 31 7L36 5L32 21L46 6Q63 7 80 30V65H0Z'],['#4f1821','M12 63L46 22L55 34L76 8V63Z']],
 6:[['#382b33','M27 0H75V30Q58 25 54 16L55 21Q42 12 42 6L39 11Z']],
 7:[['#542d5f','M7 8L26 20Q19 29 24 53H7Z'],['#ad83c6','M7 8L23 19L20 52H7Z'],['#542d5f','M20 13H39L22 25Z'],['#ffdedc','M20 12H38L22 23Z']],
 8:[['#132b6a','M9 14H68V66H9Z'],['#244291','M40 63Q54 44 50 24L63 35L58 64Z']],
 9:[['#352936','M27 0H59L46 12L43 9L39 13Z']],
 11:[['#43354b','M4 9H21L12 59H4Z']]
}
const layers=new WeakMap()
export function waveSplit(c,id){
 const [x,y,px,py,d]=hands[id],mask=new Path2D(d),area=new Path2D(clear[id])
 const base=createCanvas(418,418),g=base.getContext('2d')
 g.drawImage(c,0,0)
 g.translate(x,y)
 g.globalCompositeOperation='destination-out'
 g.save();g.clip(area)
 // Preserve fine texture between fingers where the hand crosses the hair.
 if([1,3,5,7,8,11].includes(id)){
   g.fill(mask)
   g.lineJoin='round'
   for(const width of [4,3,2]){
     g.globalAlpha=width===2?1:.65
     g.lineWidth=width;g.stroke(mask)
   }
 }else g.fill(area)
 g.globalCompositeOperation='destination-over'
 for(const [color,shape] of (backing[id]??[]).slice().reverse()){
   g.fillStyle=color;g.fill(new Path2D(shape))
 }
 g.restore()
 g.globalCompositeOperation='source-over'
 // Round bearing inside the sleeve keeps a continuous wrist at both extremes.
 g.beginPath();g.ellipse(px,py,10,7,0,0,Math.PI*2);g.clip();g.drawImage(c,-x,-y)
 const palm=createCanvas(100,100),p=palm.getContext('2d')
 p.clip(mask);p.drawImage(c,-x,-y)
 return {base,palm,x,y,px,py}
}
export function waveHand(g,c,id,phase){
 if(!layers.has(c))layers.set(c,waveSplit(c,id))
 const {base,palm}=layers.get(c)
 const [x,y,px,py]=hands[id]
 const towardFace=[1,7,8,11].includes(id)?-1:1
 const swing=.255*Math.sin(phase+.19)-.048
 g.drawImage(base,0,0)
 g.save();g.translate(x+px,y+py);g.rotate(towardFace*swing)
 g.drawImage(palm,-px,-py);g.restore()
}
