// Use the same photo and input sequence on every web channel.
async page=>{
 const local=true;
 const root='https://dazezhang.com/santa/',samples=[];
 for(const [path,file] of [['','web/index.html'],['test/','test/index.html'],['test/beta.html','test/beta.html']]){
  const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},locale:'zh-CN',hasTouch:true,isMobile:true});
  try{
   const tab=await ctx.newPage(),errors=[];
   tab.setDefaultTimeout(10000);
   tab.on('pageerror',e=>errors.push(e.message));
   await tab.addInitScript(()=>{let seed=777;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)});
   if(local)await tab.route(root+path,r=>r.fulfill({path:'dist/'+file,contentType:'text/html'}));
   await tab.goto(root+path);
   await tab.locator('#importImage').waitFor({state:'visible'});
   await tab.locator('#upload').setInputFiles('assets/sample.jpg');
   await tab.waitForFunction(()=>custom&&view?.sprite&&orbit!==undefined);
   const info=await tab.evaluate(async()=>{
    if(!rasterQueue.available||!orbit)throw Error('Missing accelerated renderer');
    const wait=ms=>new Promise(r=>setTimeout(r,ms)),round=n=>+n.toFixed(2);
    const turns=[],save=[],hits=[],rotated=[];
    const median=a=>round(a.slice().sort((a,b)=>a-b)[1]);
    async function preview(){
     const start=performance.now();
     await $('#save').onclick({currentTarget:$('#save')});
     if(!$('#result').open)throw Error('No preview');
     await $('#resultImg').decode();
     const elapsed=round(performance.now()-start);
     if($('#resultImg').naturalWidth!==495)throw Error('Wrong output size');
     $('#closeResult').click();
     await wait(50);
     return elapsed
    }
    for(let i=0;i<3;i++){
     await wait(1200);
     const start=performance.now();
     for(let j=0;j<12;j++){s.yaw+=3;await paint(true,revision)}
     turns.push(round((performance.now()-start)/12));
     if(!holder.classList.contains('orbiting'))throw Error('GPU rotation missed');
     const canvas=$('.orbit canvas:not(.stationary)'),gl=canvas.getContext('webgl2');
     const pixels=new Uint8Array(canvas.width*canvas.height*4);
     gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR||!pixels.some((x,k)=>k%4===3&&x>100))throw Error('Empty GPU frame');
     update();
     rotated.push(await preview());
     await wait(1200);
     $('#random').click();
     const state=effective(),v=frameScene([state],495,495,true,true).frames[0];
     hits.push(textures.has(planTexture(state,v,false,2.5).id));
     save.push(await preview());
    }
    if(!hits.some(Boolean))throw Error('No prefetched texture');
    return {worker:rasterQueue.available,gpu:!!orbit,turn:median(turns),afterTurn:median(rotated),afterRandom:median(save),hits,turns,rotated,save}
   });
   if(errors.length)throw Error(errors.join(' | '));
   samples.push({path,...info});
  }finally{await ctx.close()}
 }
 return samples
}
