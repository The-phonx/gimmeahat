async page=>{
 const c=await page.context().browser().newContext({viewport:{width:390,height:820},isMobile:true,hasTouch:true});
 try {
 const t=await c.newPage(), issues=[],routes=[],result=[];
 const root='https://dazezhang.com/santa/';
 t.on('pageerror',e=>issues.push(e.message));
 t.on('request',r=>{if(r.method()==='POST')routes.push(r.url().split('/').pop().split('?')[0])});
 const local=false;
 if(local){
  await t.route(root+'**',r=>r.request().method()==='POST'?r.fulfill({status:204}):r.fulfill({path:'dist/web/index.html',contentType:'text/html'}));
 }
 for(const tag of ['tg','wx','dy','xhs','tk','fb','qq','bluesky','x','']){
  routes.length=0;
  await t.goto(root+'?from='+tag,{waitUntil:'domcontentloaded'});
  await t.waitForSelector('body:not(.looking)',{timeout:9000});
  const data=await t.evaluate(()=>[document.querySelector('#platform').value,document.querySelector('#platform').options.length,document.querySelector('#arrivalStatus').textContent, document.documentElement.scrollWidth<=innerWidth]);
  const want=({tg:'telegram',wx:'wechat',dy:'douyin',xhs:'xhs',tk:'tiktok',fb:'facebook',qq:'qq'})[tag]||'';
  result.push([tag,...data,routes.join()]);
  if(data[0]!==want||data[1]!==9||!data[3]||(want&&!data[2])||routes.length!==Number(!!want&&want!=='xhs'))issues.push('check '+tag);
 }
 if(!local){
  let dc=false;
  await t.route('https://discord.com/**',r=>{dc=r.request().url().startsWith('https://discord.com/oauth2/authorize?');return r.fulfill({contentType:'text/html',body:'<p>Authorization request</p>'})});
  await t.goto(root+'?from=dc',{waitUntil:'domcontentloaded'});
  await t.waitForURL('https://discord.com/**',{timeout:12000});
  if(!dc)issues.push('discord request');
 }
 return {result,issues}
 }finally{await c.close()}
}
