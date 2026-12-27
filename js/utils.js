/* ========== utils.js — helper functions ========== */

/* ---------- единый набор иконок (линейные, 24×24) ---------- */
const ICONS={
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
 map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><circle cx="8.5" cy="14.5" r=".8" fill="currentColor"/><circle cx="12" cy="14.5" r=".8" fill="currentColor"/>',
 chat:'<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.2c2.2.7 3.5 2.6 3.5 5.8"/>',
 userplus:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M19 8v6M16 11h6"/>',
 userminus:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 11h6"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 sliders:'<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="17" cy="18" r="2.2"/>',
 pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 locate:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
 star:'<path d="M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z"/>',
 heart:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
 checks:'<path d="M2 12.5l4.5 4.5L14 8M10 16l1 1 9-10"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 chev:'<path d="M9 5l7 7-7 7"/>',
 chevd:'<path d="M5 9l7 7 7-7"/>',
 chevu:'<path d="M5 15l7-7 7 7"/>',
 back:'<path d="M15 5l-7 7 7 7"/>',
 send:'<path d="M21 3L10 14M21 3l-7 18-4-8-8-4z"/>',
 camera:'<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 14a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5V20a2 2 0 11-4 0v-.1a1.6 1.6 0 00-1-1.5 1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00.3-1.8 1.6 1.6 0 00-1.5-1H4a2 2 0 110-4h.1a1.6 1.6 0 001.5-1 1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H10a1.6 1.6 0 001-1.5V4a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V10a1.6 1.6 0 001.5 1H20a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z"/>',
 shield:'<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
 logout:'<path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M15 8l4 4-4 4M19 12H9"/>',
 play:'<path d="M8 5.5v13l11-6.5z"/>',
 layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 rim:'<rect x="5" y="3" width="14" height="8" rx="1.5"/><path d="M9.5 8h5v3h-5z"/><path d="M8 13l1.6 7M16 13l-1.6 7M10.5 13l.6 7M13.5 13l-.6 7M8 15.5h8M8.8 18h6.4"/>',
 bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z"/>',
 navi:'<path d="M3 11l18-8-8 18-2-8z"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
 dots:'<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
 video:'<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/>',
 clip:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
 bb:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/><path d="M5.6 5.6c3.4 3.4 3.4 9.4 0 12.8M18.4 5.6c-3.4 3.4-3.4 9.4 0 12.8"/>',
 fb:'<circle cx="12" cy="12" r="9"/><path d="M12 8.2l3.5 2.5-1.3 4.1H9.8l-1.3-4.1z"/><path d="M12 8.2V3.2M15.5 10.7l4.6-1.6M14.2 14.8l2.9 3.9M9.8 14.8l-2.9 3.9M8.5 10.7L3.9 9.1"/>',
 wo:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
 ball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h0"/>',
 wifi:'<path d="M2 9a15 15 0 0120 0M5.5 12.5a10 10 0 0113 0M9 16a5 5 0 016 0"/><circle cx="12" cy="19.5" r=".8" fill="currentColor"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.9A17 17 0 002 12s3.6 7 10 7c1.6 0 3.1-.4 4.4-1M9.9 9.9a3 3 0 004.2 4.2"/>'
};
ICONS.share='<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>';
ICONS.install='<rect x="4" y="3" width="16" height="18" rx="4"/><path d="M12 8v6M9 11.5l3 3 3-3"/>';
function ic(name,size,w){size=size||20;return '<svg class="ic" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="'+(w||1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||'')+'</svg>'}
const SPORT={basketball:{name:'Баскетбол',icon:'bb',color:'#f26a1b',soft:'#fff0e6',ink:'#b84a0a'},football:{name:'Футбол',icon:'fb',color:'#1fa85a',soft:'#e6f7ee',ink:'#13703b'},workout:{name:'Воркаут',icon:'wo',color:'#e5484d',soft:'#fdecec',ink:'#a8242a'}};
function sportIcon(cat,size,w){return ic((SPORT[cat]||SPORT.basketball).icon,size,w)}
function sportChip(cat){const s=SPORT[cat];return s?'<span class="sp-chip" style="background:'+s.soft+';color:'+s.ink+'">'+escapeHtml(s.name)+'</span>':''}

/* ---------- небольшие помощники ---------- */
function debounce(fn,ms){let t=null;return function(){const a=arguments,c=this;clearTimeout(t);t=setTimeout(()=>fn.apply(c,a),ms)}}
const _inflight=new Map();   /* одинаковые запросы, идущие одновременно, выполняются один раз */
function dedupe(key,fn){if(_inflight.has(key))return _inflight.get(key);const p=Promise.resolve().then(fn).finally(()=>_inflight.delete(key));_inflight.set(key,p);return p}
function prefersReducedMotion(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches}
function initials(u){if(!u)return'?';const a=(u.name||'').trim().charAt(0),b=(u.surname||'').trim().charAt(0);return((a+b)||'?').toUpperCase()}
const AV_COLORS=['#c2410c','#2563eb','#15803d','#7c3aed','#0369a1','#be185d','#b45309'];
function avColor(id){let h=0;const s=String(id||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return AV_COLORS[h%AV_COLORS.length]}
function avatarHtml(u,size,extra){
  size=size||44;
  if(u&&u.id&&u.avatar===undefined)_avWanted(u);   /* фото ещё не загружено: возьмём из памяти устройства или подтянем */
  const ok=u&&u.avatar&&AV_OK.test(u.avatar);
  return '<span class="av '+(extra||'')+'"'+((u&&u.id&&u.avatar===undefined)?' data-av="'+escapeHtml(u.id)+'"':'')+' style="width:'+size+'px;height:'+size+'px;font-size:'+Math.round(size*.36)+'px;background:'+(ok?'#e2e8f0':avColor(u&&u.id))+'">'+(ok?'<img src="'+u.avatar+'" alt="" decoding="async">':escapeHtml(initials(u)))+'</span>';
}
function fmtClock(ms){const d=new Date(ms);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function fmtDayShort(ms){
  const d=new Date(ms),n=new Date(),sd=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
  const diff=Math.round((sd(d)-sd(n))/86400000);
  if(diff===0)return'Сегодня';if(diff===1)return'Завтра';if(diff===-1)return'Вчера';
  return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
}

function isOnline(u){return !!u&&!!u.lastSeen&&(Date.now()-u.lastSeen)<ONLINE_WINDOW}
const _ESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
function escapeHtml(s){return s==null?'':String(s).replace(/[&<>"']/g,c=>_ESC[c])}
function cleanExpired(){const n=Date.now();const f=CHECKINS.filter(x=>(n-x.time)<14400000);if(f.length!==CHECKINS.length)CHECKINS=f;return CHECKINS}
function getCheckedIn(k){return cleanExpired().filter(c=>c.coorKey===k)}
/* Колонки профиля, которые приложение читает. Почта других людей не запрашивается и в базе закрыта. */
const PROFILE_COLS='id,name,surname,sports,avatar_url,favorites,last_seen,created_at';
/* список людей грузим БЕЗ фото (оно тяжёлое), фото подтягиваем только тем, кого реально показываем */
const PROFILE_COLS_LITE='id,name,surname,sports,favorites,last_seen,created_at';
const AV_CACHE_KEY='mc_av_v1',AV_TTL=2*3600*1000;   /* фото других людей помним на устройстве 2 часа */
let _avMem=null,_avTimer=null;const _avQueue=new Set(),_avBusy=new Set();
function _avCache(){
  if(_avMem)return _avMem;
  try{_avMem=JSON.parse(localStorage.getItem(AV_CACHE_KEY)||'{}')||{}}catch(e){_avMem={}}
  return _avMem;
}
function _avSave(){
  const c=_avCache(),ks=Object.keys(c);
  if(ks.length>150){ks.sort((a,b)=>c[a].t-c[b].t).slice(0,ks.length-100).forEach(k=>delete c[k])}
  try{localStorage.setItem(AV_CACHE_KEY,JSON.stringify(c))}catch(e){try{localStorage.removeItem(AV_CACHE_KEY)}catch(_){}}
}
const AV_OK=/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
function _avWanted(u){
  const c=_avCache()[u.id];
  if(c&&Date.now()-c.t<AV_TTL){u.avatar=c.a;return}   /* свежее фото уже есть на устройстве */
  _avQueue.add(u.id);
  if(!_avTimer)_avTimer=setTimeout(_avFlush,150);
}
function _avPaint(n,a){
  if(a&&AV_OK.test(a)){n.style.background='#e2e8f0';n.innerHTML='<img src="'+a+'" alt="" decoding="async">'}
  n.removeAttribute('data-av');
}
async function _avFlush(){
  _avTimer=null;
  const ids=[..._avQueue].filter(id=>!_avBusy.has(id));_avQueue.clear();
  if(!ids.length||typeof sb==='undefined')return;
  ids.forEach(id=>_avBusy.add(id));
  try{
    for(let i=0;i<ids.length;i+=20){
      const chunk=ids.slice(i,i+20);
      const{data,error}=await sb.from('profiles').select('id,avatar_url').in('id',chunk);
      if(error)continue;
      const got=new Map((data||[]).map(r=>[r.id,r.avatar_url||null]));
      chunk.forEach(id=>{
        const a=got.has(id)?got.get(id):null;
        _avCache()[id]={a,t:Date.now()};
        const u=typeof USERS!=='undefined'?USERS.find(x=>x.id===id):null;
        if(u)u.avatar=a;
        document.querySelectorAll('[data-av="'+id+'"]').forEach(n=>_avPaint(n,a));
      });
    }
    _avSave();
  }catch(e){/* фото подтянется при следующем показе */}
  finally{ids.forEach(id=>_avBusy.delete(id))}
}
function sportsText(arr){const n={basketball:'Баскетбол',football:'Футбол',workout:'Воркаут',other:'Другое'};return(arr||[]).map(x=>n[x]||x).join(' · ')}
function coorKey(c){return c[0].toFixed(4)+'_'+c[1].toFixed(4)}
function toast(msg,type){
  type=type||'info';
  const c=document.getElementById('toastContainer');
  if(Array.from(c.children).some(x=>x.dataset.msg===msg))return;
  while(c.children.length>=3)c.firstChild.remove();
  const t=document.createElement('div');t.className='toast t-'+type;t.dataset.msg=msg;t.setAttribute('role','status');
  t.innerHTML='<span class="toast-ic">'+ic(type==='success'?'check':type==='error'?'x':'info',16,2.4)+'</span><span>'+escapeHtml(msg)+'</span>';
  c.appendChild(t);
  setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),260)},2800);
}
function fullName(u){if(!u)return'';return u.surname?u.name+' '+u.surname:u.name}
function avatarInner(u){if(u&&u.avatar&&/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(u.avatar))return'<img src="'+u.avatar+'" alt="">';return escapeHtml(initials(u))}
function distanceMeters(a,b){const R=6371000,toRad=d=>d*Math.PI/180;const dLat=toRad(b[0]-a[0]),dLon=toRad(b[1]-a[1]);const s=Math.sin(dLat/2)**2+Math.cos(toRad(a[0]))*Math.cos(toRad(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
function formatDist(m){return fmtDist(m)}

/* «Failed to fetch» и т.п. — по-человечески */
function friendlyError(m){m=m||'';
  if(/fetch|network|timeout|abort/i.test(m))return 'Нет связи с сервером. Проверьте интернет на устройстве';
  if(/password.*at least/i.test(m))return 'Пароль минимум 6 символов';
  if(/different from the old/i.test(m))return 'Новый пароль должен отличаться от старого';
  if(/row-level security|violates row/i.test(m))return 'Нет прав на это действие';
  if(/duplicate key/i.test(m))return 'Уже существует';
  return m}

function fmtDist(m){return m<950?(Math.max(10,Math.round(m/10)*10))+' м':(m/1000).toFixed(m<10000?1:0).replace('.',',')+' км'}
function plural(n,f){const a=Math.abs(n)%100,b=a%10;if(a>10&&a<20)return f[2];if(b>1&&b<5)return f[1];if(b===1)return f[0];return f[2]}
function agoText(ms){const m=Math.floor((Date.now()-ms)/60000);if(m<1)return'только что';if(m<60)return m+' мин назад';const h=Math.floor(m/60);if(h<24)return h+' ч назад';return Math.floor(h/24)+' дн назад'}
