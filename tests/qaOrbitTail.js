// playwright-cli run-code --filename tests/qaOrbitTail.js
async page=>{
 await page.route('https://orbit-tail.test/**',r=>r.fulfill({path:'dist/SantaStudio.html',contentType:'text/html'}));
 await page.goto('https://orbit-tail.test/');
 await page.waitForFunction(()=>view?.sprite&&orbit!==undefined,null,{timeout:5000});
 return page.evaluate(async()=>{
  if(!orbit)throw Error('WebGL preview unavailable');
  const results=[];
  if(typeof rearForeground!=='undefined'||document.querySelector('#headTab'))throw Error('experimental head in stable');
  // Roll without uploading a new mesh. The head uniform must follow every frame.
  for(const style of [0,.5,1,1.5,2]){
   const st={...initial(),style,len:100,yaw:0,pitch:0,roll:0,ink:1,virtualHead:true,size:60};
   const frame=framing(st,320,320,true);
   frame.frames=[frame];orbit.prepare(st,frame);
   for(const pitch of [-65,-10,0,65]){
    const read=roll=>{
     if(!orbit.draw({...st,yaw:12,pitch,roll},320,320))throw Error('GPU preview skipped');
     const g=bitmap(240,240).getContext('2d');
     g.drawImage(document.querySelector('.orbit canvas'),0,0,240,240);
     return g.getImageData(0,0,240,240).data
    };
    const a=read(0),b=read(180);
    let area=0,diff=0;
    for(let k=3;k<a.length;k+=4){
     if(a[k]>127)area++;
     if((a[k]>127)!==(b[a.length+2-k]>127))diff++;
    }
    if(!area||diff>area*.035)throw Error(JSON.stringify({style,pitch,area,diff}))
   }
   orbit.end()
  }
  for(const style of [0,.5,1,1.5,2])for(const virtualHead of [true,false]){
   const st={...effective(),virtualHead,style,len:300,band:48,fur:100,pom:100,yaw:0,pitch:-15,roll:0,mirror:-1,x:.5,y:.19,size:57,patina:0};
   const frame=framing(st,240,240,true);
   frame.frames=[frame];
   orbit.prepare(st,frame);
   let maxDelta=0;
   for(const yaw of [68,71,72,81,85,88,90,92,99,165,169]){
    const state={...st,yaw};
    if(!orbit.draw(state,240,240))throw Error('GPU preview skipped');
    const canvas=document.querySelector('.orbit canvas');
    const g=bitmap(320,420).getContext('2d',{willReadFrequently:true});
    const size=parseFloat(canvas.style.width);
    g.save();g.translate(160,70);g.scale(-1,1);g.drawImage(canvas,-size/2,-size/2,size,size);g.restore();
    const area=()=>{let n=0;const a=g.getImageData(0,125,320,295).data;for(let i=3;i<a.length;i+=4)if(a[i]>127)n++;return n};
    const gpu=area();
    g.clearRect(0,0,320,420);
    const v=framing(state,240,240,true);
    g.save();g.translate(160-v.x,70-v.y);await layer(g,state,v,true,1,{});g.restore();
    const cpu=area();
    const delta=Math.abs(cpu-gpu);maxDelta=Math.max(maxDelta,delta);
    if(delta>Math.max(240,cpu*.23)||Math.min(cpu,gpu)<650)throw Error(JSON.stringify({style,virtualHead,yaw,cpu,gpu}))
   }
   orbit.end();results.push({style,virtualHead,maxDelta});
  }
  return results
 })
}
