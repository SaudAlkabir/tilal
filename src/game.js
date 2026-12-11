import {World,SIZE,HEIGHT,solid,clamp,recipes} from './world.js'
import {View} from './renderer.js'

// Traverse voxel boundaries exactly, preserving the face the ray entered.
export function trace(w,p,reach=7){
 const co=Math.cos(p.pitch),dir=[-Math.sin(p.yaw)*co,Math.sin(p.pitch),-Math.cos(p.yaw)*co]
 const origin=[p.x,p.y+1.61,p.z],voxel=origin.map(Math.floor),step=dir.map(Math.sign)
 const delta=dir.map(a=>a?Math.abs(1/a):Infinity)
 const side=dir.map((a,i)=>a?(voxel[i]+(a>0?1:0)-origin[i])/a:Infinity)
 for(let it=0;it<28;it++){
  const i=side[0]<side[1]?(side[0]<side[2]?0:2):(side[1]<side[2]?1:2)
  if(side[i]>reach)return null
  const last=voxel.slice()
  voxel[i]+=step[i];side[i]+=delta[i]
  const [x,y,z]=voxel,t=w.get(x,y,z)
  if(solid(t))return {x,y,z,t,last}
 }
 return null
}
export class Game{
 constructor(canvas,hooks){
  this.canvas=canvas;this.hooks=hooks
  this.view=new View(canvas);this.active=false
  this.clear()
 }
 clear(){
  this.keys=new Set();this.stick=[0,0];this.digging=false;this.placing=false;this.jump=false
  this.lastDig='';this.work=0;this.delay=0;this.hooks.progress(0)
 }
 load(save){
  this.data=save;this.world=new World(save);this.p=save.player??this.world.spawn()
  this.data.player=this.p
  if(!this.data.creative)this.p.flying=false
  this.reset();this.view.init(this.world)
  this.clear();this.hooks.hud();this.frame(0)
 }
 reset(){
  this.vx=this.vz=this.vy=this.stride=this.bob=this.swing=this.drown=0
  this.air=10;this.grounded=false
 }
 home(){
  this.p=this.data.player=this.world.spawn()
  this.reset();this.hooks.hud();this.hooks.notice('رجعت لنقطة البداية','Back at spawn')
 }
 select(i){
  this.data.slot=(i+9)%9;this.hooks.hud();this.hooks.sound('pick')
 }
 assign(t){
  const {belt,slot}=this.data,i=belt.indexOf(t)
  if(i!==-1)belt[i]=belt[slot]
  belt[slot]=t;this.select(slot)
 }
 get held(){
  const id=this.data.belt[this.data.slot]
  return this.data.creative||this.data.bag[id]>0?id:0
 }
 flight(){
  if(!this.data.creative)return
  this.p.flying=!this.p.flying;this.vy=0
  this.hooks.notice(this.p.flying?'طيران • مسافة للصعود و Shift للنزول':'المشي',this.p.flying?'Flight • Space up, Shift down':'Walking')
  this.hooks.hud()
 }
 turn(dx,dy,rate){
  this.p.yaw=(this.p.yaw-dx*rate)%(Math.PI*2)
  this.p.pitch=clamp(this.p.pitch-dy*rate,-1.563,1.563)
 }
 collide(x,y,z){
  if(x<.301||x>SIZE-.301||z<.301||z>SIZE-.301||y>HEIGHT+10)return true
  for(let i=Math.floor(x-.299);i<=Math.floor(x+.299);i++)
   for(let j=Math.floor(z-.299);j<=Math.floor(z+.299);j++)
    for(let k=Math.floor(y+.001);k<=Math.floor(y+1.789);k++)if(solid(this.world.get(i,k,j)))return true
  return false
 }
 damage(hp){
  if(this.data.creative)return
  this.p.hp-=hp;this.hooks.sound('hurt');this.hooks.flash()
  if(this.p.hp<=0){
   this.home();this.hooks.notice('عدت للبداية ومعك أغراضك','Respawned with your supplies')
  }
  this.hooks.hud()
 }
 motion(dt){
  const p=this.p,k=this.keys,s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  const wet=this.world.get(Math.floor(p.x),Math.floor(p.y+.45),Math.floor(p.z))===7
  let f=(+k.has('KeyW'))-k.has('KeyS')-this.stick[1],r=(+k.has('KeyD'))-k.has('KeyA')+this.stick[0]
  const shift=k.has('ShiftLeft')||k.has('ShiftRight'),fly=p.flying
  const speed=(fly?9:wet?3:shift?7.8:4.8)/Math.max(1,Math.hypot(f,r))
  const w=1-Math.exp(-dt*(this.grounded||fly?20:9))
  this.vx+=((r*c-f*s)*speed-this.vx)*w;this.vz+=((-f*c-r*s)*speed-this.vz)*w
  if(fly)this.vy=(+k.has('Space')-shift)*6.5
  else if(wet)this.vy=k.has('Space')?4:Math.max(-2,this.vy-8*dt)
  else{
   if(this.grounded&&(this.jump||k.has('Space'))){this.vy=8.35;this.grounded=false;this.hooks.sound('jump')}
   this.vy=Math.max(-35,this.vy-23*dt)
  }
  this.jump=false
  for(const axis of ['x','z','y']){
   let d=this['v'+axis]*dt
   if(!d)continue
   const prev=p[axis]
   p[axis]+=d
   if(this.collide(p.x,p.y,p.z)){
    // Resolve the last fraction of a step, including hard landings.
    let lo=0,hi=1
    for(let i=0;i<8;i++){
     const m=(hi+lo)*.5;p[axis]=prev+d*m
     if(this.collide(p.x,p.y,p.z))hi=m;else lo=m
    }
    p[axis]=prev+d*lo
    if(axis==='y'&&d<0){
     if(this.vy<-14&&!wet)this.damage(Math.floor((-this.vy-12)*.58))
     this.grounded=true
    }
    this['v'+axis]=0
   }else if(axis==='y')this.grounded=false
  }
  if(this.grounded&&!fly&&Math.hypot(this.vx,this.vz)>.2){
   const before=this.stride
   this.stride+=dt*Math.hypot(this.vx,this.vz)*2.3
   if(Math.floor(before/Math.PI)!==Math.floor(this.stride/Math.PI))this.hooks.sound('step')
   this.bob=Math.sin(this.stride)
  }else this.bob*=.87
 }
 craft(idx){
  const [t,count,cost]=recipes[idx],b=this.data.bag
  if(!cost.every(([i,q])=>b[i]>=q))return false
  for(const [i,q] of cost)b[i]-=q
  b[t]=(b[t]||0)+count;this.assign(t);this.hooks.sound('build');return true
 }
 eat(){
  if(this.data.creative||!this.data.bag[19]||this.p.hp>=10)return
  this.data.bag[19]--;this.p.hp=Math.min(10,this.p.hp+3);this.hooks.hud();this.hooks.sound('pick')
 }
 action(build,dt=0){
  const hit=trace(this.world,this.p,this.data.creative?8:6)
  if(!hit){this.work=0;this.hooks.progress(0);return}
  const {creative,bag}=this.data,p=this.p
  let {x,y,z,t}=hit
  if(build){
   t=this.held
   if(!t)return
   ;[x,y,z]=hit.last
   if(x+1>p.x-.3&&x<p.x+.3&&z+1>p.z-.3&&z<p.z+.3&&y+1>p.y+.002&&y<p.y+1.79)return
   if(!this.world.edit(x,y,z,t))return
   if(!creative)bag[t]--
   this.view.update(x,y,z,0,t);this.delay=.21
  }else{
   if(y===0)return
   const id=x+','+y+','+z
   if(this.lastDig!==id)this.work=0
   this.lastDig=id
   if(!creative){
    this.work+=dt/([3,14,16,12].includes(t)?.72:[5,8,9].includes(t)?.49:.29)
    this.hooks.progress(this.work)
    if(this.work<1)return
    bag[t]=(bag[t]||0)+1
    if(!this.data.belt.includes(t)){
     const empty=this.data.belt.findIndex(i=>!bag[i])
     if(empty!==-1)this.data.belt[empty]=t
    }
   }
   this.world.edit(x,y,z,0);this.view.update(x,y,z,t,0)
   this.work=0;this.hooks.progress(0);this.delay=creative?.19:.08
  }
  this.swing=1;this.hooks.sound(build?'build':'dig');this.hooks.hud()
 }
 startAction(build){
  if(build)this.placing=true;else this.digging=true
  this.action(build,.012)
 }
 stopAction(build){
  if(build)this.placing=false;else{this.digging=false;this.work=0;this.hooks.progress(0)}
 }
 frame(dt){
  const p=this.p
  this.data.clock=(this.data.clock+dt/600)%1
  for(let time=dt;time>0;time-=1/90)this.motion(Math.min(time,1/90))
  this.delay-=dt;this.swing=Math.max(0,this.swing-dt*5)
  if(this.delay<=0&&(this.placing||this.digging))this.action(this.placing,dt)
  const sub=this.world.get(Math.floor(p.x),Math.floor(p.y+1.61),Math.floor(p.z))===7
  if(!this.data.creative){
   const prev=Math.ceil(this.air)
   this.air=clamp(this.air+(sub?-dt:dt*3),0,10)
   if(prev!==Math.ceil(this.air))this.hooks.hud()
   if(!this.air&&(this.drown-=dt)<0){this.drown=1;this.damage(1)}
  }
  const target=trace(this.world,p,this.data.creative?8:6)
  this.view.draw(p,this.data.clock,target,this.held,this.bob,Math.sin(this.swing*Math.PI),dt,sub)
 }
}
