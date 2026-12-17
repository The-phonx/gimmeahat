// playwright-cli run-code --filename tests/telegram-entry.js after node build.cjs
async page=>{
 const root='https://dazezhang.com/santa/', results=[];
 for(const [path,entry,action] of [
  ['','#tgWebAppData=mock%3D1','mini'],['','?connect=telegram','begin'],
  ['','?from=telegram',''],['test/','#tgWebAppData=mock%3D1','mini'],['test/beta.html','#tgWebAppData=mock%3D1','mini']
 ]){
  const ctx=await page.context().browser().newContext();
  try{
   const t=await ctx.newPage(), calls=[];
   await t.setViewportSize({width:path?375:1280,height:path?667:720});
   t.setDefaultTimeout(5000);
   await t.route('**/*',r=>{
    const req=r.request();
    if(req.resourceType()==='document'&&req.url().startsWith(root))
     return r.fulfill({path:'dist/'+(path||'web/')+(path.endsWith('.html')?'':'index.html'),contentType:'text/html'});
    if(req.url()===root+'social.php'){
     calls.push(req.postDataJSON());
     return action==='mini'?r.fulfill({path:'assets/sample.jpg',contentType:'image/jpeg'}):r.fulfill({status:204});
    }
    return r.abort();
   });
   if(action==='mini'){
    await t.goto(root+path);
    const tg=t.locator('#telegramImport'),dc=t.locator('#discordImport');
    await tg.waitFor({state:'visible'});
    const a=await dc.boundingBox(),b=await tg.boundingBox();
    // The picker stacks both services in one column at these viewport heights.
    if(!a||!b||a.x!==b.x||a.width!==b.width||a.height!==b.height||b.y!==a.y+a.height+8||
     b.x<0||b.x+b.width>t.viewportSize().width||b.y+b.height>t.viewportSize().height||
     await tg.getAttribute('href')!=='https://t.me/GimmeAHatBot?startapp'||
     await tg.getAttribute('target')!=='_blank')throw Error('Telegram import layout or link');
    await ctx.route('https://t.me/**',r=>r.fulfill({contentType:'text/html',body:'Mock Telegram'}));
    const [popup]=await Promise.all([t.waitForEvent('popup'),tg.click()]);
    if(popup.url()!=='https://t.me/GimmeAHatBot?startapp')throw Error('Wrong Mini App');
    await popup.close();
    await t.locator('#importImage').click({trial:true});
    await t.goto('about:blank');
   }
   await t.goto(root+path+entry);
   if(action==='mini')await t.waitForFunction(()=>custom&&face.naturalWidth===495&&!!view?.sprite&&!document.body.matches('.arriving,.looking,.importOnly'));
   else await t.locator('body:not(.looking) #importImage').waitFor({state:'visible'});
   if(t.url().includes('tgWebAppData')||calls.length!==Number(!!action)||
    (action&&(calls[0].provider!=='telegram'||calls[0].action!==action))||
    (action==='mini'&&calls[0].initData!=='mock=1'))throw Error(JSON.stringify({path,entry,calls}));
   results.push([path,entry,action||'local']);
  }finally{await ctx.close()}
 }
 return results;
}
