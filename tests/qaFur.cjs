const assert=require('node:assert/strict'),fs=require('node:fs');
const code=['model','static','random'].map(f=>fs.readFileSync(__dirname+'/../src/studio/'+f+'.js','utf8')).join('\n');
const {rasterHat,randomFur,rollHat,upcoming}=new Function(code+';return {rasterHat,randomFur,rollHat,upcoming}')();
const state={len:100,band:47,pom:104,fur:62,yaw:-5,pitch:9,roll:-4};
const expected=upcoming(()=>rollHat(state));
assert.deepEqual(rollHat(state),expected);
assert.ok(expected.furSeed);
const next=randomFur(expected.furSeed);
assert.notEqual(next,expected.furSeed);
for(const style of [0,.5,1,1.5,2])for(const fur of [0,62,100]){
 const render=furSeed=>rasterHat({...state,style,fur,furSeed},320,240,94,130,146);
 const old=render(),a=render(expected.furSeed),b=render(next);
 assert.deepEqual(old.rgba,render(0).rgba);
 assert.deepEqual(a.rgba,render(expected.furSeed).rgba);
 if(!fur){assert.deepEqual(a.rgba,b.rgba);continue}
 for(const id of [2,3]){
  let changed=0;
  for(let i=0;i<a.mask.length;i++)if(a.mask[i]===id&&
   (a.mask[i]!==b.mask[i]||a.rgba[i*4]!==b.rgba[i*4]))changed++;
  assert.ok(changed>10,JSON.stringify({style,fur,id,changed}));
 }
}
console.log('Fur texture, zero fluff, legacy seed, reproducibility and next roll passed');
