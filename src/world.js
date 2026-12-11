// Deterministic terrain. Save files contain the seed and edits, never the base volume.
export const SIZE=192, HEIGHT=72, SEA=17, C=SIZE/2, AREA=SIZE*SIZE, CHUNK=16
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const blocks=[
 ['هواء','Air','#fff'],['عشب','Turf','#81bd46'],['تراب','Soil','#986144'],
 ['صخر','Rock','#88919d'],['رمل','Sand','#f5d591'],['جذع','Log','#995631'],
 ['ورق','Leaves','#55a144'],['ماء','Water','#2abada'],['ألواح','Planks','#d4944e'],
 ['قرميد','Tiles','#c55030'],['زجاج','Glass','#a7eff3'],['ثلج','Snow','#f0faff'],
 ['بلّور','Crystal','#34e0da'],['فانوس','Lantern','#ffd358'],['حجر مرصوف','Masonry','#8f9499'],
 ['صنوبر','Pine','#278367'],['بازلت','Basalt','#49455c'],['زهر الكرز','Blossom','#ff91ac'],
 ['عنبر','Amber','#ffac35'],['توت','Berries','#d9435b'],['تربة عميقة','Foundation','#332d47'],
 ['طين أبيض','Chalk','#ffefd0']
]
export const palette=[1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,21]
export const presets=[['وادي الندى','Dew Valley'],['جزر المرجان','Coral Isles'],['قمم الصقيع','Frost Peaks'],['السهل المسطّح','Flatland']]
export const recipes=[
 [8,4,[[5,1]]], [14,4,[[3,3]]], [9,4,[[2,2],[3,1]]], [10,3,[[4,2],[3,1]]],
 [13,4,[[12,1],[8,1]]], [18,2,[[13,1],[4,1]]], [21,4,[[4,1],[2,2]]]
]
export const index=(x,y,z)=>x+z*SIZE+y*AREA
export const solid=t=>t!==0&&t!==7
export function hash(str){
 let h=2166136261
 for(let i=0;i<str.length;i++) h=Math.imul(h^str.charCodeAt(i),16777619)
 return h>>>0
}
export function rand(x,z,s){
 let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s,1442695041)
 h=Math.imul(h^(h>>>13),1274126177)
 return ((h^(h>>>16))>>>0)/4294967296
}
const mix=(a,b,t)=>a+(b-a)*t
function noise(x,z,s){
 let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
 u*=u*(3-2*u);v*=v*(3-2*v)
 return mix(mix(rand(i,j,s),rand(i+1,j,s),u),mix(rand(i,j+1,s),rand(i+1,j+1,s),u),v)
}
export function fresh(name,seed,style=0,creative=true){
 return {version:1,name,seed,style,creative,changes:{},clock:.34,
  bag:creative?{}:{8:12,13:3,19:3,...(style===3?{5:3}:{})},belt:creative?[1,5,8,14,9,10,6,13,12]:[8,13,19,1,5,3,2,4,12],slot:0,player:null}
}
export function validate(data){
 const fail=()=>{throw Error('Invalid save')}
 if(!data||data.version!==1||typeof data.creative!=='boolean'||typeof data.name!=='string'||data.name.length>36||
  typeof data.seed!=='string'||!data.seed.length||data.seed.length>48||![0,1,2,3].includes(data.style)||
  !Number.isFinite(data.clock)||!Array.isArray(data.belt)||data.belt.length!==9||!data.belt.every(i=>palette.includes(i))||
  !Number.isInteger(data.slot)||data.slot<0||data.slot>8)fail()
 for(const dict of [data.changes,data.bag])if(!dict||Array.isArray(dict)||typeof dict!=='object')fail()
 for(const [k,v] of Object.entries(data.changes)){
  if(!/^\d+$/.test(k)||+k<AREA||+k>=AREA*HEIGHT||!(v===0||palette.includes(v)))fail()
 }
 for(const [k,v] of Object.entries(data.bag))if(!/^\d+$/.test(k)||!palette.includes(+k)||!Number.isInteger(v)||v<0||v>1e7)fail()
 const p=data.player
 if(p&&(!['x','y','z','yaw','pitch','hp'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<1e5)||
   p.x<.3||p.x>SIZE-.3||p.z<.3||p.z>SIZE-.3||p.y<.998||p.y>HEIGHT+12||p.hp>10||p.hp<=0))fail()
 return data
}
export class World{
 constructor(save){
  this.save=save; this.data=new Uint8Array(AREA*HEIGHT);this.ground=new Uint8Array(AREA)
  this.seed=hash(save.seed);this.style=save.style
  this.fill()
  for(const k in save.changes)this.data[k]=save.changes[k]
 }
 get(x,y,z){
  if(x<0||x>=SIZE||z<0||z>=SIZE||y>=HEIGHT)return 0
  return y<0?20:this.data[index(x,y,z)]
 }
 put(x,y,z,t){if(x>=0&&x<SIZE&&z>=0&&z<SIZE&&y>=0&&y<HEIGHT)this.data[index(x,y,z)]=t}
 edit(x,y,z,t){
  if(x<0||x>=SIZE||z<0||z>=SIZE||y<1||y>=HEIGHT)return false
  this.data[index(x,y,z)]=this.save.changes[index(x,y,z)]=t
  return true
 }
 top(x,z,start=HEIGHT-1){while(start>0&&!this.get(x,start,z))start--;return start}
 spawn(){
  const x=C,z=C+6
  for(let r=0;r<12;r++)for(let i=-r;i<=r;i++){
   const y=this.top(x+i,z+r)
   if(y<HEIGHT-2&&this.get(x+i,y,z+r)!==7)return {x:x+i+.5,y:y+1.01,z:z+r+.5,yaw:0,pitch:-.095,hp:10,flying:false}
  }
  return {x:x+.5,y:HEIGHT+1,z:z+.5,yaw:0,pitch:-.3,hp:10,flying:false}
 }
 fill(){
  const s=this.seed, flat=this.style===3, ice=this.style===2, islands=this.style===1
  const R=(x,z,d=0)=>rand(x,z,s+d), N=(x,z,d=0)=>noise(x,z,s+d)
  for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
   let a=x-C,b=z-C,d=Math.hypot(a,b-5),n=N(x/34,z/34),m=N(x/13,z/13,2),f=N(x/5,z/5,3)
   const river=Math.abs(b+14-7*Math.sin((a+2)/13)-(N(x/23,3,91)-.5)*7)
   let h=17+n*10+m*5+f*1.8+Math.max(0,n-.55)*(ice?66:38)
   if(ice)h+=4*m
   if(islands)h=8+n*14+7*m+f*2
   else h=mix(SEA-4+river*.48,h,clamp((river-4)/13,0,1))
   h=mix(h,SEA-6,clamp((Math.max(Math.abs(a),Math.abs(b))-82)/13,0,1))
   h=mix(23,h,clamp((d-6)/10,0,1))
   const cabin=Math.max(Math.abs(a+9),Math.abs(b+6))
   if(!islands)h=mix(23,h,clamp((cabin-5)/4,0,1))
   h=flat?18:clamp(Math.floor(h),6,49)
   this.ground[x+z*SIZE]=h
   let top=flat?1:h<=SEA+1?4:ice||h>36?11:h>31&&m>.52?3:1
   for(let y=0;y<=Math.max(SEA,h);y++){
    let t=y===0?20:y>h?7:y===h?top:y>h-4?(top===4?4:2):y<5?16:3
    if(!flat&&y>1&&y<h-3){
     const r=R(x+y*71,z-y*9,14)
     const v=Math.sin(.145*x+.19*y)+Math.sin(.17*z-.25*y+s%13)+Math.cos(.18*x-.12*z+.26*y)
     if(y<19&&v>2.08)t=0
     else if(r<.019&&y<17)t=12
     else if(r>.995&&y<12)t=18
    }
    this.data[index(x,y,z)]=t
   }
  }
  if(flat)return
  for(let z=4;z<SIZE-4;z++)for(let x=4;x<SIZE-4;x++){
   const h=this.ground[x+z*SIZE],ground=this.get(x,h,z),dx=x-C,dz=z-C
   if(![1,11].includes(ground)||this.get(x,h+1,z)||Math.hypot(dx,dz-5)<7||
    (Math.abs(dx)<6&&dz<0&&dz>-20)||(!islands&&Math.abs(dx+9)<8&&Math.abs(dz+6)<8))continue
   if(R(x,z,244)>.011+.025*N(x/17,z/17,721))continue
   this.tree(x,h,z,ice||ground===11||R(x,z,19)<.38?15:R(x,z,41)<.15?17:6,Math.floor(R(x,z,61)*3))
  }
  if(!islands)this.cottage(C-9,24,C-6)
  this.tree(C+6,23,C+3,ice?15:6,1)
  this.tree(C-6,23,C+6,ice?15:17,1)
  // Mineral grotto with an open staircase down from the starter terrace.
  for(let i=0;i<15;i++){
   for(let dx=0;dx<3;dx++){
    const x=C+2+dx,z=C+11+i,y=22-i
    for(let k=y+1;k<=y+(i<5?12:4);k++)this.put(x,k,z,0)
    this.put(x,y,z,i%5===3&&dx===0?12:3)
    for(let k=1;k<=4;k++)for(const w of [-1,3])this.put(C+2+w,y+k,z,k===2&&i%5===2?13:3)
   }
  }
  for(let i=-3;i<=3;i++)for(let j=0;j<7;j++)for(let k=0;k<6;k++)
   this.put(C+3+i,7+k,C+26+j,k===0||k===5||Math.abs(i)===3||j===6?(R(i+k,j,87)>.77?12:16):0)
  this.put(C+3,11,C+29,13)
  if(!islands)this.islet(C+16,C-30,37)
 }
 tree(x,h,z,t,b){
  const pine=t===15,tip=h+(pine?7:4)+b
  for(let i=h+1;i<=tip;i++)this.put(x,i,z,5)
  for(let y=pine?-4:-2;y<=(pine?2:1);y++){
   const r=pine?(y===2?0:y===1?1:y%2===0?2:1):y===1?1:2
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(Math.abs(i)+Math.abs(j)>r*2-1&&r>1)continue
    if(!this.get(x+i,tip+y,z+j)){
     this.put(x+i,tip+y,z+j,t===6&&rand(x+i*32,z+j*17,this.seed+y)<.075?19:t)
     if(this.style===2&&y!==-4)this.put(x+i,tip+y+1,z+j,11)
    }
   }
  }
 }
 cottage(x,y,z){
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   this.put(x+i,y-1,z+j,8)
   if(Math.abs(i)!==3&&Math.abs(j)!==3)continue
   for(let k=0;k<4;k++){
    let t=Math.abs(i)===3&&Math.abs(j)===3?5:k===0?14:k===3?8:21
    if((j===3&&Math.abs(i)===2||i===3&&Math.abs(j)<2||j===-3&&Math.abs(i)<2)&&k===1)t=10
    if(j===3&&i===0&&k<3)t=0
    this.put(x+i,y+k,z+j,t)
   }
  }
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const k=7-Math.abs(i)
   this.put(x+i,y+k,z+j,9);this.put(x+i,y+k+1,z+j,9)
   if(Math.abs(j)===3)for(let m=4;m<k;m++)this.put(x+i,y+m,z+j,m===5&&i===0?13:8)
  }
  for(let i=0;i<9;i++)this.put(x-2,y+i,z-2,14)
  this.put(x,y+3,z,13);this.put(x,y+3,z+4,13)
  for(let i=0;i<6;i++)for(let j=-1;j<=1;j++)this.put(x+j+i,y-1,z+4+i,14)
 }
 islet(x,z,y){
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const r=Math.hypot(i,j)
   if(r>4.6)continue
   for(let k=0;k<=6-r*1.2;k++)this.put(x+i,y-k,z+j,k===0?1:k===1?2:k===5?12:3)
  }
  this.tree(x,y,z,15,0)
  for(let k=y;k>SEA;k--)this.put(x+1,k,z+4,7)
 }
}
