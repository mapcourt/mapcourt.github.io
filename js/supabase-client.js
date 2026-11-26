/* ========== supabase-client.js — connection to the real backend ========== */

const SUPABASE_URL='https://xfjxhuwgszhjzfbrceeb.supabase.co';
const SUPABASE_KEY='sb_publishable_8jwKTdcA7dzij76yZeo20g_XYfot2LQ';

/* Любой запрос к серверу не должен висеть бесконечно: через 15 секунд он прерывается,
   и интерфейс показывает понятную ошибку вместо вечной загрузки. */
function timeoutFetch(url,opts){
  opts=opts||{};
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),15000);
  if(opts.signal){if(opts.signal.aborted)ctl.abort();else opts.signal.addEventListener('abort',()=>ctl.abort(),{once:true})}
  return fetch(url,Object.assign({},opts,{signal:ctl.signal})).finally(()=>clearTimeout(t));
}
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{global:{fetch:timeoutFetch}});
