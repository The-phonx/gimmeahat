// playwright-cli run-code --filename tests/editor-interactions.js
async page=>{
 const results=[],errors=[];
 for(const mode of ['web','blocked','beta']){
  const tab=await page.context().newPage();
  try{
   tab.on('pageerror',e=>errors.push(e.message));
   await tab.setViewportSize({width:390,height:844});
   if(mode==='blocked')await tab.addInitScript(()=>{
    window.Worker=class{constructor(){throw Error('blocked')}};
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:get.call(this,kind,...args)}
   });
   const path=mode==='web'?'dist/web/index.html':mode==='beta'?'dist/SantaStudio-beta.html':'dist/SantaStudio.html';
   await tab.route('https://*.hat.test/**',r=>r.fulfill({path,contentType:'text/html'}));
   await tab.goto('https://'+mode+Date.now()+'.hat.test/');
   if(mode!=='beta')await tab.locator('#upload').setInputFiles('assets/sample.jpg');
   await tab.waitForFunction(beta=>!!view&&!!layerCaches[0]?.lastHat&&(beta||custom&&face.naturalWidth===495&&!body.classList.contains('arriving')),mode==='beta');
   if(mode==='blocked'){
    await tab.waitForFunction(()=>orbit===null);
    await tab.evaluate(async()=>{
     s.yaw+=22;await paint(true,revision);
     if(view.b.key!==appearance(effective()))throw Error('CPU turn');
     await paint(false,revision)
    })
   }
   if(mode==='web'){
    const {x,y}=await tab.locator('#holder').boundingBox();
    const start=await tab.evaluate(()=>s.x);
    await tab.mouse.move(x+165,y+185);await tab.mouse.down();
    await tab.mouse.move(x+225,y+195,{steps:9});
    await tab.waitForFunction(()=>!!preview.style.transform);
    // The hat must extend beyond the photo even without overflow-clip-margin.
    if(await tab.locator('#card').evaluate(el=>getComputedStyle(el).overflow!=='visible'))
     throw Error('drag clips the hat at the photo edge');
    await tab.mouse.up();
    await tab.waitForFunction(()=>!preview.style.transform&&Math.abs(view.x-s.x*view.w)<.01);
    const delta=await tab.evaluate(()=>s.x);
    if(delta-start<.1)throw Error('drag rejected');
    await tab.locator('#undo').click();
    await tab.waitForFunction(x=>s.x===x,start);
    await tab.locator('#redo').click();
    await tab.waitForFunction(x=>s.x===x,delta);
    await tab.evaluate(async()=>{
     for(let i=0;i<8;i++){
      $('#random').click();
      await new Promise(r=>requestAnimationFrame(r))
     }
     $('#addHat').click();$('#random').click();$('#removeHat').click();
     change(()=>Object.assign(s,{pitch:-22,yaw:45,roll:23,style:1.76,mirror:-1,len:160}));
    });
   }
   await tab.waitForFunction(()=>{
    const v=view;
    if(!v||!v.hit||!v.sprite||v.frames.length!==1)return false;
    const last=layerCaches[0]?.lastHat;
    return last&&last.image===v.source&&v.b.key===appearance(effective())&&v.x===s.x*v.w
   });
   const info=await tab.evaluate(async()=>{
    const it=effective(),v=framing(it,view.w,view.h,true);
    v.unit=min(face.naturalWidth,face.naturalHeight)*it.size/222;
    const cached=layerCaches[0].lastHat;
    const {W,H,U}=cached;
    if(typeof rearForeground==="function"&&rearForeground(it,face))it.avatarMask=true;
    const ref=renderHat(it,W,H,U,W/2-v.b.x*U,H/2+v.b.y*U,false);
    const read=c=>c.getContext('2d').getImageData(0,0,W,H).data;
    const expected=read(ref);
    if(!read(cached.image).every((x,i)=>x===expected[i]))throw Error('stale or incorrect pixels');
    if(!cached.pick.every((x,i)=>x===ref.pick[i]))throw Error('selection mask');
    return {worker:!!rasterQueue?.available,dimensions:[face.naturalWidth,face.naturalHeight],pixels:W*H}
   });
   if(info.worker!==(mode!=='blocked'))throw Error(mode+' worker status');
   if(mode==='web'){
    await tab.locator('#save').click();
    await tab.locator('#result[open] #resultImg').waitFor({state:'visible'});
    const download=tab.waitForEvent('download');
    await tab.locator('#fileDownload').click();
    await download;
    await tab.locator('#closeResult').click();
    await tab.waitForFunction(()=>!busy);
    const previous=await tab.evaluate(()=>JSON.stringify(s));
    await tab.reload();
    await tab.waitForFunction(()=>custom&&!!view);
    if(previous!==await tab.evaluate(()=>JSON.stringify(s)))throw Error('draft mismatch')
   }
   results.push({mode,...info})
  }finally{await tab.close()}
 }
 if(errors.length)throw Error(errors.join(' | '));
 return results
}
