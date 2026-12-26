/* ========== install.js — «Добавить на главный экран» (ненавязчиво) ========== */

const INST={deferred:null};
function _lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function _lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}

function isStandalone(){
  return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
}
function isIOS(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
/* Предлагать можно, только если: ещё не установлено, и телефон умеет (Android: системное окно, iPhone: подсказка) */
function canInstall(){
  if(isStandalone()||_lsGet('mc_installed'))return false;
  return !!INST.deferred||isIOS();
}

/* Плашка на карте: со 2-го визита, крестик прячет её на 2 недели, после 3 отказов больше не показываем */
(function countVisit(){
  try{if(!sessionStorage.getItem('mc_visit_counted')){sessionStorage.setItem('mc_visit_counted','1');_lsSet('mc_visits',String((+_lsGet('mc_visits')||0)+1))}}catch(e){}
})();
function showInstallPill(){
  const p=document.getElementById('installPill');
  if(!p)return;
  const dismissedAt=+_lsGet('mc_inst_dismiss')||0,declines=+_lsGet('mc_inst_n')||0,visits=+_lsGet('mc_visits')||0;
  p.hidden=!(canInstall()&&visits>=2&&declines<3&&Date.now()-dismissedAt>14*86400000);
}
function _refreshProfileRow(){
  if(typeof renderProfile==='function'&&document.getElementById('profilePage')&&document.getElementById('profilePage').classList.contains('show'))renderProfile();
}

async function installApp(){
  if(INST.deferred){
    const d=INST.deferred;INST.deferred=null;
    try{d.prompt();const r=await d.userChoice;if(r&&r.outcome==='accepted')installDone();else dismissInstall()}
    catch(e){dismissInstall()}
  }else if(isIOS()){hydrateIcons();openModal('installModal')}
}
function dismissInstall(){
  _lsSet('mc_inst_dismiss',String(Date.now()));_lsSet('mc_inst_n',String((+_lsGet('mc_inst_n')||0)+1));
  showInstallPill();
}
function installDone(){
  _lsSet('mc_installed','1');
  closeModal('installModal');showInstallPill();_refreshProfileRow();
}
function closeInstall(){closeModal('installModal')}

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();INST.deferred=e;showInstallPill();_refreshProfileRow()});
window.addEventListener('appinstalled',()=>installDone());
document.addEventListener('DOMContentLoaded',showInstallPill);
