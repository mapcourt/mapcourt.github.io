/* ========== gamespage.js — вкладка «Игры» и выбор площадки для новой игры ========== */

const GP={scope:'near',sport:'all',time:'any'};

/* Активные игры на известных площадках (не отменённые и не просроченные) */
function activeGames(){
  const now=Date.now();
  return GAME_POSTS.filter(g=>g.status==='open'&&g.startsAt+GAME_EXPIRE_MS>now&&data.some(p=>p.key===g.venueKey));
}
function iAmInGame(g){
  return !!currentUser&&(g.userId===currentUser.id||GAME_RESPONSES.some(r=>r.postId===g.id&&r.userId===currentUser.id));
}
function myGames(){return activeGames().filter(iAmInGame)}

function setGamesScope(s){GP.scope=s;renderGamesPage()}
function setGamesSport(s){GP.sport=s;renderGamesPage()}
function setGamesTime(t){GP.time=t;renderGamesPage()}

function onGamesShow(){
  renderGamesPage();
  loadGames().then(changed=>{if(changed&&typeof refreshGameViews==='function')refreshGameViews()});
}

function gameCardHtml(g,i){
  const p=data.find(x=>x.key===g.venueKey);
  if(!p)return'';
  const s=SPORT[p.cat]||SPORT.basketball;
  const rs=gameResponses(g.id),left=Math.max(0,g.need-rs.length);
  const mine=g.userId===currentUser.id,joined=rs.some(r=>r.userId===currentUser.id);
  const dist=userLatLng?'<span>· '+fmtDist(distanceMeters(userLatLng,p.coor))+'</span>':'';
  const day=fmtDayShort(g.startsAt);
  const stack=rs.length?'<div class="avstack">'+rs.slice(0,4).map(r=>avatarHtml(userById(r.userId)||{id:r.userId,name:'И'},30)).join('')+'</div>':'';
  const who=mine?'Вы зовёте игроков':escapeHtml(userNameById(g.userId))+' зовёт';
  const need=who+' · '+(left>0?'нужно ещё '+left:'набрано');
  let btn;
  if(mine)btn='<button class="gc-btn mine" onclick="gcAct(event,\'cancel\',\''+g.id+'\')">Отменить</button>';
  else if(joined)btn='<button class="gc-btn ok" onclick="gcAct(event,\'leave\',\''+g.id+'\')">'+ic('check',16,2.4)+'Вы идёте</button>';
  else if(left>0)btn='<button class="gc-btn" onclick="gcAct(event,\'join\',\''+g.id+'\')">Присоединиться</button>';
  else btn='<button class="gc-btn" disabled>Мест нет</button>';
  return'<div class="gcard" style="--d:'+Math.min(i,8)*.04+'s" onclick="openGameVenue(\''+p.key+'\')">'+
    '<div class="gc-top"><span class="gc-ic" style="background:'+s.color+'">'+sportIcon(p.cat,22)+'</span>'+
    '<div class="gc-main"><div class="gc-title">'+escapeHtml(p.name)+'</div><div class="gc-sub"><span>'+escapeHtml(s.name)+'</span>'+dist+'</div></div>'+
    '<div class="gc-time"><b>'+fmtClock(g.startsAt)+'</b><span>'+escapeHtml(day==='Сегодня'||day==='Завтра'?day:new Date(g.startsAt).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'numeric'}))+'</span></div></div>'+
    (g.note?'<div class="gc-note">'+escapeHtml(g.note)+'</div>':'')+
    '<div class="gc-bottom">'+stack+'<div class="gc-need">'+need+'</div>'+btn+'</div></div>';
}

function renderGamesPage(){
  const box=document.getElementById('gamesPageList');
  if(!box||!currentUser)return;
  document.querySelectorAll('#gamesScope button').forEach(b=>b.classList.toggle('active',b.dataset.scope===GP.scope));
  document.querySelectorAll('#gamesSportChips .pill').forEach(b=>b.classList.toggle('active',b.dataset.sport===GP.sport));
  document.querySelectorAll('#gamesTimeChips .pill').forEach(b=>b.classList.toggle('active',b.dataset.time===GP.time));
  let list=GP.scope==='mine'?myGames():activeGames();
  const total=list.length;
  if(GP.sport!=='all')list=list.filter(g=>{const p=data.find(x=>x.key===g.venueKey);return p&&p.cat===GP.sport});
  if(GP.time!=='any')list=list.filter(g=>fmtDayShort(g.startsAt)===(GP.time==='today'?'Сегодня':'Завтра'));
  list.sort((a,b)=>a.startsAt-b.startsAt);
  if(!list.length){
    const create='<button class="btn btn-primary" onclick="openNewGame()">'+ic('plus',18)+' Позвать игроков</button>';
    if(total>0)box.innerHTML=emptyState('search','Ничего не найдено','Попробуйте другой вид спорта или время.');
    else if(GP.scope==='mine')box.innerHTML=emptyState('calendar','У вас пока нет игр','Позовите игроков или откликнитесь на чужую игру.',create);
    else box.innerHTML=emptyState('calendar','Пока никто не ищет игроков','Станьте первым: выберите площадку и время.',create);
    return;
  }
  box.innerHTML=list.map(gameCardHtml).join('');
}

/* кнопки внутри карточки не должны открывать площадку */
function gcAct(e,what,id){
  if(e)e.stopPropagation();
  if(what==='join')joinGame(id);
  else if(what==='leave'){if(confirm('Отменить запись на игру?'))leaveGame(id)}
  else if(what==='cancel')cancelGame(id);
}
function openGameVenue(key){const p=data.find(x=>x.key===key);if(p)focusVenue(p)}

/* ----- новая игра: сначала выбираем площадку ----- */
function openNewGame(){
  if(!currentUser)return;
  document.getElementById('pickVenueInput').value='';
  renderPickVenue();
  openModal('pickVenueModal');
}
function closePickVenue(){closeModal('pickVenueModal')}
function renderPickVenue(){
  const box=document.getElementById('pickVenueList');
  if(!box)return;
  const q=document.getElementById('pickVenueInput').value.trim().toLowerCase();
  let list=data.filter(p=>!q||p.name.toLowerCase().includes(q)||(p.typeText||'').toLowerCase().includes(q));
  if(userLatLng)list=list.slice().sort((a,b)=>distanceMeters(userLatLng,a.coor)-distanceMeters(userLatLng,b.coor));
  if(!list.length){box.innerHTML='<div class="fav-empty">Такой площадки нет</div>';return}
  box.innerHTML=list.map(p=>{
    const s=SPORT[p.cat]||SPORT.basketball;
    const d=userLatLng?' · '+fmtDist(distanceMeters(userLatLng,p.coor)):'';
    return'<button class="pick-item" onclick="pickVenue(\''+p.key+'\')"><span class="pi-ic" style="background:'+s.color+'">'+sportIcon(p.cat,20)+'</span><span style="flex:1;min-width:0"><span class="pi-n" style="display:block">'+escapeHtml(p.name)+'</span><span class="pi-s" style="display:block">'+escapeHtml(s.name+d)+'</span></span>'+ic('chev',18)+'</button>';
  }).join('');
}
function pickVenue(key){
  const p=data.find(x=>x.key===key);
  closePickVenue();
  if(!p)return;
  focusVenue(p);                       /* открывает карточку площадки на карте */
  setTimeout(()=>{
    openGameForm();                    /* и сразу форму «Позвать игроков» */
    const gb=document.getElementById('gamesBox');
    if(gb&&gb.scrollIntoView)gb.scrollIntoView({block:'center',behavior:prefersReducedMotion()?'auto':'smooth'});
  },380);
}
