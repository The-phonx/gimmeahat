// The rigid head turns with the brim, including its depth at steep pitch.
function wornHead(s,q){
 const head=roundHead(q);
 const [x,y,z]=project(s)(0,head.y,0);
 return {...head,x,y,z}
}

// A continuous outer arc over the crown, a tighter fold inside, and one
// long sweep to the pom. The cuff and the centre of rotation stay put.
function longPanel(q,drawn=0){
 const {fit,body,drape}=q;
 const crown={...q,X:q.X-.052*fit,H:q.H+.096,J:q.J-.103*fit,K:q.K+.006,r:q.r+.064};
 const {X,H,J,K,r}=crown;
 const x=q.c+.044, y=q.y-.25, z=q.midZ+.123;
 const tipX=x-.137+(body?.swing??0),tipY=q.py+.235*drape;
 // Clear the head in side view before ink outlines its cut.
 // Move the last control point less than the pom to keep a curved taper.
 const baseZ=q.z+.205;
 const sweep=drawn*max(0,.922*fit+1.05*q.R-baseZ);
 const tipZ=baseZ+sweep;
 const D=y-tipY,dz=.39,offset=.148;
 const bow=body?.bow??0;
 // Use the same tangent on both sides of the join. The six coordinates
 // describe the two silhouette edges, depth radius and forward offset.
 const start=[x+r,y,x-r,y-offset,r,z];
 const end=[tipX+.062,tipY,tipX-.062,tipY,.06,tipZ];
 const out=[x+r+.47,y-D*.32,x-r+.61,y-offset-D*.32,r-.08,z+dz];
 const tuck=x-.873+bow;
 const back=[tuck+.197,tipY+D*.31,tuck-.197,tipY+D*.31,.14,baseZ+.186+.28*sweep];
 const top=[X,H,J,K,r+.14,.12];
 const over=[mix(X,x+r,.6),H-.026,mix(J,x-r,.26),K+.052,r+.085,.162];
 const handle=[.61,.61,.224,.224,.52,.52];
 const join=start.map((a,i)=>a+(a-out[i])*handle[i]/(D*.32));
 function arc(t){
  if(t<=1)return profile(crown,t);
  const u=t<1.5?2*t-2:2*t-3;
  const [a,b,c,d]=t<1.5?[top,over,join,start]:[start,out,back,end];
  const [l,h,g,k,rz,f]=a.map((p,i)=>bez(p,b[i],c[i],d[i],u));
  return [(l+g)/2,(h+k)/2,f,(g-l)/2,(k-h)/2,rz]
 }
 // Round over the crest with the incoming and outgoing fabric tangents.
 const lo=.855,hi=1.145,L=arc(lo),R=arc(hi);
 const a=arc(lo+.001).map((p,i)=>L[i]+(p-L[i])*(hi-lo)/.003);
 const b=arc(hi-.001).map((p,i)=>R[i]+(p-R[i])*(hi-lo)/.003);
 function section(t){
  if(t<=lo||t>=hi)return arc(t);
  return L.map((p,i)=>bez(p,a[i],b[i],R[i],(t-lo)/(hi-lo)))
 }
 return {point:[tipX,tipY,tipZ],section}
}
// Fold the panel diagonally from the inside of the turn, then let the
// fabric gather into the pom. This runs in hat coordinates in every pose.
function panelFolds(ring,t,strength,cut){
 const [x,y,z,rx,ry,rz]=ring;
 const w=rx*rx+ry*ry,v=t-1;
 const phase=(cut?.twist??0)*.12;
 const a=.91-3.6*(v-.122)+.26*sin(12*v)+phase;
 const b=.73-4.47*(v-.54)+.26*sin(16*v)+phase;
 const pull=sin(PI*clamp((v-.048)/.68))**2;
 const fall=sin(PI*clamp((v-.33)/.68))**2;
 const ease=clamp((v-.025)/.29);
 const weight=strength*ease*ease*(3-2*ease)*clamp((1-v)*12);
 const groove=d=>.115*Math.exp(-((d-.325)**2)/.085)-.215*Math.exp(-(d*d)/.035);
 return p=>{
  const X=p[0]-x,Y=p[1]-y,Z=p[2]-z;
  const u=(X*rx+Y*ry)/w,r=hypot(u,Z/rz)||1;
  const side=u/r;
  const ripple=.051*sin(48*v-3*side+sin(22*v))+.024*sin(93*v+5*side);
  const profile=1+pull*groove(side-a)+fall*groove(side-b)+fall*ripple*(1-.75*side**2);
  const k=mix(1,profile/r,weight);
  return [x+X*k,y+Y*k,z+Z*k]
 }
}
// A fixed hat in local coordinates. Only the camera transform changes
// during rotation. Keep the pom attached to the authored tip.
function hatGeometry(s,q,quick,pile){
 const u=clamp((s.len-158)/100),long=u*u*(3-2*u);
 const panel=long?longPanel(q,useHead(s)?clamp(s.style??0):0):null;
 const rows=quick?(long?48:32):(q.drape||long?164:112);
 let {px:x,py:y,z,R,stand,tip}=q;
 if(long)[x,y,z]=[x,y,z].map((p,i)=>mix(p,panel.point[i],long));
 y-=min(.115,R*.34);
 if(stand){
  x=mix(x,tip.x,stand);
  y=mix(y,tip.y+R*.29,stand);
  z=mix(z,tip.z,stand);
 }
 const deform=point=>point;
 const folds=long*styleMix(s.style,1,.53,0)*(s.cut?.47:.72);
 function cloth(v){
  const t=v*2;
  let ring=long===1?panel.section(t):profile(q,t);
  // Smooth the seam between the shoulder and a long velvet panel.
  if(long<1&&pile&&abs(t-1.5)<.155){
   const weight=pile*(1-((t-1.5)/.155)**2)**2;
   const a=profile(q,t-.053),b=profile(q,t+.053);
   const c=profile(q,t-.026),d=profile(q,t+.026);
   ring=ring.map((p,i)=>mix(p,(a[i]+b[i]+3*(c[i]+d[i])+4*p)/12,weight));
  }
  if(long>0&&long<1)ring=panel.section(t).map((p,i)=>mix(ring[i],p,long));
  return {ring,deform:folds&&t>1.025?panelFolds(ring,t,folds,s.cut):deform}
 }
 return {ball:[x,y,z],rows,cloth}
}
