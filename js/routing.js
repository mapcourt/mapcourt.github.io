/* ========== routing.js — route building, navigation, copyCoords ========== */

let routeLayer=null,routeBgLayer=null,routeStartM=null,routeEndM=null,routeProfile='foot',lastRouteFrom=null,routeDest=null,navWatchId=null,navActive=false;
function openRoute(){
  const btn=document.querySelector('.action-btn.primary');
  if(btn){btn.classList.add('routing');btn.innerHTML='<i class="fas fa-spinner"></i> Строю...'}
  if(!navigator.geolocation){toast('Геолокация не поддерживается','error');if(btn){btn.classList.remove('routing');btn.innerHTML='Как добраться'}return}
  if(userMarker){const ll=userMarker.getLatLng();lastRouteFrom=[ll.lat,ll.lng];buildRoute(ll.lat,ll.lng,currentCoor[0],currentCoor[1]);return}
  navigator.geolocation.getCurrentPosition(pos=>{
    const lat=pos.coords.latitude,lng=pos.coords.longitude;userLatLng=[lat,lng];
    if(userMarker)map.removeLayer(userMarker);
    userMarker=L.marker([lat,lng],{icon:L.divIcon({className:'',html:'<div class="user-marker"></div>',iconSize:[18,18],iconAnchor:[9,9]})}).addTo(map);
    lastRouteFrom=[lat,lng];buildRoute(lat,lng,currentCoor[0],currentCoor[1]);
  },()=>{const b2=document.querySelector('.action-btn.primary');if(b2){b2.classList.remove('routing');b2.innerHTML='Как добраться'}toast('Разрешите доступ к геолокации','error')},{enableHighAccuracy:true,timeout:8000});
}
function buildRoute(fLat,fLng,tLat,tLng){
  routeDest=[tLat,tLng];
  const ld=document.getElementById('routeLoading');ld.classList.add('show');
  document.getElementById('details').classList.remove('show');
  document.getElementById('expandBtn').innerHTML='<i class="fas fa-chevron-down"></i> Подробнее';
  const endpoints={foot:'https://routing.openstreetmap.de/routed-foot/route/v1/foot/',bike:'https://routing.openstreetmap.de/routed-bike/route/v1/bike/',car:'https://router.project-osrm.org/route/v1/driving/'};
  const url=endpoints[routeProfile]+fLng+','+fLat+';'+tLng+','+tLat+'?overview=full&geometries=geojson&alternatives=false&continue_straight=false';
  fetch(url).then(r=>r.json()).then(res=>{
    ld.classList.remove('show');
    const btn=document.querySelector('.action-btn.primary');if(btn){btn.classList.remove('routing');btn.innerHTML='Как добраться'}
    if(!res.routes||res.routes.length===0){toast('Маршрут не найден','error');return}
    const rt=res.routes[0],coords=rt.geometry.coordinates.map(c=>[c[1],c[0]]);
    clearRouteLayers();
    const col=catColors[currentCat]||catColors.all,rc=col.accent;
    routeBgLayer=L.polyline(coords,{color:'#0a0f0c',weight:12,opacity:.4,lineCap:'round',lineJoin:'round'}).addTo(map);
    routeLayer=L.polyline(coords,{color:rc,weight:6,opacity:.95,lineCap:'round',lineJoin:'round'}).addTo(map);
    routeStartM=L.marker([fLat,fLng],{icon:L.divIcon({className:'',html:'<div class="route-start-icon" style="background:'+rc+'"></div>',iconSize:[22,22],iconAnchor:[11,11]}),zIndexOffset:1000}).addTo(map);
    const cem=ce[currentCat]||'\u{1F4CD}';
    routeEndM=L.marker([tLat,tLng],{icon:L.divIcon({className:'',html:'<div class="route-end-icon" style="background:'+rc+'">'+cem+'</div>',iconSize:[28,28],iconAnchor:[14,14]}),zIndexOffset:1000}).addTo(map);
    const cardH=document.getElementById('box').offsetHeight||420;
    map.fitBounds(routeLayer.getBounds(),{paddingTopLeft:[60,80],paddingBottomRight:[60,cardH+40],maxZoom:16});
    const dist=rt.distance,dT=dist>=1000?(dist/1000).toFixed(1)+' км':Math.round(dist)+' м';
    const durMin=Math.max(1,Math.round(rt.duration/60));
    const durT=durMin>=60?Math.floor(durMin/60)+' ч '+(durMin%60)+' мин':durMin+' мин';
    const dmT=routeProfile==='car'?'\u{1F697} На автомобиле':routeProfile==='bike'?'\u{1F6B2} На велосипеде':'\u{1F6B6} Пешком';
    document.getElementById('routeDist').textContent=dT;
    document.getElementById('routeTime').textContent='\u2248 '+durT;
    document.getElementById('routeMode').textContent=dmT;
    const panel=document.getElementById('routeInfoPanel');panel.style.borderColor=rc;panel.classList.add('show');
    document.querySelectorAll('.route-mode-btn').forEach(b=>{const on=b.getAttribute('data-mode')===routeProfile;b.classList.toggle('active',on);b.style.background=on?rc:'';b.style.color=on?'#fff':''});
    const navBtn=document.getElementById('navBtn');navBtn.style.display='flex';navBtn.className='nav-btn start';navBtn.style.background=rc;navBtn.innerHTML='<i class="fas fa-play"></i> Начать';
    toast('Маршрут построен!','success');
  }).catch(()=>{ld.classList.remove('show');const btn=document.querySelector('.action-btn.primary');if(btn){btn.classList.remove('routing');btn.innerHTML='Как добраться'}toast('Ошибка построения маршрута — попробуйте ещё раз','error')});
}
function clearRouteLayers(){if(routeBgLayer){map.removeLayer(routeBgLayer);routeBgLayer=null}if(routeLayer){map.removeLayer(routeLayer);routeLayer=null}if(routeStartM){map.removeLayer(routeStartM);routeStartM=null}if(routeEndM){map.removeLayer(routeEndM);routeEndM=null}}
function clearRoute(){clearRouteLayers();document.getElementById('routeInfoPanel').classList.remove('show');toast('Маршрут скрыт','info')}
function setRouteMode(m){routeProfile=m;document.querySelectorAll('.route-mode-btn').forEach(b=>b.classList.toggle('active',b.getAttribute('data-mode')===m));if(lastRouteFrom){const btn=document.querySelector('.action-btn.primary');if(btn){btn.classList.add('routing');btn.innerHTML='<i class="fas fa-spinner"></i> Пересчитываю...'}buildRoute(lastRouteFrom[0],lastRouteFrom[1],currentCoor[0],currentCoor[1])}}
function toggleNavigation(){if(navActive){stopNavigation();return}startNavigation()}
function startNavigation(){
  if(!navigator.geolocation){toast('Геолокация не поддерживается','error');return}
  navActive=true;const btn=document.getElementById('navBtn');btn.className='nav-btn stop';btn.innerHTML='<i class="fas fa-stop"></i> Стоп';
  toast('Навигация началась!','success');
  let lastL=null,lastN=null;
  navWatchId=navigator.geolocation.watchPosition(pos=>{
    const lat=pos.coords.latitude,lng=pos.coords.longitude;
    if(userMarker)map.removeLayer(userMarker);
    userMarker=L.marker([lat,lng],{icon:L.divIcon({className:'',html:'<div class="user-marker"></div>',iconSize:[18,18],iconAnchor:[9,9]})}).addTo(map);
    if(lastL!==null){
      const moved=Math.sqrt((lat-lastL)**2+(lng-lastN)**2)*111000;
      if(moved>15&&routeDest){lastRouteFrom=[lat,lng];lastL=lat;lastN=lng;buildRoute(lat,lng,routeDest[0],routeDest[1]);const dEnd=Math.sqrt((lat-routeDest[0])**2+(lng-routeDest[1])**2)*111000;if(dEnd<30){toast('Вы на месте!','success');stopNavigation()}}
    }else{lastL=lat;lastN=lng}
  },()=>{toast('Ошибка отслеживания','error');stopNavigation()},{enableHighAccuracy:true,timeout:10000,maximumAge:5000});
}
function stopNavigation(){navActive=false;if(navWatchId!==null){navigator.geolocation.clearWatch(navWatchId);navWatchId=null}const btn=document.getElementById('navBtn');if(btn){btn.className='nav-btn start';btn.innerHTML='<i class="fas fa-play"></i> Начать'}}

function copyCoords(e){
  const t=currentCoor[0].toFixed(4)+', '+currentCoor[1].toFixed(4);
  const b=e.currentTarget,old=b.innerHTML;
  b.innerHTML='<i class="fas fa-check"></i> Скопировано!';
  const done=()=>setTimeout(()=>b.innerHTML=old,1500);
  if(navigator.clipboard){navigator.clipboard.writeText(t).then(()=>{toast('Координаты скопированы','success');done()}).catch(()=>{toast('Не удалось скопировать','error');done()})}
  else{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);toast('Скопировано','success');done()}
}
