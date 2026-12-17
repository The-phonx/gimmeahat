// playwright-cli run-code --filename tests/desktop-preview.js
async page=>{
 const local=true;
 const root='https://dazezhang.com/santa/',results=[];
 for(const [suffix,file] of [['','dist/web/index.html'],['test/','dist/test/index.html'],['test/beta.html','dist/test/beta.html']]){
  const ctx=await page.context().browser().newContext({locale:'zh-CN',viewport:{width:1366,height:900},isMobile:false,hasTouch:false});
  try{
   const t=await ctx.newPage(),errors=[];
   t.setDefaultTimeout(15000);
   t.on('pageerror',e=>errors.push(e.message));
   const url=root+suffix;
   if(local)await t.route(url,r=>r.fulfill({path:file,contentType:'text/html'}));
   await t.goto(url);
   await t.locator('#importImage').waitFor({state:'visible'});
   await t.locator('#upload').setInputFiles('assets/sample.jpg');
   await t.waitForFunction(()=>custom&&face.naturalWidth===495&&!!view?.sprite);
   let downloads=0;
   t.on('download',()=>downloads++);
   async function preview(button,name){
    const before=downloads;
    await t.locator(button).click();
    const image=t.locator('#result[open] #resultImg');
    await image.waitFor({state:'visible'});
    const [w,h,alpha]=await image.evaluate(async img=>{
     await img.decode();
     const g=document.createElement('canvas').getContext('2d');
     g.drawImage(img,0,0);
     if(img.src!==document.querySelector('#fileDownload').href)throw Error('Preview differs from download');
     return [img.naturalWidth,img.naturalHeight,g.getImageData(0,0,1,1).data[3]]
    });
    if(downloads!==before||await t.locator('#saveHelp').isVisible())throw Error('Premature download or touch hint on desktop');
    const pending=t.waitForEvent('download');
    await t.locator('#fileDownload').click();
    const png=await pending;
    if(await png.failure()||png.suggestedFilename()!==name||downloads!==before+1)throw Error('Unexpected download '+png.suggestedFilename());
    await t.locator('#closeResult').click();
    await t.locator('#result').waitFor({state:'hidden'});
    results.push([suffix,name,w,h]);
    return [w,h,alpha]
   }
   const [w,h]=await preview('#save','圣诞头像.png');
   if(w!==495||h!==495)throw Error('Avatar resized');
   await t.locator('#adjust').click();
   const [fw,fh]=await preview('#full','完整试戴.png');
   if(fw<w||fh<h)throw Error('Full image cropped');
   await t.locator('#adjust').click();
   await t.locator('#model').click();
   const [hw,hh,alpha]=await preview('#save','红白圣诞帽.png');
   if(hw!==1536||hh!==1536||alpha!==0)throw Error('Invalid transparent hat');
   if(errors.length)throw Error(errors.join(' | '));
  }finally{await ctx.close()}
 }
 return results
}
