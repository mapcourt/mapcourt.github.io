/* ========== nav.js — нижнее меню, страницы и вторичные экраны ========== */
const TAB_PAGES={games:'gamesPage',chats:'chatsPage',profile:'profilePage'};
const SUBS=['favPanel','friendsPanel','settingsPanel'];

function anySubOpen(){return SUBS.some(id=>document.getElementById(id).classList.contains('show'))||document.getElementById('chatOverlay').classList.contains('show')}
function closeSubs(){
  SUBS.forEach(id=>document.getElementById(id).classList.remove('show'));
  if(chatWithId!==null)closeChat();
  if(typeof stopFriendsPoll==='function')stopFriendsPoll();
}
function updateNav(){document.querySelectorAll('.nav-tab').forEach(b=>{const on=b.dataset.tab===activeTab;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false')})}

function navTo(tab){
  closeSubs();
  if(tab!=='map')closeCard();
  Object.keys(TAB_PAGES).forEach(t=>document.getElementById(TAB_PAGES[t]).classList.toggle('show',t===tab));
  activeTab=tab;updateNav();
  if(tab==='games'&&typeof onGamesShow==='function')onGamesShow();
  if(tab==='chats'&&typeof onChatsShow==='function')onChatsShow();
  if(tab==='profile'&&typeof onProfileShow==='function')onProfileShow();
  if(typeof updateNearCard==='function')updateNearCard();
}
