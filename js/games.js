/* ========== games.js — объявления «ищу игроков» на площадке ========== */
const GAME_EXPIRE_MS=2*3600*1000;   /* объявление исчезает через 2 часа после начала игры */

function userNameById(id){
  const u=USERS.find(x=>x.id===id);
  if(u)return fullName(u);
  if(currentUser&&currentUser.id===id)return fullName(currentUser);
  return'Игрок';
}
function userById(id){return USERS.find(x=>x.id===id)||(currentUser&&currentUser.id===id?currentUser:null)}
function gamesForVenue(key){
  const now=Date.now();
  return GAME_POSTS.filter(g=>g.venueKey===key&&g.status==='open'&&g.startsAt+GAME_EXPIRE_MS>now).sort((a,b)=>a.startsAt-b.startsAt);
}
function gameResponses(id){return GAME_RESPONSES.filter(r=>r.postId===id)}

/* true, если с этим человеком связаны одной игрой (автор ↔ откликнувшийся): им разрешена переписка */
function gamePeer(id){
  if(!currentUser)return false;
  const me=currentUser.id;
  return GAME_POSTS.some(g=>(g.userId===me&&GAME_RESPONSES.some(r=>r.postId===g.id&&r.userId===id))||(g.userId===id&&GAME_RESPONSES.some(r=>r.postId===g.id&&r.userId===me)));
}

/* Загружает объявления и отклики. Возвращает true, если что-то изменилось. */
async function loadGames(){
  if(!currentUser)return false;
  return dedupe('games',async()=>{
    const since=new Date(Date.now()-3*86400000).toISOString();
    const{data:posts,error}=await sb.from('game_posts').select('*').gt('starts_at',since).order('starts_at',{ascending:true});
    if(error)return false;
    const np=(posts||[]).map(g=>({id:g.id,venueKey:g.venue_key,userId:g.user_id,startsAt:new Date(g.starts_at).getTime(),need:g.players_needed,note:g.note||'',status:g.status}));
    let nr=[];
    if(np.length){
      const{data:rs}=await sb.from('game_responses').select('*').in('post_id',np.map(g=>g.id));
      nr=(rs||[]).map(r=>({id:r.id,postId:r.post_id,userId:r.user_id}));
    }
    const sig=JSON.stringify([np.map(g=>[g.id,g.status,g.need]),nr.map(r=>r.id)]);
    const changed=sig!==gamesSig;
    gamesSig=sig;GAME_POSTS=np;GAME_RESPONSES=nr;
    return changed;
  });
}

function fmtGameTime(ms){
  const d=fmtDayShort(ms);
  return(d==='Сегодня'||d==='Завтра'?d:new Date(ms).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'numeric'}))+', '+fmtClock(ms);
}
/* обновляет всё, где показываются игры */
function refreshGameViews(){
  renderGames();syncMarkers();
  if(document.getElementById('gamesPage').classList.contains('show'))renderGamesPage();
  if(document.getElementById('profilePage').classList.contains('show')&&typeof renderProfile==='function')renderProfile();
}

function renderGames(){
  const box=document.getElementById('gamesList');
  if(!box)return;
  if(!currentUser||!currentCoorKey){box.innerHTML='';return}
  const list=gamesForVenue(currentCoorKey);
  const gc=document.getElementById('gamesCount');if(gc)gc.textContent=list.length?list.length:'';
  if(!list.length){box.innerHTML='<div class="games-empty">Пока никто не ищет игроков. Позовите первым!</div>';return}
  box.innerHTML=list.map(g=>{
    const rs=gameResponses(g.id),left=Math.max(0,g.need-rs.length);
    const mine=g.userId===currentUser.id,joined=rs.some(r=>r.userId===currentUser.id);
    const names=rs.map(r=>{
      const nm=escapeHtml(userNameById(r.userId));
      return mine?'<button class="game-player" onclick="openChat(\''+r.userId+'\')">'+nm+'</button>':'<span class="game-player">'+nm+'</span>';
    }).join('');
    let actions='';
    const shareBtn='<button class="game-btn" onclick="shareGame(\''+g.id+'\')">'+ic('share',16)+'Позвать друзей</button>';
    if(mine)actions=shareBtn+'<button class="game-btn danger" onclick="cancelGame(\''+g.id+'\')">Отменить игру</button>';
    else if(joined)actions='<button class="game-btn ok" onclick="leaveGame(\''+g.id+'\')">'+ic('check',16,2.4)+'Вы идёте</button><button class="game-btn" onclick="openChat(\''+g.userId+'\')">'+ic('chat',16)+'Написать автору</button>'+shareBtn;
    else actions=(left>0?'<button class="game-btn primary" onclick="joinGame(\''+g.id+'\')">Откликнуться</button>':'<button class="game-btn" disabled>Мест нет</button>')+'<button class="game-btn" onclick="shareGame(\''+g.id+'\')" aria-label="Поделиться игрой">'+ic('share',16)+'</button>';
    return'<div class="game-item"><div class="game-top"><span class="game-time">'+fmtGameTime(g.startsAt)+'</span><span class="game-left">'+(left>0?'нужно ещё '+left:'набрано')+'</span></div>'+
      '<div class="game-author">'+(mine?'Вы зовёте игроков':escapeHtml(userNameById(g.userId))+' зовёт игроков')+'</div>'+
      (g.note?'<div class="game-note">'+escapeHtml(g.note)+'</div>':'')+
      (names?'<div class="game-players">'+ic('users',14)+names+'</div>':'')+
      '<div class="game-actions">'+actions+'</div></div>';
  }).join('');
}

function openGameForm(){
  if(!currentUser||!currentCoorKey)return;
  const sel=document.getElementById('gameDay');
  sel.innerHTML='';
  for(let i=0;i<7;i++){
    const d=new Date();d.setDate(d.getDate()+i);
    const lab=i===0?'Сегодня':i===1?'Завтра':d.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'numeric'});
    sel.insertAdjacentHTML('beforeend','<option value="'+i+'">'+escapeHtml(lab)+'</option>');
  }
  const t=new Date(Date.now()+3600*1000);t.setMinutes(0,0,0);          /* ближайший целый час */
  sel.value=(t.getDate()!==new Date().getDate())?'1':'0';              /* после 23:00 ближайший час — уже завтра */
  document.getElementById('gameTime').value=String(t.getHours()).padStart(2,'0')+':00';
  document.getElementById('gamePlayers').value='2';
  document.getElementById('gameNote').value='';
  document.getElementById('gameForm').classList.add('show');
  document.getElementById('gamesAddBtn').style.display='none';
}
function closeGameForm(){
  const f=document.getElementById('gameForm'),b=document.getElementById('gamesAddBtn');
  if(f)f.classList.remove('show');
  if(b)b.style.display='';
}
async function submitGame(){
  if(!currentUser||!currentCoorKey)return;
  const tm=document.getElementById('gameTime').value;
  if(!tm){toast('Укажите время','error');return}
  const[hh,mm]=tm.split(':').map(Number);
  const d=new Date();d.setDate(d.getDate()+(+document.getElementById('gameDay').value));d.setHours(hh,mm,0,0);
  if(d.getTime()<Date.now()-20*60000){toast('Это время уже прошло — выберите другое','error');return}
  const need=Math.max(1,Math.min(20,+document.getElementById('gamePlayers').value||2));
  const note=document.getElementById('gameNote').value.trim().slice(0,200);
  const btn=document.getElementById('gameSubmit');
  setBusy(btn,true,'Публикуем…');
  const{error}=await sb.from('game_posts').insert({venue_key:currentCoorKey,user_id:currentUser.id,starts_at:d.toISOString(),players_needed:need,note});
  setBusy(btn,false);
  if(error){toast(friendlyError(error.message)!==error.message?friendlyError(error.message):'Не удалось опубликовать. Можно держать не больше 3 активных объявлений','error');return}
  toast('Объявление опубликовано','success');
  closeGameForm();await loadGames();refreshGameViews();
}
async function joinGame(id){
  if(!currentUser)return;
  const{error}=await sb.from('game_responses').insert({post_id:id,user_id:currentUser.id});
  if(error){toast(error.code==='23505'?'Вы уже откликнулись':friendlyError(error.message)!==error.message?friendlyError(error.message):'Не удалось откликнуться: возможно, места уже закончились','error');await loadGames();refreshGameViews();return}
  toast('Вы записаны на игру','success');
  await loadGames();refreshGameViews();
}
async function leaveGame(id){
  if(!currentUser)return;
  const{error}=await sb.from('game_responses').delete().eq('post_id',id).eq('user_id',currentUser.id);
  if(error){toast('Не удалось отменить запись. Попробуйте ещё раз','error');return}
  toast('Вы больше не в списке','info');
  await loadGames();refreshGameViews();
}
async function cancelGame(id){
  if(!currentUser)return;
  if(!confirm('Отменить игру? Откликнувшиеся её больше не увидят.'))return;
  const{error}=await sb.from('game_posts').update({status:'cancelled'}).eq('id',id);
  if(error){toast('Не удалось отменить игру. Попробуйте ещё раз','error');return}
  toast('Игра отменена','info');
  await loadGames();refreshGameViews();
}
