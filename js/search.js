/* ========== search.js — поиск площадок с подсказками ========== */

const sInput=document.getElementById('searchInput'),sRes=document.getElementById('searchResults'),sClr=document.getElementById('searchClear');
let sHighlight=0,sItems=[];
sRes.addEventListener('mousedown',function(e){e.preventDefault()});
function hi(t,q){if(!q)return escapeHtml(t);const i=t.toLowerCase().indexOf(q);if(i===-1)return escapeHtml(t);return escapeHtml(t.slice(0,i))+'<mark>'+escapeHtml(t.slice(i,i+q.length))+'</mark>'+escapeHtml(t.slice(i+q.length))}
function distTag(p){return userLatLng?'<span class="si-dist">'+fmtDist(distanceMeters(userLatLng,p.coor))+'</span>':''}
function searchRow(p,i,q){
  const s=SPORT[p.cat];
  return '<div class="search-item'+(i===sHighlight?' sel':'')+'" role="option" onclick="selectSearch(\''+p.key+'\')"><div class="si-icon" style="background:'+s.color+'">'+sportIcon(p.cat,20)+'</div><div style="flex:1;min-width:0"><div class="si-name">'+hi(p.name,q)+'</div><div class="si-type">'+hi(p.typeText||s.name,q)+'</div></div>'+distTag(p)+'</div>';
}
function renderSearch(r,q){
  if(r.length===0){sRes.innerHTML='<div style="padding:16px;color:var(--muted);text-align:center;font-size:14px">Ничего не найдено</div>';sRes.classList.add('show');sItems=[];return}
  sItems=r;
  sRes.innerHTML=r.slice(0,12).map((p,i)=>searchRow(p,i,q)).join('');
  sRes.classList.add('show');
}
const runSearch=debounce(function(){
  const q=sInput.value.trim();
  if(q.length<1){sRes.classList.remove('show');sRes.innerHTML='';return}
  const ql=q.toLowerCase();
  const r=data.filter(p=>p.name.toLowerCase().includes(ql)||(p.typeText||'').toLowerCase().includes(ql)||(p.text&&p.text.toLowerCase().includes(ql))||(p.surface&&p.surface.toLowerCase().includes(ql)));
  r.sort((a,b)=>{const an=a.name.toLowerCase().indexOf(ql),bn=b.name.toLowerCase().indexOf(ql);if(an===-1&&bn===-1)return 0;if(an===-1)return 1;if(bn===-1)return-1;return an-bn});
  renderSearch(r,q);
},70);
sInput.addEventListener('input',function(){const q=this.value.trim();sClr.classList.toggle('visible',q.length>0);sHighlight=0;if(q.length<1){sRes.classList.remove('show');sRes.innerHTML=''}else runSearch()});
sInput.addEventListener('focus',function(){
  if(this.value.trim().length<1){
    const top=data.slice();
    if(userLatLng)top.sort((a,b)=>distanceMeters(userLatLng,a.coor)-distanceMeters(userLatLng,b.coor));
    const t4=top.slice(0,4);sItems=t4;
    sRes.innerHTML='<div class="search-eyebrow">'+(userLatLng?'Ближайшие к вам':'Площадки')+'</div>'+t4.map((p,i)=>searchRow(p,-1,'')).join('');
    sRes.classList.add('show');
  }
});
sInput.addEventListener('blur',()=>setTimeout(()=>sRes.classList.remove('show'),250));
sInput.addEventListener('keydown',function(e){
  if(!sRes.classList.contains('show')||sItems.length===0)return;
  if(e.key==='ArrowDown'){e.preventDefault();sHighlight=Math.min(sHighlight+1,sItems.length-1);updateSel()}
  else if(e.key==='ArrowUp'){e.preventDefault();sHighlight=Math.max(sHighlight-1,0);updateSel()}
  else if(e.key==='Enter'){e.preventDefault();if(sItems[sHighlight])selectSearch(sItems[sHighlight].key)}
  else if(e.key==='Escape'){sRes.classList.remove('show');sInput.blur()}
});
function updateSel(){const els=sRes.querySelectorAll('.search-item');els.forEach((el,i)=>el.classList.toggle('sel',i===sHighlight));if(els[sHighlight])els[sHighlight].scrollIntoView({block:'nearest'})}
function clearSearch(){sInput.value='';sClr.classList.remove('visible');sRes.classList.remove('show');sRes.innerHTML='';sInput.focus()}
function selectSearch(k){
  const p=data.find(d=>d.key===k);if(!p)return;
  sRes.classList.remove('show');sRes.innerHTML='';sInput.value=p.name;sClr.classList.add('visible');sInput.blur();
  focusVenue(p);
}
