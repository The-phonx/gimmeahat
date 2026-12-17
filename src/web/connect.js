// A source hint can start sign-in, never identify a visitor.
// A return from the platform must be handled before UA / referrer detection.
const socialFlow=(()=>{
 const dest={
  telegram:'oauth.telegram.org/auth',
  wechat:'open.weixin.qq.com/connect/oauth2/authorize',
  douyin:'open.douyin.com/platform/oauth/connect/',
  tiktok:'www.tiktok.com/v2/auth/authorize/',
  facebook:'www.facebook.com/v27.0/dialog/oauth',
  qq:'graph.qq.com/oauth2.0/authorize',
 };
 const root='https://dazezhang.com/santa/';
 const launches=new Map();
 function nativeLink(p,url){
  if(typeof url!=='string'||/[\r\n]/.test(url))return '';
  if(p==='telegram'&&/^https:\/\/t\.me\/[a-z][a-z0-9_]{1,28}bot(?:\/[a-z0-9_]{3,30})?\?startapp$/i.test(url))return url;
  return ''
 }
 const target=p=>p==='tiktok'?root+'index.html':root+'?via='+p;
 const query=new URLSearchParams(location.search),state=query.get('state')||'',via=query.get('via')||'';
 const explicit=query.get('connect')||'',fragment=new URLSearchParams(location.hash.slice(1));
 const known=p=>Object.prototype.hasOwnProperty.call(platforms,p)&&p!=='discord';
 const match=/^ssa1([a-z]{1,15})z[0-9a-f]{40}$/.exec(state);
 const returned=(query.has('code')||query.has('error')||query.has('error_code')||state.startsWith('ssa1'));
 const suspect=returned&&(match?.[1]||via);
 const callback=known(suspect)?suspect:'';
 let initData=fragment.get('tgWebAppData')||fragment.get('xhsTicket')||'';
 const native=initData?(fragment.has('tgWebAppData')?'telegram':'xhs'):'';
 const force=callback||native||(known(explicit)?explicit:'');
 const wrong=returned&&(!callback||query.getAll('state').length!==1||query.getAll('code').length>1
   ||query.getAll('iss').length>1||query.getAll('via').length>1||!match
   ||(callback==='tiktok'?(!location.pathname.endsWith('/index.html')||via!==''):
      via!==callback));
 if(!discordFlow.callback&&(returned||native)){
  try{window.history.replaceState(null,'',location.pathname+(force?'?from='+force:''))}catch{}
 }
 let consumed=false;
 function redirect(p,url){
  const u=new URL(url),q=u.searchParams;
  const validHost=u.protocol==='https:'&&!u.username&&!u.password&&u.host+u.pathname===dest[p];
  if(!validHost)throw Error('address');
  if(q.get('redirect_uri')!==target(p)
    ||!(new RegExp('^ssa1'+p+'z[0-9a-f]{40}$')).test(q.get('state')))throw Error('address');
  authChannel.remember(q.get('state'));
  location.replace(u.href)
 }
 async function get(p,selected){
  const finishing=!consumed&&callback===p,mini=!consumed&&!finishing&&native===p;
  if(!consumed&&wrong)throw Error('expired');
  consumed=true;
  if(!dest[p]&&!(mini&&p==='xhs'))throw Error('inactive');
  if(window!==window.top&&!mini)throw Error('embedded');
  const cancel=finishing&&(query.has('error')||query.has('error_code')||query.get('code')==='authdeny');
  const data=mini?{action:'mini',initData}:finishing?
   {action:cancel?'cancel':'finish',state,iss:query.get('iss')||'',via:target(p)}:{action:'begin'};
  data.provider=p;
  if(finishing&&!cancel)data.code=query.get('code')||'';
  initData='';fragment.delete('tgWebAppData');fragment.delete('xhsTicket');query.delete('code');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),finishing||mini?28000:17500);
  try{
   const res=await fetch('/santa/social.php',{
    method:'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',
    referrerPolicy:'strict-origin',headers:{'Content-Type':'application/json','X-Santa-Avatar':'social'},
    body:JSON.stringify(data),signal:controller.signal
   });
   if(res.status===403)throw Error('expired');
   if(cancel)throw Error(res.ok&&(query.get('error')==='access_denied'||query.get('error_code')==='21330'||!query.has('error'))?'cancel':'provider');
   if(res.status===204){
    if(selected&&!finishing&&!mini)return null;
    throw Error('inactive')
   }
   if(!res.ok)throw Error(({404:'missing',422:'small',429:'limit'})[res.status]||'provider');
   if(!finishing&&!mini){
    const entry=await res.json(),link=nativeLink(p,entry.native);
    if(link)location.replace(link);
    else redirect(p,entry.url);
    return {redirect:true}
   }
   const blob=await res.blob();
   if(!/^image\/(png|jpeg|webp|gif)$/.test(blob.type))throw Error('provider');
   const launch=mini&&nativeLink(p,res.headers.get('X-Hat-Launch'));
   if(launch)launches.set(p,launch);
   return {blob,selection:p==='xhs'&&res.headers.get('X-Hat-Source')!=='verified'}
  }finally{clearTimeout(timer)}
 }
 return {force,callback,native,get,explicit,share:p=>launches.get(p),malformed:wrong&&!discordFlow.callback}
})();
