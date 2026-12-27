/* ========== map.js — карта, маркеры, карточка площадки, отметка «Я здесь», геолокация ========== */

/* Площадки из таблицы venues. Меняем содержимое массива data на месте, остальной код его уже использует. */
async function loadVenues(){
  try{
    const{data:rows,error}=await sb.from('venues').select('*').eq('is_published',true).order('created_at',{ascending:true});
    if(error||!rows)return;
    if(rows.length===0){console.warn('База вернула 0 площадок, показан встроенный список');return}
    const fresh=rows.map(v=>({name:v.name,cat:v.cat,typeText:v.type_text||'',coor:[v.lat,v.lng],text:v.description||'',surface:v.surface||'—',hasNet:v.has_net||'—',light:v.light||'—',parking:v.parking||'—',hours:v.hours||'—',isOpen:v.is_open!==false,rating:v.rating_text||'—',price:v.price||'—',img:v.img_url||'',photos:Array.isArray(v.photos)?v.photos:[],credit:v.photo_credit||'',video:v.video_id||''}));
    fresh.forEach(p=>p.key=coorKey(p.coor));
    data.splice(0,data.length,...fresh);
  }catch(e){/* оставляем встроенный список */}
}

function initMap(){
  map=L.map('map',{zoomControl:false,minZoom:10,maxBounds:[[53.55,27.15],[54.25,27.95]],maxBoundsViscosity:.7,wheelDebounceTime:40}).setView([53.9045,27.5615],12);   /* карта ограничена Минском и окрестностями: меньше лишних запросов плиток */
  map.attributionControl.setPrefix(false);   /* убираем надпись «Leaflet» с флагом; обязательная подпись «© OpenStreetMap contributors» остаётся */
  if(CARTO_KEY){
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key='+encodeURIComponent(CARTO_KEY),{attribution:'&copy; OpenStreetMap contributors &copy; CARTO',subdomains:'abcd',maxZoom:20,updateWhenIdle:false,updateWhenZooming:false,keepBuffer:4}).addTo(map);
  }else{
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap contributors',maxZoom:19,updateWhenIdle:false,updateWhenZooming:false,keepBuffer:4}).addTo(map);   /* плитки подгружаются во время движения карты */
  }
  mapInitDone=true;
  initCardStatic();initCardDrag();
  CL=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:48,spiderfyOnMaxZoom:true,disableClusteringAtZoom:16,animate:!prefersReducedMotion(),iconCreateFunction:c=>L.divIcon({html:'<div class="mk-cluster">'+c.getChildCount()+'</div>',className:'mk-cluster-wrap',iconSize:[44,44]})});
  map.addLayer(CL);
  syncMarkers();
  map.on('moveend',debounce(()=>{if(!userLatLng)updateNearCard()},300));
  /* если доступ к геолокации уже разрешён, определяем местоположение тихо: так видны расстояния */
  try{if(navigator.permissions&&navigator.permissions.query){navigator.permissions.query({name:'geolocation'}).then(r=>{if(r.state==='granted')locateMe(null,true)}).catch(()=>{})}}catch(e){}
}

/* ---------- маркеры: создаются один раз, дальше обновляются только изменившиеся ---------- */
const MARKERS=new Map();
let CL=null;   /* группа кластеров: близкие маркеры сливаются в кружок с числом */
function makeMarkerIcon(p,o){
  const c=SPORT[p.cat]||SPORT.basketball;
  const html='<div class="mk'+(o.anim?' mk-in':'')+(o.sel?' mk-sel':'')+'" style="--c:'+c.color+(o.anim?';--d:'+o.delay+'s':'')+'"><span class="mk-dot">'+sportIcon(p.cat,22,1.9)+'</span>'+(o.fav?'<span class="mk-star">'+ic('star',12,2)+'</span>':'')+(o.n?'<i class="mk-badge">'+o.n+'</i>':'')+'</div>';
  return L.divIcon({className:'mk-wrap',html,iconSize:[44,44],iconAnchor:[22,22]});
}
function syncMarkers(){
  if(!mapInitDone)return;
  const keys=new Set(data.map(p=>p.key));
  MARKERS.forEach((e,k)=>{if(!keys.has(k)){if(CL.hasLayer(e.m))CL.removeLayer(e.m);MARKERS.delete(k)}});
  let i=0;
  data.forEach(p=>{
    const fav=isFavorite(p.key),n=gamesForVenue(p.key).length,sel=p.key===selectedKey;
    const sig=fav+'|'+n+'|'+sel+'|'+p.cat;
    let e=MARKERS.get(p.key);
    if(!e){
      const key=p.key;
      const m=L.marker(p.coor,{icon:makeMarkerIcon(p,{fav,n,sel,anim:true,delay:Math.min(i,24)*.03}),title:p.name,keyboard:true});
      m.on('click',()=>{const q=data.find(x=>x.key===key);if(q)openCard(q)});
      e={m,sig};MARKERS.set(p.key,e);
    }else if(e.sig!==sig){e.m.setIcon(makeMarkerIcon(p,{fav,n,sel,anim:false}));e.sig=sig}
    const vis=passesFilter(p);
    if(vis&&!CL.hasLayer(e.m)){CL.addLayer(e.m)}
    else if(!vis&&CL.hasLayer(e.m))CL.removeLayer(e.m);
    if(vis)i++;
  });
}
function refreshAllMarkers(){syncMarkers()}
function visibleMarkerCount(){let n=0;MARKERS.forEach(e=>{if(CL&&CL.hasLayer(e.m))n++});return n}
/* выделение выбранной площадки без пересоздания маркера (плавно, через класс) */
function setSelectedMarker(key){
  const old=selectedKey;selectedKey=key||'';
  [old,selectedKey].forEach(k=>{
    const e=k&&MARKERS.get(k);if(!e)return;
    const sel=k===selectedKey,el=e.m.getElement(),root=el&&el.querySelector('.mk');
    if(root)root.classList.toggle('mk-sel',sel);
    e.m.setZIndexOffset(sel?1000:0);
    const p=data.find(x=>x.key===k);if(p)e.sig=isFavorite(k)+'|'+gamesForVenue(k).length+'|'+sel+'|'+p.cat;
  });
}

/* ---------- ближайшая площадка (карточка внизу карты) ---------- */
function nearestVenue(){
  const vis=data.filter(passesFilter);if(!vis.length)return null;
  const ref=userLatLng||[map.getCenter().lat,map.getCenter().lng];
  let best=null,bd=1e12;
  vis.forEach(p=>{const d=distanceMeters(ref,p.coor);if(d<bd){bd=d;best=p}});
  return best;
}
let nearKey='',nearSig='';
function updateNearCard(){
  const el=document.getElementById('nearCard');
  if(!el)return;
  const hide=!mapInitDone||!currentUser||activeTab!=='map'||document.getElementById('box').classList.contains('open')||anySubOpen();
  const p=hide?null:nearestVenue();
  if(!p){el.classList.remove('show');return}
  const n=getCheckedIn(p.key).length,d=userLatLng?distanceMeters(userLatLng,p.coor):null;
  const sig=[p.key,n,d?Math.round(d/10):'',photoList(p)[0]||''].join('|');
  nearKey=p.key;
  if(sig!==nearSig){
    nearSig=sig;
    const ph=photoList(p)[0];
    el.innerHTML='<div class="nc-row" onclick="openNear()"><div class="nc-photo">'+sportIcon(p.cat,36)+(ph?'<img src="'+ph.replace(/"/g,'&quot;')+'" alt="" decoding="async" onerror="this.remove()">':'')+'</div><div class="nc-info"><div class="nc-name">'+escapeHtml(p.name)+'</div><div class="nc-meta"><span class="live'+(n?'':' off')+'">'+(n?n+' '+plural(n,['человек','человека','человек'])+' сейчас':'Сейчас никого')+'</span>'+(d!==null?'<span>'+ic('pin',14,2)+' '+fmtDist(d)+'</span>':'')+'</div>'+sportChip(p.cat)+'</div></div><button class="btn btn-soft nc-btn" onclick="openNear()">Подробнее '+ic('chev',16,2)+'</button>';
  }
  el.classList.add('show');
}
function openNear(){const p=data.find(x=>x.key===nearKey);if(p)openCard(p)}

/* ---------- карточка площадки ---------- */
function photoList(p){
  const l=(p.photos&&p.photos.length)?p.photos:(p.img?[p.img]:[]);
  return l.filter(u=>typeof u==='string'&&/^(https:\/\/|img\/|data:image\/)/.test(u));
}
function initCardStatic(){
  document.getElementById('gamesTitle').innerHTML=ic('users',18)+'Ищут игроков <span class="games-count" id="gamesCount"></span>';
  document.getElementById('gamesAddBtn').innerHTML=ic('plus',16,2.2)+'Позвать';
  document.getElementById('routeBtn').innerHTML=ic('navi',18)+'Как добраться';
  document.querySelector('.action-btn.secondary').innerHTML=ic('copy',18)+'Координаты';
  document.getElementById('expandBtn').innerHTML='Подробнее '+ic('chevd',16,2);
}
function renderGallery(p){
  const g=document.getElementById('gallery'),dots=document.getElementById('galleryDots'),cnt=document.getElementById('galleryCount');
  const list=photoList(p);
  g.style.display=list.length?'':'none';
  g.innerHTML=list.map((u,i)=>'<div class="g-slide"><img src="'+u.replace(/"/g,'&quot;')+'" alt="Фото площадки '+(i+1)+'" '+(i===0?'fetchpriority="high"':'loading="lazy"')+' decoding="async" draggable="false" onload="this.classList.add(\'loaded\')" onerror="this.parentNode.style.display=\'none\'"></div>').join('');
  g.scrollLeft=0;
  dots.innerHTML=list.length>1?list.map((_,i)=>'<i class="'+(i===0?'on':'')+'"></i>').join(''):'';
  cnt.textContent=list.length>1?'1 / '+list.length:'';
  [document.getElementById('gPrev'),document.getElementById('gNext')].forEach(b=>b.classList.toggle('avail',list.length>1));
  let raf=0;
  g.onscroll=function(){
    if(raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;
      const i=Math.round(g.scrollLeft/Math.max(1,g.clientWidth));
      dots.querySelectorAll('i').forEach((d,k)=>d.classList.toggle('on',k===i));
      if(list.length>1)cnt.textContent=(i+1)+' / '+list.length;
    });
  };
}
function galleryStep(d){const g=document.getElementById('gallery');g.scrollBy({left:d*g.clientWidth,behavior:prefersReducedMotion()?'auto':'smooth'})}

function ratingText(p){const m=String(p.rating||'').match(/(\d+[.,]\d+)/);return m?m[1].replace('.',','):''}
function renderPeople(){
  const us=getCheckedIn(currentCoorKey),n=us.length;
  document.getElementById('online').innerText=n;
  document.getElementById('quick-live').innerHTML='<strong>'+n+' '+plural(n,['человек','человека','человек'])+'</strong>';
  const le=document.getElementById('checkedInList');
  le.innerHTML=n>0?'<span>Сейчас на площадке:</span>'+us.map(x=>'<span class="user-chip">'+escapeHtml(userNameById(x.userId))+'</span>').join(''):'';
}
function openCard(p){
  if(typeof navTo==='function'&&(activeTab!=='map'||anySubOpen()))navTo('map');
  if(typeof routeDest!=='undefined'&&routeDest&&(routeDest[0]!==p.coor[0]||routeDest[1]!==p.coor[1])){   /* открыли другую площадку — старый маршрут не нужен */
    stopNavigation();clearRouteLayers();routeDest=null;document.getElementById('routeInfoPanel').classList.remove('show');
  }
  currentCoor=p.coor;currentCoorKey=p.key;
  document.getElementById('title').innerText=p.name;
  document.getElementById('photoArt').innerHTML=sportIcon(p.cat,72,1.2);
  document.getElementById('type').innerText=p.typeText;
  document.getElementById('info').innerText=p.text||'—';
  document.getElementById('surface').innerText=p.surface;
  document.getElementById('net').innerText=p.hasNet;
  document.getElementById('light').innerText=p.light;
  document.getElementById('parking').innerText=p.parking;
  document.getElementById('rating').innerHTML=ratingText(p)?ic('star',14)+' '+ratingText(p):'—';
  document.getElementById('coords').innerText=p.coor[0].toFixed(4)+', '+p.coor[1].toFixed(4);
  document.getElementById('quick-price').innerHTML='<strong>'+escapeHtml(p.price)+'</strong>';
  document.getElementById('quick-status').innerHTML='<strong>'+escapeHtml(p.hours)+'</strong>';
  /* строка «спорт · расстояние · рейтинг» */
  const d=userLatLng?distanceMeters(userLatLng,p.coor):null,rt=ratingText(p);
  document.getElementById('metaRow').innerHTML=sportChip(p.cat)+(d!==null?'<span style="display:inline-flex;gap:4px;align-items:center">'+ic('pin',14,2)+fmtDist(d)+'</span>':'')+(rt?'<span style="display:inline-flex;gap:4px;align-items:center;color:#2b3a4f;font-weight:600"><span style="color:var(--star);display:inline-flex">'+ic('star',14,1.5).replace('fill="none"','fill="currentColor"')+'</span>'+rt+'</span>':'');
  /* характеристики-чипы */
  const spec=[];
  if(p.surface&&p.surface!=='—')spec.push('<span class="spec">'+ic('layers',16,1.8)+escapeHtml(p.surface)+'</span>');
  if(/^нет$/i.test(p.hasNet))spec.push('<span class="spec">'+ic('rim',16,1.8)+'Без сетки на кольцах</span>');
  else if(/^есть$/i.test(p.hasNet))spec.push('<span class="spec">'+ic('rim',16,1.8)+'Сетка на кольцах</span>');
  if(p.light&&p.light!=='—')spec.push('<span class="spec">'+ic('bulb',16,1.8)+escapeHtml(p.light)+'</span>');
  document.getElementById('specRow').innerHTML=spec.join('');
  renderPeople();renderGallery(p);
  const st=document.getElementById('status');st.innerText=p.hours;st.className=p.isOpen?'info-value status-open':'info-value status-closed';
  const vb=document.getElementById('videoBtn'),vc=document.getElementById('videoContainer');
  vc.style.display='none';vc.innerHTML='';
  if(p.video){currentVideoId=p.video;vb.style.display='block';vb.innerHTML=ic('video',18)+' Смотреть видео'}else{currentVideoId='';vb.style.display='none'}
  const fb=document.getElementById('favBtn');fb.classList.toggle('active',isFavorite(currentCoorKey));
  document.getElementById('details').classList.remove('show');
  document.getElementById('expandBtn').innerHTML='Подробнее '+ic('chevd',16,2);
  updateCheckinButton();
  closeGameForm();renderGames();
  const box=document.getElementById('box');box.scrollTop=0;
  setSelectedMarker(p.key);
  box.classList.add('open');
  document.getElementById('nearCard').classList.remove('show');
  /* сдвигаем карту так, чтобы маркер остался виден над шторкой */
  const z=Math.max(map.getZoom(),15),tp=map.project(p.coor,z);tp.y+=window.innerHeight*.22;
  map.setView(map.unproject(tp,z),z,{animate:!prefersReducedMotion(),duration:.45});
  syncMarkers();
}
/* открыть площадку из любого места (поиск, избранное, список игр): включает её вид спорта на карте */
function focusVenue(p){
  if(!FILTER.cats.has(p.cat)){FILTER.cats.add(p.cat);syncChips()}
  openCard(p);
  if(map&&mapInitDone)map.setView(p.coor,Math.max(map.getZoom(),16),{animate:!prefersReducedMotion()});   /* показать маркер, даже если он был внутри кластера */
}

/* Обновляет карточку, пока она открыта (отметки других людей, объявления) */
function updateCardPeople(){
  if(!currentCoorKey||!document.getElementById('box').classList.contains('open'))return;
  renderPeople();updateCheckinButton();
}
function updateCheckinButton(){
  const btn=document.getElementById('checkinToggle');
  if(!currentUser||!currentCoorKey){btn.style.display='none';return}
  btn.style.display='flex';
  const ex=CHECKINS.find(c=>c.userId===currentUser.id&&c.coorKey===currentCoorKey);
  if(ex){btn.className='checkin-btn checkout';btn.innerHTML=ic('logout',20)+'Покинуть площадку'}
  else{
    const el=CHECKINS.find(c=>c.userId===currentUser.id);
    btn.className='checkin-btn'+(el?' switch':'');
    btn.innerHTML=el?ic('navi',20)+'Сменить площадку':ic('pin',20)+'Я здесь';
  }
}
async function toggleCheckin(){
  if(!currentUser)return;
  const key=currentCoorKey,p=data.find(x=>x.key===key);
  const wasHere=CHECKINS.some(c=>c.userId===currentUser.id&&c.coorKey===key);
  const btn=document.getElementById('checkinToggle');
  btn.disabled=true;
  const{error:delErr}=await sb.from('checkins').delete().eq('user_id',currentUser.id);
  let insErr=null;
  if(!delErr&&!wasHere){const r=await sb.from('checkins').insert({user_id:currentUser.id,coor_key:key});insErr=r.error}
  btn.disabled=false;
  if(delErr||insErr){
    await refreshCheckins();updateCheckinButton();syncMarkers();
    const m=(delErr||insErr).message;
    toast(friendlyError(m)===m?'Не удалось сохранить отметку. Попробуйте ещё раз':friendlyError(m),'error');
    return;
  }
  await refreshCheckins();
  renderPeople();updateCheckinButton();syncMarkers();updateNearCard();
  if(wasHere)toast('Вы покинули площадку','success');
  else if(p)showCheckinSuccess(p);
}
function showCheckinSuccess(p){
  const el=document.getElementById('checkinSuccess');
  document.getElementById('successVenue').textContent=p.name;
  el.classList.add('show');el.setAttribute('aria-hidden','false');
  setTimeout(()=>{const b=el.querySelector('.btn');if(b)b.focus({preventScroll:true})},60);
}
function closeCheckinSuccess(){const el=document.getElementById('checkinSuccess');el.classList.remove('show');el.setAttribute('aria-hidden','true')}

function toggleDetails(){
  const d=document.getElementById('details'),b=document.getElementById('expandBtn');
  const on=!d.classList.contains('show');d.classList.toggle('show',on);
  b.innerHTML=on?'Скрыть '+ic('chevu',16,2):'Подробнее '+ic('chevd',16,2);
  if(on)setTimeout(()=>{const box=document.getElementById('box');box.scrollTo({top:box.scrollHeight,behavior:prefersReducedMotion()?'auto':'smooth'})},120);
}
function closeCard(){
  const c=document.getElementById('box');
  if(!c.classList.contains('open')&&!selectedKey)return;
  c.classList.remove('open');c.style.transform='';
  const vc=document.getElementById('videoContainer');vc.style.display='none';vc.innerHTML='';
  document.getElementById('details').classList.remove('show');
  closeGameForm();
  setSelectedMarker('');syncMarkers();updateNearCard();
  /* маршрут и панель навигации остаются на карте, даже когда карточка закрыта */
}
function toggleVideo(){
  const c=document.getElementById('videoContainer'),b=document.getElementById('videoBtn');
  if(c.style.display==='none'||c.style.display===''){c.innerHTML='<iframe src="https://www.youtube.com/embed/'+encodeURIComponent(currentVideoId)+'?rel=0" allowfullscreen title="Видео площадки"></iframe>';c.style.display='block';b.innerHTML='Скрыть видео'}
  else{c.style.display='none';c.innerHTML='';b.innerHTML=ic('video',18)+' Смотреть видео'}
}
/* свайп вниз закрывает карточку (двигаем через transform — без пересчёта раскладки) */
function initCardDrag(){
  const card=document.getElementById('box');let sy=0,cy=0,dg=false;
  card.addEventListener('touchstart',e=>{if(card.scrollTop<=0){sy=e.touches[0].clientY;dg=true;cy=0}},{passive:true});
  card.addEventListener('touchmove',e=>{if(!dg)return;cy=e.touches[0].clientY-sy;if(cy>0){card.style.transition='none';card.style.transform='translateY('+cy+'px)'}},{passive:true});
  card.addEventListener('touchend',()=>{if(!dg)return;dg=false;card.style.transition='';if(cy>90)closeCard();else card.style.transform='';cy=0});
}

/* ---------- геолокация ---------- */
function locateMe(cb,quiet){
  const btn=document.getElementById('geoBtn');
  if(!quiet)btn.classList.add('loading');
  if(!navigator.geolocation){if(!quiet)toast('Геолокация не поддерживается','error');btn.classList.remove('loading');if(cb)cb(false);return}
  navigator.geolocation.getCurrentPosition(pos=>{
    btn.classList.remove('loading');
    const lat=pos.coords.latitude,lng=pos.coords.longitude;
    userLatLng=[lat,lng];
    if(!cb&&!quiet)map.setView([lat,lng],15);
    if(userMarker)map.removeLayer(userMarker);
    userMarker=L.marker([lat,lng],{icon:L.divIcon({className:'',html:'<div class="user-marker"></div>',iconSize:[18,18],iconAnchor:[9,9]}),interactive:false,keyboard:false}).addTo(map);
    if(!cb&&!quiet)toast('Вы найдены!','success');
    syncMarkers();updateNearCard();
    if(typeof renderGamesPage==='function'&&document.getElementById('gamesPage').classList.contains('show'))renderGamesPage();
    if(cb)cb(true);
  },()=>{btn.classList.remove('loading');if(!quiet)toast('Не удалось определить местоположение. Разрешите доступ к геолокации','error');if(cb)cb(false)},{enableHighAccuracy:true,timeout:8000,maximumAge:30000});
}
