// Simulate the OS handoff only. The browser cannot verify a photo-library write.
async page=>{
 const ctx=await page.context().browser().newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'});
 try{
  const tab=await ctx.newPage();
  tab.setDefaultTimeout(8000);
  await tab.route('https://mobile.hat.test/',r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await tab.addInitScript(()=>{
   window.shares=[];
   Object.defineProperties(navigator,{
    canShare:{value:({files})=>files.length===1&&files[0].type==='image/png'},
    share:{value:async({files:[file]})=>{
     const active=navigator.userActivation.isActive;
     const bitmap=await createImageBitmap(file);
     shares.push([active,bitmap.width,bitmap.height]);
     bitmap.close();
     if(window.failure)throw new DOMException('test',window.failure)
    }}
   })
  });
  await tab.goto('https://mobile.hat.test/');
  await tab.locator('#upload').setInputFiles('assets/sample.jpg');
  await tab.waitForFunction(()=>custom&&view?.sprite);
  for(const failure of ['','AbortError','NotAllowedError']){
   await tab.evaluate(value=>window.failure=value,failure);
   await tab.locator('#save').tap();
   await tab.waitForFunction(()=>!busy);
   if(await tab.locator('#result').isVisible()!==!!failure)throw Error('Unexpected preview for '+failure);
   if(failure){
    await tab.waitForFunction(()=>document.querySelector('#resultImg').naturalWidth===495);
    await tab.locator('#closeResult').tap()
   }
  }
  const calls=await tab.evaluate(()=>window.shares);
  if(calls.length!==3||calls.some(([active,w,h])=>!active||w!==495||h!==495))throw Error(JSON.stringify(calls));
  return calls
 }finally{await ctx.close()}
}
