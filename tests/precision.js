// playwright-cli run-code --filename tests/precision.js
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/';
 const ctx=await page.context().browser().newContext({viewport:{width:1200,height:800},locale:'en-US'});
 const t=await ctx.newPage(),errors=[],results=[];
 t.setDefaultTimeout(12000);
 const check=(name,valid,details)=>results.push([name,!!valid,details]);
 t.on('pageerror',e=>errors.push(e.message));
 try{
  if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.goto(url);
  await t.locator('#importImage').waitFor();
  const cut=await t.evaluate(async()=>{
   // The red/transparent boundary must not move after cancelling each resize.
   const c=bitmap(200,500),g=c.getContext('2d');g.fillStyle='red';g.fillRect(0,0,200,250);
   await openCrop(await new Promise(r=>c.toBlob(r)));
   const crop=$('#cropScreen'),edge=()=>$('#cutPreview').getContext('2d').getImageData(70,68,1,1).data[3];
   const first=edge();
   for(let i=0;i<10;i++)for(const key of ['-','='])crop.dispatchEvent(new KeyboardEvent('keydown',{key}));
   const last=edge();
   await $('#cut').onclick();
   const out=bitmap(200,200).getContext('2d');out.drawImage(face,0,0);
   return [first,last,out.getImageData(100,99,1,1).data[3],out.getImageData(100,100,1,1).data[3]]
  });
  check('crop centre and exact alpha boundary',cut.join()==='255,255,255,0',cut);
  await t.locator('#upload').setInputFiles('assets/sample.jpg');
  await t.waitForFunction(()=>custom&&face.naturalWidth===495&&view?.hit);
  const redo=await t.evaluate(()=>{
   $('#reset').click();$('#random').click();$('#undo').click();
   const baseline=history.length;$('#reset').click();
   return [history.length-baseline,future.length,$('#redo').disabled]
  });
  check('no-op reset keeps redo',redo.join()==='0,1,false',redo);
  const wheel=await t.evaluate(()=>{
   const zoom=(deltaY,deltaMode)=>{
    card.dispatchEvent(new WheelEvent('wheel',{deltaY,deltaMode,cancelable:true}));
    endGesture();const size=s.size;$('#undo').click();return size
   };
   return [s.size,zoom(-48,0),zoom(-3,1),zoom(-1,2)]
  });
  check('line and page wheel steps',wheel[1]>wheel[0]&&wheel[1]===wheel[2]&&wheel[3]>wheel[2],wheel);
  await t.locator('#save').focus();await t.keyboard.press('Enter');
  await t.locator('#result[open]').waitFor();await t.keyboard.press('Escape');
  await t.waitForTimeout(150);
  const focus=await t.evaluate(()=>document.activeElement.id||document.activeElement.tagName);
  check('return keyboard focus after save',focus==='save',focus);
  await t.evaluate(()=>{$('#addHat').click();$('#presets button:last-child').click()});
  await t.waitForFunction(()=>view?.frames.length===2&&view.b.key===appearance(effective())&&orbit?.draw(effective(),view.w,view.h)===false&&$('.orbit .stationary'));
  const hit=await t.evaluate(()=>{
   // Turn the extra-long hat upside down. Sample opaque GPU pixels well
   // inside the photo and away from the other layer, before the CPU pass.
   s.roll=wrap(s.roll+180);
   if(!orbit.draw(effective(),view.w,view.h))return null;
   const c=$('.orbit canvas:not(.stationary)'),gl=c.getContext('webgl2');
   const b=c.getBoundingClientRect(),p=holder.getBoundingClientRect(),rgba=new Uint8Array(c.width*c.height*4);
   gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
   let visible=0,miss=0;
   for(let y=5;y<c.height-5;y+=6)for(let x=5;x<c.width-5;x+=6){
    const u=b.x-p.x+(x+.5)*b.width/c.width,v=b.y-p.y+(c.height-y-.5)*b.height/c.height;
    if(u<0||v<0||u>=p.width||v>=p.height||view.frames[0].hit(u,v))continue;
    if([0,4,-4,c.width*4,-c.width*4].some(d=>rgba[4*(y*c.width+x+d)+3]<250))continue;
    visible++;if(!view.hit(u,v))miss++
   }
   update();return [visible,miss]
  });
  check('hit mask during GPU turn',hit&&hit[0]>10&&hit[1]<hit[0]*.1,hit);
  check('uncaught errors',!errors.length,errors);
  if(results.some(r=>!r[1]))throw Error(JSON.stringify(results));
  return results
 }finally{await ctx.close()}
}
