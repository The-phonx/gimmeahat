async page=>{
 const local=page.url().split('?')[0],root='https://dazezhang.com/santa/';
 const targets={
  telegram:'oauth.telegram.org/auth',
  wechat:'open.weixin.qq.com/connect/oauth2/authorize',
  douyin:'open.douyin.com/platform/oauth/connect/',
  tiktok:'www.tiktok.com/v2/auth/authorize/',
  facebook:'www.facebook.com/v27.0/dialog/oauth',
  qq:'graph.qq.com/oauth2.0/authorize',
 };
 const via=p=>root+(p==='tiktok'?'index.html':'?via='+p);
 const context=await page.context().browser().newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const tab=await context.newPage(),passed=[],errors=[];
 let events=[],key='',mode='',state='';
 function check(ok,n){if(!ok)throw Error(n+' '+JSON.stringify({key,mode,events,errors,url:tab.url()}))}
 tab.on('pageerror',e=>errors.push(e.message));
 try{
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url()),path=u.origin+u.pathname;
   if(path===root||path===root+'index.html')return route.fulfill({status:200,contentType:'text/html',path:'dist/web/index.html'});
   if(path===root+'social.php'){
    const req=route.request(),a=req.postDataJSON(),headers=req.headers();
    if(a.provider!==key||req.method()!=='POST'||headers.origin!=='https://dazezhang.com'||headers['x-santa-avatar']!=='social'||headers.referer?.includes('code='))errors.push('wrong transport');
    events.push(a.action);
    if(mode==='disabled'||a.action==='cancel')return route.fulfill({status:204});
    if(a.action==='begin'){
     const q={state,redirect_uri:via(key)};
     const url='https://'+(mode==='bad-host'?'untrusted.invalid':targets[key])+'?'+new URLSearchParams(q);
     return route.fulfill({status:200,json:{url}})
    }
    if(a.action==='mini'){
     if(a.initData!=='local-signed-test')errors.push('wrong mini data');
    }else if(a.action!=='finish'||a.state!==state||a.via!==via(key)||a.code!=='fake-code')errors.push('wrong callback');
    if(mode==='size')return route.fulfill({status:422});
    if(mode==='denied')return route.fulfill({status:403});
    return route.fulfill({status:200,contentType:'image/jpeg',path:'assets/sample.jpg'});
   }
   if(path==='https://'+targets[key]){
    events.push('provider');
    const back=new URL(via(key));
    back.searchParams.set('state',state);
    if(mode==='cancel')back.searchParams.set('error','access_denied');
    else back.searchParams.set('code','fake-code');
    return route.fulfill({status:200,contentType:'text/html',body:'<button id="allow">Authorize</button><script>document.querySelector("button").onclick=()=>location.replace('+JSON.stringify(back.href)+')</script>'})
   }
   errors.push('unexpected origin '+u.hostname);return route.abort()
  });
  async function run(p,m,query){
   events=[];key=p;mode=m;state='ssa1'+p+'z'+'b'.repeat(40);
   await tab.goto(root+query,{waitUntil:'commit'});
   if(['ok','cancel','size','denied'].includes(m)){
    try{await tab.locator('#allow').click({timeout:10500})}
    catch(e){throw Error(JSON.stringify({key,query,mode,events,errors,step:passed.length,url:tab.url(),text:(await tab.locator('body').innerText({timeout:2000})).slice(-125)}))}
    await tab.waitForURL(root+'**',{waitUntil:'commit',timeout:5000})
   }
   await tab.waitForFunction(()=>typeof arrival==='object'&&document.body&&!document.body.classList.contains('looking')&&view?.hit instanceof Function,undefined,{timeout:11000});
   const info=await tab.evaluate(()=>({custom,editing:!arrival.visible()&&!!document.querySelector('.dock').offsetWidth,raw:!document.querySelector('#rawDownload').hidden,pin:document.querySelector('#pinAvatar').hidden,dim:document.querySelector('#dimensions').textContent,photo:face.naturalWidth,notice:document.querySelector('#arrivalStatus').textContent,key:document.querySelector('#platform').value}));
   check(!errors.length&&info.key===p&&!tab.url().includes('code=')&&!tab.url().includes('state=')&&!tab.url().includes('WebAppData')&&!tab.url().includes('xhsTicket'),'safe callback');
   if(m==='ok'||m==='mini'){
    check(info.custom&&info.editing&&info.raw&&info.pin&&info.photo===495&&info.dim.includes('495×495')&&events.join()===(m==='mini'?'mini':'begin,provider,finish'),'first editor '+JSON.stringify(info))
   }else{
    check(!info.custom&&!info.editing&&info.notice,'must stop '+JSON.stringify(info));
    if(m==='cancel')check(info.notice.includes('取消')&&events.join()==='begin,provider,cancel','cancelled');
    if(m==='denied'||m==='malformed')check(info.notice.includes('失效'),'expired');
    if(m==='bad-host')check(events.join()==='begin','reject redirect');
    if(m==='disabled')check(!events.includes('provider'),'disabled')
   }
   passed.push(p+' '+m)
  }
  for(const p of Object.keys(targets))await run(p,'ok','?from='+p);
  await run('telegram','mini','?from=github#tgWebAppData=local-signed-test');
  await run('xhs','mini','?from=xhs#xhsTicket=local-signed-test');
  for(const mode of ['cancel','denied','size','bad-host'])await run('wechat',mode,'?connect=wechat');
  await run('qq','malformed','?via=wechat&state=ssa1qqz'+'a'.repeat(40)+'&code=bad');
  for(const p of ['qq','telegram','xhs'])await run(p,'disabled','?connect='+p);
  return {count:passed.length,passed,errors}
 }finally{await context.close()}
}
