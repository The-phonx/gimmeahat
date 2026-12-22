// Chromium touch input on a compact phone, a tall phone and in landscape.
async page=>{
 const results=[],url='https://dazezhang.com/santa/test/';
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  const ctx=await page.context().browser().newContext({hasTouch:true,isMobile:true,viewport:{width,height},locale:'zh-CN'});
  try{
   const tab=await ctx.newPage(),errors=[];
   tab.on('pageerror',e=>errors.push(e.message));
   tab.setDefaultTimeout(9000);
   await tab.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
   await tab.goto(url);
   await tab.locator('#upload').setInputFiles('assets/sample.jpg');
   await tab.waitForFunction(()=>custom&&view?.sprite);
   const session=await ctx.newCDPSession(tab);
   const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
   const slide=async(sel,a,b,cancel=false)=>{
    const box=await tab.locator(sel).boundingBox(),x=box.x+box.width*a,y=box.y+box.height/2;
    await touch('touchStart',x,y);
    for(let i=1;i<=5;i++)await touch('touchMove',x+(b-a)*box.width*i/5,y+i*2);
    await touch(cancel?'touchCancel':'touchEnd')
   };
   const check=async(name,fn)=>{
    if(!await tab.evaluate(fn))throw Error(JSON.stringify([width,name,errors,await tab.evaluate(()=>[s.style,s.len,s.lightAngle,history.length,innerHeight,document.documentElement.scrollHeight])]))
   };
   const rail=await tab.locator('#style').boundingBox();
   const centers=await tab.locator('#looks button').evaluateAll(buttons=>buttons.map(b=>{
    const r=b.getBoundingClientRect();return r.left+r.width/2
   }));
   const at=i=>(centers[i]-rail.x)/rail.width;
   await slide('#style',at(0),at(1)+.6*(at(2)-at(1)));
   await check('style',()=>s.style>1.5&&s.style<1.8&&history.length===1);
   await tab.locator('#undo').tap();
   await check('undo',()=>s.style===0);
   for(const i of [1,2,3,0]){
    await tab.touchscreen.tap(centers[i],rail.y+rail.height/2);
    if(Math.abs(await tab.evaluate(()=>s.style)-(i===3?4:i))>.015)throw Error('Style and hat centers diverged');
   }
   for(let i=0;i<centers.length;i++)await tab.locator('#undo').tap();
   await tab.locator('#adjust').tap();
   await tab.waitForTimeout(230);
   const value=await tab.evaluate(()=>s.len);
   await slide('label[for=len]',.1,.6);
   const delta=await tab.evaluate(v=>s.len-v,value);
   const expected=(await tab.locator('label[for=len]').boundingBox()).width/6;
   if(Math.abs(delta-expected)>1)throw Error('Fine adjustment '+delta);
   await check('single undo',()=>history.length===1&&!document.querySelector('.sliding'));
   await tab.locator('#undo').tap();
   if(await tab.evaluate(()=>s.len)!==value)throw Error('Parameter drag did not undo');
   await tab.locator('#lightTab').tap();
   await slide('#lightAngle',.4,.99,true);
   await check('angle',()=>s.lightAngle>130&&!document.querySelector('.sliding')&&history.length===1);
   await check('no overflow',()=>document.documentElement.scrollHeight<=innerHeight+1&&scrollY===0);
   if(errors.length)throw Error(errors.join(','));
   results.push([width,delta])
  }finally{await ctx.close()}
 }
 return results
}
