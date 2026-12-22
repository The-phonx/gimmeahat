// playwright-cli run-code --filename tests/qaStylePosition.js
async page=>{
 const ctx=await page.context().browser().newContext({viewport:{width:1280,height:900}});
 try{
  const t=await ctx.newPage(),results=[];
  t.setDefaultTimeout(10000);
  await t.route('https://style.test/',r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.goto('https://style.test/');
  await t.locator('#upload').setInputFiles('assets/sample.jpg');
  await t.waitForFunction(()=>custom&&view?.sprite);
  await t.evaluate(()=>change(()=>Object.assign(s,{...initial(),len:300,band:48,fur:100,pom:100,
   yaw:45,pitch:-15,roll:20,mirror:1,x:.53,y:.19,size:62,virtualHead:true})));
  if(await t.locator("#looks button").count()!==4)throw Error("Missing pixel preset");
  for(const style of [0,1,2,3,4]){
   if(style===3)await t.locator('#style').evaluate(el=>{
    el.value='2.5';el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))
   });
   else await t.locator('#looks button').nth(style===4?3:style).click();
   await t.waitForFunction(i=>s.style===i&&view?.hit&&layerCaches[0]?.lastHat?.key===planTexture(effective(),view,false,1).key,style);
   const preview=await t.evaluate(()=>{
    const {w,h,hit}=view;
    let n=0,x=0,y=0;
    for(let j=h;j<2*h;j++)for(let i=0;i<w;i++)if(hit(i,j)===3){n++;x+=i;y+=j}
    if(!n)throw Error('Missing preview pom');
    return [x*495/(n*w),y*495/(n*h)]
   });
   await t.click('#adjust');await t.click('#full');
   const result=t.locator('#result[open] #resultImg');
   await result.waitFor({state:'visible'});
   const png=await result.evaluate(async img=>{
    await img.decode();
    const {pad}=frameScene([effective()],495,495,true,true);
    const g=bitmap(img.naturalWidth,img.naturalHeight).getContext('2d');
    g.drawImage(img,0,0);
    const {width,height,data}=g.getImageData(0,0,g.canvas.width,g.canvas.height);
    let n=0,x=0,y=0;
    for(let j=495+pad.t;j<height;j++)for(let i=0;i<width;i++){
     const k=4*(j*width+i);
     if(data[k+3]>127&&data[k+1]>120){n++;x+=i-pad.l;y+=j-pad.t}
    }
    if(!n)throw Error('Missing exported pom');
    return [x/n,y/n]
   });
   results.push({style,preview,png});
   await t.click('#closeResult');await t.click('#adjust')
  }
  // Ink and fur can shift the measured centroid slightly.
  for(const r of results)for(const p of [r.preview,r.png]){
   if(Math.hypot(p[0]-results[0].png[0],p[1]-results[0].png[1])>4)throw Error(JSON.stringify(results))
  }
  return results
 }finally{await ctx.close()}
}
