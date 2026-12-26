/* ========== filters.js — фильтры карты ========== */

function isFree(p){return /бесплат/i.test(p.price||'')}
/* «Открыто сейчас»: true / false, а если часы не указаны или непонятны — null (неизвестно) */
function isOpenNow(p,at){
  const h=(p.hours||'').trim();
  if(!h||/^[—–-]+$/.test(h))return null;
  if(/круглосуточ|24\s*\/\s*7|24\s*ч/i.test(h))return true;
  const d=at||new Date(),cur=d.getHours()*60+d.getMinutes(),re=/(\d{1,2})[:.](\d{2})\s*[–—-]\s*(\d{1,2})[:.](\d{2})/g;
  let m,any=false;
  while((m=re.exec(h))){
    any=true;const a=+m[1]*60+ +m[2],b=+m[3]*60+ +m[4];
    if(a===b)return true;
    if(b>a?(cur>=a&&cur<b):(cur>=a||cur<b))return true;     /* b<a: работает через полночь */
  }
  return any?false:null;
}
function hasLight(p){const l=(p.light||'').trim();return !!l&&!/^[—–-]+$/.test(l)&&!/^нет/i.test(l)}
function passesFilter(p){
  if(p.key===selectedKey)return true;                      /* открытая площадка всегда видна */
  if(!FILTER.cats.has(p.cat))return false;
  if(FILTER.free&&!isFree(p))return false;
  if(FILTER.now&&getCheckedIn(p.key).length===0)return false;
  if(FILTER.open&&isOpenNow(p)!==true)return false;
  if(FILTER.light&&!hasLight(p))return false;
  if(FILTER.dist&&userLatLng&&distanceMeters(userLatLng,p.coor)>FILTER.dist*1000)return false;
  return true;
}
function extraFilterActive(){return !!(FILTER.dist||FILTER.free||FILTER.now||FILTER.open||FILTER.light||FILTER.cats.size>1)}

function updateFilterCounts(){
  document.querySelectorAll('[data-count]').forEach(el=>{const c=el.dataset.count;el.textContent=data.filter(p=>p.cat===c).length});
}
function syncChips(){
  document.querySelectorAll('.pill[data-cat]').forEach(b=>{const on=FILTER.cats.has(b.dataset.cat);b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
  document.getElementById('filterBtn').classList.toggle('on',extraFilterActive());
}
function applyFilters(){
  currentCat=[...FILTER.cats][0]||'basketball';
  syncChips();syncMarkers();updateFApply();updateNearCard();
}
/* Быстрый выбор одного вида спорта (кнопки над картой) */
function selectCategory(c,fit){
  FILTER.cats=new Set([c]);
  applyFilters();
  if(fit&&map){
    const pts=data.filter(p=>p.cat===c).map(p=>p.coor);
    if(pts.length>1)map.fitBounds(L.latLngBounds(pts),{padding:[70,70],maxZoom:15});
    else if(pts.length===1)map.setView(pts[0],15);
  }
}
function filter(c,el){closeCard();selectCategory(c,true)}
function defaultCategory(){
  const s=(currentUser&&currentUser.sports)||[];
  return['basketball','football','workout'].find(c=>s.includes(c))||'basketball';
}

/* ----- окно фильтров ----- */
function openFilters(){renderFilters();openModal('filtersModal')}
function closeFilters(){closeModal('filtersModal')}
function renderFilters(){
  document.getElementById('fSports').innerHTML=Object.keys(SPORT).map(c=>{
    const s=SPORT[c];
    return '<button class="sport-tile'+(FILTER.cats.has(c)?' on':'')+'" onclick="toggleFSport(\''+c+'\')" aria-pressed="'+FILTER.cats.has(c)+'"><span class="st-ic" style="background:'+s.color+'">'+sportIcon(c,24)+'</span>'+s.name+'</button>';
  }).join('');
  document.querySelectorAll('#fDist .pill').forEach(b=>b.classList.toggle('active',+b.dataset.d===FILTER.dist));
  document.getElementById('fFree').checked=FILTER.free;
  document.getElementById('fNow').checked=FILTER.now;
  document.getElementById('fOpen').checked=FILTER.open;
  document.getElementById('fLight').checked=FILTER.light;
  const known=data.filter(p=>isOpenNow(p)!==null).length;
  document.getElementById('fOpenHint').textContent=known<data.length?'Часы работы указаны у '+known+' из '+data.length+' площадок. Остальные в этом фильтре не показываются.':'';
  renderFDistHint();updateFApply();
}
function renderFDistHint(){
  const h=document.getElementById('fDistHint');
  h.innerHTML=userLatLng?'':'Чтобы фильтровать по расстоянию, нужно определить ваше местоположение. <button onclick="locateForFilter()">Определить</button>';
}
function locateForFilter(){locateMe(ok=>{renderFDistHint();if(ok)toast('Местоположение определено','success')})}
function toggleFSport(c){
  if(FILTER.cats.has(c)){if(FILTER.cats.size>1)FILTER.cats.delete(c)}else FILTER.cats.add(c);
  renderFilters();applyFilters();
}
function setFDist(k){
  if(!userLatLng){locateForFilter();return}
  FILTER.dist=FILTER.dist===k?0:k;
  renderFilters();applyFilters();
}
function setFBool(k,v){FILTER[k]=v;applyFilters()}
function resetFilters(){
  FILTER.cats=new Set([defaultCategory()]);FILTER.dist=0;FILTER.free=false;FILTER.now=false;FILTER.open=false;FILTER.light=false;
  renderFilters();applyFilters();
}
function updateFApply(){
  const n=data.filter(passesFilter).length;
  const b=document.getElementById('fApply');
  if(b)b.textContent='Показать: '+n+' '+plural(n,['площадка','площадки','площадок']);
}
