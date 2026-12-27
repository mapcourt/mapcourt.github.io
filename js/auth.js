/* ========== auth.js — вход, регистрация, сессия, выход, фоновое обновление (Supabase) ========== */

function switchAuthTab(t){const l=t==='login';document.getElementById('tabLogin').classList.toggle('active',l);document.getElementById('tabRegister').classList.toggle('active',!l);document.getElementById('formLogin').classList.toggle('active',l);document.getElementById('formRegister').classList.toggle('active',!l)}
function openAuthSheet(tab){switchAuthTab(tab||'login');document.getElementById('authSheet').classList.add('show')}
function closeAuthSheet(){document.getElementById('authSheet').classList.remove('show')}
function showPrivacy(){openModal('privacyOverlay')}
function hidePrivacy(){closeModal('privacyOverlay')}
function showErr(el,m){el.querySelector('span').innerText=m;el.classList.add('show')}
function togglePwd(id,btn){const inp=document.getElementById(id),ic0=btn.querySelector('.pwd-ic');if(inp.type==='password'){inp.type='text';ic0.innerHTML=ic('eyeoff',20)}else{inp.type='password';ic0.innerHTML=ic('eye',20)}}

/* Supabase вызывает это, когда человек открыл ссылку сброса пароля из письма */
sb.auth.onAuthStateChange(async(event,session)=>{
  if(event==='PASSWORD_RECOVERY')openModal('newPassOverlay');
});
async function saveNewPassword(){
  const inp=document.getElementById('newPassword'),btn=document.getElementById('newPassBtn');
  if(inp.value.length<6){toast('Пароль минимум 6 символов','error');return}
  setBusy(btn,true,'Сохраняем…');
  const{error}=await sb.auth.updateUser({password:inp.value});
  setBusy(btn,false);
  if(error){toast('Не удалось сменить пароль: '+friendlyError(error.message),'error');return}
  inp.value='';closeModal('newPassOverlay');toast('Пароль обновлён','success');
}
async function forgotPassword(){
  const email=document.getElementById('loginEmail').value.trim().toLowerCase();
  if(!email){toast('Сначала введите email в поле выше','info');return}
  toast('Отправляем письмо…','info');
  const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:AUTH_REDIRECT_URL});
  if(error){toast(/fetch|network|timeout|abort/i.test(error.message)?friendlyError(error.message):'Не удалось отправить письмо: '+error.message,'error');return}
  toast('Письмо для сброса пароля отправлено на '+email,'success');
}
function updateSportCheckStyle(cb){cb.closest('.sport-check').classList.toggle('checked',cb.checked)}

async function doRegister(){
  const n=document.getElementById('regName').value.trim(),sn=document.getElementById('regSurname').value.trim(),e=document.getElementById('regEmail').value.trim().toLowerCase(),p=document.getElementById('regPassword').value,err=document.getElementById('regError');
  const sports=Array.from(document.querySelectorAll('#regSportsGroup input:checked')).map(c=>c.value);
  err.classList.remove('show');
  if(!n){showErr(err,'Введите имя');return}
  if(e.indexOf('@')===-1){showErr(err,'Введите корректный email');return}
  if(p.length<6){showErr(err,'Пароль минимум 6 символа');return}
  if(sports.length===0){showErr(err,'Выберите хотя бы один вид спорта');return}
  const btn=document.getElementById('regSubmitBtn');setBusy(btn,true,'Сохраняем…');
  const{data,error}=await sb.auth.signUp({email:e,password:p});
  setBusy(btn,false);btn.disabled=!document.getElementById('agreePrivacy').checked;
  if(error){showErr(err,/already/i.test(error.message)?'Email уже зарегистрирован':friendlyError(error.message));return}
  if(!data.user){showErr(err,'Не удалось создать аккаунт, попробуйте ещё раз');return}
  const profileFields={id:data.user.id,name:n,surname:sn,email:e,sports:sports,avatar_url:null,favorites:[]};
  if(!data.session){
    /* Нужно подтверждение email: сессии ещё нет, и профиль записать нельзя.
       Запоминаем поля — профиль создастся при первом входе (см. loadSessionAndEnter). */
    try{localStorage.setItem('sportmap_pending_profile',JSON.stringify(profileFields))}catch(ex){}
    toast('Проверьте почту и подтвердите email, затем войдите','info');
    switchAuthTab('login');
    return;
  }
  const{error:profErr}=await sb.from('profiles').insert(profileFields);
  if(profErr){
    /* Аккаунт уже создан, а профиль не записался. Запоминаем поля — профиль досоздастся при следующем входе. */
    try{localStorage.setItem('sportmap_pending_profile',JSON.stringify(profileFields))}catch(ex){}
    showErr(err,'Ошибка сохранения профиля: '+friendlyError(profErr.message)+'. Закройте окно и войдите — профиль создастся при входе');return;
  }
  toast('Регистрация успешна!','success');
  await loadSessionAndEnter();
}
async function doLogin(){
  const e=document.getElementById('loginEmail').value.trim().toLowerCase(),p=document.getElementById('loginPassword').value,err=document.getElementById('loginError');
  if(!e||!p){showErr(err,'Заполните все поля');return}
  const lb=document.querySelector('#formLogin .auth-submit');setBusy(lb,true,'Входим…');err.classList.remove('show');
  const{error}=await sb.auth.signInWithPassword({email:e,password:p});
  setBusy(lb,false);
  if(error){
    showErr(err,/fetch|network|timeout|abort/i.test(error.message)?friendlyError(error.message):/confirm/i.test(error.message)?'Email ещё не подтверждён — проверьте почту':'Неверный email или пароль');
    return;
  }
  toast('Добро пожаловать!','success');
  await loadSessionAndEnter();
}
async function loadSessionAndEnter(){
  const{data:{user}}=await sb.auth.getUser();
  if(!user){document.getElementById('authOverlay').classList.remove('hidden');return}
  let{data:profile,error}=await sb.from('profiles').select(PROFILE_COLS).eq('id',user.id).single();
  if((error||!profile)){
    /* Первый вход сразу после подтверждения email — создаём профиль, когда наконец есть настоящая сессия */
    let pending=null;
    try{pending=JSON.parse(localStorage.getItem('sportmap_pending_profile')||'null')}catch(ex){}
    if(pending&&pending.id===user.id){
      const{error:insErr}=await sb.from('profiles').insert(pending);
      if(!insErr){
        try{localStorage.removeItem('sportmap_pending_profile')}catch(ex){}
        const r=await sb.from('profiles').select(PROFILE_COLS).eq('id',user.id).single();
        profile=r.data;error=r.error;
      }
    }
  }
  if(error||!profile){
    document.getElementById('authOverlay').classList.remove('hidden');
    toast('Не удалось загрузить профиль. Проверьте интернет и попробуйте войти ещё раз','error');
    return;
  }
  currentUser={id:user.id,email:user.email,name:profile.name,surname:profile.surname,sports:profile.sports||[],avatar:profile.avatar_url,favorites:profile.favorites||[],friends:[],lastSeen:Date.now()};
  await enterApp(currentUser);
}

/* ----- данные: каждый запрос выполняется один раз, даже если его вызвали одновременно ----- */
function mapUsers(rows){return(rows||[]).map(p=>({id:p.id,name:p.name,surname:p.surname,sports:p.sports||[],avatar:p.avatar_url,favorites:p.favorites||[],lastSeen:p.last_seen?new Date(p.last_seen).getTime():0}))}
function refreshUsersList(){
  return dedupe('users',async()=>{
    const{data,error}=await sb.from('profiles').select(PROFILE_COLS_LITE);
    if(error)return;
    const prev=new Map(USERS.map(u=>[u.id,u.avatar]));   /* уже загруженные фото не теряем */
    USERS=mapUsers(data).map(u=>{u.avatar=(currentUser&&u.id===currentUser.id)?currentUser.avatar:prev.get(u.id);return u});
  });
}
/* лёгкое обновление «в сети»: только id и время последнего появления (без фото) */
function refreshPresence(){
  return dedupe('presence',async()=>{
    /* только те, кто был активен последние 3 минуты: остальным «в сети» всё равно не бывать */
    const since=new Date(Date.now()-180000).toISOString();
    const{data,error}=await sb.from('profiles').select('id,last_seen').gt('last_seen',since);
    if(error||!data)return;
    const byId=new Map(USERS.map(u=>[u.id,u]));let unknown=false;
    data.forEach(p=>{const u=byId.get(p.id);if(u)u.lastSeen=p.last_seen?new Date(p.last_seen).getTime():0;else unknown=true});
    if(unknown)await refreshUsersList();   /* появился новый человек — подтягиваем полный список */
  });
}
function refreshCheckins(){
  return dedupe('checkins',async()=>{
    /* берём только отметки за последние 4 часа — старые всё равно не показываются */
    const{data,error}=await sb.from('checkins').select('user_id,coor_key,created_at').gte('created_at',new Date(Date.now()-14400000).toISOString());
    if(error)return;
    CHECKINS=(data||[]).map(c=>({userId:c.user_id,coorKey:c.coor_key,time:new Date(c.created_at).getTime()}));
    cleanExpired();
  });
}
function refreshFriendData(){
  return dedupe('friends',async()=>{
    const[a,b]=await Promise.all([sb.from('friend_requests').select('*'),sb.from('friendships').select('*')]);
    if(!a.error)FRIEND_REQUESTS=(a.data||[]).map(r=>({id:r.id,from:r.from_user,to:r.to_user}));
    if(!b.error&&currentUser)currentUser.friends=(b.data||[]).map(f=>f.user_a===currentUser.id?f.user_b:f.user_a);
    await refreshChatRequests();
  });
}

async function enterApp(u){
  document.getElementById('authOverlay').classList.add('hidden');closeAuthSheet();
  ['mapTop','geoBtn','fabGroup'].forEach(id=>document.getElementById(id).classList.remove('app-hidden'));
  renderProfileBar();
  /* всё нужное грузим параллельно: так приложение открывается быстрее */
  await Promise.all([loadVenues(),loadGames(),refreshUsersList(),refreshCheckins(),refreshFriendData()]);
  FILTER.cats=new Set([defaultCategory()]);currentCat=defaultCategory();
  if(!mapInitDone)initMap();
  updateFilterCounts();applyFilters();
  updateFavBadge();updateReqBadge();
  navTo('map');
  startHeartbeat();
  if(typeof openPendingLink==='function')setTimeout(openPendingLink,350);
}
function renderProfileBar(){
  if(!currentUser)return;
  const prev=document.getElementById('settingsAvatarPreview');if(prev)prev.innerHTML=avatarHtml(currentUser,64);
  const sn=document.getElementById('settingsName');if(sn)sn.innerText=fullName(currentUser);
  const se=document.getElementById('settingsEmail');if(se)se.innerText=currentUser.email||'';
  const rm=document.getElementById('avatarRemoveBtn');if(rm)rm.style.display=currentUser.avatar?'inline-flex':'none';
  if(typeof renderProfile==='function'&&document.getElementById('profilePage').classList.contains('show'))renderProfile();
}

/* ----- фоновое обновление: один таймер, останавливается, когда приложение в фоне ----- */
let _hbBusy=false;
async function heartbeat(){
  if(!currentUser||document.hidden||_hbBusy)return;
  _hbBusy=true;
  try{
    const me=currentUser.id;
    const[,,,gamesChanged]=await Promise.all([
      sb.from('profiles').update({last_seen:new Date().toISOString()}).eq('id',me),
      refreshPresence(),refreshCheckins(),loadGames(),refreshFriendData()
    ]);
    currentUser.lastSeen=Date.now();
    updateCardPeople();
    if(gamesChanged){renderGames();syncMarkers();if(typeof refreshGameViews==='function')refreshGameViews()}
    else syncMarkers();
    updateReqBadge();updateNearCard();
    if(document.getElementById('friendsPanel').classList.contains('show')){renderFriendsList();renderRequests()}
    if(document.getElementById('chatsPage').classList.contains('show')&&typeof renderChatList==='function')loadConversations().then(renderChatList);
    if(document.getElementById('gamesPage').classList.contains('show'))renderGamesPage();
    if(chatWithId)await refreshChat();
  }catch(e){console.warn('heartbeat',e)}
  finally{_hbBusy=false}
}
function startHeartbeat(){stopHeartbeat();heartbeatTimer=setInterval(heartbeat,25000)}
function stopHeartbeat(){if(heartbeatTimer){clearInterval(heartbeatTimer);heartbeatTimer=null}}
onAppVisibility(visible=>{
  if(!currentUser)return;
  if(visible){heartbeat();startHeartbeat();if(chatWithId&&typeof startChatPoll==='function')startChatPoll()}
  else{stopHeartbeat();if(typeof stopChatPoll==='function')stopChatPoll()}
});

async function doLogout(){
  stopHeartbeat();if(typeof stopChatPoll==='function')stopChatPoll();if(typeof stopFriendsPoll==='function')stopFriendsPoll();
  if(typeof stopGroupPoll==='function'){stopGroupPoll();GRP.cur=null;document.getElementById('groupPage').classList.remove('show')}
  const uid=currentUser&&currentUser.id;
  if(uid)await sb.from('checkins').delete().eq('user_id',uid);
  await sb.auth.signOut();
  currentUser=null;chatWithId=null;CHAT_REQUESTS=[];FRIEND_REQUESTS=[];GAME_POSTS=[];GAME_RESPONSES=[];gamesSig='';CHECKINS=[];USERS=[];
  stopNavigation();clearRouteLayers();document.getElementById('routeInfoPanel').classList.remove('show');
  closeSubs();navTo('map');closeCard();closeCheckinSuccess();closeFilters();
  ['mapTop','geoBtn','fabGroup'].forEach(id=>document.getElementById(id).classList.add('app-hidden'));
  document.getElementById('nearCard').classList.remove('show');
  document.getElementById('authOverlay').classList.remove('hidden');closeAuthSheet();
  switchAuthTab('login');
  syncMarkers();toast('Вы вышли','info');
}
