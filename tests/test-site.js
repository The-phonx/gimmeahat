// playwright-cli run-code --filename tests/test-site.js
async page=>{
 const ctx=await page.context().browser().newContext({locale:'zh-CN',isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 const tab=await ctx.newPage(),errors=[];
 tab.on('pageerror',error=>errors.push(error.message));
 tab.setDefaultTimeout(6500);
 const samples=[],root='https://dazezhang.com/santa/test/';
 async function checkHeader(picker){
  if(await tab.locator('#testNav, header nav, header a[href="./beta.html"], header a[href="./"]').count())
   throw Error('Version switch remains on '+tab.url());
  if(await tab.locator('header').isVisible()===picker)throw Error('Unexpected header during '+(picker?'import':'editing'));
 }
 try{
  await tab.setViewportSize({width:390,height:844});
  for(const beta of [false,true]){
   await tab.goto(root+(beta?'beta.html':''));
   await tab.locator('#importImage').waitFor({state:'visible'});
   await checkHeader(true);
   if(await tab.locator('#face[src]').count())throw Error('Unexpected picker');
   const state=await tab.evaluate(()=>({
    revision:document.querySelector('meta[name="santa-test-commit"]').content,
    beta:!!document.querySelector('#headTab'),worker:!!rasterQueue?.available,
    defaultPhoto:!custom,fit:document.documentElement.scrollWidth<=innerWidth,
    lang:document.documentElement.lang
   }));
   if(state.beta!==beta||!state.defaultPhoto||!state.fit||!state.revision||!state.worker||!await tab.locator('#discordImport').isVisible())throw Error(JSON.stringify(state));
   const ready=tab.waitForEvent('filechooser');
   await tab.locator('#importImage').tap();
   await (await ready).setFiles('assets/sample.jpg');
   await tab.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite);
   await checkHeader(false);
   await tab.locator('#random').click();
   await tab.locator('#save').tap();
   await tab.locator('#result[open] #resultImg').waitFor({state:'visible'});
   const download=tab.waitForEvent('download');
   await tab.locator('#fileDownload').tap();
   const png=await download;
   if(await png.failure())throw Error('Download failed');
   await tab.locator('#closeResult').tap();
   const edited=await tab.evaluate(()=>JSON.stringify(s));
   await tab.locator('#load').tap();
   await tab.locator('#importImage').waitFor({state:'visible'});
   await checkHeader(true);
   await tab.locator('#backToEdit').tap();
   await tab.locator('#save').waitFor({state:'visible'});
   if(edited!==await tab.evaluate(()=>JSON.stringify(s)))throw Error('Return lost edits');
   samples.push({...state,download:png.suggestedFilename()});
   if(beta){
    await tab.locator('#adjust').click();
    await tab.locator('#headTab').click();
    await tab.locator('#manualHead').click();
    await tab.locator('#headGuide').waitFor({state:'visible'});
   }
  }
  await tab.goto(root);
  await tab.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite);
  await checkHeader(false);
  if(errors.length)throw Error(errors.join(' | '));
  return samples
 }finally{await ctx.close()}
}
