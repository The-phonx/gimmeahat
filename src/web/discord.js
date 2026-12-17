// Providers have a single registered callback. Bind a test return to the
// exact state in this tab. Never store the authorization code or avatar.
const authChannel=(()=>{
 const paths=['/santa/test/','/santa/test/beta.html'],key='santa-auth-return';
 function remember(state){
  try{
   sessionStorage.removeItem(key);
   if(paths.includes(location.pathname))
    sessionStorage.setItem(key,JSON.stringify({path:location.pathname,state,until:Date.now()+600000}))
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
 let forwarding=false,invalidReturn=initialReturn;
 try{
  const ticket=JSON.parse(sessionStorage.getItem(key));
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
     window.history.replaceState(null,'',ticket.path+query);
     invalidReturn=false;
     sessionStorage.removeItem(key)
    }
   }
  }
 }catch{}
 if(invalidReturn){
  try{window.history.replaceState(null,'',location.pathname)}catch{}
 }
 return {remember,forwarding,invalidReturn}
})();
const discordFlow=(()=>{
 const params=new URLSearchParams(location.search),state=params.get('state')||'';
 const callback=state.startsWith('sdc-')||((params.has('code')||params.has('error'))&&params.get('iss')==='https://discord.com');
 const explicit=params.get('connect')==='discord';
 if(callback){
  try{window.history.replaceState(null,'',location.pathname+'?from=discord')}catch{}
 }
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
