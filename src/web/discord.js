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
   const res=await fetch('./discord.php',{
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
