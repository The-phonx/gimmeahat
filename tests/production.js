// Run with playwright-cli run-code --filename tests/production.js.
// The production URL uses the local build unless the caller explicitly selects live.
async page=>{
 const local=true;
 const root='https://dazezhang.com/santa/', results=[],errors=[];
 for(const preview of [true,false]){
  const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},locale:'zh-CN',isMobile:true,hasTouch:true});
  try{
   const t=await ctx.newPage();
   t.setDefaultTimeout(8000);
   t.on('pageerror',e=>errors.push(e.message));
   await t.addInitScript(()=>{let seed=777;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)});
   const url=root+(preview?'test/':'');
   if(local)await t.route(url+'*',r=>r.request().resourceType()==='document'?r.fulfill({path:preview?'dist/test/index.html':'dist/web/index.html',contentType:'text/html'}):r.continue());
   const bili='https://www.bilibili.com/video/BV1PGSKzAE8G/',x='https://x.com/DazezzzEX/status/2135236792949567937';
   // Verify the first navigation of each new tab without loading either player.
   const visits=[];
   await ctx.route(/^https:\/\/(www\.bilibili\.com|x\.com)\//,r=>{
    visits.push(r.request().url());
    return r.fulfill({contentType:'text/html',body:'<title>Film</title>'})
   });
   await t.goto(url);
   await t.locator('#importImage').waitFor({state:'visible'});
   await t.keyboard.press('Escape');
   if(await t.locator('#trySample,#face[src]').count()||await t.locator('.stage').isVisible())throw Error('Unexpected example or empty editor');
   if(await t.locator('#testNav,header nav').count()||!await t.locator('#discordImport').isVisible())throw Error('Unexpected channel entry');
   const link=t.locator('#promoLinks a:visible');
   async function checkFilm(target,label){
    if(await link.count()!==1||await link.innerText()!==label||await link.getAttribute('href')!==target||visits.length)
     throw Error('Expected only '+label+' without preloading');
    const [film]=await Promise.all([t.waitForEvent('popup'),link.tap()]);
    await film.waitForLoadState();
    if(visits.length!==1||visits.pop()!==target||film.url()!==target||t.url()!==url||
       await film.evaluate(()=>!!window.opener||!!document.referrer))
     throw Error('Film navigation interfered with the current page');
    await film.close();
   }
   async function checkEditorFilm(){
    if(await link.count()!==1||!await link.evaluate(a=>{
     const box=a.getBoundingClientRect(),header=document.querySelector('header').getBoundingClientRect();
     return a.closest('header')&&box.top>=header.top&&box.bottom<=header.bottom&&
      box.left>=document.querySelector('.language').getBoundingClientRect().right&&
      box.right<=document.querySelector('#load').getBoundingClientRect().left;
    }))throw Error('Expected one film link clear of the editor controls');
   }
   await checkFilm(bili,'宣传片');
   const ready=t.waitForEvent('filechooser');
   await t.locator('#importImage').tap();
   await (await ready).setFiles('assets/sample.jpg');
   await t.waitForFunction(()=>custom&&face.naturalWidth===495&&!!view?.sprite);
   await checkEditorFilm();
   const ui=await t.evaluate(()=>({
    direct:!document.body.matches('.arriving,.looking,.importOnly')&&custom,
    controls:!!document.querySelector('#testNav'),
    fit:document.documentElement.scrollWidth<=innerWidth,
    head:!!document.querySelector('#headTab'),worker:rasterQueue.available,
    box:['load','save','holder','random'].map(id=>{const {width,height}=document.getElementById(id).getBoundingClientRect();return [width,height]})
   }));
   if(!ui.direct||ui.controls||ui.head||!ui.worker||!ui.fit)throw Error(JSON.stringify(ui));
   await t.locator('#adjust').tap();
   const actions=await t.evaluate(()=>Array.from(document.querySelectorAll('button,input,select')).filter(el=>el.getClientRects().length).map(el=>[el.id,el.title,el.innerText]));
   if(!preview&&JSON.stringify(results[0].actions)!==JSON.stringify(actions))throw Error('Editor control mismatch');
   await t.locator('#adjust').tap();
   await t.waitForTimeout(900);
   await t.locator('#random').tap();
   let downloads=0;
   t.on('download',()=>downloads++);
   await t.locator('#save').tap();
   await t.locator('#result[open] #resultImg').waitFor({state:'visible'});
   await t.waitForFunction(()=>document.querySelector('#resultImg').naturalWidth===495);
   if(downloads)throw Error('Downloaded before preview');
   const download=t.waitForEvent('download');
   await t.locator('#fileDownload').tap();
   const png=await download;
   if(await png.failure())throw Error('Failed download');
   if(local&&png.suggestedFilename()!=='sample_hat.png')throw Error('Unexpected initial filename');
   const file='output/playwright/production-'+(preview?'preview':local?'candidate':'live')+'.png';
   await png.saveAs(file);
   await t.locator('#closeResult').tap();
   const before=await t.evaluate(()=>JSON.stringify(s));
   for(const [lang,target,label] of [['en',x,'Trailer'],['ja',x,'紹介動画'],['zh',bili,'宣传片']]){
    await t.selectOption('#language',lang);
    await checkEditorFilm();
    await checkFilm(target,label);
    await t.locator('#load').tap();
    await checkFilm(target,label);
    await t.locator('#backToEdit').tap();
    await checkEditorFilm();
    if(before!==await t.evaluate(()=>JSON.stringify(s)))throw Error('Film visit changed edits');
   }
   await t.locator('#load').tap();
   await t.locator('#importImage').waitFor({state:'visible'});
   await t.locator('#backToEdit').tap();
   await t.locator('#save').waitFor({state:'visible'});
   if(before!==await t.evaluate(()=>JSON.stringify(s)))throw Error('Return lost edits');
   await t.reload();
   await t.waitForFunction(()=>custom&&!!view?.sprite);
   await checkEditorFilm();
   if(before!==await t.evaluate(()=>JSON.stringify(s)))throw Error('Draft mismatch');
   await t.goto(url+'?import');
   await t.waitForFunction(()=>custom&&!!view?.sprite);
   if(before!==await t.evaluate(()=>JSON.stringify(s)))throw Error('Legacy URL lost the current draft');
   await t.locator('#load').tap();
   const replace=t.waitForEvent('filechooser');
   await t.locator('#importImage').tap();
   await (await replace).setFiles('src/web/preview.png');
   await t.waitForFunction(()=>!arrival.visible()&&face.naturalWidth===1024);
   await t.locator('#save').tap();
   await t.waitForFunction(()=>document.querySelector('#result[open] #resultImg')?.naturalWidth===1024);
   if(local&&await t.locator('#fileDownload').getAttribute('download')!=='preview_hat.png')throw Error('Previous filename survived replacement');
   results.push({preview,...ui,actions,download:png.suggestedFilename(),replaced:true});
   {
    const social=await ctx.newPage();
    social.setDefaultTimeout(6500);
    if(local)await social.route(url+'*',r=>r.request().resourceType()==='document'?r.fulfill({path:preview?'dist/test/index.html':'dist/web/index.html',contentType:'text/html'}):r.continue());
    let status=403;
    await social.route(root+'discord.php',r=>r.fulfill({status}));
    await social.goto(url+'?connect=discord');
    const retry=social.locator('#arrivalStatus a');
    await retry.waitFor();
    for(const [lang,label] of [['en','Reconnect'],['ja','再認証'],['zh','重新授权']]){
     await social.selectOption('#language',lang);
     if(await retry.innerText()!==label||await retry.getAttribute('href')!=='?connect=discord')throw Error('Incorrect Discord retry action');
    }
    status=204;
    await social.goto(url+'?connect=discord');
    await social.waitForFunction(()=>!document.body.classList.contains('looking')&&document.querySelector('#platform').value==='discord'&&!!document.querySelector('#arrivalStatus').title);
    if(await social.locator('.stage').isVisible()||!await social.locator('#album').isVisible())throw Error('Invalid fallback');
    await social.locator('#upload').setInputFiles('assets/sample.jpg');
    await social.waitForFunction(()=>custom&&face.naturalWidth===495&&!!view?.sprite);
    if(await social.locator('#pinAvatar').count()||await social.evaluate(()=>typeof avatarStore!=='undefined'))throw Error('Unexpected avatar memory control or store');
    results.push('Discord fallback upload passed without avatar memory');
   }
  }finally{await ctx.close()}
 }
 if(errors.length)throw Error(errors.join(' | '));
 return results.map(r=>r.actions?{...r,actions:r.actions.length}:r)
}
