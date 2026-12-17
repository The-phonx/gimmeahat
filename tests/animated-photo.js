// Tiny looping GIF with one red and one blue frame. PNG export can hold only one.
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/';
 const ctx=await page.context().browser().newContext({viewport:{width:1100,height:740}});
 const t=await ctx.newPage();
 try{
  if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.goto(url);await t.locator('#importImage').waitFor();
  await t.evaluate(async()=>{
   const header='47494638396101000100800000ff00000000ff21ff0b4e45545343415045322e300301000000';
   const frame='21f904000f0000002c0000000001000100000202';
   const hex=header+frame+'440100'+frame+'4c01003b';
   await useFile(new File([Uint8Array.from(hex.match(/../g),v=>parseInt(v,16))],'loop.gif',{type:'image/gif'}))
  });
  await t.waitForFunction(()=>custom&&view?.hit);
  const b=await t.locator('#face').boundingBox(),clip={x:b.x+b.width*.45,y:b.y+b.height*.85,width:10,height:10};
  const samples=new Set();
  for(let i=0;i<10;i++){
   samples.add((await t.screenshot({clip})).toString('base64'));
   await t.waitForTimeout(75)
  }
  if(samples.size!==1)throw Error('Animated preview for a still PNG: '+samples.size+' distinct colours');
  return samples.size
 }finally{await ctx.close()}
}
