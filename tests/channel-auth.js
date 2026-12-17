// All provider requests and server responses are intercepted. No real sign-in.
async page=>{
 const local=true;
 const root='https://dazezhang.com/santa/',results=[];
 for(const path of ['','test/','test/beta.html']){
  for(const provider of ['discord','telegram']){
   const ctx=await page.context().browser().newContext();
   try{
    const t=await ctx.newPage(),calls=[],errors=[];
    t.setDefaultTimeout(7500);
    t.on('pageerror',e=>errors.push(e.message));
    const discord=provider==='discord',state=discord?'sdc-'+'a'.repeat(43):'ssa1telegramz'+'a'.repeat(40);
    const redirect=discord?root:root+'?via=telegram';
    const url=new URL(discord?'https://discord.com/oauth2/authorize':'https://oauth.telegram.org/auth');
    url.search=new URLSearchParams({scope:'identify',state,redirect_uri:redirect,response_type:'code',code_challenge_method:'S256'});
    await t.route('**/*',r=>{
     const req=r.request(),u=new URL(req.url());
     if(u.origin===url.origin)return r.fulfill({contentType:'text/html',body:'mock authorization'});
     if(req.url()===root+(discord?'discord.php':'social.php')){
      const data=req.postDataJSON();
      calls.push(data.action);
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
    await t.goto(root+path+'?connect='+provider);
    await t.waitForURL(url.origin+'/**');
    await t.goto(redirect+(discord?'?':'&')+'code=simulated&state='+state);
    await t.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite&&!arrival.visible());
    if(discord){
     if(t.url()!==root+path)throw Error('Discord import URL would restart authorization');
     await t.locator('#addHat').click();
     await t.locator('#removeHat').waitFor({state:'visible'});
     const edited=await t.evaluate(()=>JSON.stringify(snapshot()));
     await t.reload();
     await t.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite&&!arrival.visible());
     if(edited!==await t.evaluate(()=>JSON.stringify(snapshot())))throw Error('Discord draft lost on reload');
     await t.locator('#undo').click();
     await t.locator('#removeHat').waitFor({state:'hidden'});
    }else await t.waitForURL(root+path+'?from='+provider);
    if(errors.length||calls.join(',')!=='begin,finish')throw Error(JSON.stringify({path,provider,calls,errors}));
    results.push([path,provider,calls])
   }finally{await ctx.close()}
  }
 }
 return results
}
