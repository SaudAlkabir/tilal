const ROOT=self.registration.scope, PREFIX='tilal::'+ROOT+'::', CACHE=PREFIX+'b735ddb4e82a'
const entry=new URL('index.html',ROOT).href
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await cache.add(new Request(entry,{cache:'reload'}))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,path=req.url.split('?')[0]
 if(req.mode!=='navigate'||req.method!=='GET'||(path!==ROOT&&path!==entry))return
 event.respondWith((async()=>{
  try{
   const r=await fetch(req)
   if(r.ok)return r
  }catch{}
  const cache=await caches.open(CACHE)
  return (await cache.match(entry))||Response.error()
 })())
})
