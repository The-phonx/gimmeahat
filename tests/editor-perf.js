// playwright-cli run-code --filename tests/editor-perf.js
// Use an isolated origin so drafts from other runs cannot affect this sample.
async page=>{
 const tab=await page.context().newPage(),errors=[];
 tab.on('pageerror',e=>errors.push(e.message));
 try{
  await tab.setViewportSize({width:390,height:844});
  await tab.route('https://*.hat.test/**',r=>r.fulfill({path:'dist/SantaStudio.html',contentType:'text/html'}));
  await tab.addInitScript(()=>{
   let seed=777;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
   window.blocks=[];new PerformanceObserver(l=>blocks.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});
   window.marks=[];
   document.addEventListener('DOMContentLoaded',()=>{
    const originalPaint=paint;
    paint=async(fast,...args)=>{
     const prior=view;
     await originalPaint(fast,...args);
     if(view!==prior)marks.push({fast,time:performance.now()})
    };
   })
  });
  await tab.goto('https://bench'+Date.now()+'.hat.test/');
  await tab.waitForFunction(()=>window.marks.some(m=>!m.fast));
  await tab.waitForTimeout(1900);
  return await tab.evaluate(async()=>{
   const time=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const round=x=>+x.toFixed(3);
   const median=values=>round(values.sort((a,b)=>a-b)[Math.floor(values.length/2)]);
   const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('').slice(0,16);
   const digest=c=>hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data);
   const result={first:round(marks[0].time),sharp:round(marks.find(m=>!m.fast).time),blocks:blocks.slice(),worker:typeof rasterQueue==='undefined'?false:rasterQueue.available};
   const next=async fn=>{
    const start=time();marks.length=0;
    await fn();
    while(!marks.some(m=>!m.fast)){
     if(time()-start>7000)throw Error('No settled frame');
     await sleep(5)
    }
    return [round(marks[0].time-start),round(marks.find(m=>!m.fast).time-start)]
   };
   const file=new File([await (await fetch(sample)).blob()],'sample.jpg',{type:'image/jpeg'});
   result.import=await next(()=>useFile(file));
   await sleep(1300);
   result.width=face.naturalWidth;
   result.preview=await digest(preview);
   result.thumbs=await Promise.all([...hats.map(h=>h.btn),...looks].map(btn=>digest(btn.querySelector('canvas'))));
   const batch=async (n,fn)=>{
    const times=[];
    for(let i=0;i<n;i++){
     fn(i);const start=time();
     await paint(true,revision);times.push(time()-start);
    }
    return round(times.reduce((a,b)=>a+b)/n)
   };
   const run=async()=>{
    const x=s.x,yaw=s.yaw;
    const move=await batch(30,i=>s.x=x+.004*i);
    const turn=await batch(12,i=>s.yaw=yaw+i*3);
    s.x=x;s.yaw=yaw;await paint(false,revision);
    return {move,turn}
   };
   result.single=await run();
   let blob;
   HTMLAnchorElement.prototype.click=function(){blob=fetch(this.href).then(r=>r.blob())};
   const saveTest=async id=>{
    blob=null;
    const start=time();
    await $('#'+id).onclick({currentTarget:$('#'+id)});
    const ms=round(time()-start);
    if(!blob)throw Error('No PNG');
    const data=await blob,im=await createImageBitmap(data);
    return [ms,im.width,im.height,await hash(await data.arrayBuffer())]
   };
   await sleep(800);
   result.save=await saveTest('save');
   result.full=await saveTest('full');
   const times=[];
   result.rolls=times;
   for(let i=0;i<5;i++){
    times.push(await next(()=>$('#random').click()));
    await sleep(100);
   }
   result.random=[median(times.map(t=>t[0])),median(times.map(t=>t[1]))];
   await next(()=>$('#addHat').click());
   await sleep(1100);result.double=await run();
   result.twoPNG=await saveTest('save');
   Object.assign(s,{len:300,fur:100,pitch:-22,style:.45,manual:37,mirror:-1,x:.89});
   await next(()=>update());
   result.patina=await saveTest('full');
   result.multiPreview=await digest(preview);
   await sleep(1000);
   $('#random').click();
   result.instant=await saveTest('save');
   // No pause between rolls. Check the final state after a three-roll burst.
   $('#random').click();$('#random').click();
   result.burst=await saveTest('save');
   // A desktop user points at a preset before selecting it.
   await sleep(1200);
   const btn=hats[1].btn;
   btn.dispatchEvent(new Event('pointerenter'));
   await sleep(850);
   btn.click();
   result.preset=await saveTest('save');
   return result
  })
 }finally{await tab.close();if(errors.length)throw Error(errors.join(' | '))}
}
