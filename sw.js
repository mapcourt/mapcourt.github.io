/* MapCourt service worker: быстрый запуск и работа оболочки без сети.
   При каждом выпуске новой версии меняйте VERSION (и APP_VERSION в js/state.js). */
const VERSION='2026.12.27-1';
const CACHE='mapcourt-'+VERSION;
const PRECACHE=['css/mapcourt.css',
  'fonts/montserrat-800-italic.woff2',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/favicon-48.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'img/logo-pin.webp',
  'img/map-bg.svg',
  'index.html',
  'js/app.js',
  'js/auth.js',
  'js/chat.js',
  'js/chats.js',
  'js/config.js',
  'js/favorites.js',
  'js/filters.js',
  'js/friends.js',
  'js/games.js',
  'js/gamespage.js',
  'js/groups.js',
  'js/install.js',
  'js/map.js',
  'js/nav.js',
  'js/profile.js',
  'js/routing.js',
  'js/search.js',
  'js/settings.js',
  'js/share.js',
  'js/state.js',
  'js/supabase-client.js',
  'js/ui.js',
  'js/utils.js',
  'manifest.webmanifest',
  'vendor/leaflet/images/layers-2x.png',
  'vendor/leaflet/images/layers.png',
  'vendor/leaflet/images/marker-icon-2x.png',
  'vendor/leaflet/images/marker-icon.png',
  'vendor/leaflet/images/marker-shadow.png',
  'vendor/leaflet/leaflet.css',
  'vendor/leaflet/leaflet.js',
  'vendor/markercluster/MarkerCluster.css',
  'vendor/markercluster/leaflet.markercluster.js',
  'vendor/supabase/supabase.js'];

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await Promise.all(PRECACHE.map(async u=>{
      const r=await fetch(u,{cache:'reload'});
      if(!r.ok)throw new Error('precache '+u+' '+r.status);
      await c.put(u,r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys()){if(k.startsWith('mapcourt-')&&k!==CACHE)await caches.delete(k)}
    await self.clients.claim();
  })());
});

/* «сначала из кеша, в фоне обновляем»: мгновенно открывается, а свежая версия подтягивается для следующего запуска */
function swr(event,key){
  return caches.open(CACHE).then(async cache=>{
    const cached=await cache.match(key);
    const net=fetch(event.request,{cache:'no-cache'}).then(res=>{
      if(res&&res.ok&&res.type==='basic')cache.put(key,res.clone());
      return res;
    }).catch(()=>null);
    if(cached){event.waitUntil(net);return cached}
    return (await net)||Response.error();
  });
}

self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return;   /* база, карта и шрифты Google идут напрямую */
  if(req.mode==='navigate'){e.respondWith(swr(e,'index.html'));return}
  e.respondWith(swr(e,req.url));
});
