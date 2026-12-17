// Verify visible fibre pixels on the GPU and CPU, then watch every frame
// between releasing the rotation grip and the full-resolution handoff.
async page=>{
 const t=await page.context().newPage(),errors=[];
 t.on('pageerror',e=>errors.push(e.message));
 try{
  await t.setViewportSize({width:390,height:844});
  const url='https://motion'+Date.now()+'.hat.test/';
  await t.route(url,r=>r.fulfill({path:'dist/SantaStudio.html',contentType:'text/html'}));
  await t.addInitScript(()=>{let seed=777;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)});
  await t.goto(url);
  await t.locator('#upload').setInputFiles('assets/sample.jpg');
  await t.waitForFunction(()=>custom&&view?.sprite&&orbit);
  const checks=await t.evaluate(async()=>{
   const cpu=fur=>{
    const state={...effective(),fur,style:0};
    const {rgba,mask}=rasterHat(state,360,300,100,150,190,true);
    let fringe=0;
    for(let i=0;i<mask.length;i++)if(!mask[i]&&rgba[4*i+3]>12)fringe++;
    return fringe
   };
   const result={cpu:cpu(100),smooth:cpu(0)};
   Object.assign(s,{fur:100,style:0});update();
   return result
  });
  await t.waitForFunction(()=>view?.source===layerCaches[0]?.lastHat?.image&&view.b.key===appearance(effective()));
  await t.waitForTimeout(500);
  const gpu=await t.evaluate(async()=>{
   const canvas=$('.orbit canvas:not(.stationary)'),gl=canvas.getContext('webgl2');
   const lines=gl.drawArraysInstanced;
   const read=async()=>{
    await paint(true,revision);
    const data=new Uint8Array(canvas.width*canvas.height*4);
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    if(gl.getError()!==gl.NO_ERROR)throw Error('GPU error');
    return data
   };
   s.yaw+=15;
   gl.drawArraysInstanced=()=>{};
   const bare=await read();
   gl.drawArraysInstanced=lines;
   const hairy=await read();
   let fringe=0;
   for(let i=3;i<bare.length;i+=4)if(!bare[i]&&hairy[i]>12)fringe++;
   s.yaw-=15;await paint(false,revision);
   return fringe
  });
  const rounds=[];
  for(const dx of [43,-38,27]){
   await t.waitForTimeout(380);
   const b=await t.locator('#turn').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
   await t.mouse.move(x,y);await t.mouse.down();await t.mouse.move(x+dx,y-6,{steps:6});
   await t.waitForFunction(()=>holder.classList.contains('orbiting'));
   await t.evaluate(()=>{
    window.sampleResult=null;
    window.addEventListener('pointerup',()=>{
     const start=performance.now(),key=appearance(effective());
     let gaps=0;
     function check(){
      if(!holder.classList.contains('orbiting')){
       if(view.b.key===key&&view.source===layerCaches[0].lastHat.image){
        window.sampleResult={ms:Math.round(performance.now()-start),gaps};return
       }
       gaps++
      }
      requestAnimationFrame(check)
     }
     requestAnimationFrame(check)
    },{once:true,capture:true})
   });
   await t.mouse.up();
   await t.waitForFunction(()=>window.sampleResult,null,{timeout:6000});
   rounds.push(await t.evaluate(()=>window.sampleResult))
  }
  // No idle time after rotating. Both operations should retain the actual
  // settled pixels while the GPU staging timer still refers to an older pose.
  await t.evaluate(async()=>{
   const image=view.sprite.image;
   s.x+=.03;
   await paint(true,revision);
   if(!preview.style.transform||view.sprite.image!==image)throw Error('pan lost fibres');
   s.size+=5;
   await paint(true,revision);
   if(holder.classList.contains('orbiting')||view.sprite.image!==image)throw Error('zoom lost fibres');
   await paint(false,revision);
   if(view.b.key!==appearance(effective())||view.source!==layerCaches[0].lastHat.image)throw Error('stale after zoom')
  });
  const report={...checks,gpu,rounds,errors};
  if(checks.cpu<50||checks.smooth||gpu<50||rounds.some(r=>r.gaps)||errors.length)throw Error(JSON.stringify(report));
  return report
 }finally{await t.close()}
}
