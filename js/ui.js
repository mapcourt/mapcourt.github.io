/* ========== ui.js — общие интерфейсные помощники ========== */

/* Иконки в статической разметке: <span data-ic="search" data-size="20"></span> */
function hydrateIcons(root){
  (root||document).querySelectorAll('[data-ic]').forEach(el=>{
    if(el.dataset.done)return;
    el.innerHTML=ic(el.dataset.ic,+el.dataset.size||20);el.dataset.done='1';
  });
  (root||document).querySelectorAll('.pwd-ic').forEach(el=>{if(!el.dataset.done){el.innerHTML=ic('eye',20);el.dataset.done='1'}});
}

/* Шторки-модалки */
function openModal(id){const m=document.getElementById(id);if(!m)return;m.classList.add('show');m.setAttribute('aria-hidden','false')}
function closeModal(id){const m=document.getElementById(id);if(!m)return;m.classList.remove('show');m.setAttribute('aria-hidden','true')}

/* Кнопка с состоянием «идёт отправка» */
function setBusy(btn,busy,label){
  if(!btn)return;
  if(busy){btn.disabled=true;btn.dataset.label=btn.innerHTML;btn.innerHTML='<span class="spinner" style="width:18px;height:18px;border-width:2px"></span>'+(label?' '+escapeHtml(label):'')}
  else{btn.disabled=false;if(btn.dataset.label!==undefined){btn.innerHTML=btn.dataset.label;delete btn.dataset.label}}
}

/* Когда приложение уходит в фон, таймеры опроса останавливаются (экономия батареи и трафика) */
const _visHooks=[];
function onAppVisibility(fn){_visHooks.push(fn)}
document.addEventListener('visibilitychange',()=>{_visHooks.forEach(f=>{try{f(!document.hidden)}catch(e){}})});
window.addEventListener('online',()=>{toast('Связь восстановлена','success');_visHooks.forEach(f=>{try{f(true)}catch(e){}})});
window.addEventListener('offline',()=>toast('Нет связи с интернетом','error'));

/* Состояния списков */
function emptyState(icon,title,text,btn){
  return '<div class="empty"><div class="empty-ic">'+ic(icon,32)+'</div><b>'+escapeHtml(title)+'</b><p>'+escapeHtml(text)+'</p>'+(btn||'')+'</div>';
}
function skeletons(n){return Array.from({length:n||3},()=>'<div class="skel"></div>').join('')}
