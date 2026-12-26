/* ========== share.js — ссылки на площадки и игры, кнопка «Поделиться» ========== */

const PENDING_KEY='mc_pending_link';

/* Пришли по ссылке вида ?v=<площадка> или ?g=<игра>: запоминаем и убираем параметр из адреса.
   Открываем после входа в приложение (даже если сначала нужна регистрация). */
(function captureDeepLink(){
  try{
    const u=new URL(location.href),v=u.searchParams.get('v'),g=u.searchParams.get('g'),j=u.searchParams.get('join');
    if(!v&&!g&&!j)return;
    sessionStorage.setItem(PENDING_KEY,JSON.stringify(j?{t:'j',k:j}:v?{t:'v',k:v}:{t:'g',k:g}));
    u.searchParams.delete('v');u.searchParams.delete('g');u.searchParams.delete('join');
    history.replaceState(null,'',u.pathname+u.search+u.hash);
  }catch(e){}
})();

/* Адрес для ссылок: опубликованный сайт (даже если ссылку отправляют из Android-приложения) */
function shareBase(){
  return (typeof AUTH_REDIRECT_URL==='string'&&/^https:\/\//.test(AUTH_REDIRECT_URL))?AUTH_REDIRECT_URL:location.origin+location.pathname;
}
function venueLink(key){return shareBase()+'?v='+encodeURIComponent(key)}
function gameLink(id){return shareBase()+'?g='+encodeURIComponent(id)}

async function shareLink(title,text,url){
  try{
    if(navigator.share){await navigator.share({title:title,text:text,url:url});return}
  }catch(e){if(e&&e.name==='AbortError')return}   /* человек закрыл окно «Поделиться» */
  try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована','success')}
  catch(e){toast('Не удалось скопировать ссылку','error')}
}

function shareVenue(){
  const p=data.find(x=>x.key===currentCoorKey);
  if(!p)return;
  shareLink('MapCourt: '+p.name,'Площадка «'+p.name+'» на MapCourt. Играем?',venueLink(p.key));
}
function shareGame(id){
  const g=GAME_POSTS.find(x=>x.id===id);
  if(!g)return;
  const p=data.find(x=>x.key===g.venueKey);
  const left=Math.max(0,g.need-gameResponses(g.id).length);
  const text='Играем: '+(p?p.name:'площадка')+', '+fmtGameTime(g.startsAt)+(left>0?'. Нужно ещё '+left+'.':'.')+' Присоединяйся в MapCourt';
  shareLink('MapCourt: игра',text,gameLink(g.id));
}

/* Вызывается после входа: открывает площадку или игру из ссылки */
function openPendingLink(){
  let pend=null;
  try{pend=JSON.parse(sessionStorage.getItem(PENDING_KEY)||'null');sessionStorage.removeItem(PENDING_KEY)}catch(e){}
  if(!pend||!currentUser)return;
  if(pend.t==='j'){if(typeof openGroupInvite==='function')openGroupInvite(pend.k);return}
  if(pend.t==='v'){
    const p=data.find(x=>x.key===pend.k);
    if(!p){toast('Эта площадка не найдена','error');return}
    navTo('map');focusVenue(p);
  }else if(pend.t==='g'){
    const g=GAME_POSTS.find(x=>x.id===pend.k);
    const p=g&&data.find(x=>x.key===g.venueKey);
    if(!p){toast('Игра уже закончилась или отменена','error');return}
    navTo('map');focusVenue(p);
  }
}
