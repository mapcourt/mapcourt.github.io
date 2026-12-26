/* ========== profile.js — вкладка «Профиль» ========== */

function onProfileShow(){
  renderProfile();
  Promise.all([refreshFriendData(),loadGames()]).then(()=>{
    if(document.getElementById('profilePage').classList.contains('show'))renderProfile();
  });
}

function profRow(icon,title,val,onclick,valId){
  return'<button class="list-row" onclick="'+onclick+'"><span class="lr-ic">'+ic(icon,22)+'</span><span class="lr-t">'+title+'</span>'+
    (val!==''&&val!=null?'<span class="lr-val"'+(valId?' id="'+valId+'"':'')+'>'+val+'</span>':'')+
    '<span class="lr-c">'+ic('chev',18)+'</span></button>';
}

function renderProfile(){
  const box=document.getElementById('profileBody');
  if(!box||!currentUser)return;
  const me=currentUser,favN=(me.favorites||[]).length,frN=(me.friends||[]).length,gN=myGames().length,rq=reqCount();
  const sports=(me.sports||[]).filter(c=>SPORT[c]).map(sportChip).join('');
  box.innerHTML=
    '<div class="prof-hero"><button class="prof-av" onclick="document.getElementById(\'avatarFileInput\').click()" aria-label="Сменить фото">'+avatarHtml(me,96)+'<span class="cam">'+ic('camera',16)+'</span></button>'+
    '<div class="prof-name">'+escapeHtml(fullName(me))+'</div>'+
    (me.email?'<div class="me-sub">'+escapeHtml(me.email)+'</div>':'')+
    (sports?'<div class="prof-sports">'+sports+'</div>':'')+'</div>'+
    '<div class="stat-tiles"><div class="stat-tile"><b>'+gN+'</b><span>Игры</span></div><div class="stat-tile"><b>'+frN+'</b><span>Друзья</span></div><div class="stat-tile"><b>'+favN+'</b><span>Избранное</span></div></div>'+
    '<div class="group">'+
      profRow('calendar','Мои игры',gN||'','goMyGames()')+
      profRow('star','Избранные площадки',favN,'toggleFavPanel()','favBadge')+
      profRow('users','Друзья и заявки',rq?'<span class="lr-badge">'+rq+'</span>':(frN||''),'toggleFriendsPanel()')+
    '</div>'+
    '<div class="group">'+
      (typeof canInstall==='function'&&canInstall()?profRow('install','Добавить на главный экран','','installApp()'):'')+
      profRow('gear','Настройки','','toggleSettingsPanel()')+
      profRow('chat','Поддержка','','openSupport()')+
    '</div>'+
    '<div class="profile-brand"><img src="img/logo-pin.webp" alt="" width="44" height="51"><span class="wordmark wm-sm">Map<span>Court</span></span><span>Найди. Собери. Играй.</span><span style="font-size:11px;opacity:.7">Версия '+APP_VERSION+'</span></div>';
}

function goMyGames(){navTo('games');setGamesScope('mine')}
function openSupport(){
  toggleSettingsPanel();
  setTimeout(()=>{const t=document.getElementById('supportText');if(t){t.scrollIntoView({block:'center'});t.focus({preventScroll:true})}},380);
}
