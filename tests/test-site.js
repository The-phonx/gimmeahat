// playwright-cli run-code --filename tests/test-site.js
async page=>{
 const ctx=await page.context().browser().newContext({locale:'zh-CN',isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 const tab=await ctx.newPage(),errors=[];
 tab.on('pageerror',error=>errors.push(error.message));
 tab.setDefaultTimeout(6500);
 const samples=[];
 try{
  await tab.setViewportSize({width:390,height:844});
  await tab.goto('https://dazezhang.com/santa/test/');
  for(const beta of [false,true]){
   await tab.locator('#importImage').waitFor({state:'visible'});
   if(!await tab.locator('#testNav').isVisible()||await tab.locator('#face[src]').count())throw Error('Unexpected picker');
   const state=await tab.evaluate(()=>({
    revision:document.querySelector('meta[name="santa-test-commit"]').content,
    beta:!!document.querySelector('#headTab'),worker:!!rasterQueue?.available,
    defaultPhoto:!custom,fit:document.documentElement.scrollWidth<=innerWidth,
    lang:document.documentElement.lang,nav:document.querySelector('#testNav').innerText
   }));
   if(state.beta!==beta||!state.defaultPhoto||!state.fit||!state.revision)throw Error(JSON.stringify(state));
   const ready=tab.waitForEvent('filechooser');
   await tab.locator('#importImage').tap();
   await (await ready).setFiles('assets/sample.jpg');
   await tab.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite);
   await tab.locator('#random').click();
   const download=tab.waitForEvent('download');
   await tab.locator('#save').click();
   const png=await download;
   if(await png.failure())throw Error('Download failed');
   samples.push({...state,download:png.suggestedFilename()});
   if(beta){
    await tab.locator('#adjust').click();
    await tab.locator('#headTab').click();
    await tab.locator('#manualHead').click();
    await tab.locator('#headGuide').waitFor({state:'visible'});
   }
   await tab.locator('#testNav a').click();
   await tab.waitForURL('https://dazezhang.com/santa/test/'+(beta?'':'beta.html'));
  }
  await tab.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.sprite);
  if(errors.length)throw Error(errors.join(' | '));
  return samples
 }finally{await ctx.close()}
}
