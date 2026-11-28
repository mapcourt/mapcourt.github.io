/* ========== chat.js — переписка (Supabase) ========== */

let PENDING=[];                /* сообщения, которые ещё отправляются или не отправились */
let _chatSig='',_chatSeen=new Set();

function conversationWith(id){
  const base=MESSAGES.filter(m=>(m.from===currentUser.id&&m.to===id)||(m.from===id&&m.to===currentUser.id));
  const pend=PENDING.filter(p=>p.to===id).map(p=>({id:p.tmp,from:currentUser.id,to:id,text:p.text,time:p.time,state:p.state}));
  return base.concat(pend).sort((a,b)=>a.time-b.time);
}
/* Какие отношения с человеком: friend | accepted | pending_in | pending_out | declined_out | none */
function chatRelation(id){
  if(currentUser.friends&&currentUser.friends.includes(id))return'friend';
  if(typeof gamePeer==='function'&&gamePeer(id))return'accepted';   /* автор объявления и откликнувшийся */
  const rs=CHAT_REQUESTS.filter(r=>(r.from===currentUser.id&&r.to===id)||(r.from===id&&r.to===currentUser.id));
  if(rs.some(r=>r.status==='accepted'))return'accepted';
  if(rs.some(r=>r.from===id&&r.status==='pending'))return'pending_in';
  const out=rs.find(r=>r.from===currentUser.id);
  if(out&&out.status==='pending')return'pending_out';
  if(out&&out.status==='declined')return'declined_out';
  return'none';
}
async function refreshChatRequests(){
  return dedupe('chatreq',async()=>{
    const{data,error}=await sb.from('chat_requests').select('*');
    if(error)return;
    CHAT_REQUESTS=(data||[]).map(r=>({id:r.id,from:r.from_user,to:r.to_user,status:r.status,preview:''}));
    if(!currentUser)return;
    const incoming=CHAT_REQUESTS.filter(r=>r.to===currentUser.id&&r.status==='pending');
    if(incoming.length){   /* первое сообщение запроса показываем в списке заявок */
      const{data:ms}=await sb.from('messages').select('from_user,text,created_at').eq('to_user',currentUser.id).in('from_user',incoming.map(r=>r.from)).order('created_at',{ascending:true});
      incoming.forEach(r=>{const m=(ms||[]).find(x=>x.from_user===r.from);if(m)r.preview=m.text});
    }
  });
}
function updateChatComposer(){
  if(!chatWithId||!currentUser)return;
  const rel=chatRelation(chatWithId);
  const banner=document.getElementById('chatBanner'),input=document.getElementById('chatInput'),btn=document.getElementById('chatSendBtn');
  const f=USERS.find(u=>u.id===chatWithId);const nm=f?escapeHtml(fullName(f)):'Пользователь';
  const fs=friendStatusWith(chatWithId);
  const friendBtn=fs==='sent'?'<button class="chat-banner-btn" disabled>Заявка в друзья отправлена</button>':fs==='incoming'?'<button class="chat-banner-btn primary" onclick="chatAcceptFriend()">Принять в друзья</button>':'<button class="chat-banner-btn primary" onclick="chatAddFriend()">'+ic('userplus',16)+' Добавить в друзья</button>';
  const sentFirst=conversationWith(chatWithId).some(m=>m.from===currentUser.id);
  let html='',canWrite=true,ph='Написать сообщение',max=1000;
  if(rel==='none'){
    html='<div class="chat-banner-text">Вы не друзья. Добавьте в друзья или отправьте запрос на переписку: напишите первое сообщение, и '+nm+' решит, принять ли его.</div><div class="chat-banner-actions">'+friendBtn+'</div>';
    ph='Первое сообщение для запроса';max=300;
  }else if(rel==='pending_out'){
    if(sentFirst){canWrite=false;ph='Ждём ответа на запрос';html='<div class="chat-banner-text">Запрос на переписку отправлен. Продолжить можно, когда '+nm+' его примет.</div><div class="chat-banner-actions">'+friendBtn+'</div>'}
    else{ph='Первое сообщение для запроса';max=300;html='<div class="chat-banner-text">Запрос создан, но первое сообщение не отправлено. Напишите его.</div>'}
  }else if(rel==='pending_in'){
    canWrite=false;ph='Сначала примите запрос';
    html='<div class="chat-banner-text">'+nm+' хочет вам написать. Принять переписку?</div><div class="chat-banner-actions"><button class="chat-banner-btn primary" onclick="chatAnswerRequest(true)">Принять</button><button class="chat-banner-btn" onclick="chatAnswerRequest(false)">Отклонить</button></div>';
  }else if(rel==='declined_out'){
    canWrite=false;ph='Запрос отклонён';
    html='<div class="chat-banner-text">'+nm+' не принял(а) запрос на переписку. Можно отправить заявку в друзья.</div><div class="chat-banner-actions">'+friendBtn+'</div>';
  }
  if(banner.dataset.html!==html){banner.innerHTML=html;banner.dataset.html=html}
  banner.classList.toggle('app-hidden',!html);
  input.disabled=!canWrite;btn.disabled=!canWrite;input.placeholder=ph;input.maxLength=max;
}
async function chatAddFriend(){const id=chatWithId;await sendFriendRequest(id);if(chatWithId===id)updateChatComposer()}
async function chatAcceptFriend(){const id=chatWithId;await acceptFrom(id);if(chatWithId===id)updateChatComposer()}
async function chatAnswerRequest(accept){
  const r=CHAT_REQUESTS.find(x=>x.from===chatWithId&&x.to===currentUser.id&&x.status==='pending');
  if(r)await answerChatRequest(r.id,accept);
}
function startChatPoll(){stopChatPoll();chatPollTimer=setInterval(()=>{if(!document.hidden)refreshChat()},4000)}   /* пока чат открыт — новые сообщения подтягиваются сами */
function stopChatPoll(){if(chatPollTimer){clearInterval(chatPollTimer);chatPollTimer=null}}
function setChatHeader(f){
  document.getElementById('chatAvatar').innerHTML=avatarHtml(f,44);
  document.getElementById('chatName').innerText=fullName(f);
  const st=document.getElementById('chatStatus');
  st.innerText=presenceText(f);st.className='chat-status'+(isOnline(f)?' on':'');
}
async function openChat(id){
  if(!currentUser)return;
  let f=USERS.find(u=>u.id===id);
  if(!f){await refreshUsersList();f=USERS.find(u=>u.id===id)}
  if(!f){toast('Не удалось открыть переписку','error');return}
  chatWithId=id;_chatSig='';_chatSeen=new Set();
  setChatHeader(f);
  document.getElementById('chatBanner').dataset.html='';
  updateChatComposer();
  renderChatMessages(true);
  document.getElementById('chatOverlay').classList.add('show');
  refreshChat();
  startChatPoll();
}
function closeChat(){
  stopChatPoll();chatWithId=null;MESSAGES=[];
  document.getElementById('chatOverlay').classList.remove('show');
  if(document.getElementById('chatsPage').classList.contains('show')&&typeof loadConversations==='function')loadConversations().then(renderChatList);
}
function renderChatMessages(force){
  const box=document.getElementById('chatMessages');
  if(!chatWithId)return;
  const msgs=conversationWith(chatWithId);
  const sig=msgs.map(m=>m.id+':'+(m.state||'ok')).join(',');
  if(sig===_chatSig&&!force)return;       /* ничего не изменилось — не перерисовываем (нет мерцания и лишней работы) */
  _chatSig=sig;
  if(msgs.length===0){box.innerHTML='<div class="msg-empty">Пока нет сообщений. Напишите первым!</div>';return}
  const atBottom=box.scrollTop+box.clientHeight>=box.scrollHeight-40;
  const first=_chatSeen.size===0;
  let lastDay='',html='';
  msgs.forEach(m=>{
    const day=fmtDayShort(m.time);
    if(day!==lastDay){html+='<div class="msg-day">'+day+'</div>';lastDay=day}
    const mine=m.from===currentUser.id,isNew=!first&&!_chatSeen.has(m.id);
    let status='';
    if(mine){
      if(m.state==='sending')status='<span class="msg-spin" aria-label="Отправляется"></span>';
      else if(m.state==='failed')status='';
      else status=ic('check',13,2.4);
    }
    html+='<div class="msg-bubble '+(mine?'mine':'theirs')+(isNew?' new':'')+(m.state==='failed'?' failed':'')+'">'+escapeHtml(m.text)+'<div class="msg-meta">'+(m.state==='failed'?'<span class="retry" role="button" tabindex="0" onclick="retryMessage(\''+m.id+'\')">Не отправлено. Повторить</span>':'<span>'+fmtClock(m.time)+'</span>'+status)+'</div></div>';
  });
  msgs.forEach(m=>_chatSeen.add(m.id));
  box.innerHTML=html;
  if(atBottom||force||msgs.length<=1||msgs[msgs.length-1].state==='sending')box.scrollTop=box.scrollHeight;
}
let _chatSyncId=null,_chatSyncTs=null;   /* с кем и до какого времени переписка уже загружена */
async function refreshChat(force){
  if(!chatWithId||!currentUser)return;
  const id=chatWithId;
  return dedupe(force?'chat'+Date.now():'chat',async()=>{
    /* первый раз грузим всю переписку, дальше только новое (с запасом 5 секунд, дубли отсекаем по id) */
    const inc=_chatSyncId===id&&MESSAGES.length>0&&!!_chatSyncTs;
    let q=sb.from('messages').select('*').or('and(from_user.eq.'+currentUser.id+',to_user.eq.'+id+'),and(from_user.eq.'+id+',to_user.eq.'+currentUser.id+')');
    if(inc)q=q.gt('created_at',new Date(Date.parse(_chatSyncTs)-5000).toISOString());
    const[{data,error}]=await Promise.all([q.order('created_at',{ascending:true}),refreshChatRequests()]);
    if(chatWithId!==id||error)return;   /* пока грузили, чат закрыли или открыли другой */
    const rows=data||[],map=m=>({id:m.id,from:m.from_user,to:m.to_user,text:m.text,time:new Date(m.created_at).getTime()});
    if(inc){const have=new Set(MESSAGES.map(m=>m.id));rows.forEach(m=>{if(!have.has(m.id))MESSAGES.push(map(m))})}
    else MESSAGES=rows.map(map);
    _chatSyncId=id;if(rows.length)_chatSyncTs=rows[rows.length-1].created_at;
    const f=USERS.find(u=>u.id===id);if(f)setChatHeader(f);
    renderChatMessages();
    updateChatComposer();
  });
}
async function sendChatMessage(){
  const input=document.getElementById('chatInput');
  const text=input.value.trim();
  if(!text||!chatWithId||input.disabled)return;
  const to=chatWithId,rel=chatRelation(to);
  const isFirst=(rel==='none'||rel==='pending_out');   /* первое сообщение запроса на переписку */
  if(isFirst&&text.length>300){toast('Первое сообщение — не больше 300 символов','info');return}
  input.value='';
  const tmp='tmp'+Date.now()+Math.random().toString(36).slice(2,6);
  PENDING.push({tmp,to,text,time:Date.now(),state:'sending',isFirst});
  renderChatMessages();
  await deliverMessage(tmp);
}
async function deliverMessage(tmp){
  const pm=PENDING.find(x=>x.tmp===tmp);
  if(!pm)return;
  pm.state='sending';renderChatMessages();
  const to=pm.to;
  const fail=(msg)=>{pm.state='failed';if(chatWithId===to){renderChatMessages();updateChatComposer()}toast(msg,'error')};
  if(chatRelation(to)==='none'){
    const{error:re}=await sb.from('chat_requests').insert({from_user:currentUser.id,to_user:to});
    if(re){
      if(re.code==='23505'){PENDING=PENDING.filter(x=>x.tmp!==tmp);await refreshChatRequests();if(chatWithId===to){renderChatMessages(true);updateChatComposer()}toast('Вы уже отправляли запрос этому человеку','error');return}
      return fail(friendlyError(re.message)!==re.message?friendlyError(re.message):'Не удалось отправить запрос. Попробуйте ещё раз');
    }
    await refreshChatRequests();
  }
  const{error}=await sb.from('messages').insert({from_user:currentUser.id,to_user:to,text:pm.text});
  if(error)return fail(friendlyError(error.message)!==error.message?friendlyError(error.message):(pm.isFirst?'Не удалось отправить первое сообщение':'Не удалось отправить сообщение'));
  PENDING=PENDING.filter(x=>x.tmp!==tmp);
  if(pm.isFirst)toast('Запрос на переписку отправлен','success');
  if(chatWithId===to){await refreshChat(true);renderChatMessages(true)}
}
function retryMessage(tmp){deliverMessage(tmp)}
