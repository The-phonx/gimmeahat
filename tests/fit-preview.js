// playwright-cli run-code --filename tests/fit-preview.js
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/';
 const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN'});
 const t=await ctx.newPage(),errors=[],results=[];
 t.on('pageerror',e=>errors.push(e.message));
 t.setDefaultTimeout(10000);
 const shot=async name=>{await t.waitForTimeout(240);await t.screenshot({path:'output/playwright/ux-'+name+'.png'})};
 const tap=selector=>t.locator(selector).tap();
 const assert=(name,ok,details)=>{if(!ok)throw Error(name+' '+JSON.stringify(details));results.push([name,details])};
 try{
  if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.goto(url);
  await t.locator('#importImage svg').waitFor();await shot('entrance');
  const ready=t.waitForEvent('filechooser');await tap('#importImage');
  await (await ready).setFiles('assets/sample.jpg');
  await t.waitForFunction(()=>custom&&view?.hit&&layerCaches[0]?.lastHat);
  await t.waitForTimeout(1800);await shot('fit');
  const fit=await t.evaluate(()=>{
   const sample=(x,y)=>view.hit(x*view.w,y*view.h);
   return [s.x,s.y,s.size,!!sample(.48,.13),!!sample(.33,.27),!!sample(.55,.29)]
  });
  assert('brim on forehead, both eyes clear',fit[3]&&!fit[4]&&!fit[5],fit);
  async function output(full){
   const img=t.locator('#result[open] #resultImg');await img.waitFor();
   await t.waitForFunction(full=>$('#keepOutside').getAttribute('aria-checked')===String(full)&&!$('#keepOutside').disabled,full);
   const data=await img.evaluate(async img=>{
    await img.decode();
    const c=bitmap(img.naturalWidth,img.naturalHeight),g=c.getContext('2d');
    g.drawImage(img,0,0);
    return [c.width,c.height,g.getImageData(0,0,1,1).data[3],img.src===$('#fileDownload').href]
   });
   const saving=t.waitForEvent('download');await tap('#fileDownload');
   const file=await saving;
   assert(full?'full PNG':'original PNG',data[3]&&!await file.failure()&&file.suggestedFilename()===(full?'完整试戴.png':'圣诞头像.png')&&
    (full?data[1]>495&&data[2]===0:data[0]===495&&data[1]===495&&data[2]===255),data);
  }
  await tap('#save');await output(false);
  assert('no switch on fitting hat',await t.locator('#keepOutside').isHidden(),true);
  await tap('#closeResult');
  await tap('#presets button:last-child');
  await t.evaluate(()=>{card.dispatchEvent(new WheelEvent('wheel',{deltaY:-300,cancelable:true}));endGesture()});
  await t.waitForFunction(()=>view?.u>view.h*.19);
  await shot('outside');await tap('#save');await output(false);await shot('original');
  await tap('#keepOutside');await output(true);await shot('expanded');
  await t.setViewportSize({width:844,height:390});await shot('wide');
  await tap('#keepOutside');await output(false);
  await tap('#closeResult');await t.setViewportSize({width:390,height:844});
  await tap('#looks button:last-child');await tap('#adjust');
  const reset=await t.evaluate(()=>{
   const state=()=>JSON.stringify(s);
   const set=(id,val)=>{const el=$('#'+id);el.value=val;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))};
   set('patina',65);set('circumference',124);
   $('#lightTab').click();set('foldWidth',120);set('lightAngle',55);
   const before=state(),original=JSON.parse(before);
   const changed=()=>Object.keys(s).filter(k=>JSON.stringify(original[k])!==JSON.stringify(s[k]));
   $('#reset').click();const lighting=changed();
   $('#undo').click();const undo=before===state();
   $('#shapeTab').click();$('#reset').click();const shape=changed();
   const after=state();$('#undo').click();$('#redo').click();
   return {lighting,shape,undo,redo:after===state()}
  });
  assert('only active group resets',reset.undo&&reset.redo&&reset.lighting.includes('lightAngle')&&reset.lighting.includes('foldWidth')&&
   reset.lighting.every(k=>['lightAngle','lightPower','cut','foldWidth','foldDepth'].includes(k))&&
   ['manual','len','circumference'].every(k=>reset.shape.includes(k))&&
   reset.shape.every(k=>['manual','auto','body','len','band','pom','fur','furSeed','circumference'].includes(k)),reset);
  const state=await t.evaluate(()=>JSON.stringify(s));await t.reload();
  await t.waitForFunction(()=>custom&&view?.hit);
  assert('restore edited position',state===await t.evaluate(()=>JSON.stringify(s)),true);
  const samples=await t.evaluate(()=>{
   const c=bitmap(240,240),g=c.getContext('2d');
   Object.defineProperties(c,{naturalWidth:{value:240},naturalHeight:{value:240}});
   return [80,160].map((x,i)=>{g.clearRect(0,0,240,240);g.fillRect(x-44,42+36*i,88,106);return startingFit(c)})
  });
  assert('off-centre silhouettes',samples[0].x<.4&&samples[1].x>.6&&samples[0].y<samples[1].y,samples);
  if(errors.length)throw Error(errors.join('; '));
  return results
 }finally{await ctx.close()}
}
