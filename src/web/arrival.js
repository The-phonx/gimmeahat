const arrival=(()=>{
 const root='https://dazezhang.com/santa/';
 $('#resolving').textContent=tr('preparingPhoto');
 const picker=$('#platform'),form=$('#findAvatar'),field=$('#handleInput'),submit=$('#lookup'),notice=$('#arrivalStatus');
 const direct=$('#direct'),promo=$('#promoLinks');
 let request=null,pending=0;
 const visible=()=>body.classList.contains('arriving');
 let statusText='',statusKey='';
 function translateStatus(){
  notice.title=statusText?(language==='zh'?statusText:tr(statusKey)):'';
  // Keep the retry link and its listeners when switching languages.
  if(notice.firstChild?.nodeType===Node.TEXT_NODE)notice.firstChild.nodeValue=notice.title;
  else notice.textContent=notice.title;
  notice.setAttribute('aria-label',notice.title);
  const link=notice.querySelector('a');
  if(link){
   labelControl(link,tr(link.target?'album':'retry'));
   if(!link.target)link.textContent=tr('retry')
  }
 }
 $('#language').addEventListener('change',()=>{if(statusText)translateStatus()});
 function say(message='',info=false,key=info?'success':picker.value?'connectError':'invalid'){
  if(!visible()&&message){toast(message);return}
  notice.classList.toggle('info',info);
  statusText=message;statusKey=key;
  notice.replaceChildren();translateStatus()
 }
 function quick(){
  if(result.open&&resultPhoto!==face)result.close();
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
  $('#socialImports').after(promo);
  endGesture();say();stop();body.classList.add('arriving');quick();
  layout()
 }
 function leave(){
  if(!custom)return;
  // A successful import consumes the Discord entry. Reload the local project
  // next time, while a fresh Discord link still starts authorization.
  if(discordEntry){
   const url=new URL(location.href);
   if(url.hash.startsWith('#hat-return?'))url.hash='';
   for(const key of ['connect','from','utm_source','source','src']){
    if(/^(discord|dc)$/i.test(url.searchParams.get(key)?.trim()))url.searchParams.delete(key)
   }
   if(url.href!==location.href){
    try{window.history.replaceState(window.history.state,'',url.href)}catch{}
   }
  }
  $('header .actions').prepend(promo);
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
 const discordEntry=discordFlow.force||(!authChannel.reload&&!socialFlow.force&&!socialFlow.malformed&&detectPlatform('','',location.search)==='discord');
 // Keep sandbox authorization on the regular preview, with an explicit link.
 const socialEntry=!discordEntry&&!socialFlow.malformed&&(
  socialFlow.force==='telegram'||(location.pathname==='/santa/test/'&&socialFlow.force==='wechat'));
 picker.value=discordEntry?'discord':socialEntry?socialFlow.force:'';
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
  if(!file||$('dialog[open]')||body.classList.contains('looking'))return;
  if(!visible()||!file.type.startsWith('image/')){useFile(file);return}
  const url=URL.createObjectURL(file),img=new Image(),attempt=++seq;
  stop();img.src=url;
  img.decode().then(()=>{
   if(attempt!==seq)return;
   if(img.naturalHeight>img.naturalWidth*1.6)openCrop(file);
   else useFile(file)
  }).catch(()=>{if(attempt===seq)say('图片无法读取，请换一张。',false,'invalid')}).finally(()=>URL.revokeObjectURL(url))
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
 let resultURL='',shareFile=null,resultPhoto=null,returnFocus=null;
 const result=$('#result'),send=$('#nativeShare'),outside=$('#keepOutside'),download=$('#fileDownload');
 function setOutput(blob,name,mode){
  const file=new File([blob],name,{type:blob.type});
  const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||
   (navigator.maxTouchPoints>1&&navigator.platform==='MacIntel');
  let canShare=false;
  try{canShare=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
  if(resultURL)releaseURL();
  resultURL=URL.createObjectURL(blob);
  $('#outputTitle').textContent=tr(mode);
  $('#resultImg').src=resultURL;download.href=resultURL;download.download=name;
  $('#saveHelp').dataset.hint=$('#saveHelp').textContent=mobile||matchMedia('(pointer:coarse)').matches?tr('saveHelp'):'';
  shareFile=file;send.disabled=false;
  send.hidden=!canShare;
  outside.setAttribute('aria-checked',mode==='full')
 }
 function showResult(blob,name,mode,trigger,render){
  returnFocus=trigger;resultPhoto=face;
  outside.hidden=!render;outside.disabled=false;
  setOutput(blob,name,mode);
  const sizes=new Map([[mode,blob]]);
  outside.onclick=render?async function toggle(){
   const current=shareFile,expand=outside.getAttribute('aria-checked')!=='true';
   const target=expand?'full':'save';
   outside.disabled=send.disabled=true;
   download.removeAttribute('href');
   try{
    const next=sizes.get(target)||await render(expand);
    if(current!==shareFile||!result.open||resultPhoto!==face)return;
    sizes.set(target,next);
    setOutput(next,name,target)
   }catch{
    if(current===shareFile)$('#saveHelp').textContent=tr('error')
   }finally{
    if(outside.onclick===toggle&&result.open){
     outside.disabled=send.disabled=false;
     download.href=resultURL
    }
   }
  }:null;
  result.showModal()
 }
 send.onclick=async()=>{
  const file=shareFile;
  if(!file||send.disabled)return;
  send.disabled=outside.disabled=true;
  const help=$('#saveHelp');
  help.textContent=help.dataset.hint;
  try{await navigator.share({files:[file]})}
  catch(e){if(file===shareFile&&e.name!=='AbortError')help.textContent=tr('shareFailed')}
  finally{if(file===shareFile)send.disabled=outside.disabled=false}
 };
 $('#closeResult').onclick=()=>result.close();
 function releaseURL(){
  const old=resultURL;setTimeout(()=>URL.revokeObjectURL(old),60000);resultURL=''
 }
 function clearResult(){
  resultPhoto=null;outside.onclick=null;
  $('#resultImg').removeAttribute('src');$('#fileDownload').removeAttribute('href');
  releaseURL();shareFile=null
 }
 result.onclose=()=>{
  if(result.open)return;
  if(resultPhoto===face&&document.activeElement===body)returnFocus?.focus({preventScroll:true});
  returnFocus=null;clearResult()
 };
 async function initialize(selected=false,resumed=null){
  if(!selected&&authChannel.invalidReturn){
   body.classList.remove('looking');
   say(translations.expiredReturn[0],false,'expiredReturn');
   return
  }
  if(!selected&&!discordEntry&&!socialEntry){
   if(!socialFlow.callback&&!socialFlow.force&&!socialFlow.malformed)await draft.restore();
   if(resuming)return;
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
    $('#resolving').textContent=tr(resumed||discordFlow.callback?'fetchingDiscord':'connectingDiscord');
    const result=await discordFlow.get(resumed);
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
    const reason={cancel:'discordCancel',expired:'discordExpired',missing:'discordMissing',small:'discordSmall',inactive:'discordInactive',embedded:'discordEmbedded'}[error.message]||'connectError';
    $('#askTitle').after(notice);
    say(translations[reason][0],false,reason);
    if(!['inactive','small','missing','embedded'].includes(error.message)){
     const a=document.createElement('a');a.href='?connect=discord';a.textContent=tr('retry');labelControl(a,tr('retry'));notice.append(' ',a)
    }
   }
   else {
    enter();
    const name=platform.name;
    const off={xhs:'小红书普通链接不提供当前账号的头像。',telegram:'Telegram 自动取头像尚未开通，可试查公开头像。'};
    const messages={cancel:'已取消 '+name+' 授权。',expired:'本次授权已失效。',missing:name+' 没有返回可用的头像。',small:name+' 返回的头像太小，请选清晰原图。',inactive:off[key]||'本站尚未开通 '+name+' 授权。',embedded:'请在浏览器中打开此页。',limit:'请求过于频繁，请稍后再试。'};
    say(messages[error.message]||'暂时无法获取 '+name+' 头像。');
    if(!['inactive','missing','small','embedded','limit'].includes(error.message)&&!socialFlow.native){
     const a=document.createElement('a');a.href='?connect='+key;a.textContent=tr('retry');labelControl(a,tr('retry'));notice.append(' ',a)
    }
   }
  }finally{
   if(!opening){body.classList.remove('looking');layout()}
  }
 }
 let resuming=false;
 authChannel.listen(async params=>{
  if(!params){
   if(!custom){body.classList.remove('looking');say(translations.expiredReturn[0],false,'expiredReturn')}
   return
  }
  resuming=true;
  try{
   ++seq;stop();endGesture();
   body.classList.add('arriving','looking');
   body.classList.remove('importOnly');
   picker.value='discord';present();
   if(custom){back.hidden=false;labelControl(back,tr('back'))}
   await initialize(true,params)
  }finally{resuming=false}
 });
 if(!authChannel.forwarding)queueMicrotask(initialize);
 return {enter,leave,visible,stop,say,fromClipboard,showResult,quick}
})();
