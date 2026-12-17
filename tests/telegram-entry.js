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
