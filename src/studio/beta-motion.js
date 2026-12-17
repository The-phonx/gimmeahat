// A damped pendulum responds to motion of the attachment. Integrate in
// real time using short substeps. Motion never mutates the saved pose.
const motion={x:0,z:0,vx:0,vz:0,time:0};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function rest(){Object.assign(motion,{x:0,z:0,vx:0,vz:0,time:0})}
function tug(dx,dz){
 if(reduced.matches||s.len<69)return;
 const gain=clamp((s.len-60)/110)*.65;
 if(!motion.time)motion.time=performance.now();
 motion.x=clamp(motion.x-dx*gain,-.28,.28);
 motion.z=clamp(motion.z-dz*gain,-.23,.23);
}
function swing(){
 if(!motion.time)return false;
 const now=performance.now(),dt=min(.12,(now-motion.time)*.001);
 motion.time=now;
 const n=max(1,Math.ceil(dt*120)),h=dt/n;
 const w=16/sqrt(clamp(s.len/150,.55,2));
 for(let i=0;i<n;i++){
  for(const k of ['x','z']){
   const v='v'+k;
   motion[v]-=h*(motion[k]*w*w+1.12*w*motion[v]);
   motion[k]+=h*motion[v]
  }
 }
 if(reduced.matches||hypot(motion.x,motion.z,motion.vx/w,motion.vz/w)<.003){rest();return false}
 return true
}
function animatePreview(fast,id){
 function tick(){
  if(id!==revision)return;
  const moving=swing();
  const state=effective();
  if(moving){state.swingX=motion.x;state.swingZ=motion.z}
  paint(fast||moving,id,state);
  if(moving)raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
}
