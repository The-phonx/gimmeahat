// playwright-cli run-code --filename tests/desktop-preview.js
async page=>{
 const local=true;
 const root='https://dazezhang.com/santa/',results=[];
 for(const [suffix,file] of [['','dist/web/index.html'],['test/','dist/test/index.html'],['test/beta.html','dist/test/beta.html']]){
  const ctx=await page.context().browser().newContext({locale:'zh-CN',viewport:{width:1366,height:900},isMobile:false,hasTouch:false});
  try{
   const t=await ctx.newPage(),errors=[];
   await t.addInitScript(()=>{
    Object.defineProperties(navigator,{
     canShare:{value:()=>true},
     share:{value:async({files})=>{window.shared=files[0]}}
    })
   });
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
   async function preview(button,name,title=button==='#full'?'full':'save'){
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
    await t.locator('#nativeShare').click();
    if(!await t.evaluate(async({name,title})=>{
     const file=window.shared,bytes=new Uint8Array(await file.arrayBuffer());
     const png=new Uint8Array(await (await fetch($('#resultImg').src)).arrayBuffer());
     return $('#outputTitle').textContent===tr(title)&&file.name===name&&file.type==='image/png'&&
      bytes.length===png.length&&bytes.every((v,i)=>v===png[i])
    },{name,title}))throw Error('Title or shared PNG mismatch: '+name);
    const pending=t.waitForEvent('download');
    await t.locator('#fileDownload').click();
    const png=await pending;
    if(await png.failure()||png.suggestedFilename()!==name||downloads!==before+1)throw Error('Unexpected download '+png.suggestedFilename());
    await t.locator('#closeResult').click();
    await t.locator('#result').waitFor({state:'hidden'});
    results.push([suffix,name,w,h]);
    return [w,h,alpha]
   }
   const [w,h]=await preview('#save','sample_hat.png');
   if(w!==495||h!==495)throw Error('Avatar resized');
   await t.locator('#adjust').click();
   const [fw,fh]=await preview('#full','sample_hat.png');
   if(fw<w||fh<h)throw Error('Full image cropped');
   await t.locator('#adjust').click();
   await t.locator('#model').click();
   const [hw,hh,alpha]=await preview('#save','红白圣诞帽.png','saveHat');
   if(hw!==1536||hh!==1536||alpha!==0)throw Error('Invalid transparent hat');
   if(suffix==='test/'){
    await t.locator('#model').click();
    for(const [name,expected] of [['我.冬天.jpeg','我.冬天_hat.png'],['sky.jpg','sky_hat.png'],['cat.png','cat_hat.png'],['','avatar_hat.png']]){
     await t.evaluate(async name=>{
      const c=bitmap(495,495);c.getContext('2d').drawImage(face,0,0);
      const blob=await new Promise(r=>c.toBlob(r,name.endsWith('.png')?'image/png':'image/jpeg'));
      await useFile(name?new File([blob],name,{type:blob.type}):blob)
     },name);
     if(name==='我.冬天.jpeg'){
      await t.waitForFunction(()=>!$('#clearDraft').hidden);
      await t.reload();await t.waitForFunction(()=>custom&&view?.sprite)
     }
     await preview('#save',expected)
    }
   }
   if(errors.length)throw Error(errors.join(' | '));
  }finally{await ctx.close()}
 }
 return results
}
