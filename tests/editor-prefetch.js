// Exercise the preview-only path with an original too large to preheat.
async page=>{
 const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  const tab=await ctx.newPage(),errors=[];
  tab.on('pageerror',e=>errors.push(e.message));
  await tab.route('https://large.hat.test/',r=>r.fulfill({path:'dist/SantaStudio.html',contentType:'text/html'}));
  await tab.addInitScript(()=>{let seed=777;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)});
  await tab.goto('https://large.hat.test/');
  await tab.waitForFunction(()=>!!view?.sprite);
  const result=await tab.evaluate(async()=>{
   const photo=bitmap(2048,2048);
   photo.getContext('2d').drawImage(face,0,0,2048,2048);
   await useFile(new File([await new Promise(r=>photo.toBlob(r))],'large.png',{type:'image/png'}));
   if(face.naturalWidth!==2048||!custom)throw Error('import');
   await prepareNext(revision);
   const count=navigator.hardwareConcurrency>=4?3:1;
   for(let i=0;i<count;i++){
    $('#random').click();
    const item=effective(),w=holder.clientWidth,h=holder.clientHeight;
    const previewFrame=framing(item,w,h,true),original=framing(item,2048,2048,true,true);
    const screen=planTexture(item,previewFrame,false,previewScale(w,h)*1.25);
    const full=planTexture(item,original,false,2.5);
    if(!textures.has(screen.id)||textures.has(full.id)||pendingTextures.has(full.id))throw Error('wrong texture '+i);
   }
   let png;
   HTMLAnchorElement.prototype.click=function(){png=fetch(this.href).then(r=>r.blob())};
   await $('#save').onclick({currentTarget:$('#save')});
   const image=await createImageBitmap(await png);
   if(image.width!==2048||image.height!==2048||texturePixels>5000000)throw Error('size or budget');
   return {count,width:image.width,height:image.height,texturePixels}
  });
  if(errors.length)throw Error(errors.join(' | '));
  return result
 }finally{await ctx.close()}
}
