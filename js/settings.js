/* ========== settings.js — настройки, фото профиля, поддержка (Supabase) ========== */

function toggleSettingsPanel(){
  const panel=document.getElementById('settingsPanel');
  if(panel.classList.contains('show')){panel.classList.remove('show');return}
  renderProfileBar();
  panel.classList.add('show');
}
function onAvatarSelected(e){
  const file=e.target.files&&e.target.files[0];
  if(!file)return;
  if(!file.type.startsWith('image/')){toast('Выберите изображение','error');return}
  if(file.size>15*1024*1024){toast('Слишком большое фото (больше 15 МБ)','error');e.target.value='';return}
  const reader=new FileReader();
  reader.onload=function(ev){
    const img=new Image();
    img.onload=async function(){
      const size=160;
      const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
      const ctx=canvas.getContext('2d');
      const s=Math.min(img.width,img.height);
      ctx.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,size,size);
      const dataUrl=canvas.toDataURL('image/jpeg',0.75);
      const prevAvatar=currentUser.avatar;
      currentUser.avatar=dataUrl;
      renderProfileBar();
      const{error}=await sb.from('profiles').update({avatar_url:dataUrl}).eq('id',currentUser.id);
      if(!error){toast('Фото профиля обновлено','success');await refreshUsersList();renderProfileBar()}
      else{currentUser.avatar=prevAvatar;renderProfileBar();toast('Не удалось сохранить фото. Попробуйте ещё раз','error')}
    };
    img.onerror=()=>toast('Не удалось открыть изображение','error');
    img.src=ev.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value='';
}
async function removeAvatar(){
  if(!currentUser)return;
  currentUser.avatar=null;renderProfileBar();
  const{error}=await sb.from('profiles').update({avatar_url:null}).eq('id',currentUser.id);
  if(error){toast('Не удалось удалить фото','error');return}
  await refreshUsersList();
  toast('Фото удалено','info');
}
async function sendSupportMessage(btn){
  const ta=document.getElementById('supportText');const text=ta.value.trim();
  if(!text){toast('Введите текст сообщения','error');return}
  if(btn&&btn.disabled)return;
  setBusy(btn,true,'Отправляем…');
  const{error}=await sb.from('support_messages').insert({user_id:currentUser?currentUser.id:null,text});
  setBusy(btn,false);
  if(error){toast('Не удалось отправить сообщение','error');return}
  toast('Сообщение отправлено в поддержку','success');ta.value='';
}
