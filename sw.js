const CACHE='ruleai-031-offline';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 // Online assets remain current; the installed snapshot is available if the network is unavailable.
 e.respondWith((async()=>{try{return await fetch(e.request)}catch(err){const c=await caches.open(CACHE),hit=await c.match(e.request);if(hit)return hit;for(const name of ['ruleai-030-offline','ruleai-029-offline','ruleai-028-offline','ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']){const prior=await caches.open(name),old=await prior.match(e.request);if(old)return old;}if(e.request.mode==='navigate'){const root=await c.match(new URL('./',self.location.href));if(root)return root}return Response.error()}})());
});
