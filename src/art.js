import {blocks,rand} from './world.js'
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
export const atlas=canvas(128,64)
const a=atlas.getContext('2d')
function paint(t){
 const base=blocks[t]?.[2]||{22:blocks[2][2],23:'#ebb56e'}[t]
 const r=(x,y,s=0)=>rand(x,y,t*783+s)
 a.save();a.translate(t%8*16,(t>>3)*16)
 function rect(x,y,w,h,c){a.fillStyle=c;a.fillRect(x,y,w,h)}
 if(base)rect(0,0,16,16,base)
 if(t===22)for(let x=0;x<16;x++)rect(x,0,1,3+Math.floor(r(x,0)*4),'#75b43d')
 if(t===23)for(let i=0;i<8;i+=2){a.lineWidth=1;a.strokeStyle=i?'#ae6334':'#784326';a.strokeRect(i+.5,i+.5,15-2*i,15-2*i)}
 if(t===5)for(let x=0;x<16;x++)rect(x,0,1,16,'rgba(52,21,11,'+r(x,90)*.48+')')
 if([8,9,14].includes(t)){
  for(let y=0;y<16;y+=t===14?8:4){
   rect(0,y,16,1,'#30162488');rect(0,y+1,16,1,'#fff1b84a')
   for(let x=(y/4*(t===14?2:5))%8;x<16;x+=t===8?16:8)rect(x,y,1,t===14?8:4,'#30162478')
  }
 }
 if(t===13){
  rect(0,0,16,16,'#7c4128');rect(1,1,14,14,'#cb7622')
  rect(2,2,12,12,'#ffb423');rect(3,3,10,10,'#fff36c');rect(5,5,6,6,'#ffffcd')
  for(let i of [0,13])for(let j of [0,13])rect(i,j,3,3,'#874023')
 }
 if(t===12||t===18){
  rect(0,0,16,16,t===12?'#345778':'#874135')
  for(let [x,y] of [[2,1],[10,2],[6,6],[1,10],[10,11]]){
   rect(x,y,4,4,blocks[t][2]);rect(x+1,y+1,2,2,'#fffee2');rect(x,y+3,4,1,t===12?'#00a9cd':'#ed6700')
  }
 }
 if(t===7){
  for(let i=0;i<5;i++)rect(~~(r(i,1)*13),~~(r(i,2)*16),3,1,'#9cffff88')
 }
 if(t===19)rect(0,0,16,16,'#40894d')
 if([6,15,17,19].includes(t))for(let x=0;x<15;x+=2)for(let y=0;y<15;y+=2){
  const v=r(x,y)
  if(v<.38)rect(x,y,2,2,'#1034313d')
  if(v>.72)rect(x,y,2,2,'#fffb9b40')
  if(t===19&&v>.87){rect(x,y,2,2,'#ff2a46');rect(x,y,1,1,'#ffb7a3')}
 }
 if(t===10){
  a.clearRect(0,0,16,16)
  a.strokeStyle='#72cdd8';a.strokeRect(.5,.5,15,15)
  for(let i=2;i<7;i++){rect(i,8-i,1,1,'#d4ffff');rect(i+6,21-i-6,1,1,'#d4ffff')}
 }
 if(t>=24){
  for(let i=0;i<7;i++){
   const h=2+Math.floor(r(i,7)*6)
   rect(i*2+1,16-h,1,h,i%2?'#509739':'#82bc31');rect(i*2+1,16-h,1,1,'#c5de4c')
  }
  if(t>24)for(let [x,y] of [[5,4],[11,8]]){
   rect(x,y,1,15-y,'#489233')
   let c=['#ff5770','#fffef6','#ffbb2a','#b694ff'][t-25]
   rect(x-2,y-1,5,3,c);rect(x-1,y-2,3,5,c);rect(x,y,1,1,t===27?'#bd4d0b':'#ffca33')
  }
 }
 if(base&&t!==10)for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const v=r(x,y,10),k=t===7||t===11?.65:1
  if(v<.22||v>.72)rect(x,y,t===5?1:Math.min(16-x,1+~~(r(x,y)*2)),t===5?Math.min(3,16-y):1,
   v>.72?'rgba(255,245,185,'+k*(v-.72)*.55+')':'rgba(28,13,30,'+k*(.22-v)*.8+')')
 }
 a.restore()
}
for(let i=1;i<=28;i++)paint(i)
export const tile=(t,ny)=>t===1?ny>0?1:ny<0?2:22:t===5&&ny?23:t
const icons={}
export function blockIcon(t){
 if(icons[t])return icons[t]
 const c=canvas(64,64),p=c.getContext('2d');p.imageSmoothingEnabled=false
 function face(i,a,b,c,d,e,f,dim){
  p.setTransform(a,b,c,d,e,f)
  p.drawImage(atlas,i%8*16,(i>>3)*16,16,16,0,0,16,16)
  if(dim){p.globalCompositeOperation='source-atop';p.fillStyle='rgba(9,13,38,'+dim+')';p.fillRect(0,0,16,16);p.globalCompositeOperation='source-over'}
 }
 face(tile(t,0),1.75,.93,0,1.9,4,17,.13)
 face(tile(t,0),1.75,-.93,0,1.9,32,32,.32)
 face(tile(t,1),1.75,.93,-1.75,.93,32,2,0)
 return icons[t]=c.toDataURL()
}
// Original block letters with a stepped bevel and two sprigs.
export function wordmark(){
 const c=canvas(280,89),p=c.getContext('2d')
 const chars=[
  ['111111111','111111111','000111000','000111000','000111000','000111000','000111000','000111000','000111000'],
  ['111','111','111','111','111','111','111','111','111'],
  ['1110000','1110000','1110000','1110000','1110000','1110000','1110000','1111111','1111111'],
  ['001111100','011111110','111000111','111000111','111111111','111111111','111000111','111000111','111000111']
 ]
 const mask=new Set();let xx=22
 for(let [idx,ch] of [0,1,2,3,2].entries()){
  const k=chars[ch],dy=[0,-2,-3,-2,0][idx]
  k.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='1')for(let i=0;i<6;i++)for(let j=0;j<6;j++)mask.add((xx+x*6+i)+(y*6+j+14+dy)*280)
  }));xx+=k[0].length*6+6
 }
 const box=(x,y,w,h,col)=>{p.fillStyle=col;p.fillRect(x,y,w,h)}
 for(const [off,pad,col] of [[10,5,'#152333'],[5,5,'#152333'],[0,5,'#152333'],[9,2,'#704231'],[6,2,'#ab6236'],[2,2,'#542e26'],[0,1,'#602e1c']]){
  for(let n of mask)box(n%280,(n/280|0)+off,1,1,col)
  for(let n of mask)if(!mask.has(n+1)||!mask.has(n-1)||!mask.has(n+280)||!mask.has(n-280))box(n%280-pad,(n/280|0)+off-pad,1+pad*2,1+pad*2,col)
 }
 for(let n of mask){
  const x=n%280,y=n/280|0
  const color=!mask.has(n-560)||!mask.has(n-280)?'#fffef1':!mask.has(n+840)||!mask.has(n+280)?'#d78944':!mask.has(n-2)?'#fffdef':!mask.has(n+2)?'#edae59':
   y<32?'#fff6ce':y<46?'#ffe69e':y<58?'#ffd77f':'#ffc464'
  box(x,y,1,1,color)
 }
 for(let n of mask)if(n%3===0&&rand(n,3,1)<.008&&mask.has(n+3)&&mask.has(n+560))box(n%280,n/280|0,3,2,'#ac56232e')
 function sprig(x,y,flip){
  p.save();p.translate(x,y);p.scale(flip,1)
  const pic=['         ####','       ##aaa#','      #aabb#','#### #aabb#','#aaa##abb#',' #aab#bb#','  #bbcb#','   ##c#','    ###']
  pic.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!==' ')box(i*2,j*2,2,2,({'#':'#142b2d',a:'#dafa4c',b:'#76c448',c:'#34834c'})[v])}))
  p.restore()
 }
 sprig(11,0,1);sprig(267,44,-1)
 return c.toDataURL()
}
