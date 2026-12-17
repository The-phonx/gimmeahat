// playwright-cli run-code --filename tests/qaAvatarFit.js
async page=>{
 const errors=[],results=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://avatarfit.test/**',r=>r.fulfill({path:'dist/SantaStudio-beta.html',contentType:'text/html'}));
 await page.goto('https://avatarfit.test/'+Date.now());
 await page.setViewportSize({width:1280,height:850});
 await page.evaluate(async()=>{
  await face.decode();
  matched=await matchImage(face,null);
  s={...initial(),style:1,len:163,band:47,fur:62,pom:104,yaw:52,pitch:-24,roll:-6,mirror:-1,x:255/495,y:86/495,size:60};
  if(grips.getAttribute('aria-pressed')==='true')grips.click();
  update()
 });
 for(const source of ['duck','cat']){
  if(source==='cat'){
   await page.locator('#upload').setInputFiles('assets/gallery/2.webp');
   await page.waitForFunction(()=>custom&&face.naturalWidth===320);
   await page.evaluate(()=>change(()=>Object.assign(s,{x:143/320,y:74/265,size:81,yaw:58,pitch:-9,roll:6,len:148,fur:90,mirror:1})));
  }
  for(const style of [0,.5,1,1.5,2]){
   await page.evaluate(style=>{
    styleRange.value=style;
    for(const type of ['input','change'])styleRange.dispatchEvent(new Event(type,{bubbles:true}));
   },style);
   await page.waitForFunction(()=>view?.foreground&&view.sprite&&layerCaches[0]?.lastHat?.key===planTexture(effective(),view,false,1).key);
   const check=await page.evaluate(async()=>{
    const st=effective(),w=face.naturalWidth,h=face.naturalHeight;
    if(rearForeground({...st,virtualHead:false},face))throw Error('wrong occlusion direction');
    const v=frameScene([st],w,h,true,true).frames[0];
    const plain=framing(st,w,h,true,true);
    // Render the same full geometry against a transparent foreground.
    plain.foreground={canvas:bitmap(w,h),w,h,data:new Uint8Array(w*h)};
    const front={...st,yaw:-50},fv=frameScene([front],w,h,true,true).frames[0];
    const frontCache={};
    await layer(bitmap(w,h).getContext('2d'),front,fv,false,1,frontCache);
    if(frontCache.lastHat.depthMask.some(Boolean))throw Error('front tail hidden');
    for(const a of [v,plain]){
     const g=bitmap(w,h).getContext('2d');
     await layer(g,st,a,false,2.5,{});
     a.rgba=g.getImageData(0,0,w,h).data
    }
    let covered=0,kept=0;
    for(let i=0;i<w*h;i++){
     const x=i%w,y=floor(i/w),k=i*4+3;
     if(plain.rgba[k]<240)continue;
     if(v.rgba[k]<10&&plain.hit(x,y)&&!v.hit(x,y))covered++;
     if(plain.hit(x,y)===2&&v.rgba[k]>230)kept++;
    }
    if(covered<20||kept<300)throw Error(JSON.stringify({covered,kept,style:st.style}));
    return {covered,kept}
   });
   const download=page.waitForEvent('download',{timeout:6000});
   await page.evaluate(()=>document.querySelector('#full').click());
   await (await download).saveAs('output/playwright/'+source+'-'+style+'.png');
   results.push({source,style,...check})
  }
  const p=await page.evaluate(()=>{const rect=holder.getBoundingClientRect();return {x:rect.left+view.x,y:rect.top+view.y,start:s.x}});
  await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+18,p.y+9,{steps:5});await page.mouse.up();
  await page.waitForFunction(x=>s.x>x&&view?.foreground&&Math.abs(view.x-s.x*view.w)<.1,p.start,{timeout:4000})
 }
 if(errors.length)throw Error(errors.join(','));
 return results
}
