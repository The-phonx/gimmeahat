// Providers have a single registered callback. Bind a test return to the
// exact state and channel. Never store the authorization code or avatar.
const authChannel=(()=>{
 const paths=['/santa/test/','/santa/test/beta.html'],key='santa-auth-return';
 // Mobile browsers may recreate the tab between the callback and the test
 // page. Keep only the routing ticket for the lifetime of the Discord flow.
 const backup='__Host-SantaReturn=';
 function backupTicket(ticket){
  try{
   const value=ticket?encodeURIComponent(JSON.stringify(ticket)):'';
   document.cookie=backup+value+'; Path=/; Secure; SameSite=Lax; Max-Age='+(ticket?600:0)
  }catch{}
 }
 function remember(state){
  const ticket=paths.includes(location.pathname)?{path:location.pathname,state,until:Date.now()+600000}:null;
  if(state.startsWith('sdc-'))backupTicket(ticket);
  try{
   sessionStorage.removeItem(key);
   if(ticket)sessionStorage.setItem(key,JSON.stringify(ticket))
  }catch{}
 }
 const testPage=paths.includes(location.pathname);
 const hasReturn=()=>testPage&&location.hash.startsWith('#hat-return?');
 // Mobile browsers can deliver the fragment to a resumed editor without
 // loading a document. Re-enter the same validated startup path once.
 const initialReturn=hasReturn();
 let reloading=false;
 function resume(){
  if(!reloading&&hasReturn()){
   reloading=true;
   location.reload()
  }
 }
 if(testPage){
  window.addEventListener('hashchange',resume);
  window.addEventListener('pageshow',event=>{if(event.persisted)resume()})
 }
 let forwarding=false,invalidReturn=initialReturn,discordParams=null;
 let ticket;
 try{ticket=JSON.parse(sessionStorage.getItem(key))}catch{}
 if(initialReturn&&!ticket){
  try{
   const value=document.cookie.split(/; */).find(v=>v.startsWith(backup));
   if(value){
    const saved=JSON.parse(decodeURIComponent(value.slice(backup.length)));
    if(/^sdc-[A-Za-z0-9_-]{43}$/.test(saved.state))ticket=saved
   }
  }catch{}
 }
 try{
  if(ticket&&paths.includes(ticket.path)&&ticket.until>Date.now()){
   const entry=location.pathname==='/santa/'||location.pathname==='/santa/index.html';
   const returning=location.pathname===ticket.path&&location.hash.startsWith('#hat-return?');
   const query=entry?location.search:returning?location.hash.slice(11):'';
   const params=new URLSearchParams(query);
   if(params.getAll('state').length===1&&params.get('state')===ticket.state&&(params.has('code')||params.has('error'))){
    if(entry){
     // A fragment keeps the code out of the second HTTP request.
     location.replace(ticket.path+'#hat-return'+query);forwarding=true
    }else{
     // Consume Discord's fragment directly. History changes are cosmetic
     // and can throw while the browser is resuming a suspended page.
     if(ticket.state.startsWith('sdc-')){
      discordParams=params;
      backupTicket(null)
     }else window.history.replaceState(null,'',ticket.path+query);
     invalidReturn=false;
     sessionStorage.removeItem(key)
    }
   }
  }
 }catch{}
 function cleanReturn(target){
  try{window.history.replaceState(null,'',target)}catch{
   const original=location.href;
   window.addEventListener('pageshow',()=>{
    if(location.href===original)try{window.history.replaceState(null,'',target)}catch{}
   },{once:true})
  }
 }
 if(invalidReturn)cleanReturn(location.pathname);
 return {remember,forwarding,invalidReturn,discordParams,cleanReturn}
})();
const discordFlow=(()=>{
 const params=authChannel.discordParams||new URLSearchParams(location.search),state=params.get('state')||'';
 const callback=state.startsWith('sdc-')||((params.has('code')||params.has('error'))&&params.get('iss')==='https://discord.com');
 const explicit=params.get('connect')==='discord';
 if(callback)authChannel.cleanReturn(location.pathname+'?from=discord');
 let consumed=false;
 async function get(){
  if(window!==window.top)throw Error('embedded');
  const returning=callback&&!consumed;
  consumed=true;
  const cancel=returning&&params.has('error');
  if(returning&&!/^sdc-[A-Za-z0-9_-]{43}$/.test(state))throw Error('expired');
  const data=returning?{action:cancel?'cancel':'finish',state,iss:params.get('iss')||''}:{action:'begin'};
  if(returning&&!cancel)data.code=params.get('code')||'';
  params.delete('code');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),returning?26000:6500);
  try{
   const res=await fetch('/santa/discord.php',{
    method:'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',
    referrerPolicy:'strict-origin',headers:{'Content-Type':'application/json','X-Santa-Avatar':'discord'},
    body:JSON.stringify(data),signal:controller.signal
   });
   if(res.status===403)throw Error('expired');
   if(cancel)throw Error(res.ok&&params.get('error')==='access_denied'?'cancel':'discord');
   if(res.status===204){
    if(!explicit&&!returning)return null;
    throw Error('inactive')
   }
   if(!res.ok)throw Error(res.status===404?'missing':res.status===422?'small':'discord');
   if(!returning){
    const url=new URL((await res.json()).url),q=url.searchParams;
    if(url.origin!=='https://discord.com'||url.pathname!=='/oauth2/authorize'||url.username||url.password
       ||q.get('scope')!=='identify'||q.get('redirect_uri')!=='https://dazezhang.com/santa/'
       ||q.get('response_type')!=='code'||q.get('code_challenge_method')!=='S256'
       ||!/^sdc-[A-Za-z0-9_-]{43}$/.test(q.get('state')))throw Error('discord');
    authChannel.remember(q.get('state'));
    location.replace(url.href);
    return {redirect:true}
   }
   const blob=await res.blob();
   if(!/^image\/(png|jpeg|webp)$/.test(blob.type))throw Error('discord');
   return {blob}
  }finally{clearTimeout(timer)}
 }
 return {force:callback||explicit,callback,get}
})();
