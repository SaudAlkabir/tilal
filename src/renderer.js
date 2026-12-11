import * as T from 'three'
import {SIZE,HEIGHT,CHUNK,AREA,rand,solid,clamp,blocks} from './world.js'
import {atlas,tile} from './art.js'

const vertexShader=`
attribute vec2 lighting;
varying vec2 tex, light;
varying vec3 pos;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  pos=w.xyz; light=lighting; tex=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragmentShader=`
uniform sampler2D sheet;
uniform float sun, range, water, submerged, time;
uniform vec3 mist;
varying vec2 tex, light;
varying vec3 pos;
void main(){
  vec4 t=texture2D(sheet,tex);
  if(t.a<.42) discard;
  vec3 skyLight=mix(vec3(.22,.29,.48),vec3(1.035,1.015,.99),sun);
  vec3 glow=vec3(1.12,.92,.72)*light.y;
  vec3 col=t.rgb*max(light.x*skyLight,glow);
  float d=distance(pos,cameraPosition);
  if(water>.5){
    float f=pow(1.-abs(normalize(pos-cameraPosition).y),3.);
    vec2 p=floor(pos.xz*10.)*.1;
    float glint=sin(p.x*7.+p.y*12.+time*2.)+sin(p.y*9.+time*1.4);
    col=mix(col,mist,.12+.35*f)+step(1.86,glint)*sun*.28;
  }
  float fog=smoothstep(range*.35,range,d)*.97;
  if(submerged>.5)fog=smoothstep(.25,15.,d);
  gl_FragColor=vec4(mix(col,mist,fog),water>.5?.76:1.);
}`
const skyFrag=`
uniform float sun,time;
uniform vec3 mist,dir;
varying vec3 ray;
void main(){
 vec3 r=normalize(ray);
 vec3 c=mix(mist,mix(vec3(.022,.035,.14),vec3(.095,.51,.94),sun),smoothstep(-.04,.78,r.y));
 float a=distance(dir,r),b=distance(-dir,r);
 c+=vec3(1.,.75,.38)*.17*pow(max(dot(dir,r),0.),8.);
 vec3 side=normalize(cross(dir,vec3(0.,1.,0.)));
 vec2 pt=vec2(dot(r,side),dot(r,cross(side,dir)));
 float square=max(abs(pt.x),abs(pt.y));
 if(a<.3&&square<.058)c=vec3(1.,.993,.81);
 if(b<.3&&square<.047)c=vec3(.84,.92,1.);
 if(sun<.6&&r.y>.04){
  vec2 grid=floor(r.xz/(r.y+.05)*100.);
  float star=fract(sin(dot(grid,vec2(12.9898,78.233)))*43758.5453);
  if(star>.998)c+=vec3((.6-sun)*1.35);
 }
 gl_FragColor=vec4(c,1.);
}`
// Tangents of each face. The winding order also determines texture orientation.
const faces=[
 [[1,0,0],[0,0,-1],[0,1,0],.83],[[-1,0,0],[0,0,1],[0,1,0],.71],
 [[0,1,0],[1,0,0],[0,0,-1],1.05],[[0,-1,0],[1,0,0],[0,0,1],.54],
 [[0,0,1],[1,0,0],[0,1,0],.92],[[0,0,-1],[-1,0,0],[0,1,0],.77]
]
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
function batch(){return {xyz:[],uv:[],light:[],idx:[]}}
function quad(b,x,y,z,u,v,t,l,glow,occlusion,h=1){
 const n=b.xyz.length/3
 for(let k=0;k<4;k++){
  const [i,j]=corners[k]
  b.xyz.push(x+(u[0]*i+v[0]*j)*.5,y+(u[1]*i+v[1]*j)*.5*h,z+(u[2]*i+v[2]*j)*.5)
  b.uv.push(((t%8)*16+8+i*7.95)/128,((t>>3)*16+8-j*7.95)/64)
  b.light.push(l*(occlusion?occlusion[k]:1),glow)
 }
 if(occlusion&&occlusion[0]+occlusion[2]>occlusion[1]+occlusion[3])b.idx.push(n,n+1,n+3,n+1,n+2,n+3)
 else b.idx.push(n,n+1,n+2,n,n+2,n+3)
}
function make(b,material){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
 g.setAttribute('lighting',new T.Float32BufferAttribute(b.light,2))
 g.setIndex(b.idx)
 return new T.Mesh(g,material)
}
const opaque=t=>t&&t!==10&&t!==7
function surface(world,x0,z0,lights){
 const b=batch(),w=batch(),d=world.data,ao=[1,1,1,1]
 const x1=x0+CHUNK,z1=z0+CHUNK
 const lamps=lights.filter(a=>a[0]>x0-6&&a[0]<x1+6&&a[2]>z0-6&&a[2]<z1+6)
 for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){
  const high=world.top(x,z)
  for(let y=0;y<=high;y++){
   const t=d[x+z*SIZE+y*AREA]
   if(!t)continue
   const liquid=t===7,trans=t===10||liquid
   const h=liquid&&world.get(x,y+1,z)!==7?.87:1
   for(let f=0;f<6;f++){
    const face=faces[f],normal=face[0]
    const nx=normal[0],ny=normal[1],nz=normal[2],X=x+nx,Y=y+ny,Z=z+nz
    if(Y<0||X<0||X>=SIZE||Z<0||Z>=SIZE)continue
    const neighbor=d[X+Z*SIZE+Y*AREA]
    if(opaque(neighbor)||neighbor===t||liquid&&neighbor===10)continue
    const u=face[1],v=face[2]
    const du=u[0]+u[1]*AREA+u[2]*SIZE,dv=v[0]+v[1]*AREA+v[2]*SIZE,base=X+Z*SIZE+Y*AREA
    if(!trans)for(let k=0;k<4;k++){
     const i=corners[k][0]*du,j=corners[k][1]*dv
     const a=!!opaque(d[base+i]),c=!!opaque(d[base+j])
     ao[k]=a&&c?.55:1-.14*(a+c+!!opaque(d[base+i+j]))
    }
    let shade=face[3]
    if(!trans){
     for(let i=1;i<12;i++)if(opaque(d[base+i*AREA])){shade*=i<5?.68:.82;break}
     if(y<world.ground[x+z*SIZE]-3)shade*=.65
     else if(ny>0){
      let lit=1
      for(let i=1;i<9;i++){
       if(opaque(d[base+(i-1)*AREA+Math.ceil(i*.7)+Math.floor(i*.45)*SIZE])){
        lit=i<6?.75:.83;break
       }
      }
      shade*=lit
     }
    }
    let glow=t===13?1.13:t===18||t===12?.8:0
    for(const a of lamps){
     const q=(a[0]-X)**2+(a[1]-Y)**2+(a[2]-Z)**2
     if(q<25)glow=Math.max(glow,(1-q/25)*.96)
    }
    quad(liquid?w:b,x+.5+nx*.5,y+h*.5+ny*.5*h,z+.5+nz*.5,u,v,tile(t,ny),shade,glow,trans?null:ao,h)
   }
   if(t===1&&y===world.ground[x+z*SIZE]&&!world.get(x,y+1,z)){
    const r=rand(x,z,world.seed+345)
    if(r<.25){
     const k=r<.065?25+Math.floor(rand(x,z,world.seed+653)*4):24
     for(const i of [-1,1])quad(b,x+.5,y+1.44,z+.5,[.91,0,i*.91],[0,1,0],k,1,0,null,.9)
    }
   }
  }
 }
 return [b,w]
}
function animal(){
 const group=new T.Group(),mats={},legs=[],unit=new T.BoxGeometry()
 function part(x,y,z,w,h,d,col,root=group){
  const mesh=new T.Mesh(unit,mats[col]??=new T.MeshLambertMaterial({color:col}))
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);root.add(mesh);return mesh
 }
 const tan=0xf47623,dark=0x382535,cream=0xffebc2
 part(0,.43,0,.45,.43,.79,tan)
 part(0,.77,.34,.59,.49,.5,tan)
 part(0,.63,.55,.6,.2,.12,cream)
 part(0,.67,.66,.29,.17,.19,cream)
 part(0,.74,.76,.15,.08,.05,dark)
 for(let i of [-1,1]){
  part(i*.17,.82,.597,.076,.105,.032,dark)
  part(i*.17,.85,.618,.035,.035,.015,0xffffff)
  part(i*.202,1.1,.3,.163,.23,.16,tan)
  part(i*.202,1.23,.3,.163,.06,.16,dark)
  part(i*.202,1.09,.392,.084,.137,.02,cream)
  for(let j of [-1,1])legs.push(part(.149*i,.166,.257*j,.142,.31,.166,dark))
 }
 part(0,.536,.35,.543,.126,.461,0x12b9b9)
 const tail=new T.Group();tail.position.set(0,.43,-.32);group.add(tail)
 part(0,.03,-.26,.3,.3,.55,tan,tail);part(0,.03,-.6,.29,.29,.21,cream,tail)
 const shadow=part(0,.01,0,.6,.012,.96,0x272a39)
 shadow.material.transparent=true;shadow.material.opacity=.24
 return {group,legs,tail}
}
export class View{
 constructor(canvas){
  this.r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(73,1,.04,330)
  this.cam.rotation.order='YXZ'
  this.sun=new T.DirectionalLight(0xffefce,2);this.sun.position.set(6,10,4)
  this.ambient=new T.HemisphereLight(0xf5fdff,0xb39eae,1.8)
  this.scene.add(this.sun,this.ambient)
  const sheet=new T.CanvasTexture(atlas)
  sheet.magFilter=T.NearestFilter;sheet.minFilter=T.NearestFilter;sheet.generateMipmaps=false;sheet.flipY=false
  const un=this.u={sheet:{value:sheet},time:{value:0},mist:{value:new T.Color()},range:{value:85},dir:{value:new T.Vector3()},
   sun:{value:1},submerged:{value:0},water:{value:0}}
  this.mat=new T.ShaderMaterial({uniforms:un,vertexShader,fragmentShader,side:T.DoubleSide})
  this.waterMat=new T.ShaderMaterial({uniforms:{...un,water:{value:1}},vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  this.sky=new T.Mesh(new T.SphereGeometry(240,32,16),new T.ShaderMaterial({uniforms:un,side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyFrag}))
  this.sky.renderOrder=-5;this.scene.add(this.sky)
  this.clouds=new T.Group();this.scene.add(this.clouds)
  const geo=new T.BoxGeometry(),cloudMat=new T.MeshLambertMaterial({color:0xffffff})
  const cloud=new T.InstancedMesh(geo,cloudMat,108),obj=new T.Object3D()
  for(let i=0;i<36;i++)for(let j=0;j<3;j++){
   obj.position.set(rand(i,9,31)*290-145+j*6,60+rand(i,j,9)*2,rand(i,1,8)*290-145+j*3)
   obj.scale.set(9+rand(i,j,7)*12,j===1?4:2,4+rand(i,j,92)*10);obj.updateMatrix();cloud.setMatrixAt(i*3+j,obj.matrix)
  }
  this.clouds.add(cloud)
  this.mark=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.007,1.007,1.007)),new T.LineBasicMaterial({color:0xfffcde}))
  this.scene.add(this.mark)
  this.heldScene=new T.Scene();this.heldCam=new T.PerspectiveCamera(54,1,.03,10)
  this.foxes=Array.from({length:6},()=>animal())
  this.foxes.forEach(a=>this.scene.add(a.group))
  this.meshes=new Map();this.lamps=[]
  this.fragments=[]
  for(let i=0;i<28;i++){
   const m=new T.Mesh(geo,new T.MeshLambertMaterial())
   m.visible=false;this.scene.add(m);this.fragments.push(m)
  }
  this.cursor=0
 }
 resize(quality){
  const w=innerWidth,h=innerHeight
  this.r.setPixelRatio(Math.min(devicePixelRatio,quality?1.6:1)*Math.min(1,(quality?1800:1100)/w))
  this.r.setSize(w,h,false);this.cam.aspect=this.heldCam.aspect=w/h
  this.cam.updateProjectionMatrix();this.heldCam.updateProjectionMatrix()
  this.u.range.value=quality?91:57
 }
 init(world){
  this.world=world;this.lamps=[];this.fragments.forEach(m=>m.visible=false)
  for(let i=world.data.indexOf(13);i!==-1;i=world.data.indexOf(13,i+1))
   this.lamps.push([i%SIZE,Math.floor(i/AREA),Math.floor(i%AREA/SIZE)])
  for(const [i,a] of this.foxes.entries()){
   const x=SIZE/2+[2,-7,8,13,-14,17][i]+.5,z=SIZE/2+[3,0,6,9,4,15][i]+.5
   const y=world.top(Math.floor(x),Math.floor(z))
   a.group.visible=![6,7,15,17,19].includes(world.get(Math.floor(x),y,Math.floor(z)))
   a.group.position.set(x,y+1,z);a.group.rotation.y=-.65;a.next=4+i;a.walk=false
  }
  for(let z=0;z<SIZE;z+=CHUNK)for(let x=0;x<SIZE;x+=CHUNK)this.remesh(x,z)
 }
 remesh(x,z){
  const key=x+z*SIZE
  for(const m of this.meshes.get(key)||[]){this.scene.remove(m);m.geometry.dispose()}
  const meshes=[]
  const [b,w]=surface(this.world,x,z,this.lamps)
  if(b.idx.length)meshes.push(make(b,this.mat))
  if(w.idx.length)meshes.push(make(w,this.waterMat))
  this.scene.add(...meshes);this.meshes.set(key,meshes)
 }
 update(x,y,z,old,t){
  if(old&&!t)for(let k=0;k<11;k++){
   const m=this.fragments[this.cursor++%this.fragments.length]
   m.visible=true;m.position.set(x+Math.random(),y+.32+Math.random()*.65,z+Math.random())
   m.material.color.set(blocks[old][2])
   m.velocity=new T.Vector3(Math.random()*3-1.5,Math.random()*3,Math.random()*3-1.5)
   m.life=.32+Math.random()*.22
  }
  if(old===13)this.lamps=this.lamps.filter(a=>a[0]!==x||a[1]!==y||a[2]!==z)
  if(t===13)this.lamps.push([x,y,z])
  const r=6
  const start=v=>Math.floor(Math.max(0,v-r)/CHUNK)*CHUNK
  for(let i=start(x);i<=x+r&&i<SIZE;i+=CHUNK)for(let j=start(z);j<=z+r&&j<SIZE;j+=CHUNK)this.remesh(i,j)
 }
 creatures(dt,p){
  this.foxes.forEach((a,i)=>{
   if(!a.group.visible)return
   const g=a.group,l=g.position,time=this.u.time.value
   if(Math.hypot(l.x-p.x,l.z-p.z)<2.7){a.walk=false;g.rotation.y=Math.atan2(p.x-l.x,p.z-l.z)}
   if((a.next-=dt)<0){
    a.walk=!a.walk;a.next=1.5+Math.random()*3.5
    g.rotation.y=Math.random()*6.28
   }
   if(a.walk){
    const x=l.x+Math.sin(g.rotation.y)*dt,z=l.z+Math.cos(g.rotation.y)*dt
    const y=this.world.top(Math.floor(x),Math.floor(z))
    if(y<l.y-2||y>l.y+.1||this.world.get(Math.floor(x),y,Math.floor(z))===7)a.next=0
    else l.set(x,y+1,z)
   }else{
    const y=this.world.top(Math.floor(l.x),Math.floor(l.z),Math.floor(l.y))
    if(y+1<l.y||y>=l.y)l.y=y+1
   }
   a.legs.forEach((leg,k)=>leg.rotation.x=a.walk?Math.sin(time*12)*(k===1||k===2?.49:-.49):0)
   a.tail.rotation.x=.23+Math.sin(time*4+i)*.17
   a.tail.rotation.y=.3*Math.sin(time*3+i)
  })
 }
 draw(p,clock,target,held,bob,swing,dt,submerged){
  const u=this.u,t=u.time.value+=dt
  const a=(clock-.25)*Math.PI*2,sun=clamp(.5+Math.sin(a)*1.8,0,1)
  u.dir.value.set(-Math.cos(a),Math.sin(a),-.46).normalize()
  u.sun.value=sun;u.submerged.value=Number(submerged)
  this.ambient.intensity=.35+sun*1.6;this.sun.intensity=.2+sun*1.8
  const m=u.mist.value
  if(submerged)m.setRGB(.035,.38,.5)
  else{
   const dusk=4*sun*(1-sun)
   m.setRGB(.075+.65*sun+dusk*.46,.12+.77*sun+dusk*.13,.25+.74*sun-dusk*.09)
  }
  this.clouds.position.set(p.x+8*Math.sin(t*.014),0,p.z)
  this.cam.position.set(p.x,p.y+1.61+bob*.04,p.z)
  this.cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
  this.sky.position.copy(this.cam.position)
  this.mark.visible=!!target
  if(target)this.mark.position.set(target.x+.5,target.y+.5,target.z+.5)
  this.creatures(dt,p)
  for(const m of this.fragments)if(m.visible){
   m.life-=dt;m.velocity.y-=12*dt;m.position.addScaledVector(m.velocity,dt)
   m.rotation.x+=dt*5;m.rotation.z+=dt*6;m.scale.setScalar(Math.max(0,m.life)*.32)
   if(m.life<=0)m.visible=false
  }
  const far=u.range.value+CHUNK*.8
  for(const [key,meshes] of this.meshes){
   const dx=key%SIZE+CHUNK/2-p.x,dz=Math.floor(key/SIZE)+CHUNK/2-p.z
   for(const mesh of meshes)mesh.visible=dx*dx+dz*dz<far*far
  }
  this.r.autoClear=true;this.r.render(this.scene,this.cam)
  if(held){
   if(this.heldType!==held){
    if(this.held){this.heldScene.remove(this.held);this.held.geometry.dispose()}
    const b=batch()
    for(const [n,u,v,shade] of faces)quad(b,n[0]*.5,n[1]*.5,n[2]*.5,u,v,tile(held,n[1]),shade,held===13?1:.25)
    this.held=make(b,this.mat);this.heldScene.add(this.held);this.heldType=held
   }
   const hand=this.held
   const aspect=this.cam.aspect
   hand.scale.setScalar(.24*Math.min(1,aspect*1.2))
   hand.position.set(.36*aspect-.14*swing,-.39+bob*.018+.09*swing,-1.04)
   hand.rotation.set(.27-swing*.55,-.55,-.13+swing*.24)
   this.r.autoClear=false;this.r.clearDepth();this.r.render(this.heldScene,this.heldCam)
  }
 }
}
