// playwright-cli run-code --filename tests/instant-export.js
// Compare immediate exports against a fresh render of the same pose with the
// layer cache bypassed. The fixture is an opaque JPEG, so compare all RGBA.
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/';
 const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN'});
 const t=await ctx.newPage(),errors=[];
 t.setDefaultTimeout(20000);
 t.on('pageerror',e=>errors.push(e.message));
 try{
  if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.addInitScript(()=>{let n=53;Math.random=()=>((n=Math.imul(n,16807)>>>0)/4294967296)});
  await t.goto(url);
  await t.locator('#upload').setInputFiles('assets/sample.jpg');
  await t.waitForFunction(()=>custom&&view?.hit);
  const runs=await t.evaluate(async()=>{
   const read=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   const w=face.naturalWidth,h=face.naturalHeight;
   let total=0,actions=0;
   for(let round=0;round<12;round++){
    if(round===4||round===8)$('#addHat').click();
    if(round===6)$('#removeHat').click();
    for(let i=0;i<15;i++){
     const key=i%5===0?'ArrowUp':'ArrowRight';
     $('#turn').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
     if((i+round)%4===0){$('#random').click();actions++}
     if(i===7)await new Promise(r=>requestAnimationFrame(r));
     actions++
    }
    const state=composition(effective(),true);
    const saving=$('#save').onclick({currentTarget:$('#save')});
    for(let n=0;n<4;n++)$('#save').click();
    await saving;
    if(!$('#result').open)throw Error('Missing preview at '+round);
    const img=$('#resultImg');await img.decode();
    if(img.naturalWidth!==w||img.naturalHeight!==h)throw Error('Output changed dimensions');
    const actual=bitmap(w,h),expect=bitmap(w,h),g=expect.getContext('2d');
    actual.getContext('2d').drawImage(img,0,0);g.drawImage(face,0,0);
    for(const item of state){
     const frame=framing(item,w,h,true,true),{b,x,y,u}=frame;
     const {U}=planTexture(item,frame,false,2.5);
     const W=Math.ceil((b.w+.13)*U),H=Math.ceil((b.h+.13)*U);
     const sprite=renderHat(item,W,H,U,W/2-b.x*U,H/2+b.y*U,false);
     g.save();g.translate(x,y);g.scale(item.mirror,1);g.imageSmoothingQuality='high';
     g.drawImage(sprite,u*(b.x-W/2/U),u*(-b.y-H/2/U),W*u/U,H*u/U);g.restore()
    }
    const a=read(actual),b=read(expect);
    const diff=a.findIndex((v,i)=>v!==b[i]);
    if(diff!==-1)throw Error('Mismatch round '+round+' byte '+diff+' got '+a[diff]+' expected '+b[diff]);
    total+=w*h;$('#closeResult').click()
   }
   return {actions,rounds:12,pixels:total}
  });
  if(errors.length)throw Error(errors.join(' | '));
  return runs
 }finally{await ctx.close()}
}
