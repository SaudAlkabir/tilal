import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,fresh,validate,presets,AREA,HEIGHT,SIZE,C,solid,palette,recipes} from '../src/world.js'

test('Each terrain has a safe spawn above a solid block',()=>{
 for(let style=0;style<presets.length;style++){
  const w=new World(fresh('test','sunlit-27',style)),p=w.spawn()
  const x=Math.floor(p.x),y=Math.floor(p.y),z=Math.floor(p.z)
  assert(solid(w.get(x,y-1,z)))
  assert.equal(w.get(x,y,z),0)
  assert.equal(w.get(x,y+1,z),0)
  assert(w.data.length===AREA*HEIGHT)
 }
})
test('The same seed and preset reproduce terrain independent of mode',()=>{
 const w=new World(fresh('a','روابي'))
 assert.deepEqual(w.data,new World(fresh('b','روابي',0,false)).data)
 assert.notDeepEqual(w.data,new World(fresh('a','روابي ٢')).data)
})
test('Flatland has uniform height and construction respects limits',()=>{
 const w=new World(fresh('test','plain',3))
 assert(w.ground.every(y=>y===18))
 assert.equal(w.edit(0,0,0,0),false)
 assert.equal(w.edit(SIZE,1,3,8),false)
 assert.equal(w.edit(1,HEIGHT,2,1),false)
 assert.equal(w.edit(1,1,-1,1),false)
 assert.equal(w.get(0,0,0),20)
})
test('Mining, placement and position round-trip through a save',()=>{
 const d=fresh('test','southern',1),w=new World(d)
 d.player=w.spawn()
 w.edit(C,23,C+6,0)
 w.edit(C,29,C+1,13)
 const saved=validate(JSON.parse(JSON.stringify(d))),w2=new World(saved)
 assert.deepEqual(w.data,w2.data)
 assert.deepEqual(d.player,saved.player)
 assert.equal(w2.get(C,29,C+1),13)
})
test('Bad save data cannot change the foundation or invent item types',()=>{
 const d=fresh('valid','seed')
 for(const bad of [{style:10},{bag:{5:-1}},{changes:{0:1}},{changes:{[AREA]:53}},{player:{x:'x'}},{belt:[1]},{slot:11},{seed:''}])
  assert.throws(()=>validate({...d,...bad}))
})
test('All recipes and starter supplies use items in the palette',()=>{
 for(const [t,q,items] of recipes){
  assert(palette.includes(t)&&q>0)
  for(const [id,n] of items)assert(palette.includes(id)&&n>0)
 }
 for(const style of [0,1,2,3])validate(fresh('name','seed',style,false))
})
