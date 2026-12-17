const fs=require('node:fs'),assert=require('node:assert/strict');
const code=['model','static','random'].map(name=>fs.readFileSync(__dirname+'/../src/studio/'+name+'.js','utf8')).join('\n');
const {rasterHat,drawPattern,mesh,roundHead,wornHead,shape,coverHead}=new Function(code+';return {rasterHat,drawPattern,mesh,roundHead,wornHead,shape,coverHead}')();
const cut=drawPattern(0,()=>.5);
let count=0,minimum=1;
for(const quick of [true,false])for(const style of [1,2]){
 for(const fit of [{len:263,band:54,fur:72,pom:116},{len:300,band:47,fur:62,pom:104}]){
  let full;
  for(const yaw of [0,50,65,75]){
   const s={...fit,style,yaw,pitch:0,roll:10,virtualHead:true,cut};
   const {mask}=rasterHat(s,240,420,57,84,100,quick);
   const area=mask.filter(id=>id===3).length;
   if(!yaw)full=area;
   assert.ok(area>0 && area>.94*full,JSON.stringify({quick,style,fit,yaw,area,full}));
   minimum=Math.min(minimum,area/full);
   count++;
  }
 }
}
console.log(count,'views passed, minimum relative pom area',minimum);

// The same sphere must occlude only what lies behind its front surface.
const head=roundHead({fit:1});
assert.equal(head.rx,head.ry);assert.equal(head.ry,head.rz);
for(const depth of [-1,0,.5,1]){
 const mask=new Uint8Array(101*101).fill(1),z=new Float32Array(mask.length).fill(depth);
 coverHead(head,mask,z,101,50,50,50+50*head.y);
 for(let k=0;k<mask.length;k++){
  const radius=Math.hypot(k%101-50,Math.floor(k/101)-50)/50;
  assert.equal(!!mask[k],Math.hypot(radius,Math.max(0,depth))>=head.rx);
 }
}
for(const quick of [true,false])for(const style of [1,1.5,2]){
 for(const yaw of [60,65,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,90]){
  const s={style,len:184,band:47,fur:62,pom:104,yaw,pitch:-26,roll:-4,cut};
  const geometry=mesh(s,quick),head=wornHead(s,shape(s));
  const render=virtualHead=>rasterHat({...s,virtualHead},224,290,70,91,116,quick,geometry);
  const {mask,visible}=render(true),reference=render(false).mask;
  assert.ok(reference.includes(3)&&mask.includes(3));
  let removed=0;
  for(let k=0;k<mask.length;k++){
   const x=k%224,y=Math.floor(k/224);
   if(reference[k]!==mask[k]){
    assert.equal(mask[k],0);
    assert.notEqual(reference[k],2);
    assert.ok(Math.hypot((x-91)/70-head.x,(116-y)/70-head.y)<head.rx);
    removed++
   }
   if(mask[k]===3)assert.ok(x>=visible.left&&x<=visible.right&&y>=visible.top&&y<=visible.bottom);
  }
  assert.ok(removed>0);
 }
}
console.log('114 tilted views passed');

// Rolling the whole hat must rotate the cutout by the same angle.
// Compare material silhouettes, allowing for the screen-space wool texture.
for(const quick of [true,false])for(const style of [0,.5,1,1.5,2]){
 for(const pitch of [-65,-25,0,40,65]){
  const s={style,len:100,band:47,fur:62,pom:104,yaw:12,pitch,cut,virtualHead:true};
  const n=201;
  const render=roll=>rasterHat({...s,roll},n,n,50,100,100,quick).mask;
  const base=render(0);
  for(const roll of [90,180,270]){
   const mask=render(roll);
   let diff=0,area=0;
   for(let k=0;k<base.length;k++){
    let x=k%n,y=Math.floor(k/n);
    for(let i=0;i<roll;i+=90)[x,y]=[n-1-y,x];
    if(base[k])area++;
    if(!!mask[y*n+x]!==!!base[k])diff++;
   }
   assert.ok(area&&diff/area<.035,JSON.stringify({style,pitch,roll,quick,diff,area}));
  }
 }
}
console.log('150 roll comparisons passed');

for(const style of [0,.5,1,1.5,2])for(const quick of [true,false]){
 const s={style,len:300,band:48,fur:100,pom:100,yaw:35,pitch:-17,roll:0,cut};
 const geometry=mesh(s,quick);
 assert.ok(geometry[0].seams.every(curve=>curve.fold>0),'no fixed double crease on the static panel');
 const {mask}=rasterHat(s,256,350,42,112,92,quick,geometry);
 assert.ok(!mask.includes(4),'guide lines must not become material edges');
 assert.ok(mask.includes(1)&&mask.includes(2)&&mask.includes(3),'cloth, cuff, pom');
}
console.log('10 static crease checks passed');
