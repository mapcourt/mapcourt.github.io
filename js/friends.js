/* ========== friends.js — друзья, заявки, поиск людей, «в сети» ========== */

function reqCount(){return currentUser?FRIEND_REQUESTS.filter(r=>r.to===currentUser.id).length+CHAT_REQUESTS.filter(r=>r.to===currentUser.id&&r.status==='pending').length:0}
function updateReqBadge(){
  const n=reqCount();
  const b=document.getElementById('reqBadge');b.style.display=n>0?'flex':'none';b.innerText=n;
  const t=document.getElementById('reqTabBadge');t.style.display=n>0?'flex':'none';t.innerText=n;
  if(typeof renderProfile==='function'&&document.getElementById('profilePage').classList.contains('show'))renderProfile();
  if(typeof renderChatList==='function'&&document.getElementById('chatsPage').classList.contains('show'))renderChatList();
}
function friendStatusWith(id){
  if(currentUser.friends&&currentUser.friends.includes(id))return'friends';
  if(FRIEND_REQUESTS.some(r=>r.from===currentUser.id&&r.to===id))return'sent';
  if(FRIEND_REQUESTS.some(r=>r.from===id&&r.to===currentUser.id))return'incoming';
  return'none';
}
function presenceText(u){if(isOnline(u))return'В сети';if(u&&u.lastSeen)return'Был(а) '+agoText(u.lastSeen);return'Не в сети'}
function stopFriendsPoll(){/* опрос теперь общий (heartbeat) и сам останавливается в фоне */}

function toggleFriendsPanel(tab){
  const panel=document.getElementById('friendsPanel');
  if(panel.classList.contains('show')){panel.classList.remove('show');return}
  if(!currentUser){toast('Войдите','info');return}
  panel.classList.add('show');
  switchFriendsTab(typeof tab==='string'?tab:'friends');
  /* свежие данные при открытии */
  Promise.all([refreshFriendData(),refreshPresence()]).then(()=>{if(panel.classList.contains('show')){updateReqBadge();renderFriendsList();renderRequests()}});
}
function openRequests(){toggleFriendsPanel('requests')}
function openFindFriends(){toggleFriendsPanel('find')}
function switchFriendsTab(t){
  document.querySelectorAll('.ftab').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
  ['friends','requests','find'].forEach(id=>document.getElementById('friendsTab'+id.charAt(0).toUpperCase()+id.slice(1)).classList.toggle('app-hidden',id!==t));
  if(t==='friends')renderFriendsList();
  else if(t==='requests')renderRequests();
  else{document.getElementById('findUserInput').value='';renderFindUsers()}
}
function friendRow(u,actions,sub,onclick){
  const on=isOnline(u);
  return '<div class="friend-row" '+(onclick?'onclick="'+onclick+'"':'')+'><div class="friend-avatar">'+avatarHtml(u,48)+'<span class="online-dot'+(on?' on':'')+'"></span></div><div class="friend-info"><div class="friend-name">'+escapeHtml(fullName(u))+'</div><div class="friend-sub'+(on?' on':'')+'">'+sub+'</div></div><div class="friend-actions" onclick="event.stopPropagation()">'+actions+'</div></div>';
}
function renderFriendsList(){
  const box=document.getElementById('friendsTabFriends');
  const ids=currentUser.friends||[];
  const friends=ids.map(id=>USERS.find(u=>u.id===id)).filter(Boolean);
  const tab=document.querySelector('.ftab[data-tab="friends"]');tab.textContent='Друзья'+(friends.length?' · '+friends.length:'');
  if(friends.length===0){box.innerHTML=emptyState('users','Пока нет друзей','Найдите игроков на площадках и добавьте их в друзья.','<button class="btn btn-primary" onclick="switchFriendsTab(\'find\')">'+ic('userplus',18)+' Найти людей</button>');return}
  const online=friends.filter(isOnline).slice(0,10);
  const strip=online.length?'<div class="group-title">В сети сейчас</div><div class="online-strip">'+online.map(f=>'<button class="os-item" onclick="openChat(\''+f.id+'\')"><span style="position:relative">'+avatarHtml(f,56)+'<span class="online-dot on"></span></span><span class="os-n">'+escapeHtml(f.name)+'</span></button>').join('')+'</div>':'';
  box.innerHTML=strip+'<div class="group" style="padding:0 12px">'+friends.map(f=>friendRow(f,
    '<button class="icon-act" onclick="openChat(\''+f.id+'\')" aria-label="Написать">'+ic('chat',20)+'</button><button class="icon-act remove" onclick="confirmRemoveFriend(\''+f.id+'\')" aria-label="Ещё">'+ic('dots',20)+'</button>',
    escapeHtml(presenceText(f)),"openChat('"+f.id+"')")).join('')+'</div>';
}
function renderRequests(){
  const box=document.getElementById('friendsTabRequests');
  const incoming=FRIEND_REQUESTS.filter(r=>r.to===currentUser.id);
  const chatReqs=CHAT_REQUESTS.filter(r=>r.to===currentUser.id&&r.status==='pending');
  if(incoming.length===0&&chatReqs.length===0){box.innerHTML=emptyState('check','Нет новых заявок','Здесь появятся заявки в друзья и запросы на переписку.');return}
  const chatHtml=chatReqs.map(r=>{
    const u=USERS.find(x=>x.id===r.from);if(!u)return'';
    const pv=r.preview?(r.preview.length>70?r.preview.slice(0,70)+'…':r.preview):'';
    return friendRow(u,'<button class="icon-act accept" onclick="answerChatRequest(\''+r.id+'\',true)" aria-label="Принять переписку">'+ic('check',20,2.2)+'</button><button class="icon-act decline" onclick="answerChatRequest(\''+r.id+'\',false)" aria-label="Отклонить">'+ic('x',20)+'</button>','хочет написать'+(pv?': «'+escapeHtml(pv)+'»':''),"openChat('"+u.id+"')");
  }).join('');
  const reqHtml=incoming.map(r=>{
    const u=USERS.find(x=>x.id===r.from);if(!u)return'';
    return friendRow(u,'<button class="icon-act accept" onclick="respondRequest(\''+r.id+'\',true)" aria-label="Принять">'+ic('check',20,2.2)+'</button><button class="icon-act decline" onclick="respondRequest(\''+r.id+'\',false)" aria-label="Отклонить">'+ic('x',20)+'</button>','хочет добавить вас в друзья');
  }).join('');
  box.innerHTML='<div class="group" style="padding:0 12px">'+reqHtml+chatHtml+'</div>';
}
function renderFindUsers(){
  const q=document.getElementById('findUserInput').value.trim().toLowerCase();
  const box=document.getElementById('findUserResults');
  let list=USERS.filter(u=>u.id!==currentUser.id);
  if(q)list=list.filter(u=>fullName(u).toLowerCase().includes(q));
  else list=list.slice(0,15);
  if(list.length===0){box.innerHTML=emptyState('search','Никого не найдено','Проверьте имя или фамилию.');return}
  box.innerHTML='<div class="group" style="padding:0 12px">'+list.map(u=>{
    const st=friendStatusWith(u.id);
    let action;
    if(st==='friends')action='<span class="text-act" style="display:inline-flex;align-items:center;gap:4px">'+ic('check',16,2.2)+'Друг</span>';
    else if(st==='sent')action='<span class="text-act" style="display:inline-flex;align-items:center">Отправлено</span>';
    else if(st==='incoming')action='<button class="text-act accept" onclick="acceptFrom(\''+u.id+'\')">Принять</button>';
    else action='<button class="icon-act" onclick="sendFriendRequest(\''+u.id+'\')" aria-label="Добавить в друзья">'+ic('userplus',20)+'</button>';
    return friendRow(u,'<button class="icon-act" onclick="openChat(\''+u.id+'\')" aria-label="Написать">'+ic('chat',20)+'</button>'+action,escapeHtml(sportsText(u.sports)||presenceText(u)));
  }).join('')+'</div>';
}
async function sendFriendRequest(id){
  if(FRIEND_REQUESTS.some(r=>r.from===currentUser.id&&r.to===id)){toast('Заявка уже отправлена','info');return}
  const{error}=await sb.from('friend_requests').insert({from_user:currentUser.id,to_user:id});
  if(error){toast('Не удалось отправить заявку','error');return}
  await refreshFriendData();
  toast('Заявка отправлена','success');renderFindUsers();
}
async function acceptFrom(fromId){
  const r=FRIEND_REQUESTS.find(x=>x.from===fromId&&x.to===currentUser.id);
  if(r)await respondRequest(r.id,true);
}
async function respondRequest(reqId,accept){
  const r=FRIEND_REQUESTS.find(x=>x.id===reqId);
  if(!r)return;
  if(accept){
    const ua=r.from<r.to?r.from:r.to, ub=r.from<r.to?r.to:r.from;
    const{error:fe}=await sb.from('friendships').insert({user_a:ua,user_b:ub});
    if(fe&&fe.code!=='23505'){toast('Не удалось принять заявку. Попробуйте ещё раз','error');return}
    await sb.from('friend_requests').delete().eq('id',reqId);
    toast('Теперь вы друзья!','success');
  }else{
    const{error:de}=await sb.from('friend_requests').delete().eq('id',reqId);
    if(de){toast('Не удалось отклонить заявку. Попробуйте ещё раз','error');return}
    toast('Заявка отклонена','info');
  }
  await refreshFriendData();
  updateReqBadge();renderRequests();renderFriendsList();
}
async function answerChatRequest(reqId,accept){
  const r=CHAT_REQUESTS.find(x=>x.id===reqId);
  if(!r)return;
  const{error}=await sb.from('chat_requests').update({status:accept?'accepted':'declined'}).eq('id',reqId);
  if(error){toast('Не удалось ответить на запрос. Попробуйте ещё раз','error');return}
  await refreshChatRequests();
  updateReqBadge();
  if(document.getElementById('friendsPanel').classList.contains('show'))renderRequests();
  if(accept){
    toast('Переписка открыта','success');
    if(chatWithId!==r.from)openChat(r.from);else updateChatComposer();
  }else{
    toast('Запрос отклонён','info');
    if(chatWithId===r.from)updateChatComposer();
  }
}
function confirmRemoveFriend(id){
  const u=USERS.find(x=>x.id===id);
  if(confirm('Удалить '+(u?fullName(u):'этого человека')+' из друзей?'))removeFriend(id);
}
async function removeFriend(id){
  const ua=currentUser.id<id?currentUser.id:id, ub=currentUser.id<id?id:currentUser.id;
  const{error}=await sb.from('friendships').delete().eq('user_a',ua).eq('user_b',ub);
  if(error){toast('Не удалось удалить из друзей. Попробуйте ещё раз','error');return}
  await refreshFriendData();
  toast('Удалено из друзей','info');renderFriendsList();
}
