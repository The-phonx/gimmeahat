// Verify actual mobile viewport scale with hats extending beyond the photo.
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/',results=[];
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  const ctx=await page.context().browser().newContext({locale:'en-US',hasTouch:true,isMobile:true,viewport:{width,height}});
  const t=await ctx.newPage();
  try{
   if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
   await t.goto(url);
   await t.locator('#upload').setInputFiles('assets/sample.jpg');
   await t.waitForFunction(()=>custom&&view?.hit&&!!layerCaches[0].lastHat);
   const check=async phase=>{
    await t.waitForTimeout(220);
    results.push([width,phase,...await t.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,visualViewport.scale,document.documentElement.scrollHeight])])
   };
   await check('initial');
   await t.locator('#presets button').last().tap();
   // Reach the 175% cap even from a smaller, auto-fitted hat.
   await t.evaluate(()=>card.dispatchEvent(new WheelEvent('wheel',{deltaY:-1500,cancelable:true})));
   await t.waitForFunction(()=>s.size===175&&view.u>=Math.min(view.w,view.h)*.78);
   await check('large');
   await t.locator('#addHat').tap();await t.waitForFunction(()=>view.frames.length===2);
   await check('two');
   await t.locator('#load').tap();
   await check('picker')
  }finally{await ctx.close()}
 }
 if(results.some(([w,,a,b,scale,h])=>a>w+1||b>w+1||scale<.99||h>({320:568,390:844,844:390})[w]+1))throw Error(JSON.stringify(results));
 return results
}
