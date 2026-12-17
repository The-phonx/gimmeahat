// Inextensible elastic spine of the unsupported fabric. Space is local to
// the brim. Convert world gravity (and the moving attachment's inertia)
// back into that frame, so rolling the hat never rolls gravity with it.
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add3=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
const sub3=(a,b)=>add3(a,b,-1);
function unit3(a){
 const r=1/(hypot(...a)||1);
 return [r*a[0],r*a[1],r*a[2]]
}
function cross3(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function turn3(v,axis,angle){
 const c=cos(angle);
 return add3(add3([c*v[0],c*v[1],c*v[2]],cross3(axis,v),sin(angle)),axis,dot3(axis,v)*(1-c))
}
function bend3(a,b,f){
 const k=cross3(a,b),m=hypot(...k);
 if(m<1e-8)return dot3(a,b)<0?turn3(a,unit3(cross3(a,[0,0,1])),PI*f):a;
 return turn3(a,unit3(k),Math.atan2(m,dot3(a,b))*f)
}
const drapeStart=1.34,drapeSteps=20;
function hatGeometry(s,q,quick,pile){
 const fabric=solveDrape(s,q);
 // Preserve enough rings to follow a bend in a long tail while dragging.
 const rows=quick?32+8*Math.ceil(clamp((s.len-140)/160)*4):q.drape?164:112;
 return {ball:fabric.ball,rows,cloth:clothSurface(q,fabric,rows,pile)}
}
// A fixed orbit camera must leave space for the whole reach of the
// free tail. Re-fitting a projected bounding box would zoom as it swings.
function orbitRadius(s){
 const q=shape(s);
 let last=profile(q,drapeStart).slice(0,3),reach=hypot(...last);
 for(let i=1;i<=drapeSteps;i++){
  const p=profile(q,mix(drapeStart,2,i/drapeSteps)).slice(0,3);
  reach+=hypot(...sub3(p,last));last=p;
 }
 return max(1.77,q.H+.17,1.04*q.fit+q.w+.18,reach+q.R*1.45);
}
// Thick shell for the freely moving fabric. A sample belongs to the
// material, not to a pixel. The same constraints run with the head off.
// The supported crown is pinned. Every free sample distributes its
// positional impulse to the two neighbouring masses with linear weights.
function clothContacts(q,points,step,radius,inv,offset){
 const samples=[],pairs=[],N=points.length-1;
 let arc=0,previous;
 function append(p,r,i=-1,f=0,extra=0,pom=false){
  if(i<0&&previous)arc+=hypot(...sub3(p,previous));
  previous=p;
  const a=i>0?1-f:0,b=i>0?f:0;
  const u=a*(inv[i-1]||0),v=b*(inv[i]||0);
  const item={p,i,a,b,u,v,r,w:a*u+b*v,s:arc+extra,pom};
  if(i>0)for(const other of samples){
   const d=item.s-other.s,h=r+other.r;
   if(d<h*1.19+.035||i-other.i<=1&&other.i>0)continue;
   // Fade the response at the one-ring exclusion boundary. A natural
   // crease between sewn neighbours must remain free to close.
   const limit=h*min(1,.79+.52*(d/h-1.19))+.009;
   pairs.push([other,item,limit]);
  }
  samples.push(item)
 }
 for(let j=0;j<=19;j++){
  const p=profile(q,drapeStart*j/19);
  append(p.slice(0,3),max(hypot(p[3],p[4]),p[5])*.91);
 }
 for(let i=1;i<=N;i++){
  // Keep the middle of a long edge from passing through another panel.
  const n=Math.ceil(step[i]/max(.078,min(radius[i],radius[i-1])*.95));
  for(let k=1;k<=n;k++)append([0,0,0],mix(radius[i-1],radius[i],k/n),i,k/n,step[i]*k/n);
  arc+=step[i]
 }
 append([0,0,0],q.R*1.045,N,1,hypot(...offset),true);
 function locate(o){
  if(o.i<0)return;
  const a=points[o.i-1],b=points[o.i];
  for(let k=0;k<3;k++)o.p[k]=o.a*a[k]+o.b*b[k]+(o.pom?offset[k]:0)
 }
 function push(o,x,y,z,f){
  if(o.i<0)return;
  const a=points[o.i-1],b=points[o.i],u=o.u*f,v=o.v*f;
  a[0]+=u*x;a[1]+=u*y;a[2]+=u*z;
  b[0]+=v*x;b[1]+=v*y;b[2]+=v*z;
 }
 let active=pairs;
 function projectContact(rebuild=false){
  for(const o of samples)locate(o);
  if(rebuild)active=[];
  let count=0;
  for(const pair of rebuild?pairs:active){
   const a=pair[0],b=pair[1],h=pair[2];
   const x=b.p[0]-a.p[0],y=b.p[1]-a.p[1],z=b.p[2]-a.p[2],d2=x*x+y*y+z*z;
   if(rebuild&&d2<(h+.085)**2)active.push(pair);
   if(d2>=h*h)continue;
   const d=sqrt(d2)||1e-8;
   const amount=(h/d-1)*.52/(a.w+b.w);
   push(a,x,y,z,-amount);push(b,x,y,z,amount);
   locate(a);locate(b);count++
  }
  return count
 }
 return projectContact
}
function adjustableHead(s,base){
 const r=base.rx;
 return {x:(s.headX??0)*r*.01*(s.mirror??1),y:base.y-(s.headY??0)*r*.01,
  rx:r*(s.headWidth??100)*.01,ry:r*(s.headHeight??100)*.01,rz:r}
}
function solveDrape(s,q){
 const P=project(s),down=[s.swingX||0,-1,s.swingZ||0];
 const gravity=unit3([[1,0,0],[0,1,0],[0,0,1]].map(axis=>dot3(P(...axis),down)));
 const start=drapeStart,N=drapeSteps,rest=[],radius=[],step=[0],points=[],target=[],inv=[0];
 const flexible=1-q.stand;
 const mass=(q.R/.30)**3;
 let length=0;
 for(let i=0;i<=N;i++){
  const p=profile(q,start+(2-start)*i/N);
  rest.push(p.slice(0,3));
  radius.push(.93*max(hypot(p[3],p[4]),p[5]));
  if(!i)continue;
  const d=hypot(...sub3(rest[i],rest[i-1]));
  step.push(d);length+=d;
  inv.push(i===N?1/(1+2*mass):1);
 }
 // Gravitational torque grows with free length and terminal mass. The
 // sewn shoulder has a much higher bending modulus than the loose tip.
 const load=flexible*(.50*length**2+.25*length*mass);
 // The loose pom pulls on its attachment along gravity. On a stiff
 // pointed cap the ball remains sewn directly above the crown.
 // Near inversion there are two ways to rotate from the rest direction
 // to gravity. Carry the bend around the outside of the sewn shoulder
 // so crossing vertical cannot flip every link to the opposite side.
 const downAxis=[0,-1,0],out=unit3([rest[0][0],0,rest[0][2]]);
 const invert=clamp((gravity[1]+.25)/1.15);
 const straight=bend3(downAxis,gravity,.5);
 const mid=unit3(add3(straight,sub3(out,straight),invert*invert*(3-2*invert)));
 function gravityBend(w){
  if(!invert)return bend3(downAxis,gravity,w);
  return w<.5?bend3(downAxis,mid,2*w):bend3(mid,gravity,2*w-1)
 }
 const hang=gravityBend(load/(1+load));
 // At the transition from a point to a hanging tip the up and down
 // offsets cancel. Carry the pom out along the seam as it bends over.
 const exit=unit3(sub3(rest[N],rest[Math.round(N*.66)]));
 const drop=add3([0,q.R*.29*q.stand,0],hang,flexible*min(.115,q.R*.34));
 const offset=add3(drop,exit,2.1*q.R*q.stand*flexible);
 const clearance=q.R*1.02;
 let run=0;
 for(let i=1;i<=N;i++){
  run+=step[i];
  const u=run/length,loosen=1-Math.exp(-6*u*u);
  const tangent=unit3(sub3(rest[i],rest[i-1]));
  const weight=load*loosen/(1+load*loosen);
  const bend=gravityBend(weight);
  target[i]=unit3(add3(bend,sub3(tangent,[0,-1,0]),1-weight));
 }
 points.push(rest[0].slice());
 const manual=useHead(s)&&s.headMode==='manual'?adjustableHead(s,roundHead(q)):null;
 const axes=manual&&[P(1,0,0),P(0,1,0),P(0,0,1)];
 // Unilateral constraints against the head, the rounded rim and the
 // supported crown. Contact pushes out radially instead of deleting fabric.
 function contact(p,r){
  const y=p[1],d=hypot(p[0],p[2])||1e-8;
  const head=.922*q.fit,h=y-q.lift-.05;
  let outer=0;
  if(useHead(s)&&!manual&&h<r)outer=head+sqrt(max(0,r*r-max(0,h)**2));
  const ring=q.fit/hypot(p[0]/d/.922,p[2]/d/.80);
  const height=q.t+r;
  if(abs(h)<height)outer=max(outer,ring+(q.w+r)*sqrt(1-(h/height)**2));
  if(h>0&&h<q.H-q.lift+r){
   const u=clamp(h/(q.H-q.lift+r));
   outer=max(outer,ring*(1-u**1.5)+r*sqrt(1-u*u));
  }
  if(d<outer){p[0]*=outer/d;p[2]*=outer/d}
  if(manual){
   const v=P(...p);
   v[0]-=manual.x;v[1]-=manual.y;
   const distance=hypot(v[0]/(manual.rx+r),v[1]/(manual.ry+r),v[2]/(manual.rz+r));
   if(distance>0&&distance<1){
    for(let j=0;j<3;j++)p[j]+=dot3(v,axes[j])*(1/distance-1)
   }
  }
 }
 function constrain(i){
  const a=points[i-1],b=points[i],diff=sub3(b,a);
  const w=(1-step[i]/max(1e-8,hypot(...diff)))/(inv[i-1]+inv[i]);
  for(let j=0;j<3;j++){a[j]+=diff[j]*w*inv[i-1];b[j]-=diff[j]*w*inv[i]}
 }
 function touch(i){
  if(!flexible||i<3)return;
  contact(points[i],radius[i]*flexible);
  if(i===N){
   const ball=add3(points[i],offset);
   contact(ball,clearance*flexible);
   for(let j=0;j<3;j++)points[i][j]=ball[j]-offset[j];
  }
 }
 // Walk along the surface instead of drawing a chord through the skull.
 function grow(i,direction,limitTurn=false){
  if(limitTurn&&i>1){
   const prev=unit3(sub3(points[i-1],points[i-2]));
   const angle=Math.acos(clamp(dot3(prev,direction),-1,1));
   const limit=min(1.05,.52*(step[i-1]+step[i])/radius[i-1]);
   if(angle>limit)direction=bend3(prev,direction,limit/angle);
  }
  const a=points[i-1],b=points[i]=add3(a,direction,step[i]);
  for(let k=0;k<14;k++){
   touch(i);
   const d=hypot(...sub3(b,a));
   if(abs(d-step[i])<step[i]*1e-7)break;
   for(let j=0;j<3;j++)b[j]=a[j]+(b[j]-a[j])*step[i]/(d||1);
  }
 }
 // Axial tension holds a hanging tail against the cylinder. When the
 // weight comes across the crown the cloth can slip around its side.
 const release=clamp((gravity[1]+.38)/.42),slip=release*release*(3-2*release);
 for(let i=1;i<=N;i++){
  let dir=target[i];
  const p=points[i-1],d=hypot(p[0],p[2]);
  if(useHead(s)&&!manual&&p[1]<q.lift+.55&&d<.922*q.fit+radius[i]+.57){
   // Resolve the load into normal, axial and tangential forces. Static
   // friction prevents velvet from sliding all the way around the head.
   const n=unit3([p[0],0,p[2]]),side=[-n[2],0,n[0]];
   const pressure=max(0,-dot3(n,dir)),tangent=dot3(side,dir);
   const stick=clamp(tangent,-pressure*.75,pressure*.75);
   const friction=mix(stick,pressure*.28*tangent/hypot(.38,tangent),slip);
   const contactWeight=clamp((.922*q.fit+radius[i]+.57-d)/.36)*clamp((q.lift+.55-p[1])/.38);
   // Retain some momentum along the incoming cloth when normal force
   // cancels the load. Otherwise a grazing contact can reverse the tail.
   const incoming=i>1?unit3(sub3(p,points[i-2])):dir;
   dir=unit3(add3(add3(dir,side,-friction*contactWeight),incoming,pressure*contactWeight*.76*slip));
  }
  grow(i,dir,true)
 }
 let contacts=0;
 if(flexible){
  const collide=clothContacts(q,points,step,radius,inv,offset);
  // Project contacts back through the chain so the weight of the pom
  // can deflect earlier rings instead of stretching the very last link.
  for(let pass=0;pass<24;pass++){
   contacts+=collide(pass%6===0);
   for(let i=N;i>=1;i--){touch(i);constrain(i)}
   for(let i=1;i<=N;i++){constrain(i);touch(i)}
  }
  const dirs=points.map((p,i)=>i&&unit3(sub3(p,points[i-1])));
  for(let i=1;i<=N;i++)grow(i,dirs[i]);
 }
 return {ball:add3(points[N],offset),points,rest,step,gravity,contacts}
}

// A moving cross-section of cloth is a deformable disk. Prevent the
// sides of a crease from passing through one another, even where the
// centreline itself is nowhere near another segment.
function clothSurface(q,fabric,rows,pile){
 const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
 const sections=[],delta=fabric.points.map((v,i)=>sub3(v,fabric.rest[i]));
 function section(t){
  let p=profile(q,t);
  if(pile&&abs(t-1.5)<.155){
   const w=pile*(1-((t-1.5)/.155)**2)**2;
   const a=profile(q,t-.053),b=profile(q,t+.053),c=profile(q,t-.026),d=profile(q,t+.026);
   p=p.map((x,i)=>mix(x,(a[i]+b[i]+3*(c[i]+d[i])+4*x)/12,w));
  }
  return p;
 }
 // The material frames are independent of preview/export resolution.
 // Smooth the change of tangent at the seam; rotate by small increments
 // along the cloth to avoid the sudden half-turn at an inverted fold.
 const K=100,guide=[];
 for(let i=0;i<=K;i++){
  const t=i*2/K,p=section(t),u=clamp((t-drapeStart)/(2-drapeStart))*drapeSteps;
  const j=min(drapeSteps-1,floor(u)),c=add3(p,lerp(delta[j],delta[j+1],u-j));
  guide.push({c,n:unit3([-p[4],p[3],0]),r:max(hypot(p[3],p[4]),p[5])});
 }
 const smooth=(key,loops)=>{
  for(let pass=0;pass<loops;pass++){
   let last=guide[0][key];
   for(let i=1;i<K;i++){
    const v=guide[i][key],m=lerp(v,lerp(last,guide[i+1][key],.5),.5);
    guide[i][key]=key==='n'?unit3(m):m;last=v
   }
  }
 };
 smooth('c',3);
 for(let i=0;i<=K;i++){
  const a=guide[i],t=2*i/K;
  const tangent=unit3(sub3(guide[min(i+2,K)].c,guide[max(i-2,0)].c));
  const weight=max(clamp((t-1.1)/.47),clamp(.75-dot3(tangent,a.n)));
  a.n=unit3(lerp(a.n,tangent,weight));
 }
 smooth('n',10);
 let arc=0;
 for(let i=0;i<=K;i++){
  const g=guide[i];
  if(i){
   const prev=guide[i-1],axis=cross3(prev.n,g.n),len=hypot(...axis);
   g.e=len<1e-10?prev.e:turn3(prev.e,unit3(axis),Math.atan2(len,dot3(prev.n,g.n)));
   arc+=hypot(...sub3(g.c,prev.c));
  }else g.e=[1,0,0];
  g.arc=arc;
 }
 function frame(v){
  const x=v*K,j=min(K-1,floor(x)),a=guide[j],b=guide[j+1],f=x-j;
  const p=section(v*2),n=unit3(lerp(a.n,b.n,f)),c=lerp(a.c,b.c,f);
  const z=unit3(cross3(lerp(a.e,b.e,f),n)),e=cross3(n,z);
  const w=hypot(p[3],p[4]),h=p[5];
  return {ring:p,n,c,e,z,w,h,r:max(w,h),arc:mix(a.arc,b.arc,f),planes:[]}
 }
 for(let i=0;i<=rows;i++)sections.push(frame(i/rows));
 // The two coordinates in a material frame keep the wrinkle relief and
 // the stroke mesh attached to the same side of each collision plane.
 function limit(a,axis,d,sign){
  if(d<=1e-7)return;
  const x=dot3(a.e,axis)*sign/d,y=dot3(a.z,axis)*sign/d;
  if((x*a.w)**2+(y*a.h)**2>.32)a.planes.push(x,y);
 }
 const support=(s,n)=>hypot(s.w*dot3(s.e,n),s.h*dot3(s.z,n));
 for(let i=0;i<=rows;i++){
  const a=sections[i];
  for(let j=i+1;j<=rows;j++){
   const b=sections[j],h=a.r+b.r,run=b.arc-a.arc;
   const dx=b.c[0]-a.c[0],dy=b.c[1]-a.c[1],dz=b.c[2]-a.c[2];
   const d2=dx*dx+dy*dy+dz*dz;
   if(d2>2.25*h*h)continue;
   const ab=[dx,dy,dz];
   // Give each surface clearance on the inside of tight, local bends.
   // Normal separation is proportional to spacing, not tessellation.
   if(j===i+1||run<.10*h){
    limit(a,b.n,.97*dot3(ab,b.n),1);
    limit(b,a.n,.97*dot3(ab,a.n),-1);
   }else{
    // A distant panel can return from any direction. Split the gap
    // between both touching faces in proportion to their support radii.
    let axis=ab,d=d2;
    if(run<1.1*h){
     if(abs(dot3(ab,b.n))>1.20*support(a,b.n)||abs(dot3(ab,a.n))>1.20*support(b,a.n))continue;
     const mid=sections[(i+j)>>1].n,l=dot3(mid,ab);
     if(l>0&&l*(support(a,ab)+support(b,ab))>d2*(support(a,mid)+support(b,mid))){
      axis=mid;d=l;
     }
    }
    const ra=support(a,axis),rb=support(b,axis);
    if((ra+rb)*1.32<d)continue;
    const f=d*(1-min(.075,.028/sqrt(d2)))/(ra+rb||1);
    limit(a,axis,ra*f,1);limit(b,axis,rb*f,-1);
   }
  }
 }
 function vertex(a,x,y){
  let stretch=0;
  for(let k=0;k<a.planes.length;k+=2)stretch=max(stretch,a.planes[k]*x+a.planes[k+1]*y);
  // Progressive compression keeps the free face full and rounds the
  // contact patch. The strict bound is reached only at high pressure.
  if(stretch>.90){
   const d=stretch-.90,scale=(.90+.10*d/(d+.10))/stretch;
   x*=scale;y*=scale;
  }
  return [a.c[0]+a.e[0]*x+a.z[0]*y,a.c[1]+a.e[1]*x+a.z[1]*y,a.c[2]+a.e[2]*x+a.z[2]*y];
 }
 return v=>{
  const f=clamp(v)*rows,i=min(rows-1,floor(f)),k=f-i;
  const ring=k<1e-9?sections[i].ring:k>1-1e-9?sections[i+1].ring:section(v*2);
  const w=hypot(ring[3],ring[4]);
  return {ring,deform(p){
   const x=((p[0]-ring[0])*ring[3]+(p[1]-ring[1])*ring[4])/w,z=p[2]-ring[2];
   if(k<1e-9)return vertex(sections[i],x,z);
   if(k>1-1e-9)return vertex(sections[i+1],x,z);
   const evalAt=a=>vertex(a,x*a.w/w,z*a.h/ring[5]);
   return lerp(evalAt(sections[i]),evalAt(sections[i+1]),k)
  }}
 }
}
