// playwright-cli run-code --filename tests/editor-orbit.js
// Read back real GPU pixels separately from the main-thread speed benchmark.
async page=>{
 const tab=await page.context().newPage(),errors=[];
 tab.on('pageerror',e=>errors.push(e.message));
 try{
  await tab.setViewportSize({width:390,height:844});
  await tab.route('https://*.hat.test/**',r=>r.fulfill({path:'dist/SantaStudio.html',contentType:'text/html'}));
  await tab.addInitScript(()=>{let seed=777;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)});
  await tab.goto('https://orbit'+Date.now()+'.hat.test/');
  await tab.locator('#upload').setInputFiles('assets/sample.jpg');
  await tab.waitForFunction(()=>custom&&!!view&&!!layerCaches[0]?.lastHat,null,{timeout:4000}).catch(()=>{throw Error('import')});
  await tab.waitForTimeout(850);
  const box=await tab.locator('#turn').boundingBox();
  const old=await tab.evaluate(()=>[view.x,view.y,s.yaw]);
  await tab.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await tab.mouse.down();
  await tab.mouse.move(box.x+box.width/2+58,box.y+box.height/2-47,{steps:18});
  await tab.waitForFunction(()=>holder.classList.contains('orbiting'),null,{timeout:2500});
  await tab.mouse.up();
  await tab.waitForFunction(yaw=>s.yaw!==yaw&&view.b.key===appearance(effective())&&view.source===layerCaches[0].lastHat.image,old[2],{timeout:3500}).catch(()=>{throw Error('release')});
  const result=await tab.evaluate(async old=>{
   if(view.x!==old[0]||view.y!==old[1]||!$('.orbit').hidden)throw Error('pivot or release');
   if(navigator.hardwareConcurrency>=4&&!navigator.connection?.saveData){
    const item=effective(),frame=framing(item,face.naturalWidth,face.naturalHeight,true,true);
    const key=planTexture(item,frame,false,2.5).id;
    if(!textures.has(key)&&!pendingTextures.has(key))throw Error('release export not started')
   }
   const events=[];
   for(const [style,len,manual] of [[0,100,0],[1,40,0],[2,160,0],[.45,300,37]]){
    if(style===1)$('#addHat').click();
    Object.assign(s,{style,len,manual,mirror:style===2?-1:1});
    const id=++revision;
    await paint(false,id);
    await new Promise(r=>setTimeout(r,260));
    const frames=new Set();
    for(const yaw of [-40,5,65,125]){
     s.yaw=yaw;s.pitch=yaw>60?-25:16;
     await paint(true,id);
     if(!holder.classList.contains('orbiting')||$('.orbit').children.length!==stack.length)throw Error('missing layers');
     const c=$('.orbit canvas:not(.stationary)'),gl=c.getContext('webgl2');
     const pixels=new Uint8Array(c.width*c.height*4);
     gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR)throw Error('GPU error');
     let h=0,red=0,white=0;
     for(let i=0;i<pixels.length;i+=4){
      h=Math.imul(h,31)+pixels[i]|0;
      if(pixels[i]>100&&pixels[i+1]<85)red++;
      if(pixels[i+1]>150)white++
     }
     if(white<20)throw Error('empty render '+style+' '+yaw);
     if(red<20){
      // At steep angles the short crown can disappear behind the cuff.
      const it=effective(),v=framing(it,view.w,view.h,true);
      const ref=await textureFor(it,v,true,planTexture(it,v,true,1),0,always);
      if(ref.pick.reduce((n,value)=>n+(value===1),0)>80)throw Error('missing crown')
     }
     frames.add(h)
    }
    if(frames.size!==4)throw Error('frozen camera');
    events.push({style,len,manual,frames:frames.size})
   }
   mode(false);
   const until=performance.now()+7500;
   while(!view.standalone||view.source!==layerCaches[0].lastHat.image){
    if(performance.now()>until)throw Error('standalone load');
    await new Promise(r=>setTimeout(r,20))
   }
   await new Promise(r=>setTimeout(r,270));
   s.yaw=wrap(s.yaw+34);
   await paint(true,revision);
   if(!holder.classList.contains('orbiting'))throw Error('standalone rotation');
   await paint(false,revision);
   if(!$('.orbit').hidden||view.b.key!==appearance(effective()))throw Error('failed settle');
   return events
  },old);
  return result
 }finally{await tab.close();if(errors.length)throw Error(errors.join(' | '))}
}
