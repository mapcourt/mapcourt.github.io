/* ========== chats.js — список переписок ========== */

let CONVS=[];
function loadConversations(){
  return dedupe('convs',async()=>{
    if(!currentUser)return;
    const me=currentUser.id;
    const{data,error}=await sb.from('messages').select('from_user,to_user,text,created_at').or('from_user.eq.'+me+',to_user.eq.'+me).order('created_at',{ascending:false}).limit(300);
    if(error||!data)return;
    const byPeer=new Map();
    data.forEach(m=>{const peer=m.from_user===me?m.to_user:m.from_user;if(!byPeer.has(peer))byPeer.set(peer,{peer,last:m.text,time:Date.parse(m.created_at),mine:m.from_user===me})});
    CONVS=[...byPeer.values()];
    if(CONVS.some(c=>!USERS.some(u=>u.id===c.peer)))await refreshUsersList();   /* незнакомый собеседник — подтягиваем профили */
  });
}
let _convLoaded=false;
function onChatsShow(){
  renderChatList();
  if(typeof onGroupsHook==='function')onGroupsHook();
  loadConversations().then(()=>{_convLoaded=true;if(document.getElementById('chatsPage').classList.contains('show'))renderChatList()});
}
function convTime(ms){const d=new Date(ms);return fmtDayShort(ms)==='Сегодня'?fmtClock(ms):fmtDayShort(ms)}
function renderChatList(){
  const box=document.getElementById('chatsList');
  if(!currentUser)return;
  const n=reqCount();
  let html='';
  if(n>0)html+='<button class="req-banner" onclick="openRequests()">'+ic('userplus',22)+'<span style="flex:1">Заявки и запросы на переписку</span><span class="lr-badge">'+n+'</span></button>';
  if(!_convLoaded&&CONVS.length===0){box.innerHTML=html+skeletons(3);return}
  if(CONVS.length===0){
    html+=emptyState('chat','Пока нет переписок','Найдите игроков на площадках или откликнитесь на игру, и здесь появятся ваши диалоги.','<button class="btn btn-primary" onclick="openFindFriends()">'+ic('userplus',18)+' Найти людей</button>');
    box.innerHTML=html;return;
  }
  html+='<div class="group" style="padding:0 12px">'+CONVS.map(c=>{
    const u=USERS.find(x=>x.id===c.peer);
    const name=u?fullName(u):'Игрок';
    return '<button class="chat-row" onclick="openChat(\''+c.peer+'\')"><span class="friend-avatar">'+avatarHtml(u||{id:c.peer,name:'И'},50)+(u?'<span class="online-dot'+(isOnline(u)?' on':'')+'"></span>':'')+'</span><span class="cr-main"><div class="cr-name">'+escapeHtml(name)+'</div><div class="cr-last">'+(c.mine?'Вы: ':'')+escapeHtml(c.last)+'</div></span><span class="cr-time">'+convTime(c.time)+'</span></button>';
  }).join('')+'</div>';
  box.innerHTML=html;
}
