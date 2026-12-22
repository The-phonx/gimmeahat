// playwright-cli run-code --filename tests/pixel-style.js
async page=>{
 const out=[];
 for(const [width,height,locale,name] of [[390,844,'zh-CN','像素风'],[844,390,'en-US','Pixel']]){
  const ctx=await page.context().browser().newContext({locale,viewport:{width,height},isMobile:true,hasTouch:true});
  try{
   const t=await ctx.newPage(),url='https://dazezhang.com/santa/test/';
   t.setDefaultTimeout(9000);
   await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
   await t.goto(url);
   await t.locator('#upload').setInputFiles('assets/sample.jpg');
   await t.waitForFunction(()=>custom&&view?.sprite);
   await t.evaluate(()=>change(()=>Object.assign(s,{...initial(),size:58,y:.35,body:{lean:.1,rise:1.05,reach:.02,girth:.97,full:.03,drop:.02,swing:.09,bow:-.12}})));
   const state=()=>t.evaluate(()=>JSON.stringify({...s,style:null}));
   const before=await state(),btn=t.locator('#looks button').last();
   if(await btn.getAttribute('aria-label')!==name)throw Error(name);
   if(await t.locator('#looks button').count()!==4)throw Error('Expected four presets');
   const slide=value=>t.locator('#style').evaluate((el,value)=>{
    el.value=value;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))
   },value);
   await slide(2.5);
   await t.waitForFunction(()=>s.style===3&&layerCaches[0]?.lastHat?.U===26);
   if(await state()!==before)throw Error('Fine pixel changed pose');
   const fine=await t.evaluate(()=>{
    const img=view.sprite.image;
    const pixels=img.getContext('2d').getImageData(0,0,img.width,img.height);
    return new Set(new Uint32Array(pixels.data.buffer)).size-1
   });
   if(fine!==8)throw Error('Fine pixel palette '+fine);
   await slide(2.75);
   await t.waitForFunction(()=>s.style===3.5&&layerCaches[0]?.lastHat?.key===planTexture(effective(),view,false,1).key);
   if(await state()!==before)throw Error('Transition changed pose');
   if(!await t.evaluate(()=>{
    const {image}=view.sprite,g=image.getContext('2d');
    const data=g.getImageData(0,0,image.width,image.height);
    const colors=new Set(new Uint32Array(data.data.buffer));
    return colors.size>4&&colors.size<=17&&$('#style').getAttribute('aria-valuetext').endsWith('75%')
   }))throw Error('Unexpected transition palette or slider label');
   await btn.tap();
   const ready=()=>t.waitForFunction(()=>s.style===4&&view?.sprite&&layerCaches[0]?.lastHat?.key===planTexture(effective(),view,false,1).key);
   await ready();
   if(await state()!==before)throw Error('Pose changed');
   await t.waitForFunction(()=>[...document.querySelectorAll('#looks canvas')].every(c=>c.drawnKey));
   if(await t.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Overflow');
   await t.screenshot({path:'output/playwright/pix'+width+'.png'});
   for(const id of ['turn','handle']){
    const box=await t.locator('#'+id).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    const start=await state();
    await t.mouse.move(x,y);await t.mouse.down();await t.mouse.move(x+19,y+11,{steps:5});
    await t.waitForFunction(()=>view.sprite.image.width===Math.ceil((view.b.w+.13)*108)&&s.style===4&&view.b.key===appearance(effective()));
    await t.mouse.up();await ready();
    if(await state()===start)throw Error('No drag '+id);
    await t.locator('#undo').tap();await ready();
    if(await state()!==start)throw Error('Undo '+id);
   }
   await t.locator('#save').tap();
   const img=t.locator('#result[open] #resultImg');
   await img.waitFor({state:'visible'});
   out.push(await img.evaluate(async im=>{
    await im.decode();
    if(im.src!==$('#fileDownload').href)throw Error('Different download');
    const g=bitmap(495,495).getContext('2d');
    g.drawImage(face,0,0);const a=new Uint32Array(g.getImageData(0,0,495,495).data.buffer);
    g.drawImage(im,0,0);const b=new Uint32Array(g.getImageData(0,0,495,495).data.buffer);
    const colors=new Set();let n=0;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
     if(i>=495*330)throw Error('Photo changed below hat');
     colors.add(b[i]);n++
    }
    const palette=[0xff3528ec,0xff3321bc,0xfff9fcff]; // RGBA bytes, little-endian
    if(colors.size!==3||!palette.every(c=>colors.has(c))||n<10000)throw Error(JSON.stringify({colors:colors.size,n}));
    return [innerWidth,colors.size,n]
   }));
   const download=t.waitForEvent('download');
   await t.locator('#fileDownload').tap();
   if(await (await download).failure())throw Error('PNG download failed');
   await t.locator('#closeResult').tap();
   await t.reload();await ready();
   if(await state()!==before)throw Error('Draft changed after reload');
  }finally{await ctx.close()}
 }
 return out
}
