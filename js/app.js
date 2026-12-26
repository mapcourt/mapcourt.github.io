/* ========== app.js — initialization on page load (Supabase-backed) ========== */

(async function(){
  try{
    hydrateIcons();   /* рисуем иконки в статической разметке (data-ic) */
    document.getElementById('agreePrivacy').addEventListener('change',function(){document.getElementById('regSubmitBtn').disabled=!this.checked});
    document.getElementById('loginPassword').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()});
    document.getElementById('regPassword').addEventListener('keydown',e=>{if(e.key==='Enter')doRegister()});
    /* Supabase's own client keeps the session in localStorage and refreshes tokens automatically —
       we just ask it whether someone is already logged in on this device. */
    const{data:{session}}=await sb.auth.getSession();
    if(session){await loadSessionAndEnter()}
    else{document.getElementById('authOverlay').classList.remove('hidden')}
  }catch(err){
    /* If anything fails at startup (no internet, bad config…) never leave the person on an endless
       spinner: show the login screen and log the real reason for debugging. */
    console.error('App init failed:',err);
    document.getElementById('authOverlay').classList.remove('hidden');
  }finally{
    document.getElementById('loadingOverlay').classList.add('hidden');
  }
  checkServer().then(ok=>{if(!ok)toast('Нет связи с сервером. Проверьте интернет на устройстве','error')});
})();

/* Любой ответ сервера (даже ошибка доступа) = связь есть. Нет ответа за 8 секунд = связи нет. */
async function checkServer(){
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);
  try{await fetch(SUPABASE_URL+'/auth/v1/health',{headers:{apikey:SUPABASE_KEY},signal:ctl.signal});return true}
  catch(e){return false}
  finally{clearTimeout(t)}
}

/* Быстрый запуск: кеш оболочки приложения. Только на опубликованном сайте (https):
   локально (localhost) и в Android-приложении он не нужен и мешал бы проверке. Для теста: ?sw=1 */
(function(){
  if(!('serviceWorker' in navigator))return;
  const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if(location.protocol!=='https:'&&!(local&&/[?&]sw=1/.test(location.search)))return;
  if(local&&!/[?&]sw=1/.test(location.search))return;
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
})();
