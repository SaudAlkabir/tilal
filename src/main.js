import {SIZE,C,presets,blocks,recipes,palette,clamp,fresh,validate} from './world.js'
import {Game} from './game.js'
import {wordmark,blockIcon} from './art.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id)
const ui=$('ui'),canvas=$('view'),logo=wordmark(),touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1100
let game,page='main',inGame=false,cacheReady=location.protocol==='file:',lastTime=0,session='',audio,noticeTimer,tipTimer,pickTimer
const prefix='tilal:v1:'
const memory=new Map()
function read(id){
 if(memory.has(id))return memory.get(id)
 try{return JSON.parse(localStorage.getItem(prefix+id))}catch{return null}
}
function write(id,value){
 memory.set(id,value)
 try{localStorage.setItem(prefix+id,JSON.stringify(value));return true}catch{return false}
}
let list=read('list')||[],cfg={english:false,volume:true,quality:!touch,sens:55,...read('settings')}
const tr=(a,b)=>cfg.english?b:a
function esc(s){return String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')}
const block=t=>tr(...blocks[t]),mode=c=>c?tr('بناء حر','Creative'):tr('بقاء','Survival')
const act=(id,label,ic='',style='btn')=>'<button class="'+style+'" data-do="'+id+'">'+icon(ic)+label+'</button>'
const sq=(id,ic,title,extra='')=>'<button class="sq '+extra+'" data-do="'+id+'" aria-label="'+title+'" title="'+title+'">'+icon(ic)+'</button>'
const image=t=>'<img src="'+blockIcon(t)+'" alt="">'
const setLang=()=>{document.documentElement.lang=tr('ar','en');document.documentElement.dir=tr('rtl','ltr')}
function sound(key='pick'){
 if(!cfg.volume)return
 try{
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
  const [hz,end,t,db]=({pick:[520,790,.095,.045],build:[202,69,.105,.1],dig:[109,31,.14,.1],step:[85,46,.064,.034],hurt:[265,52,.3,.09],jump:[190,326,.12,.023]})[key]
  o.type=key==='pick'?'sine':'triangle'
  o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(end,now+t)
  g.gain.setValueAtTime(db,now);g.gain.exponentialRampToValueAtTime(.0001,now+t)
  o.connect(g);g.connect(audio.destination);o.start();o.stop(now+t)
 }catch{}
}
function notice(ar,en){
 $('snack').textContent=tr(ar,en);$('snack').hidden=false
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('snack').hidden=true,2600)
}
function modal(id,title,html,back='main',wide=false){
 page=id
 ui.innerHTML='<div class="veil"><article role="dialog" aria-modal="true" class="panel '+(wide?'wide':'')+'"><header><h2>'+esc(title)+'</h2>'+sq(back,'close',tr('إغلاق','Close'))+'</header><div class="scroll stack">'+html+'</div></article></div>'
}
function main(){
 page='main';inGame=false;document.body.classList.remove('inworld');$('hud').hidden=true;setLang()
 const resume=list.length>0&&read(list[0].id)
 ui.innerHTML='<div class="home"><h1 class="brand"><img alt="TILAL" src="'+logo+'"><span lang="ar">تِـلال</span></h1>'+
  '<nav class="homeMenu">'+act('play',resume?tr('متابعة اللعب','Continue'):tr('العب الآن','Play now'),'play','btn big gold')+
  act('new',tr('عالم جديد','New world'),'plus','btn big')+act('list',tr('عوالمي','My worlds'),'world','btn big')+'</nav></div>'+
  '<div class="corner top left">'+sq('full','full',tr('ملء الشاشة','Fullscreen'))+sq('sound',cfg.volume?'sound':'muted',tr('الصوت','Sound'))+'</div>'+
  '<div class="corner top right">'+act('lang',tr('EN','عربي'),'globe','chip')+sq('settings','gear',tr('الإعدادات','Settings'))+'</div>'+
  '<div class="corner bottom left"><span class="version">v1.0</span><span class="ready"></span><span id="status">'+statusText()+'</span></div>'+
  '<div class="corner bottom right">'+act('help',tr('طريقة اللعب','How to play'),'book','chip')+'</div>'
}
function statusText(){return cacheReady?tr('جاهز بلا إنترنت','Offline ready'):tr('جاهز للعب','Ready to play')}
function help(){
 const rows=touch?[
  ['الحركة','Move','العصا اليسرى','Left stick'],['النظر','Look','اسحب الشاشة','Swipe'],['التعدين والبناء','Mine / Build','أزرار اليمين','Right buttons'],
  ['قفز أو صعود','Jump / Rise','السهم للأعلى','Up arrow'],['الطيران في البناء الحر','Creative flight','رمز الطائرة','Flight button']
 ]:[
  ['الحركة والجري','Move / Sprint','W A S D  +  Shift'],['القفز والسباحة','Jump / Swim','Space'],['النظر','Look','الماوس أو الأسهم','Mouse / Arrows'],
  ['تكسير أو بناء','Mine / Build','أيسر / أيمن أو Q / X','Left / Right or Q / X'],['تحديد مكعّب','Select material','1 – 9'],['الحقيبة والتصنيع','Inventory / Craft','E'],['الخريطة','Map','M'],
  ['طيران في البناء الحر','Creative flight','F'],['صعود أو نزول','Rise / Descend','Space / Shift'],['القائمة وحفظ العالم','Pause / Save','Esc']
 ]
 modal('help',tr('طريقة اللعب','How to play'),rows.map(([a,b,k,l])=>'<div class="row">'+tr(a,b)+'<kbd>'+tr(k,l||k)+'</kbd></div>').join('')+
  '<p class="muted">'+tr('وجّه علامة التصويب نحو مكعّب قريب. في البقاء اضغط باستمرار لجمعه، وحوّل الجذوع إلى ألواح من الحقيبة. تناول التوت لاستعادة الصحة وانتبه للسقوط والغرق.','Aim at a nearby block. Hold to mine in Survival, then craft planks from logs in your bag. Eat berries to heal and watch for falls and drowning.')+'</p>'+
  '<p class="muted">'+tr('يتوفّر الحفظ التلقائي على هذا الجهاز. صدّر العالم من القائمة لنقله إلى جهاز آخر.','Worlds autosave in this browser. Export a world from the menu to move it to another device.')+'</p>',inGame?'pause':'main')
}
function settings(){
 modal('settings',tr('الإعدادات','Settings'),
  '<div class="row">'+tr('اللغة','Language')+act('lang',tr('العربية','English'),'globe','chip')+'</div>'+
  '<div class="row">'+tr('المؤثرات الصوتية','Sound effects')+act('sound',cfg.volume?tr('مفعّل','On'):tr('صامت','Off'),cfg.volume?'sound':'muted','chip')+'</div>'+
  '<div class="row">'+tr('جودة الرسومات','Graphics')+act('quality',cfg.quality?tr('عالية','High'):tr('اقتصادية','Eco'),'','chip')+'</div>'+
  '<div class="row">'+tr('حساسية النظر','Look sensitivity')+'<input type="range" id="sense" min="15" max="100" value="'+cfg.sens+'"></div>'+
  act('full',tr('تبديل ملء الشاشة','Toggle fullscreen'),'full')+act(inGame?'pause':'main',tr('تم','Done'),'','btn gold'),inGame?'pause':'main')
 $('sense').oninput=e=>{cfg.sens=+e.target.value;write('settings',cfg)}
}
let draft
const randomSeed=()=>Math.random().toString(36).slice(2,10)
function create(reset=false){
 if(reset)draft={name:'',seed:randomSeed(),style:0,creative:true}
 const d=draft
 modal('new',tr('عالم جديد','New world'),
  '<label>'+tr('اسم العالم','World name')+'<input type="text" id="name" dir="auto" placeholder="'+tr('عالمي ','My world ')+(list.length+1)+'" maxlength="32" value="'+esc(d.name)+'"></label>'+
  '<div class="grid2">'+presets.map(([a,b],i)=>act('style:'+i,image([1,4,11,8][i])+tr(a,b),'','tile '+(i===d.style?'active':''))).join('')+'</div>'+
  '<div class="split">'+[true,false].map((c,i)=>act('mode:'+i,mode(c),c?'fly':'star','chip '+(c===d.creative?'active':''))).join('')+'</div>'+
  '<p class="muted">'+(d.creative?tr('طِر فوق الجبال وابنِ بمواد غير محدودة.','Fly over the hills and build with unlimited blocks.'):tr('اجمع المواد وصنّع المكعّبات وحافظ على صحتك.','Gather resources, craft blocks and protect your health.'))+'</p>'+
  '<label>'+tr('بذرة الخريطة','World seed')+'<span class="row"><input type="text" id="seed" maxlength="48" dir="auto" value="'+esc(d.seed)+'">'+sq('dice','dice',tr('بذرة عشوائية','Random seed'))+'</span></label>'+
  act('launch',tr('إنشاء ولعب','Create & play'),'play','btn gold'))
 $('name').oninput=e=>d.name=e.target.value;$('seed').oninput=e=>d.seed=e.target.value
}
const getName=d=>d.name.trim()||tr('عالمي ','My world ')+(list.length+1)
function worlds(){
 modal('list',tr('عوالمي','My worlds'),'<div class="split">'+act('new',tr('عالم جديد','New world'),'plus','btn gold')+act('import',tr('استيراد','Import'),'upload')+'</div>'+
  (list.length?list.map(d=>'<article class="card"><div class="row"><h3 dir="auto">'+esc(d.name)+'</h3><small>'+new Date(d.at).toLocaleDateString(tr('ar-AE','en-GB'))+'</small></div>'+
  '<div class="row"><span class="sub">'+tr(...presets[d.style])+' • '+mode(d.creative)+'</span><div class="wrap">'+act('open:'+d.id,tr('العب','Play'),'play','chip gold')+sq('export:'+d.id,'dl',tr('تصدير','Export'))+sq('remove:'+d.id,'trash',tr('حذف','Delete'),'danger')+'</div></div></article>').join(''):
  '<div class="empty">'+image(1)+tr('ما عندك عوالم محفوظة بعد.','No saved worlds yet.')+'</div>')+
  '<p class="muted">'+tr('الحفظ في هذا المتصفح فقط. صدّر عالمك قبل مسح بيانات المتصفح.','Saves live in this browser. Export a copy before clearing site data.')+'</p>','main',true)
}
function remove(id){
 const d=list.find(v=>v.id===id)
 modal('remove',tr('حذف العالم؟','Delete world?'),'<p dir="auto">'+esc(d.name)+'</p><p class="muted">'+tr('ما تقدر تسترجع العالم إلا إذا صدّرته من قبل.','You can only restore this world from an exported copy.')+'</p><div class="split">'+act('list',tr('إلغاء','Cancel'))+act('delete:'+id,tr('حذف','Delete'),'trash','btn bad')+'</div>','list')
}
function download(id){
 const d=read(id)
 if(!d)return notice('ملف العالم غير متاح','Save unavailable')
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}))
 a.href=url;a.download=d.name.replace(/[^\p{L}\p{N} _-]/gu,'_')+'.tilal';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
  if(f.size>40e6)throw Error()
  const d=validate(JSON.parse(await f.text()))
  d.name=getName(d);start(d)
 }catch{notice('ملف غير صالح. اختر ملف عالم تلال.','Invalid file. Choose a Tilal save.')}
}
let saveFailed=false
function save(){
 if(!inGame||!game?.data||!session)return
 const d=game.data
 list=[{id:session,name:d.name,at:Date.now(),style:d.style,creative:d.creative},...list.filter(v=>v.id!==session)]
 const ok=write(session,d)&&write('list',list)
 if(!ok&&!saveFailed)notice('تعذّر الحفظ الدائم. صدّر نسخة من القائمة.','Storage unavailable. Export your world.')
 saveFailed=!ok
}
function pause(){
 if(!inGame)return
 stop()
 save()
 const d=game.data
 modal('pause',d.name,
  '<p class="muted">'+mode(d.creative)+' • '+tr(...presets[d.style])+' • '+(saveFailed?tr('صدّر عالمك لحفظه','Export to keep your changes'):tr('تم الحفظ','Saved'))+'</p>'+
  act('resume',tr('متابعة','Resume'),'play','btn gold')+
  '<div class="split">'+act('bag',tr('الحقيبة','Inventory'),'bag')+act('map',tr('الخريطة','Map'),'map')+'</div>'+
  '<div class="split">'+act('settings',tr('الإعدادات','Settings'),'gear')+act('help',tr('التحكم','Controls'),'book')+'</div>'+
  (d.creative?act('time',d.clock<.25||d.clock>.75?tr('شروق الشمس','Sunrise'):tr('حلول الليل','Nightfall'),'sun'):'')+
  act('home',tr('عودة لنقطة البداية','Return to spawn'),'home')+
  act('export:'+session,tr('تصدير العالم','Export world'),'dl')+
  act('exit',saveFailed?tr('خروج','Exit'):tr('حفظ وخروج','Save & exit')),'resume')
}
function inventory(){
 stop()
 const {bag,belt,slot,creative}=game.data
 let html='<p>'+tr('الخانة ','Slot ')+(slot+1)+' · '+block(belt[slot])+' <span class="muted">'+tr('— اختر مادة لتجهيزها','— Choose a material')+'</span></p>'+
  '<div class="inventory" dir="ltr">'+palette.filter(t=>creative||bag[t]).map(t=>'<button class="slot '+(t===belt[slot]?'chosen':'')+'" title="'+block(t)+'" aria-label="'+block(t)+'" data-do="assign:'+t+'">'+image(t)+(creative?'':'<b>'+bag[t]+'</b>')+'</button>').join('')+'</div>'
 if(!creative){
  html+='<div class="row"><h3>'+tr('التصنيع','Crafting')+'</h3>'+(bag[19]?act('eat',tr('تناول التوت','Eat berries')+' +3 ♥','','chip'):'')+'</div>'
  html+=recipes.map(([t,n,cost],i)=>'<div class="recipe">'+image(t)+'<div class="txt">'+block(t)+' × '+n+
   '<p class="muted">'+cost.map(([j,q])=>block(j)+' × '+q).join(' + ')+'</p></div><button class="chip" data-do="craft:'+i+'" '+(!cost.every(([j,q])=>bag[j]>=q)?'disabled':'')+'>'+tr('اصنع','Craft')+'</button></div>').join('')
 }
 modal('bag',tr('الحقيبة','Inventory'),html+act('resume',tr('رجوع للعب','Back to game'),'play','btn gold'),'resume',true)
}
function map(){
 stop()
 const p=game.p,w=game.world
 modal('map',tr('خريطة العالم','World map'),
  '<div class="row"><span>'+tr(...presets[w.style])+'</span><small dir="ltr">X '+Math.floor(p.x-C)+' · Y '+Math.floor(p.y)+' · Z '+Math.floor(p.z-C)+'</small></div>'+
  '<canvas width="576" height="576" id="map"></canvas><p class="muted">'+tr('السهم موقعك، والمربّع الذهبي نقطة البداية. الشمال في الأعلى.','You are the arrow. Gold marks spawn. North is up.')+'</p>'+
  '<label class="row">'+tr('بذرة الخريطة','World seed')+'<input type="text" readonly id="mapseed" value="'+esc(w.save.seed)+'"></label>'+act('resume',tr('متابعة','Resume'),'play','btn gold'),'resume')
 $('mapseed').onclick=e=>e.target.select()
 const c=$('map').getContext('2d');c.scale(3,3)
 for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++){
  const y=w.top(x,z),t=w.get(x,y,z)
  c.fillStyle=blocks[t][2];c.fillRect(x,z,1,1)
  const d=z>0?w.top(x,z-1)-y:0
  if(d){c.fillStyle=d>0?'#10223444':'#ffffe02d';c.fillRect(x,z,1,1)}
 }
 c.fillStyle='#ffd233';c.strokeStyle='#11243b';c.fillRect(C-2,C+4,5,5);c.strokeRect(C-2,C+4,5,5)
 c.translate(p.x,p.z);c.rotate(-p.yaw);c.fillStyle='#fff';c.lineWidth=1.25
 c.beginPath();c.moveTo(0,-5);c.lineTo(3.6,4);c.lineTo(0,2.2);c.lineTo(-3.6,4);c.closePath();c.fill();c.stroke()
}
function hud(){
 const d=game.data,p=game.p
 $('belt').innerHTML=d.belt.map((t,i)=>'<button class="slot '+(d.slot===i?'chosen':'')+'" data-do="slot:'+i+'" aria-label="'+block(t)+'" title="'+block(t)+'"><i>'+(i+1)+'</i><span class="'+(d.creative||d.bag[t]?'':'zero')+'">'+image(t)+'</span>'+(d.creative?'':'<b>'+(d.bag[t]||0)+'</b>')+'</button>').join('')
 $('meter').innerHTML='<div class="label">'+(d.creative?icon(p.flying?'fly':'world')+tr(p.flying?'طيران':'بناء حر',p.flying?'Flying':'Creative'):'<b style="color:#ff7e76">♥</b> '+p.hp+' / 10'+(game.air<10?' • O₂ '+Math.ceil(game.air):''))+'</div>'+
 '<div class="label" id="clock"></div>'
 $('picked').textContent=block(d.belt[d.slot]);$('picked').style.opacity=1
 clearTimeout(pickTimer);pickTimer=setTimeout(()=>$('picked').style.opacity=0,1600)
 if($('down'))$('down').hidden=!p.flying
 clock()
}
function clock(){
 const t=Math.floor(game.data.clock*1440),h=Math.floor(t/60)
 const str=String(h).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
 if($('clock')&&$('clock').textContent!==str)$('clock').innerHTML=icon(h>=6&&h<18?'sun':'star')+str
}
function buttons(){
 $('topBar').innerHTML=sq('pause','pause',tr('توقف مؤقت','Pause'))+sq('bag','bag',tr('الحقيبة','Inventory'))+sq('map','map',tr('الخريطة','Map'))+
 (game.data.creative?sq('flight','fly',tr('طيران','Fly')):'')
 $('controls').innerHTML=''
 if(!touch)return
 $('controls').innerHTML='<div id="joystick"><div id="nub"></div></div>'+['dig','place','up','down'].map((id,i)=>'<button id="'+id+'" class="touchbtn" aria-label="'+[tr('تكسير','Mine'),tr('بناء','Build'),tr('قفز','Jump'),tr('نزول','Descend')][i]+'">'+icon(id==='place'?'world':id)+'</button>').join('')
 const el=$('joystick')
 function steer(e){
  const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.max(r.width*.32,Math.hypot(x,y))
  game.stick=[x/l,y/l];$('nub').style.transform='translate('+x/l*33+'px,'+y/l*33+'px)'
 }
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);steer(e)}
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))steer(e)}
 el.onlostpointercapture=()=>{game.stick=[0,0];$('nub').style.transform=''}
 for(const id of ['dig','place','up','down']){
  const btn=$(id),key=id==='up'?'Space':'ShiftLeft'
  btn.onpointerdown=e=>{
   e.preventDefault();btn.setPointerCapture(e.pointerId)
   if(id==='dig'||id==='place')game.startAction(id==='place')
   else{game.keys.add(key);if(id==='up')game.jump=true}
  }
  btn.onlostpointercapture=()=>{game.keys.delete(key);game.stopAction(id==='place')}
 }
}
let lastSlotTime=0,drag=null,wasLocked=false
function lock(){
 if(touch||!game?.active||document.pointerLockElement)return
 try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function stop(){
 game.active=false;game.clear();drag=null
 if(document.pointerLockElement)document.exitPointerLock()
 wasLocked=false;$('hud').hidden=true
}
function resume(){
 ui.innerHTML='';page='game';$('hud').hidden=false;game.active=true
 canvas.focus({preventScroll:true});lock();lastTime=performance.now()
}
function start(data,id){
 if(page==='loading')return
 page='loading'
 ui.innerHTML='<div class="veil"><div class="empty">'+image(1)+'<h2>'+tr('جاري تجهيز العالم…','Growing your world…')+'</h2></div></div>'
 setTimeout(()=>{
  try{
   game??=new Game(canvas,{hud,notice,sound,progress:q=>$('bar').style.width=60*clamp(q,0,1)+'px',
    flash:()=>{$('red').classList.remove('hit');void $('red').offsetWidth;$('red').classList.add('hit')}})
   session=id||Date.now().toString(36)+randomSeed()
   game.view.resize(cfg.quality);game.load(data);inGame=true;document.body.classList.add('inworld')
   buttons();hud();save();resume()
   const hint=touch?tr('اسحب للنظر، وحرّك العصا للمشي','Swipe to look • Joystick to move'):tr('انقر للنظر بالماوس  •  WASD للحركة  •  E للحقيبة  •  Esc للقائمة','Click to look  •  WASD move  •  E bag  •  Esc menu')
   $('tips').textContent=hint
   clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('tips').textContent='',6500)
  }catch(e){
   console.error(e);inGame=false;document.body.classList.remove('inworld')
   modal('error',tr('تعذّر فتح العالم','Unable to load world'),'<p>'+tr('استخدم متصفحًا يدعم WebGL 2 وتأكد من تفعيل تسريع الرسومات.','Use a WebGL 2 browser with hardware acceleration enabled.')+'</p>'+act('main',tr('رجوع','Go back')))
  }
 },65)
}
function open(id){
 try{start(validate(read(id)),id)}catch{notice('تعذّر قراءة العالم المحفوظ','Could not load this save')}
}
async function dispatch(code){
 const [key,arg]=code.split(':')
 if(key!=='slot'&&key!=='assign')sound()
 switch(key){
  case 'main':main();break
  case 'play':if(list.length&&read(list[0].id))open(list[0].id);else start(fresh(tr('وادي تلال','Tilal Valley'),'sunlit-27'));break
  case 'open':open(arg);break
  case 'new':create(true);break
  case 'style':draft.style=+arg;create();break
  case 'mode':draft.creative=arg==='0';create();break
  case 'dice':draft.seed=$('seed').value=randomSeed();break
  case 'launch':start(fresh(getName(draft),draft.seed.trim()||randomSeed(),draft.style,draft.creative));break
  case 'list':worlds();break
  case 'remove':remove(arg);break
  case 'delete':
   list=list.filter(d=>d.id!==arg);memory.delete(arg)
   try{localStorage.removeItem(prefix+arg)}catch{}
   write('list',list);worlds();break
  case 'export':download(arg);break
  case 'import':$('file').click();break
  case 'help':help();break
  case 'settings':settings();break
  case 'sound':case 'quality':case 'lang':{
   const k=key==='lang'?'english':key==='sound'?'volume':'quality'
   cfg[k]=!cfg[k];write('settings',cfg);setLang()
   if(inGame){buttons();hud();resize()}
   page==='settings'?settings():main()
   break
  }
  case 'full':
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{notice('ملء الشاشة غير متاح في هذا المتصفح','Fullscreen unavailable on this browser')}
   break
  case 'resume':resume();break
  case 'pause':pause();break
  case 'bag':inventory();break
  case 'map':map();break
  case 'time':game.data.clock=game.data.clock<.25||game.data.clock>.75?.32:.83;resume();break
  case 'home':game.home();resume();break
  case 'flight':game.flight();break
  case 'assign':game.assign(+arg);resume();break
  case 'slot':game.select(+arg);break
  case 'eat':game.eat();inventory();break
  case 'craft':game.craft(+arg);inventory();break
  case 'exit':save();main();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(b&&!b.disabled)dispatch(b.dataset.do)
})
document.addEventListener('pointerlockchange',()=>{
 const current=document.pointerLockElement===canvas
 if(!current&&wasLocked&&game?.active)pause()
 wasLocked=current
 if(current&&!game?.active)document.exitPointerLock()
})
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!game?.active)return
 if(e.pointerType==='touch'||!document.pointerLockElement){
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false,touch:e.pointerType==='touch',build:e.button===2}
  return
 }
 if(e.button===1)return
 game.startAction(e.button===2)
}
canvas.onpointermove=e=>{
 if(!game?.active||!drag||e.pointerId!==drag.id||document.pointerLockElement)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.abs(dx)+Math.abs(dy)>1)drag.moved=true
 game.turn(dx,dy,cfg.sens*(drag.touch?.000095:.000065));drag.x=e.clientX;drag.y=e.clientY
}
document.addEventListener('mousemove',e=>{
 if(game?.active&&document.pointerLockElement===canvas)game.turn(e.movementX,e.movementY,cfg.sens*.000041)
})
function release(e){
 if(!game?.active)return
 if(drag?.id===e.pointerId){
  if(!drag.moved&&!drag.touch&&e.type==='pointerup'){
   if(canvas.requestPointerLock)lock()
   else game.startAction(drag.build)
  }
  drag=null
 }
 if(e.pointerType!=='touch')game.stopAction(e.button===2)
}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release)
canvas.onwheel=e=>{
 e.preventDefault()
 if(game?.active&&performance.now()-lastSlotTime>65){game.select(game.data.slot+Math.sign(e.deltaY));lastSlotTime=performance.now()}
}
let jumpTime=-1e4
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.code
 if(!game?.active){
  if(e.repeat||page==='loading')return
  if(k==='Escape')ui.querySelector('header [data-do]')?.click()
  else if(page==='bag'&&k==='KeyE'||page==='map'&&k==='KeyM')resume()
  else if(page==='new'&&k==='Enter')dispatch('launch')
  return
 }
 e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP')return pause()
 if(k==='KeyM')return map()
 if(k==='KeyE')return inventory()
 if(k==='KeyF')return game.flight()
 if(k==='KeyR')return game.eat()
 if(k==='KeyQ')return game.startAction(false)
 if(k==='KeyX')return game.startAction(true)
 if(k==='Space'){
  if(game.data.creative&&performance.now()-jumpTime<285){game.flight();jumpTime=-1e4}
  else{game.jump=true;jumpTime=performance.now()}
 }
 if(/^Digit[1-9]$/.test(k))game.select(+k.slice(5)-1)
 game.keys.add(k)
})
window.addEventListener('keyup',e=>{
 if(!game)return
 game.keys.delete(e.code)
 if(e.code==='KeyQ'||e.code==='KeyX')game.stopAction(e.code==='KeyX')
})
function resize(){
 if(!inGame)return
 game.view.resize(cfg.quality)
 if(!game.active)game.frame(0)
}
window.addEventListener('resize',resize)
window.addEventListener('blur',()=>{if(game?.active)pause()})
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game?.active)pause()})
setInterval(()=>{if(game?.active)save()},9000)
setInterval(()=>{if(game?.active)clock()},500)
function animate(now){
 if(game?.active){
  const dt=clamp((now-lastTime)*.001,0,.09),k=game.keys
  game.turn(k.has('ArrowRight')-k.has('ArrowLeft'),k.has('ArrowDown')-k.has('ArrowUp'),dt*1.65)
  game.frame(dt)
 }
 lastTime=now;requestAnimationFrame(animate)
}
main();requestAnimationFrame(animate)
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
  cacheReady=true;if($('status'))$('status').textContent=statusText()
 }).catch(()=>{})
}
