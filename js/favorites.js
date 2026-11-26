/* ========== favorites.js — избранное: кнопка, бейдж, экран ========== */

function isFavorite(k){return currentUser&&currentUser.favorites&&currentUser.favorites.includes(k)}
async function toggleFavorite(){
  if(!currentUser){toast('Войдите, чтобы добавить в избранное','info');return}
  currentUser.favorites=currentUser.favorites||[];
  const key=currentCoorKey,btn=document.getElementById('favBtn');
  const i=currentUser.favorites.indexOf(key);
  if(i===-1){currentUser.favorites.push(key);toast('Добавлено в избранное','success')}
  else{currentUser.favorites.splice(i,1);toast('Удалено из избранного','info')}
  btn.classList.toggle('active',isFavorite(key));
  btn.classList.remove('pop');void btn.offsetWidth;btn.classList.add('pop');       /* маленькая анимация звезды */
  setTimeout(()=>btn.classList.remove('pop'),500);
  syncMarkers();updateFavBadge();
  const{error}=await sb.from('profiles').update({favorites:currentUser.favorites}).eq('id',currentUser.id);
  if(error){
    /* не сохранилось — возвращаем как было, чтобы после перезапуска избранное не «пропало» неожиданно */
    const j=currentUser.favorites.indexOf(key);
    if(j===-1)currentUser.favorites.push(key);else currentUser.favorites.splice(j,1);
    btn.classList.toggle('active',isFavorite(key));
    toast(friendlyError(error.message)!==error.message?friendlyError(error.message):'Не удалось сохранить избранное','error');
    syncMarkers();updateFavBadge();
  }
}
function updateFavBadge(){
  const n=currentUser?(currentUser.favorites||[]).length:0;
  const b=document.getElementById('favBadge');if(b)b.innerText=n;
  if(typeof renderProfile==='function'&&document.getElementById('profilePage').classList.contains('show'))renderProfile();
}
function toggleFavPanel(){
  const panel=document.getElementById('favPanel');
  if(panel.classList.contains('show')){panel.classList.remove('show');return}
  if(!currentUser){toast('Войдите','info');return}
  const favs=data.filter(p=>isFavorite(p.key));
  const list=document.getElementById('favList');
  if(favs.length===0){list.innerHTML=emptyState('star','Пока ничего нет','Нажмите на звезду на карточке площадки, и она появится здесь.')}
  else{
    list.innerHTML='<div class="group">'+favs.map(p=>{
      const s=SPORT[p.cat],d=userLatLng?'<span class="lr-val">'+fmtDist(distanceMeters(userLatLng,p.coor))+'</span>':'';
      return '<button class="list-row" onclick="selectSearch(\''+p.key+'\')"><span class="lr-ic" style="background:'+s.color+';color:#fff;border-radius:50%">'+sportIcon(p.cat,20)+'</span><span class="lr-t">'+escapeHtml(p.name)+'<span style="display:block;font-size:13px;font-weight:500;color:var(--muted)">'+escapeHtml(p.typeText||s.name)+'</span></span>'+d+'<span class="lr-c">'+ic('chev',18)+'</span></button>';
    }).join('')+'</div>';
  }
  panel.classList.add('show');
}
