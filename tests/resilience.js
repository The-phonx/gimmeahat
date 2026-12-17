// Fault injection in isolated contexts. Never reads a user's saved draft.
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/',results=[];
 async function probe(name,init,run){
  const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},locale:'en-US',isMobile:true,hasTouch:true});
  const t=await ctx.newPage(),errors=[];
  t.setDefaultTimeout(7000);t.on('pageerror',e=>errors.push(e.message));
  try{
   if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
   await t.addInitScript(init);await t.goto(url);
   const [ok,...data]=await run(t,async()=>{
    await t.locator('#upload').setInputFiles('assets/sample.jpg');
    await t.waitForFunction(()=>custom&&view?.hit)
   });
   results.push([name,!!ok&&!errors.length,...data,errors])
  }catch(e){results.push([name,false,e.message.slice(0,160),errors])}
  finally{await ctx.close()}
 }
 await probe('unresponsive storage',()=>{
  Object.defineProperty(indexedDB,'open',{value:()=>({})})
 },async(t,upload)=>{
  await t.waitForTimeout(2400);
  if(!await t.locator('#importImage').isVisible())return [false,'spinner'];
  await upload();return [true,'manual upload available']
 });
 await probe('damaged draft',()=>{},async(t,upload)=>{
  await upload();
  await t.waitForFunction(()=>!$('#clearDraft').hidden);
  await t.evaluate(()=>new Promise((resolve,reject)=>{
   const db=indexedDB.open('santa-test-draft-preview');
   db.onsuccess=()=>{
    const tx=db.result.transaction('draft','readwrite'),store=tx.objectStore('draft'),key=store.get('id');
    key.onsuccess=()=>{
     const get=store.get(key.result);
     get.onsuccess=()=>{
      const record=get.result;
      record.state.style=25;record.stack.push(null);
      store.put(record,key.result)
     }
    };
    tx.oncomplete=()=>{db.result.close();resolve()};tx.onabort=()=>reject(tx.error)
   }
  }));
  await t.reload();await t.waitForFunction(()=>!body.classList.contains('looking'));
  return t.evaluate(()=>[custom&&face.naturalWidth===495&&s.style<=2&&stack.length===1,custom,s.style,stack.length])
 });
 await probe('JPEG bitmap decoder rejection',()=>{
  const decode=createImageBitmap;
  window.createImageBitmap=(img,...args)=>img.type==='image/jpeg'?Promise.reject(new DOMException('decode','InvalidStateError')):decode(img,...args)
 },async(t,upload)=>{
  await upload();
  return t.evaluate(async()=>{
   $('#patina').value=85;$('#patina').dispatchEvent(new Event('input'));$('#patina').dispatchEvent(new Event('change'));
   await $('#save').onclick({currentTarget:$('#save')});
   const img=$('#resultImg');if(img.src)await img.decode();
   return [$('#result').open&&img.naturalWidth===495,img.naturalWidth,$('#toast').title]
  })
 });
 await probe('silent raster worker',()=>{
  window.Worker=class{postMessage(){} terminate(){}};
  // Run only long watchdog timers at an accelerated rate.
  const later=window.setTimeout.bind(window);
  window.setTimeout=(fn,ms,...args)=>later(fn,ms>=8000?100:ms,...args)
 },async(t,upload)=>{
  await upload();
  return t.evaluate(async()=>{
   await Promise.race([$('#save').onclick({currentTarget:$('#save')}),new Promise(r=>setTimeout(r,3000))]);
   const img=$('#resultImg');if(img.src)await img.decode();
   return [!busy&&$('#result').open&&img.naturalWidth===495,busy,img.naturalWidth]
  })
 });
 if(results.some(r=>!r[1]))throw Error(JSON.stringify(results));
 return results
}
