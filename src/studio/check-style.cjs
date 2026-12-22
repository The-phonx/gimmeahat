// Included in the studio source archive so local builds and deployment check
// the same renderer, without shipping test code to browsers.
const assert=require('node:assert/strict');
module.exports=function checkStyle(engine){
 const {shape,hatGeometry,longPile}=new Function(engine+'\nreturn {shape,hatGeometry,longPile}')();
 // Changing the finish can change folds and fibre detail, never the underlying
 // cross sections or the pom attachment, including the blended length range.
 let poses=0;
 for(const len of [40,100,158,159,184,208,257,258,300])for(const fur of [62,100]){
  const pose={len,fur,band:48,pom:100,yaw:45,pitch:-15,roll:20,
   body:{lean:.1,rise:1.05,reach:.02,girth:.97,full:.03,drop:.02,swing:.09,bow:-.12}};
  const path=(s,quick)=>{
   const g=hatGeometry(s,shape(s),quick,longPile(s));
   return [g.ball,...Array.from({length:81},(_,i)=>g.cloth(i/80).ring)]
  };
  const base=path({...pose,style:0,virtualHead:true},false);
  assert.ok(base.flat().every(Number.isFinite));
  for(const quick of [true,false])for(const virtualHead of [true,false])for(const style of [0,.25,.5,.75,1,1.5,2,2.5,3,3.5,4]){
   assert.deepEqual(path({...pose,style,virtualHead},quick),base,
    JSON.stringify({len,fur,quick,virtualHead,style}));
   poses++;
  }
 }
 console.log(poses,'style and head combinations kept the same cloth path and pom');
};
