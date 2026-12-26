/* ========== groups.js — группы: список, создание, страница группы, приглашения ========== */

const GRP={list:[],loaded:false,view:'chats',cur:null,tab:'games',members:[],requests:[],games:[],resp:[],msgs:[],code:null,syncTs:null,poll:null,tick:0,adminReq:0,top:[],invite:null};
const GRP_COLORS=['#38bdf8','#1fa85a','#f26a1b','#e54848','#7c5cff','#0ea5a4','#d946ef','#d99a06'];
function _g(id){return document.getElementById(id)}
function grpColor(name){let h=0;for(const c of String(name))h=(h*31+c.charCodeAt(0))>>>0;return GRP_COLORS[h%GRP_COLORS.length]}
function grpAvatar(g,size){
  size=size||44;
  return '<span class="grp-av" style="width:'+size+'px;height:'+size+'px;background:'+grpColor(g.name)+';font-size:'+Math.round(size*.38)+'px">'+escapeHtml((g.name||'?').trim().slice(0,2).toUpperCase())+'</span>';
}
function grpPlural(n,a,b,c){const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k===1?a:k>=2&&k<=4?b:c}
function grpMembersText(n){return n+' '+grpPlural(n,'участник','участника','участников')}
function grpLink(code){return shareBase()+'?join='+encodeURIComponent(code)}
function grpErr(e){
  const m=(e&&e.message)||'';
  if(/groups limit/i.test(m))return 'Можно создать не больше 5 групп';
  if(/row-level security|violates|permission|forbidden/i.test(m))return 'Нет прав на это действие';
  return friendlyError(e);
}
function grpRole(g){return g&&g.role}
function grpIsAdmin(g){return !!g&&(g.role==='owner'||g.role==='admin')}

/* ---------- вкладка «Группы» на странице чатов ---------- */
function switchChatsView(v){
  GRP.view=v;
  document.querySelectorAll('#chatsSeg .ftab').forEach(b=>b.classList.toggle('active',b.dataset.v===v));
  _g('chatsList').classList.toggle('app-hidden',v!=='chats');
  _g('groupsList').classList.toggle('app-hidden',v!=='groups');
  if(v==='groups')onGroupsShow();
}
function onGroupsHook(){   /* вызывается при открытии вкладки «Чаты» */
  loadMyGroups().then(()=>{if(GRP.view==='groups'&&_g('chatsPage').classList.contains('show'))renderGroupsList()});
}
function onGroupsShow(){renderGroupsList();loadMyGroups().then(renderGroupsList)}
function updateGroupBadge(){
  const b=_g('grpSegBadge');if(!b)return;
  b.style.display=GRP.adminReq>0?'flex':'none';b.textContent=GRP.adminReq;
}
function loadMyGroups(){
  return dedupe('groups',async()=>{
    if(!currentUser)return;
    const{data,error}=await sb.from('group_members').select('role,groups(id,name,description,join_mode,listed,owner_id,created_at)').eq('user_id',currentUser.id);
    if(error)return;
    const rows=(data||[]).filter(r=>r.groups),ids=rows.map(r=>r.groups.id),counts={};
    if(ids.length){const{data:m}=await sb.from('group_members').select('group_id').in('group_id',ids);(m||[]).forEach(x=>{counts[x.group_id]=(counts[x.group_id]||0)+1})}
    GRP.list=rows.map(r=>Object.assign({},r.groups,{role:r.role,members:counts[r.groups.id]||1})).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    GRP.loaded=true;
    const adminIds=GRP.list.filter(grpIsAdmin).map(g=>g.id);GRP.adminReq=0;
    if(adminIds.length){const{data:rq}=await sb.from('group_requests').select('group_id').in('group_id',adminIds);GRP.adminReq=(rq||[]).length}
    updateGroupBadge();
  });
}
function renderGroupsList(){
  const box=_g('groupsList');
  if(!box||!currentUser)return;
  let html='<div class="grp-actions"><button class="btn btn-primary" onclick="openGroupCreate()">'+ic('plus',18)+' Создать группу</button><button class="btn btn-soft" onclick="openGroupsTop()">'+ic('star',18)+' Рейтинг групп</button></div>';
  if(!GRP.loaded){box.innerHTML=html+skeletons(3);return}
  if(!GRP.list.length){
    box.innerHTML=html+emptyState('users','У вас пока нет групп','Создайте группу для своей компании или вступите по ссылке-приглашению из Telegram, ВК или Instagram.');
    return;
  }
  html+='<div class="group">'+GRP.list.map(g=>'<button class="list-row grp-row" onclick="openGroup(\''+g.id+'\')">'+grpAvatar(g,46)+
    '<span class="grp-info"><span class="lr-t">'+escapeHtml(g.name)+'</span><span class="grp-sub">'+grpMembersText(g.members)+(g.role==='owner'?' · владелец':g.role==='admin'?' · админ':'')+'</span></span><span class="lr-c">'+ic('chev',18)+'</span></button>').join('')+'</div>';
  box.innerHTML=html;
}

/* ---------- создание группы ---------- */
function openGroupCreate(){
  _g('gcName').value='';_g('gcDesc').value='';_g('gcRequest').checked=true;_g('gcListed').checked=true;
  openModal('grpCreateModal');
}
function closeGroupCreate(){closeModal('grpCreateModal')}
async function submitGroupCreate(){
  const name=_g('gcName').value.trim(),btn=_g('gcSubmit');
  if(name.length<3){toast('Название: от 3 символов','error');return}
  btn.disabled=true;
  try{
    const{data,error}=await sb.rpc('create_group',{p_name:name,p_description:_g('gcDesc').value.trim(),p_join_mode:_g('gcRequest').checked?'request':'open',p_listed:_g('gcListed').checked});
    if(error)throw error;
    const row=Array.isArray(data)?data[0]:data;
    closeGroupCreate();
    await loadMyGroups();renderGroupsList();
    toast('Группа создана','success');
    if(row&&row.out_group_id)openGroup(row.out_group_id);
  }catch(e){toast(grpErr(e),'error')}
  finally{btn.disabled=false}
}

/* ---------- рейтинг групп ---------- */
function openGroupsTop(){_g('groupsTop').classList.add('show');GRP.top=[];GRP.loadedTop=false;renderGroupsTop();loadGroupsTop()}
function closeGroupsTop(){_g('groupsTop').classList.remove('show')}
async function loadGroupsTop(){
  const{data,error}=await sb.rpc('groups_top',{p_limit:30});
  if(error){toast(grpErr(error),'error');return}
  GRP.top=data||[];GRP.loadedTop=true;renderGroupsTop();
}
function renderGroupsTop(){
  const box=_g('groupsTopList');
  if(!GRP.top.length){box.innerHTML=GRP.loadedTop===false?skeletons(3):emptyState('star','Пока нет групп в рейтинге','Создайте первую группу и включите показ в рейтинге.');return}
  box.innerHTML='<div class="group">'+GRP.top.map((g,i)=>{
    let btn;
    if(g.is_member)btn='<button class="gc-btn ok" onclick="openGroupFromTop(\''+g.id+'\')">Открыть</button>';
    else if(g.requested)btn='<button class="gc-btn" disabled>Заявка отправлена</button>';
    else btn='<button class="gc-btn" onclick="joinFromTop(\''+g.id+'\')">'+(g.join_mode==='open'?'Вступить':'Подать заявку')+'</button>';
    return '<div class="list-row grp-top-row"><span class="grp-rank">'+(i+1)+'</span>'+grpAvatar(g,44)+'<span class="grp-info"><span class="lr-t">'+escapeHtml(g.name)+'</span><span class="grp-sub">'+grpMembersText(Number(g.members))+(Number(g.activity)>0?' · активность '+g.activity:'')+'</span>'+(g.description?'<span class="grp-desc">'+escapeHtml(g.description)+'</span>':'')+'</span>'+btn+'</div>';
  }).join('')+'</div>';
}
async function joinFromTop(id){
  const{data,error}=await sb.rpc('join_group',{p_group:id});
  if(error){toast(grpErr(error),'error');return}
  if(data==='joined'||data==='member'){toast('Вы в группе','success');await loadMyGroups();loadGroupsTop();renderGroupsList()}
  else if(data==='requested'){toast('Заявка отправлена. Ждите решения админа','success');loadGroupsTop()}
  else if(data==='limit')toast('Слишком много заявок. Дождитесь ответа','error');
  else toast('Группа не найдена','error');
}
function openGroupFromTop(id){closeGroupsTop();switchChatsView('groups');openGroup(id)}

/* ---------- страница группы ---------- */
async function openGroup(id){
  const g=GRP.list.find(x=>x.id===id);
  if(!g)return;
  GRP.cur=g;GRP.members=[];GRP.requests=[];GRP.games=[];GRP.resp=[];GRP.msgs=[];GRP.code=null;GRP.syncTs=null;GRP.tick=0;
  _g('grpName').textContent=g.name;_g('grpAv').innerHTML=grpAvatar(g,40);_g('grpSub').textContent=grpMembersText(g.members);
  _g('groupPage').classList.add('show');
  setGroupTab('games');renderGroupAll();
  await refreshGroup(true);
  startGroupPoll();
}
function closeGroup(){
  stopGroupPoll();GRP.cur=null;_g('groupPage').classList.remove('show');
  loadMyGroups().then(()=>{if(GRP.view==='groups')renderGroupsList()});
}
function setGroupTab(t){
  GRP.tab=t;
  document.querySelectorAll('#grpTabs .ftab').forEach(b=>b.classList.toggle('active',b.dataset.t===t));
  _g('grpPaneGames').classList.toggle('app-hidden',t!=='games');
  _g('grpPaneChat').classList.toggle('app-hidden',t!=='chat');
  _g('grpPaneMembers').classList.toggle('app-hidden',t!=='members');
  _g('grpPaneAbout').classList.toggle('app-hidden',t!=='about');
  if(t==='chat'){renderGroupChat(true)}
  if(t==='members'&&GRP.cur&&grpIsAdmin(GRP.cur))loadGroupRequests(GRP.cur.id).then(renderGroupMembers);
}
function startGroupPoll(){
  stopGroupPoll();
  GRP.poll=setInterval(()=>{
    if(!GRP.cur||document.hidden)return;
    GRP.tick++;refreshGroup(false);
  },6000);
}
function stopGroupPoll(){if(GRP.poll){clearInterval(GRP.poll);GRP.poll=null}}

async function loadGroupMembers(id){
  const{data,error}=await sb.from('group_members').select('user_id,role,joined_at').eq('group_id',id);
  if(error||!data)return;
  if(!GRP.cur||GRP.cur.id!==id)return;
  GRP.members=data;
  if(data.some(m=>!USERS.some(u=>u.id===m.user_id)))await refreshUsersList();
}
async function loadGroupRequests(id){
  if(!GRP.cur||!grpIsAdmin(GRP.cur)){GRP.requests=[];return}
  const{data,error}=await sb.from('group_requests').select('user_id,created_at').eq('group_id',id);
  if(error||!data)return;
  GRP.requests=data;
  if(data.some(m=>!USERS.some(u=>u.id===m.user_id)))await refreshUsersList();
}
async function loadGroupCode(id){
  const{data}=await sb.from('group_secrets').select('invite_code').eq('group_id',id).maybeSingle();
  if(GRP.cur&&GRP.cur.id===id)GRP.code=data?data.invite_code:null;
}
async function loadGroupGames(id){
  const since=new Date(Date.now()-2*3600*1000).toISOString();
  const{data,error}=await sb.from('group_games').select('*').eq('group_id',id).eq('status','open').gt('starts_at',since).order('starts_at',{ascending:true});
  if(error||!data)return;
  let resp=[];
  if(data.length){const r=await sb.from('group_game_responses').select('game_id,user_id').in('game_id',data.map(g=>g.id));resp=r.data||[]}
  if(!GRP.cur||GRP.cur.id!==id)return;
  GRP.games=data;GRP.resp=resp;
  const need=new Set();data.forEach(g=>need.add(g.user_id));resp.forEach(r=>need.add(r.user_id));
  if([...need].some(u=>!USERS.some(x=>x.id===u)))await refreshUsersList();
}
async function loadGroupMessages(id,full){
  const inc=!full&&GRP.syncTs&&GRP.msgs.length>0;
  let q=sb.from('group_messages').select('id,user_id,text,created_at').eq('group_id',id);
  if(inc)q=q.gt('created_at',new Date(Date.parse(GRP.syncTs)-5000).toISOString()).order('created_at',{ascending:true});
  else q=q.order('created_at',{ascending:false}).limit(200);
  const{data,error}=await q;
  if(error||!data||!GRP.cur||GRP.cur.id!==id)return;
  const rows=inc?data:data.slice().reverse();
  const map=m=>({id:m.id,user:m.user_id,text:m.text,time:Date.parse(m.created_at)});
  if(inc){const have=new Set(GRP.msgs.map(m=>m.id));rows.forEach(m=>{if(!have.has(m.id)){GRP.msgs=GRP.msgs.filter(x=>!(x.state&&x.text===m.text&&x.user===m.user_id));GRP.msgs.push(map(m))}})}
  else GRP.msgs=rows.map(map).concat(GRP.msgs.filter(x=>x.state==='sending'||x.state==='failed'));
  if(rows.length)GRP.syncTs=rows[rows.length-1].created_at;
  if(rows.some(m=>!USERS.some(u=>u.id===m.user_id)))await refreshUsersList();
}
async function refreshGroup(full){
  const g=GRP.cur;if(!g)return;const id=g.id,heavy=full||GRP.tick%5===0;
  const jobs=[loadGroupGames(id),loadGroupMessages(id,full)];
  if(heavy){jobs.push(loadGroupMembers(id));jobs.push(loadGroupRequests(id))}
  if(full)jobs.push(loadGroupCode(id));
  await Promise.all(jobs);
  if(!GRP.cur||GRP.cur.id!==id)return;
  renderGroupAll();
}
function renderGroupAll(){
  const g=GRP.cur;if(!g)return;
  const n=GRP.members.length||g.members;
  _g('grpSub').textContent=grpMembersText(n);
  const rb=_g('grpReqTabBadge');rb.style.display=GRP.requests.length?'flex':'none';rb.textContent=GRP.requests.length;
  renderGroupGames();renderGroupChat(false);renderGroupMembers();renderGroupAbout();
}

/* ----- игры группы ----- */
function renderGroupGames(){
  const box=_g('grpPaneGames'),me=currentUser.id;
  let html='<button class="btn btn-primary btn-lg grp-new-game" onclick="openGroupGame()">'+ic('plus',18)+' Создать игру для группы</button>';
  if(!GRP.games.length){box.innerHTML=html+emptyState('calendar','Пока нет игр','Игры группы видят только её участники. Создайте первую.');return}
  html+=GRP.games.map((g,i)=>{
    const p=data.find(x=>x.key===g.venue_key)||{name:'Площадка',cat:'basketball'},s=SPORT[p.cat]||SPORT.basketball;
    const rs=GRP.resp.filter(r=>r.game_id===g.id),left=Math.max(0,g.players_needed-rs.length),mine=g.user_id===me,joined=rs.some(r=>r.user_id===me);
    const t=Date.parse(g.starts_at);
    const stack=rs.length?'<div class="avstack">'+rs.slice(0,4).map(r=>avatarHtml(userById(r.user_id)||{id:r.user_id,name:'И'},30)).join('')+'</div>':'';
    let btn;
    if(mine)btn='<button class="gc-btn mine" onclick="grpCancelGame(\''+g.id+'\')">Отменить</button>';
    else if(joined)btn='<button class="gc-btn ok" onclick="grpLeaveGame(\''+g.id+'\')">'+ic('check',16,2.4)+'Вы идёте</button>';
    else if(left>0)btn='<button class="gc-btn" onclick="grpJoinGame(\''+g.id+'\')">Присоединиться</button>';
    else btn='<button class="gc-btn" disabled>Мест нет</button>';
    const who=mine?'Вы зовёте':escapeHtml(userNameById(g.user_id))+' зовёт';
    return '<div class="gcard" style="--d:'+Math.min(i,8)*.04+'s"><div class="gc-top"><span class="gc-ic" style="background:'+s.color+'">'+sportIcon(p.cat,22)+'</span><div class="gc-main"><div class="gc-title">'+escapeHtml(p.name)+'</div><div class="gc-sub"><span>'+escapeHtml(s.name)+'</span></div></div><div class="gc-time"><b>'+fmtClock(t)+'</b><span>'+escapeHtml(fmtDayShort(t))+'</span></div></div>'+
      (g.note?'<div class="gc-note">'+escapeHtml(g.note)+'</div>':'')+
      '<div class="gc-bottom">'+stack+'<div class="gc-need">'+who+' · '+(left>0?'нужно ещё '+left:'набрано')+'</div>'+btn+'</div></div>';
  }).join('');
  box.innerHTML=html;
}
async function grpJoinGame(id){
  const{error}=await sb.from('group_game_responses').insert({game_id:id,user_id:currentUser.id});
  if(error&&error.code!=='23505'){toast(grpErr(error),'error');return}
  await loadGroupGames(GRP.cur.id);renderGroupGames();
}
async function grpLeaveGame(id){
  if(!confirm('Отменить запись на игру?'))return;
  const{error}=await sb.from('group_game_responses').delete().eq('game_id',id).eq('user_id',currentUser.id);
  if(error){toast(grpErr(error),'error');return}
  await loadGroupGames(GRP.cur.id);renderGroupGames();
}
async function grpCancelGame(id){
  if(!confirm('Отменить игру для всех?'))return;
  const{error}=await sb.from('group_games').update({status:'cancelled'}).eq('id',id);
  if(error){toast(grpErr(error),'error');return}
  await loadGroupGames(GRP.cur.id);renderGroupGames();toast('Игра отменена','success');
}
function openGroupGame(){
  const sel=_g('ggVenue');
  sel.innerHTML=data.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(p=>'<option value="'+escapeHtml(p.key)+'">'+escapeHtml(p.name)+'</option>').join('');
  const days=[];for(let i=0;i<8;i++){const d=new Date();d.setDate(d.getDate()+i);days.push('<option value="'+i+'">'+(i===0?'Сегодня':i===1?'Завтра':d.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'numeric'}))+'</option>')}
  _g('ggDay').innerHTML=days.join('');
  const t=new Date(Date.now()+3600000);_g('ggTime').value=String(t.getHours()).padStart(2,'0')+':00';
  _g('ggNote').value='';_g('ggNeed').value='2';
  openModal('grpGameModal');
}
function closeGroupGame(){closeModal('grpGameModal')}
async function submitGroupGame(){
  const g=GRP.cur;if(!g)return;
  const key=_g('ggVenue').value,day=+_g('ggDay').value,tm=_g('ggTime').value;
  if(!key||!tm){toast('Выберите площадку и время','error');return}
  const [hh,mm]=tm.split(':').map(Number),d=new Date();d.setDate(d.getDate()+day);d.setHours(hh,mm,0,0);
  if(d.getTime()<Date.now()-25*60000){toast('Это время уже прошло','error');return}
  const btn=_g('ggSubmit');btn.disabled=true;
  try{
    const{error}=await sb.from('group_games').insert({group_id:g.id,venue_key:key,user_id:currentUser.id,starts_at:d.toISOString(),players_needed:+_g('ggNeed').value,note:_g('ggNote').value.trim()});
    if(error)throw error;
    closeGroupGame();await loadGroupGames(g.id);renderGroupGames();toast('Игра создана','success');
  }catch(e){toast(/violates|row-level/i.test((e&&e.message)||'')?'Нельзя создать игру: проверьте время (не больше 14 дней) и лимит 3 активных игры':grpErr(e),'error')}
  finally{btn.disabled=false}
}

/* ----- чат группы ----- */
let _grpSig='';
function renderGroupChat(force){
  const box=_g('grpMessages');if(!box||!GRP.cur)return;
  const sig=GRP.msgs.map(m=>m.id+':'+(m.state||'ok')).join(',');
  if(sig===_grpSig&&!force)return;_grpSig=sig;
  if(!GRP.msgs.length){box.innerHTML='<div class="msg-empty">Пока нет сообщений. Напишите первым!</div>';return}
  const atBottom=box.scrollTop+box.clientHeight>=box.scrollHeight-40,me=currentUser.id;
  let last='',html='';
  GRP.msgs.forEach(m=>{
    const day=fmtDayShort(m.time);if(day!==last){html+='<div class="msg-day">'+escapeHtml(day)+'</div>';last=day}
    const mine=m.user===me;
    html+='<div class="msg-bubble '+(mine?'mine':'theirs')+(m.state==='failed'?' failed':'')+'">'+(mine?'':'<div class="msg-name">'+escapeHtml(userNameById(m.user))+'</div>')+escapeHtml(m.text)+
      '<div class="msg-meta">'+(m.state==='failed'?'<span class="retry" role="button" tabindex="0" onclick="retryGroupMessage(\''+m.id+'\')">Не отправлено. Повторить</span>':'<span>'+fmtClock(m.time)+'</span>'+(mine?(m.state==='sending'?'<span class="msg-spin"></span>':ic('check',13,2.4)):''))+'</div></div>';
  });
  box.innerHTML=html;
  if(atBottom||force||GRP.msgs[GRP.msgs.length-1].state==='sending')box.scrollTop=box.scrollHeight;
}
let _grpSending=false;
async function sendGroupMessage(){
  const inp=_g('grpInput'),text=inp.value.trim(),g=GRP.cur;
  if(!text||!g)return;
  inp.value='';
  const m={id:'tmp'+Date.now(),user:currentUser.id,text:text,time:Date.now(),state:'sending'};
  GRP.msgs.push(m);renderGroupChat(true);
  deliverGroupMessage(m,g.id);
}
async function deliverGroupMessage(m,gid){
  m.state='sending';
  const{data,error}=await sb.from('group_messages').insert({group_id:gid,user_id:currentUser.id,text:m.text}).select('id,created_at').maybeSingle();
  if(error){m.state='failed';renderGroupChat(true);return}
  if(data){m.id=data.id;m.time=Date.parse(data.created_at);GRP.syncTs=GRP.syncTs&&Date.parse(GRP.syncTs)>m.time?GRP.syncTs:data.created_at}
  delete m.state;renderGroupChat(true);
}
function retryGroupMessage(id){const m=GRP.msgs.find(x=>x.id===id);if(m&&GRP.cur)deliverGroupMessage(m,GRP.cur.id)}

/* ----- участники ----- */
function renderGroupMembers(){
  const box=_g('grpPaneMembers'),g=GRP.cur;if(!box||!g)return;
  const me=currentUser.id,admin=grpIsAdmin(g),owner=g.role==='owner';
  let html='';
  if(admin&&GRP.requests.length){
    html+='<div class="grp-section">Заявки на вступление</div><div class="group">'+GRP.requests.map(r=>{
      const u=userById(r.user_id)||{id:r.user_id,name:'Игрок'};
      return '<div class="list-row">'+avatarHtml(u,40)+'<span class="lr-t">'+escapeHtml(fullName(u))+'</span><button class="gc-btn" onclick="reviewGroupRequest(\''+r.user_id+'\',true)">Принять</button><button class="gc-btn mine" onclick="reviewGroupRequest(\''+r.user_id+'\',false)">Отклонить</button></div>';
    }).join('')+'</div>';
  }
  const order={owner:0,admin:1,member:2};
  const ms=GRP.members.slice().sort((a,b)=>order[a.role]-order[b.role]);
  html+='<div class="grp-section">'+grpMembersText(ms.length)+'</div><div class="group">'+ms.map(m=>{
    const u=userById(m.user_id)||{id:m.user_id,name:'Игрок'};
    const tag=m.role==='owner'?'<span class="grp-tag">Владелец</span>':m.role==='admin'?'<span class="grp-tag">Админ</span>':'';
    let act='';
    if(m.user_id!==me&&m.role!=='owner'){
      if(owner&&m.role==='member')act+='<button class="gc-btn" onclick="setMemberRole(\''+m.user_id+'\',\'admin\')">Сделать админом</button>';
      if(owner&&m.role==='admin')act+='<button class="gc-btn" onclick="setMemberRole(\''+m.user_id+'\',\'member\')">Снять админа</button>';
      if(owner||(admin&&m.role==='member'))act+='<button class="gc-btn mine" onclick="removeMember(\''+m.user_id+'\')">Убрать</button>';
    }
    return '<div class="list-row grp-mem">'+avatarHtml(u,40)+'<span class="grp-info"><span class="lr-t">'+escapeHtml(fullName(u))+(m.user_id===me?' (вы)':'')+'</span>'+tag+'</span>'+act+'</div>';
  }).join('')+'</div>';
  box.innerHTML=html;
}
async function reviewGroupRequest(uid,accept){
  const{error}=await sb.rpc('review_group_request',{p_group:GRP.cur.id,p_user:uid,p_accept:accept});
  if(error){toast(grpErr(error),'error');return}
  await Promise.all([loadGroupMembers(GRP.cur.id),loadGroupRequests(GRP.cur.id)]);
  renderGroupAll();loadMyGroups();
  toast(accept?'Участник принят':'Заявка отклонена','success');
}
async function removeMember(uid){
  if(!confirm('Убрать участника из группы?'))return;
  const{error}=await sb.from('group_members').delete().eq('group_id',GRP.cur.id).eq('user_id',uid);
  if(error){toast(grpErr(error),'error');return}
  await loadGroupMembers(GRP.cur.id);renderGroupAll();
}
async function setMemberRole(uid,role){
  const{error}=await sb.from('group_members').update({role:role}).eq('group_id',GRP.cur.id).eq('user_id',uid);
  if(error){toast(grpErr(error),'error');return}
  await loadGroupMembers(GRP.cur.id);renderGroupAll();
}

/* ----- о группе, ссылка-приглашение ----- */
function renderGroupAbout(){
  const box=_g('grpPaneAbout'),g=GRP.cur;if(!box||!g)return;
  const admin=grpIsAdmin(g),link=GRP.code?grpLink(GRP.code):'';
  let html='<div class="grp-about">'+(g.description?'<p class="grp-desc-full">'+escapeHtml(g.description)+'</p>':'<p class="grp-desc-full muted">Описание не добавлено</p>')+
    '<div class="grp-facts"><span>'+ic('users',16)+' '+grpMembersText(GRP.members.length||g.members)+'</span><span>'+ic('shield',16)+' '+(g.join_mode==='open'?'Вступление по ссылке':'Вступление по заявке')+'</span><span>'+ic('star',16)+' '+(g.listed?'В рейтинге групп':'Скрыта из рейтинга')+'</span></div></div>';
  html+='<div class="grp-section">Пригласить друзей</div><div class="grp-invite">'+(link?'<input type="text" class="input" readonly id="grpLinkInput" value="'+escapeHtml(link)+'" onfocus="this.select()"><div class="grp-invite-btns"><button class="btn btn-primary" onclick="shareGroup()">'+ic('share',18)+' Поделиться</button><button class="btn btn-soft" onclick="copyGroupLink()">'+ic('copy',18)+' Скопировать</button></div>':'<div class="muted">Ссылка загружается…</div>')+
    '<div class="f-hint">Отправьте ссылку в чат Telegram, ВК или Instagram. Человек увидит описание группы, зарегистрируется и сразу попадёт в неё'+(g.join_mode==='open'?'.':' (или подаст заявку).')+'</div>'+
    (admin?'<button class="btn btn-soft" onclick="rotateGroupInvite()">Сменить ссылку (старая перестанет работать)</button>':'')+'</div>';
  html+='<div class="group" style="margin-top:16px">'+(g.role==='owner'?'<button class="list-row danger" onclick="deleteGroup()"><span class="lr-t">Удалить группу</span></button>':'<button class="list-row danger" onclick="leaveGroup()"><span class="lr-t">Выйти из группы</span></button>')+'</div>';
  box.innerHTML=html;
}
function shareGroup(){
  const g=GRP.cur;if(!g||!GRP.code){toast('Ссылка ещё загружается','error');return}
  shareLink('MapCourt: '+g.name,'Присоединяйся к группе «'+g.name+'» в MapCourt: игры, площадки и чат.',grpLink(GRP.code));
}
async function copyGroupLink(){
  if(!GRP.code)return;
  try{await navigator.clipboard.writeText(grpLink(GRP.code));toast('Ссылка скопирована','success')}
  catch(e){const i=_g('grpLinkInput');if(i){i.select();toast('Скопируйте ссылку вручную','error')}}
}
async function rotateGroupInvite(){
  if(!confirm('Старая ссылка перестанет работать. Продолжить?'))return;
  const{data,error}=await sb.rpc('rotate_group_invite',{p_group:GRP.cur.id});
  if(error){toast(grpErr(error),'error');return}
  GRP.code=data;renderGroupAbout();toast('Новая ссылка создана','success');
}
async function leaveGroup(){
  if(!confirm('Выйти из группы?'))return;
  const{error}=await sb.from('group_members').delete().eq('group_id',GRP.cur.id).eq('user_id',currentUser.id);
  if(error){toast(grpErr(error),'error');return}
  closeGroup();toast('Вы вышли из группы','success');
}
async function deleteGroup(){
  if(!confirm('Удалить группу вместе с чатом и играми? Это нельзя отменить.'))return;
  const{error}=await sb.from('groups').delete().eq('id',GRP.cur.id);
  if(error){toast(grpErr(error),'error');return}
  closeGroup();toast('Группа удалена','success');
}

/* ---------- приглашение по ссылке ---------- */
async function groupPreview(code){
  const{data,error}=await sb.rpc('group_preview',{p_code:code});
  return error?null:data;
}
/* до входа: показываем на экране входа, куда зовут (снимает страх перед ссылкой) */
async function showAuthInvite(){
  let pend=null;try{pend=JSON.parse(sessionStorage.getItem(PENDING_KEY)||'null')}catch(e){}
  if(!pend||pend.t!=='j')return;
  const box=_g('authInvite');if(!box)return;
  const p=await groupPreview(pend.k);
  if(!p){box.hidden=false;box.innerHTML='<div class="ai-title">Ссылка устарела</div><div class="ai-sub">Попросите прислать новую. Вы всё равно можете зарегистрироваться.</div>';return}
  box.hidden=false;
  box.innerHTML='<div class="ai-top">'+grpAvatar(p,44)+'<div><div class="ai-kicker">Вас позвали в группу</div><div class="ai-title">'+escapeHtml(p.name)+'</div></div></div>'+
    (p.description?'<div class="ai-desc">'+escapeHtml(p.description)+'</div>':'')+
    '<div class="ai-sub">'+grpMembersText(Number(p.members))+(Number(p.games)>0?' · '+p.games+' '+grpPlural(Number(p.games),'игра','игры','игр')+' впереди':'')+(p.owner_name?' · создал(а) '+escapeHtml(p.owner_name):'')+'</div>'+
    '<div class="ai-safe">'+ic('shield',15)+' Бесплатно. Мы ничего не публикуем от вашего имени и не шлём рассылки.</div>';
}
/* после входа: окно «Вступить в группу» */
async function openGroupInvite(code){
  const p=await groupPreview(code);
  if(!p){toast('Ссылка-приглашение устарела','error');return}
  GRP.invite={code:code,p:p};
  const open=p.join_mode==='open';
  _g('grpInviteBody').innerHTML='<div class="inv-card">'+grpAvatar(p,64)+'<div class="inv-name">'+escapeHtml(p.name)+'</div><div class="inv-sub">'+grpMembersText(Number(p.members))+(p.owner_name?' · создал(а) '+escapeHtml(p.owner_name):'')+'</div>'+(p.description?'<div class="inv-desc">'+escapeHtml(p.description)+'</div>':'')+'</div>'+
    '<div class="f-hint">'+(p.is_member?'Вы уже в этой группе.':open?'Группа открытая: вы сразу станете участником.':'Админ рассмотрит вашу заявку, это обычно быстро.')+'</div>';
  _g('grpInviteBtn').textContent=p.is_member?'Открыть группу':open?'Вступить':'Подать заявку';
  openModal('grpInviteModal');
}
function closeGroupInvite(){closeModal('grpInviteModal')}
async function acceptGroupInvite(){
  const inv=GRP.invite;if(!inv)return;
  const btn=_g('grpInviteBtn');btn.disabled=true;
  try{
    const{data,error}=await sb.rpc('join_group',{p_code:inv.code});
    if(error)throw error;
    closeGroupInvite();
    if(data==='joined'||data==='member'){
      await loadMyGroups();navTo('chats');switchChatsView('groups');
      const g=GRP.list.find(x=>x.id===inv.p.id);if(g)openGroup(g.id);
      if(data==='joined')toast('Вы в группе','success');
    }else if(data==='requested')toast('Заявка отправлена. Админ скоро ответит','success');
    else if(data==='limit')toast('Слишком много неотвеченных заявок','error');
    else toast('Ссылка устарела','error');
  }catch(e){toast(grpErr(e),'error')}
  finally{btn.disabled=false}
}
document.addEventListener('DOMContentLoaded',()=>{setTimeout(showAuthInvite,50)});
