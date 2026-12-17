const arrival=(()=>{
 const root='https://dazezhang.com/santa/';
 const picker=$('#platform'),form=$('#findAvatar'),field=$('#handleInput'),submit=$('#lookup'),notice=$('#arrivalStatus');
 const direct=$('#direct'),pin=$('#pinAvatar');
 let pinned=false,sourceKey='',restoring=false;
 let request=null,pending=0;
 const visible=()=>body.classList.contains('arriving');
 function say(message='',info=false){
  if(!visible()&&message){toast(message);return}
  notice.classList.toggle('info',info);
  notice.title=message?(language==='zh'?message:tr(info?'success':picker.value?'connectError':'invalid')):'';
  notice.textContent=notice.title;
  notice.setAttribute('aria-label',notice.title)
 }
 function quick(){
  const key=picker.value,p=platforms[key];
  const on=!!p&&!visible()&&!custom&&avatar;
  direct.hidden=!on;body.classList.toggle('quick',on);
  if(on&&(p.lookup||p.imageLink)){
   if(form.parentElement!==direct)direct.insertBefore(form,$('#moreSources'));
   form.hidden=false;
   field.placeholder=tr(field.dataset.placeholder);
   $('#directTip').hidden=true
  }else{
   if(form.parentElement!==$('#arrival')){
    $('#arrival').insertBefore(form,$('#methods'));
    if(p?.imageLink)setLinkVisible($('#useLink').getAttribute('aria-expanded')==='true'||!!field.value)
   }
   field.placeholder=field.dataset.placeholder?tr(field.dataset.placeholder):'';
   $('#directTip').hidden=false;
   if(on){
    $('#directTip').textContent=''
   }
  }
  labelControl($('#load'),tr('load'))
 }
 function stop(){
  pending++;request?.abort();request=null;
  submit.disabled=false;submit.textContent=tr('lookup');
  field.readOnly=false
 }
 function enter(){
  if(busy)return;
  finish();say();stop();body.classList.add('arriving');quick();
  layout()
 }
 function leave(){
  if(!custom)return;
  stop();say();$('#backToEdit').hidden=true;body.classList.remove('arriving','importOnly');quick();layout();renderThumbs()
 }
 function present(){
  stop();say();
  const key=picker.value,p=platforms[key],viaId=!!p?.lookup;
  $('#useLink').hidden=!p?.imageLink;
  $('#useLink').setAttribute('aria-expanded','false');
  $('#useLink').dataset.text='useLink';
  $('#useLink').textContent=tr('useLink');
  labelControl($('#useLink'),tr('useLink'));
  body.classList.toggle('lookupMode',viaId);
  $('#pickLabel').dataset.text='platform';
  $('#pickLabel').textContent=tr('platform');
  $('#askTitle').textContent=p?p.name:tr('album');
  const tip=$('#platformTip');tip.replaceChildren();
  if(p?.profile){
   const a=document.createElement('a');a.href=p.profile;a.rel='noopener noreferrer';a.target='_blank';
   a.innerHTML=icon('face');labelControl(a,tr('platform'));tip.append(' ',a)
  }
  form.hidden=!viaId;field.value='';delete field.dataset.placeholder;
  if(viaId||p?.imageLink){
   field.dataset.placeholder=p.imageLink?'useLink':key==='qq'?'qqNumber':'accountName';
   field.placeholder=tr(field.dataset.placeholder);
   field.inputMode=key==='qq'?'numeric':'text';
   field.maxLength=p.imageLink?4096:512;
   $('#lookupInfo').textContent=p.imageLink?'仅支持 '+p.name+' 的头像图片地址，直接从平台读取。':key==='qq'?'本站向腾讯请求 640 像素版，实际尺寸以返回图片为准。':'点击后会把用户名发给 '+(p.remote||'Unavatar')+' 查询公开头像。'
  }
  $('#album').classList.toggle('dark',!viaId)
 }
 function setLinkVisible(open){
  form.hidden=!open;
  $('#useLink').setAttribute('aria-expanded',String(open));
  $('#useLink').dataset.text=open?'hideLink':'useLink';
  $('#useLink').textContent=tr($('#useLink').dataset.text);
  labelControl($('#useLink'),$('#useLink').textContent);
  body.classList.toggle('lookupMode',open);$('#album').classList.toggle('dark',!open);
 }
 $('#useLink').onclick=()=>{
  stop();say();setLinkVisible(form.hidden);
  if(!form.hidden)field.focus()
 };
 for(const [key,p] of Object.entries(platforms))picker.add(new Option(p.name,key));
 const discordEntry=discordFlow.force||(!socialFlow.force&&!socialFlow.malformed&&detectPlatform('','',location.search)==='discord');
 const telegramEntry=!discordEntry&&!socialFlow.malformed&&socialFlow.force==='telegram';
 picker.value=discordEntry?'discord':telegramEntry?'telegram':'';
 body.classList.toggle('importOnly',!discordEntry);
 $('#importImage').onclick=()=>$('#upload').click();
 present();picker.onchange=()=>{
  present();
  if(picker.value&&!custom){
   body.classList.add('looking');initialize(true)
  }
 };
 const back=$('#backToEdit'),discordImport=$('#discordImport');
 if(location.protocol==='file:')discordImport.href=root+'?connect=discord';
 back.innerHTML=icon('back');
 back.onclick=()=>{++seq;leave();$('#load').focus({preventScroll:true})};
 $('#load').onclick=()=>{
  if(busy)return;
  body.classList.add('importOnly');
  enter();back.hidden=false;labelControl(back,tr('back'));
  $('#importImage').focus({preventScroll:true})
 };
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!back.hidden&&!$('dialog[open]'))back.click()
 });
 $('#moreSources').onclick=enter;
 $('#album').onclick=()=>$('#upload').click();
 $('#screenshot').onclick=()=>$('#screenFile').click();
 $('#screenFile').onchange=e=>{openCrop(e.target.files[0]);e.target.value=''};
 function fromClipboard(file){
  if(!file||$('dialog[open]'))return;
  if(!visible()||!file.type.startsWith('image/')){useFile(file);return}
  const url=URL.createObjectURL(file),img=new Image(),attempt=++seq;
  stop();img.src=url;
  img.decode().then(()=>{
   if(attempt!==seq)return;
   if(img.naturalHeight>img.naturalWidth*1.6)openCrop(file);
   else useFile(file)
  }).catch(()=>{if(attempt===seq)say('图片无法读取，请换一张。')}).finally(()=>URL.revokeObjectURL(url))
 }
 form.onsubmit=async event=>{
  event.preventDefault();
  const key=picker.value,link=avatarImageURL(key,field.value),id=parseAccount(key,field.value);
  if(!id&&!link){
   say(platforms[key]?.imageLink?'请粘贴头像图片本身的地址，个人主页链接无法取图。':key==='qq'?'请填写 5 至 12 位数字的 QQ 号。':'请检查用户名或个人主页链接。');field.focus();return
  }
  ++seq;stop();say();
  const token=pending,controller=request=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),9000);
  submit.disabled=true;submit.innerHTML=icon('clock');field.readOnly=true;
  try{
   const image=await remoteAvatar(key,id,controller.signal,link);
   if(token===pending){field.value='';await useFile(image.blob,false,image.source)}
  }catch(error){
   if(token===pending){
    if(!visible())enter();
    say(error.message==='limit'?'查询次数已达上限，请选取原图。':link?'链接可能已失效，或平台限制跨站读取。请保存图片后选取。':'暂时取不到头像，请检查账号，或直接选取原图。');
    if(link){
     const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.href=link;
     a.innerHTML=icon('image');labelControl(a,tr('album'));notice.append(' ',a)
    }
   }
  }finally{
   clearTimeout(timeout);
   if(token===pending)stop()
  }
 };
 field.addEventListener('input',()=>say());
 $('#link').onclick=async()=>{
  const url=socialFlow.share(picker.value)||(picker.value?root+'?from='+picker.value:root);
  if(navigator.share){
   try{await navigator.share({title:'gimmeahat',url});return}
   catch(e){if(e.name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(url);
   say('链接已复制',true)
  }catch{window.prompt(tr('link'),url)}
 };
 let resultURL='',shareFile=null,originalFile=null,originName='';
 const result=$('#result'),send=$('#nativeShare');
 function remember(file,source){
  originalFile=file;originName=source;sourceKey=file?picker.value:'';
  pinned=restoring;
  field.value=''
 }
 function describe(){
  quick();
  const available=!!(avatar&&custom&&originalFile);
  const connected=sourceKey&&[' 头像',' 选图'].some(suffix=>originName===platforms[sourceKey]?.name+suffix);
  pin.hidden=!(available&&sourceKey&&originName!=='截图'&&!connected&&min(face.naturalWidth,face.naturalHeight)>=200&&originalFile.size<=16*1024*1024);
  pin.setAttribute('aria-pressed',pinned);localize();
 }
 pin.onclick=async()=>{
  if(pin.hidden||pin.disabled)return;
  const key=sourceKey,photo=originalFile,save=!pinned;
  pin.disabled=true;
  try{
   await avatarStore(save?'save':'forget',key,save?{file:photo.slice(0,photo.size,photo.type),expires:Date.now()+7*86400000}:undefined);
   if(photo!==originalFile)return;
   pinned=save;pin.setAttribute('aria-pressed',pinned);localize();
   toast(save?'已在本机记住 7 天':'已清除本机记录')
  }catch{toast('浏览器未允许本地存储')}
  finally{pin.disabled=false}
 };
 async function showResult(blob,name){
  const file=new File([blob],name,{type:blob.type});
  const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||
   (navigator.maxTouchPoints>1&&navigator.platform==='MacIntel');
  let canShare=false;
  try{canShare=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
  // The OS owns photo-library access. Keep the same PNG available if the
  // chooser is dismissed or rendering outlasts transient user activation.
  if(mobile&&canShare){
   try{await navigator.share({files:[file]});return}catch{}
  }
  resultURL=URL.createObjectURL(blob);
  $('#outputTitle').textContent=tr(name==='完整试戴.png'?'full':name==='圣诞头像.png'?'save':'saveHat');
  $('#resultImg').src=resultURL;$('#fileDownload').href=resultURL;$('#fileDownload').download=name;
  $('#saveHelp').textContent=mobile||matchMedia('(pointer:coarse)').matches?tr('saveHelp'):'';
  shareFile=file;
  send.hidden=!canShare;
  result.showModal()
 }
 send.onclick=async()=>{
  try{await navigator.share({files:[shareFile]})}
  catch(e){if(e.name!=='AbortError')$('#saveHelp').textContent=tr('error')}
 };
 $('#closeResult').onclick=()=>result.close();
 result.onclose=()=>{
  $('#resultImg').removeAttribute('src');$('#fileDownload').removeAttribute('href');
  const old=resultURL;setTimeout(()=>URL.revokeObjectURL(old),60000);resultURL='';shareFile=null
 };
 async function offerLocal(key){
  const stamp=pending;
  try{
   const saved=await avatarStore('read',key);
   if(!saved?.file||!await usableAvatar(saved.file)||stamp!==pending||picker.value!==key||!visible())return;
   const button=document.createElement('button');
   button.type='button';button.innerHTML=icon('clock');labelControl(button,tr('pinAvatar'));
   button.onclick=async()=>{
    if(picker.value!==key||!visible()||saved.expires<=Date.now())return;
    restoring=true;
    try{await useFile(saved.file,false,'本机记忆')}finally{restoring=false}
   };
   notice.append(' ',button)
  }catch{}
 }
 async function initialize(selected=false){
  if(!selected&&!discordEntry&&!telegramEntry){
   if(!socialFlow.callback&&!socialFlow.force&&!socialFlow.malformed)await draft.restore();
   body.classList.remove('looking');return
  }
  const key=picker.value,platform=platforms[key];
  if(!selected&&socialFlow.malformed&&!discordFlow.callback){
   body.classList.remove('looking');enter();say('授权链接已失效，请重新打开试戴链接。');return
  }
  if(!platform){body.classList.remove('looking');return}
  let image,source,opening=false;
  try{
   if(key==='discord'){
    $('#resolving').textContent=discordFlow.callback?'正在获取 Discord 头像…':'正在连接 Discord…';
    const result=await discordFlow.get();
    if(result?.redirect){opening=true;return}
    if(result?.blob){image=result.blob;source='Discord 头像'}
    else throw Error('inactive')
   }else{
    $('#resolving').textContent=(socialFlow.callback||socialFlow.native?'正在获取 '+platform.name+' 头像…':'正在连接 '+platform.name+'…');
    const result=await socialFlow.get(key,selected);
    if(result?.redirect){opening=true;return}
    if(result?.blob){image=result.blob;source=platform.name+(result.selection?' 选图':' 头像')}
    else throw Error('inactive')
   }
   if(image&&await usableAvatar(image)){
    await useFile(image,false,source);
    if(!custom)throw Error();
   }else if(image){
    enter();say('这张头像尺寸太小，请选择清晰的原图。')
   }else leave()
  }catch(error){
   if(key==='discord'){
    enter();
    const messages={cancel:'已取消 Discord 授权。',expired:'本次授权已失效。',missing:'这个 Discord 账号没有自定义头像。',small:'Discord 头像尺寸太小，请选择原图。',inactive:'Discord 应用尚未开通，暂时无法读取当前账号。',embedded:'请在浏览器中打开此页。'};
    say(messages[error.message]||'暂时无法获取 Discord 头像。');
    if(!['inactive','small','missing','embedded'].includes(error.message)){
     const a=document.createElement('a');a.href='?connect=discord';a.innerHTML=icon('reset');labelControl(a,tr('retry'));notice.append(' ',a)
    }
   }
   else {
    enter();
    const name=platform.name;
    const off={xhs:'小红书普通链接不提供当前账号的头像。',telegram:'Telegram 自动取头像尚未开通，可试查公开头像。'};
    const messages={cancel:'已取消 '+name+' 授权。',expired:'本次授权已失效。',missing:name+' 没有返回可用的头像。',small:name+' 返回的头像太小，请选清晰原图。',inactive:off[key]||'本站尚未开通 '+name+' 授权。',embedded:'请在浏览器中打开此页。',limit:'请求过于频繁，请稍后再试。'};
    say(messages[error.message]||'暂时无法获取 '+name+' 头像。');
    if(error.message==='inactive'&&!socialFlow.callback&&!socialFlow.native)offerLocal(key);
    if(!['inactive','missing','small','embedded','limit'].includes(error.message)&&!socialFlow.native){
     const a=document.createElement('a');a.href='?connect='+key;a.innerHTML=icon('reset');labelControl(a,tr('retry'));notice.append(' ',a)
    }
   }
  }finally{
   if(!opening){restoring=false;body.classList.remove('looking');layout()}
  }
 }
 if(!authChannel.forwarding)queueMicrotask(initialize);
 return {enter,leave,visible,stop,say,fromClipboard,showResult,remember,describe}
})();
