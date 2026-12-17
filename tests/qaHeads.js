// playwright-cli run-code --filename tests/qaHeads.js
async page=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://heads.test/**',r=>r.fulfill({path:'dist/SantaStudio'+(r.request().url().endsWith('beta')?'-beta':'')+'.html',contentType:'text/html'}));
 for(const channel of ['stable','beta']){
  await page.setViewportSize({width:1080,height:830});
  await page.goto('https://heads.test/'+channel);
  await page.waitForFunction(()=>window.document.querySelector('#preview').width>0&&view?.sprite,null,{timeout:5000});
  await page.evaluate(()=>change(()=>Object.assign(s,{style:1,len:158,yaw:61,pitch:-15,roll:-4,x:.51,y:.18,size:55,mirror:-1,virtualHead:true})));
  await page.click('#adjust');
  const tab=page.locator('#headTab');
  if(channel==='stable'){
   if(await tab.count())throw Error('unexpected head tab');
   await page.click('#virtualHead');
   await page.waitForFunction(()=>!s.virtualHead);
   await page.click('#virtualHead');
   await page.waitForFunction(()=>s.virtualHead&&view?.sprite&&!view.foreground);
   await page.waitForTimeout(350);
   await page.screenshot({path:'output/playwright/stable-round.png'});
   continue
  }
  await tab.click();
  await page.click('#autoHead');
  await page.waitForFunction(()=>view?.foreground);
  await page.click('#manualHead');
  await page.waitForFunction(()=>!view?.foreground&&!document.querySelector('#headGuide').hidden);
  await page.click('#undo');
  await page.waitForFunction(()=>view?.foreground);
  await page.click('#redo');
  await page.waitForFunction(()=>!view.foreground&&s.headMode==='manual');
  for(const id of ['headWidth','headHeight','headX','headY'])await page.locator('#'+id).press('ArrowRight');
  await page.waitForFunction(()=>s.headWidth===101&&s.headHeight===101&&s.headX===1&&s.headY===1);
  await page.evaluate(()=>change(()=>Object.assign(s,{headWidth:119,headHeight:127,headX:3,headY:9})));
  await page.waitForTimeout(350);
  await page.screenshot({path:'output/playwright/beta-head.png'});
  const guide=page.locator('#headGuide'),box=await guide.boundingBox();
  await page.evaluate(()=>change(()=>Object.assign(s,{yaw:92,pitch:-5,roll:23,mirror:1})));
  await page.waitForTimeout(300);
  const next=await guide.boundingBox();
  if(!box||!next||Object.keys(box).some(k=>Math.abs(next[k]-box[k])>1))throw Error('guide drift');
  const download=page.waitForEvent('download',{timeout:6000});
  await page.click('#full');await (await download).saveAs('output/playwright/head-export.png');
  await page.setViewportSize({width:375,height:740});
  await page.waitForTimeout(350);
  await page.screenshot({path:'output/playwright/head-mobile.png'});
  await page.click('#virtualHead');
  if(await guide.isVisible())throw Error('guide left visible');
  await page.click('#autoHead');
  await page.waitForFunction(()=>view.foreground&&s.virtualHead);
  await page.click('#manualHead');await page.click('#shapeTab');
  if(await guide.isVisible())throw Error('guide left outside adjustment');
 }
 if(errors.length)throw Error(errors.join(','));
 return 'stable and beta switches, undo, guide, export and mobile passed'
}
