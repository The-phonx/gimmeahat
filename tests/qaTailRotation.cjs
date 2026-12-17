const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['model','static'].map(name=>fs.readFileSync(__dirname+'/../src/studio/'+name+'.js','utf8')).join('\n');
const {rasterHat,mesh}=new Function(code+';return {rasterHat,mesh}')();
// Measure the lower panel independently of the much larger, stationary cuff.
// Cover both sides of the old pom connectivity threshold, also during drag.
let frames=0,peak=0,peakOff=0;
for(const style of [0,.5,1,1.5,2])for(const quick of [true,false]){
 const pitch=quick?0:-15;
 for(const [start,end] of (quick?[[50,180]]:[[67,74],[84,96],[160,173]])){
  const prev=[];
  for(let yaw=start;yaw<=end;yaw++){
   const s={len:300,fur:100,band:48,pom:100,style,pitch,yaw,roll:0,virtualHead:true};
   const geometry=mesh(s,quick);
   for(const virtualHead of [true,false]){
    const {mask}=rasterHat({...s,virtualHead},164,275,34,82,67,quick,geometry);
    let area=0,pom=0;
    for(let k=164*100;k<mask.length;k++)if(mask[k]){
     if(mask[k]===3)pom++;
     area++
    }
    assert.ok(pom>210,'lost the pom outside the avatar');
    const change=Math.abs(area-(prev[+virtualHead]??area));
    prev[+virtualHead]=area;
    if(virtualHead)peak=Math.max(change,peak);else peakOff=Math.max(change,peakOff);
    assert.ok(change<180,JSON.stringify({style,quick,yaw,virtualHead,area,change}));
    frames++;
   }
  }
 }
}
console.log({frames,peak,peakOff})
