// All provider requests and server responses are intercepted. No real sign-in.
async page=>{
 const local=true;
 const root='https://dazezhang.com/santa/',results=[];
 // External browsers must hand off to the phone without starting desktop OAuth.
 const desktop=await page.context().browser().newContext({locale:'zh-CN'});
 try{
  const t=await desktop.newPage(),requests=[];
  await t.route('**/*',r=>{
   if(r.request().resourceType()==='document'&&r.request().url()===root+'test/')
    return local?r.fulfill({path:'dist/test/index.html',contentType:'text/html'}):r.continue();
   if(r.request().url().includes('social.php'))requests.push('auth');
   return r.abort()
  });
  await t.goto(root+'test/');
  await t.locator('#wechatImport').click();
  for(const id of ['wxFollow','wxEntry','wxFollow']){
   const image=t.locator('#'+id);
   await image.waitFor({state:'visible',timeout:3000});
   if(await image.evaluate(img=>img.naturalWidth)!==(id==='wxFollow'?238:287))throw Error('Unexpected WeChat code');
   await t.locator('#wxNext').click()
  }
  await t.keyboard.press('Escape');
  await t.locator('#importImage').click({trial:true});
  if(requests.length||t.url()!==root+'test/')throw Error('Desktop requested WeChat authorization');
  results.push(['test/','wechatDesktop','follow and entry'])
 }finally{await desktop.close()}
 for(const path of ['','test/','test/beta.html']){
  for(const scenario of ['discord','telegram',...(path==='test/'?['wechat','wechatCancel','resume','lostTab','historyBlocked','mobileFull','interrupt']:[])]){
   const wechat=scenario.startsWith('wechat'),mobile=!wechat&&!['discord','telegram'].includes(scenario),provider=wechat?'wechat':mobile?'discord':scenario;
   const ctx=await page.context().browser().newContext(mobile||wechat?{isMobile:true,hasTouch:true,viewport:{width:390,height:844},
    ...(wechat?{userAgent:'Mozilla/5.0 MicroMessenger/8.0',locale:'zh-CN'}:{})}:{});
   try{
    const t=await ctx.newPage(),calls=[],errors=[];
    t.setDefaultTimeout(7500);
    t.on('pageerror',e=>errors.push(e.message));
    const discord=provider==='discord',state=discord?'sdc-'+'a'.repeat(43):'ssa1'+provider+'z'+'a'.repeat(40);
    const redirect=discord?root:root+'?via='+provider;
    const url=new URL(discord?'https://discord.com/oauth2/authorize':wechat?'https://open.weixin.qq.com/connect/oauth2/authorize':'https://oauth.telegram.org/auth');
    url.search=new URLSearchParams({scope:'identify',state,redirect_uri:redirect,response_type:'code',code_challenge_method:'S256'});
    if(wechat){url.search='appid=wxmock&scope=snsapi_userinfo&response_type=code&redirect_uri='+encodeURIComponent(redirect)+'&state='+state;url.hash='wechat_redirect'}
    await t.route('**/*',r=>{
     const req=r.request(),u=new URL(req.url());
     if(u.origin===url.origin)return r.fulfill({contentType:'text/html',body:'mock authorization'});
     if(req.url()===root+(discord?'discord.php':'social.php')){
      const data=req.postDataJSON();
      if(wechat&&(data.provider!==provider||(data.action!=='begin'&&data.via!==redirect)))return r.abort();
      if(wechat&&data.action==='cancel'&&data.state===state){calls.push('cancel');return r.fulfill({status:204})}
      calls.push(data.action);
      if(scenario==='interrupt'&&data.action==='finish')return new Promise(resolve=>t.once('framenavigated',()=>resolve(r.abort().catch(()=>{}))));
      if(data.action==='begin')return r.fulfill({json:{url:url.href}});
      if(data.action==='finish'&&data.state===state&&data.code==='simulated')return r.fulfill({path:'assets/sample.jpg',contentType:'image/jpeg'});
      return r.abort()
     }
     if(req.resourceType()==='document'&&req.url().startsWith(root)){
      if(!local)return r.continue();
      const file=u.pathname.endsWith('beta.html')?'test/beta.html':u.pathname.includes('/test/')?'test/index.html':'web/index.html';
      return r.fulfill({path:'dist/'+file,contentType:'text/html'})
     }
     return r.abort()
    });
    if(mobile){
     await t.goto(root+path);
     await t.locator('#upload').setInputFiles('src/web/preview.png');
     await t.waitForFunction(()=>custom&&face.naturalWidth===1024&&view?.sprite);
     await t.locator('#load').tap();
     await t.locator('#discordImport').tap()
    }else if(scenario==='wechat'){
     await t.goto(root+path);
     await t.locator('#wechatImport').tap();
     await t.locator('#wxFollow').waitFor({state:'visible'});
     if(calls.length||!await t.locator('#wxFollow').evaluate(img=>img.naturalWidth===238)||
      await t.locator('#wxEntry').isVisible())throw Error('Unexpected WeChat follow step');
     await t.locator('#wxClose').tap();
     await t.locator('#importImage').click({trial:true});
     await t.locator('#wechatImport').tap();
     await t.locator('#wxNext').tap()
    }else await t.goto(root+path+'?connect='+provider);
    await t.waitForURL(url.origin+'/**');
    if(scenario==='wechatCancel'){
     await t.goto(redirect+'&code=authdeny&state='+state);
     await t.locator('body:not(.looking) #importImage').click({trial:true});
     if(calls.join(',')!=='begin,cancel'||errors.length||t.url()!==root+path+'?from=wechat')throw Error('WeChat cancel failed');
     results.push([path,scenario,calls]);continue
    }
    if(scenario==='lostTab')await t.addInitScript(()=>{
     if(location.hash.startsWith('#hat-return?'))sessionStorage.removeItem('santa-auth-return')
    });
    if(scenario==='historyBlocked')await t.addInitScript(()=>{
     if(!location.hash.startsWith('#hat-return?'))return;
     const replace=window.history.replaceState;
     window.history.replaceState=function(...args){
      window.history.replaceState=replace;
      throw new DOMException('History temporarily unavailable','SecurityError')
     }
    });
    if(mobile&&scenario!=='mobileFull'){
     // The browser resumes the previous document, then delivers only the fragment.
     await t.goto(root+path);
     await t.waitForFunction(()=>custom&&face.naturalWidth===1024&&view?.sprite);
     await t.evaluate(scenario=>{
      window.resumedDocument=true;
      if(scenario==='lostTab')sessionStorage.removeItem('santa-auth-return');
      if(scenario==='historyBlocked'){
       const replace=window.history.replaceState;
       window.history.replaceState=function(){
        window.history.replaceState=replace;
        throw new DOMException('History temporarily unavailable','SecurityError')
       }
      }
     },scenario);
     await t.evaluate(state=>location.hash='hat-return?code=simulated&state='+state+'&iss=https%3A%2F%2Fdiscord.com',state)
    }else await t.goto(redirect+(discord?'?':'&')+'code=simulated&state='+state);
    if(scenario==='interrupt'){
     await t.waitForFunction(()=>!location.hash&&document.body.classList.contains('looking'));
     if(!calls.includes('finish'))await t.waitForRequest(req=>req.url()===root+'discord.php');
     await t.reload();
     await t.waitForFunction(()=>custom&&face.naturalWidth===1024&&!arrival.visible());
     if(t.url()!==root+path||calls.join(',')!=='begin,finish'||errors.length)throw Error('Interrupted import restarted authorization');
     results.push([path,scenario,calls]);continue
    }
    await t.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite&&!arrival.visible());
    if(discord){
     if(mobile&&scenario!=='mobileFull'&&!await t.evaluate(()=>window.resumedDocument))throw Error('Mobile return reloaded the editor');
     if(t.url()!==root+path)throw Error('Discord import URL would restart authorization');
     await t.locator('#addHat').click();
     await t.locator('#removeHat').waitFor({state:'visible'});
     const edited=await t.evaluate(()=>JSON.stringify(snapshot()));
     await t.reload();
     await t.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite&&!arrival.visible());
     if(edited!==await t.evaluate(()=>JSON.stringify(snapshot())))throw Error('Discord draft lost on reload');
     if(scenario==='resume'){
      for(const suffix of ['#hat-return?code=simulated&state='+state,'?from=discord']){
       // Some mobile browsers restore a historical address on manual refresh.
       await t.evaluate(suffix=>window.history.replaceState(null,'',location.pathname+suffix),suffix);
       await t.reload();
       await t.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite&&!arrival.visible());
       if(t.url()!==root+path||edited!==await t.evaluate(()=>JSON.stringify(snapshot()))||calls.join(',')!=='begin,finish')throw Error('Reload did not use the cached Discord project')
      }
     }
     await t.locator('#undo').click();
     await t.locator('#removeHat').waitFor({state:'hidden'});
     if(mobile){
      const replay=root+path+'#hat-return?code=simulated&state='+state;
      await t.goto(replay);
      await t.waitForURL(root+path);
      if(!await t.evaluate(()=>custom&&face.naturalWidth===495&&!arrival.visible()))throw Error('Replay displaced current editor');
      await t.goto('about:blank');
      // A consumed ticket must not allow replays or reopen an unrelated draft.
      await t.goto(replay);
      await t.locator('#arrivalStatus').waitFor({state:'visible'});
      if(t.url()!==root+path||await t.locator('#face[src]').count())throw Error('Stale return opened the draft')
     }
    }else await t.waitForURL(root+path+'?from='+provider);
    if(errors.length||calls.join(',')!=='begin,finish')throw Error(JSON.stringify({path,provider,calls,errors}));
    results.push([path,scenario,calls])
   }finally{await ctx.close()}
  }
 }
 return results
}
