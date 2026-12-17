// playwright-cli run-code --filename tests/import-stress.js
async page=>{
 const local=true,root='https://dazezhang.com/santa/',url=root+'test/';
 const ctx=await page.context().browser().newContext({locale:'en-US',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const t=await ctx.newPage(),results=[],errors=[];
 t.setDefaultTimeout(10000);
 t.on('pageerror',e=>errors.push(e.message));
 const check=(label,ok,value)=>results.push([label,!!ok,value]);
 try{
  if(local)await t.route(url+'*',r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.route(root+'discord.php',r=>r.fulfill({status:204}));
  await t.goto(url+'?connect=discord');
  await t.locator('#album').waitFor();
  await t.locator('#language').selectOption('ja');
  const translated=await t.evaluate(()=>[$('#arrivalStatus').textContent,tr('connectError')]);
  check('status message follows current language',translated[0]===translated[1],translated[0]);
  await t.locator('#language').selectOption('en');
  const invalid=await t.evaluate(async()=>{
   await useFile(new File(['broken'],'broken.png',{type:'image/png'}));
   return [$('#arrivalStatus').textContent,tr('invalid')]
  });
  check('bad local upload after Discord fallback',invalid[0]===invalid[1],invalid[0]);
  await t.locator('#upload').setInputFiles('assets/sample.jpg');
  await t.waitForFunction(()=>custom&&view?.hit);
  const stale=await t.evaluate(async()=>{
   const canvas=bitmap(512,512),blob=await new Promise(r=>canvas.toBlob(r));
   let resume;
   const gate=new Promise(r=>resume=r);
   const read=matchImage;
   matchImage=async(...args)=>{await gate;return read(...args)};
   try{
    const older=useFile(blob);
    await $('#save').onclick({currentTarget:$('#save')});
    resume();await older;
    return [face.naturalWidth,$('#result').open]
   }finally{resume();matchImage=read}
  });
  check('slow replacement dismisses stale save',stale[0]===512&&!stale[1],stale);
  if(stale[1])await t.locator('#closeResult').click();
  const race=await t.evaluate(async()=>{
   const start=face.naturalWidth;
   const canvas=bitmap(777,777),blob=await new Promise(r=>canvas.toBlob(r));
   let interrupted;
   const stop=new MutationObserver(records=>{
    if(!records.some(r=>r.target===face||Array.from(r.addedNodes).includes(face)))return;
    stop.disconnect();
    interrupted=useFile(new File(['bad'],'broken.png',{type:'image/png'}))
   });
   stop.observe($('#holder'),{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
   await useFile(blob);
   if(!interrupted)throw Error('Second import did not run');
   await interrupted;
   stop.disconnect();
   const stamp=face.naturalWidth;
   return [start,stamp]
  });
  await t.reload();
  await t.waitForFunction(()=>custom&&view?.hit);
  const restored=await t.evaluate(()=>face.naturalWidth);
  check('visible photo matches draft after interrupted import',race[1]===777&&restored===race[1],[...race,restored]);
  check('browser errors',!errors.length,errors);
  if(results.some(r=>!r[1]))throw Error(JSON.stringify(results));
  return results
 }finally{await ctx.close()}
}
