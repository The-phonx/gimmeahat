// Object coordinates: the brim centre is the origin. Positive Z faces the camera.
const {sin,cos,PI,sqrt,abs,max,min,floor,hypot,pow}=Math,rad=PI/180,TAU=2*PI;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const bez=(a,b,c,d,t)=>a+(3*(b-a)+t*(3*(a-2*b+c)+t*(d-a+3*(b-c))))*t;
function project(s){
 let u=s.yaw*rad,v=s.pitch*rad,w=-s.roll*rad,cu=cos(u),su=sin(u),cv=cos(v),sv=sin(v),cw=cos(w),sw=sin(w);
 return (x,y,z)=>{
   let a=cu*x+su*z,b=cu*z-su*x,c=cv*y-sv*b;
   return [cw*a-sw*c,sw*a+cw*c,cv*b+sv*y];
 }
}
// Shape keys keep the crown close to head size. Extra fabric drops past the ear.
// Length, apex x/y, inside fold x/y, shoulder x/y/radius, tip x/y, forward clearance.
const POINT_LENGTH=40, LOW_FOLD=60;
const cuts=[
 [ 40, .115,.694,.263,.38,.562,.471,.149,.77,.291,.90],
 [ 65, .268,.943,.47,.49,.798,.601,.185,1.096,.232,.80],
 [100, .422,1.239,.673,.525,1.020,.671,.211,1.292,.071,.58],
 [140, .467,1.304,.707,.58,1.149,.626,.246,1.444,-.708,.42],
 [205, .502,1.334,.717,.612,1.221,.65,.265,1.380,-2.1,.35],
 [300, .534,1.362,.738,.635,1.251,.69,.294,1.57,-4.55,.27]
];
function shape(s){
 const length=clamp(s.len,POINT_LENGTH,300);
 // Give the upright tip some slider travel, retaining the original low and classic profiles.
 let l=length<LOW_FOLD?mix(40,49,(length-POINT_LENGTH)/(LOW_FOLD-POINT_LENGTH)):
       length<100?mix(49,100,(length-LOW_FOLD)/(100-LOW_FOLD)):length,n=1;
 while(n<cuts.length-1&&cuts[n][0]<l)n++;
 let a=cuts[n-1],b=cuts[n],k=(l-a[0])/(b[0]-a[0]);
 let [,X,H,J,K,c,y,r,px,py,Z]=a.map((v,i)=>mix(v,b[i],k));
 let F=s.fur*.01,B=(s.band??50)*.01;
 // Scale the ellipse under the trim. Keep the trim's cross section, crown
 // height and pom radius in model units. The tail follows the outer edge.
 const fit=(s.circumference??100)/100,extra=.922*(fit-1);
 X*=fit;J*=fit;c+=extra;px+=extra;
 // Deform the crown above the fixed opening in local coordinates.
 const body=s.body??s.cut?.body;
 if(body){
  const bend=.44+.56*clamp((l-40)/60),lean=body.lean*bend*fit;
  X+=lean; H*=body.rise;
  J+=.48*lean; K*=1+.54*(body.rise-1);
  c+=body.reach*bend*fit; r*=body.girth;
  y=clamp(y+(body.rise-1)*.52-body.drop*.36,.36,H-.18);
  px+=body.reach*bend*fit+body.swing*clamp((l-85)/70);
  py=min(y-.16,py+body.drop*bend);
 }
 // A long velvet panel hangs close to the shoulder and tapers into the pom.
 const drape=longPile(s)*clamp((l-114)/110);
 c+=.075*drape;J+=.068*drape;r+=.044*drape;H-=.092*drape;
 px-=.22*drape;py-=.32*drape;
 let t=.083+.333*B+.052*F,w=.072+.077*B+.13*F,R=.296*s.pom*.01;
 // The brim grows up from a nearly fixed lower edge. A short crown
 // needs additional clearance when the cuff is extra thick.
 let lift=t-.262;
 let rise=lift*(lift<=0?.90:1.32+.84*clamp((100-l)/60));
 let clearance=.92+extra+w+R*.92;
 let short=clamp((80-l)/40);
 let z=max(Z+.135*short,.973*sqrt(max(0,clearance**2-px**2-max(0,abs(py)-t)**2)));
 let midZ=.11+.51*Z+max(0,w+.98+extra+r-c)*(.49-.20*short)+.34*short*(z-Z);
 // A light, upright cone gradually folds over as fabric is added.
 const p=clamp((LOW_FOLD-length)/(LOW_FOLD-POINT_LENGTH)),stand=p*p*(3-2*p);
 const tip=stand?{x:(.26+(body?.lean??0))*fit,y:.87*(body?.rise??1)+.006*(length-POINT_LENGTH)+rise,z:.14+.4*(body?.bow??0)}:null;
 return {X,H:H+rise,J,K:K+rise,c,y:y+rise,r,px,py:py+rise*(.38+.5*clamp((90-l)/50)),z,midZ,t,w,R,lift,fit,stand,tip,drape,body};
}
function profile(q,t){
 let {X,H,J,K,c,y,r,px,py,z,midZ}=q;
 let l,h,g,k,d,f;
 let D=y-py,E=clamp((D-.48)/1.35),T=clamp((D-.32)/.68),run=px-c;
 let up=.19*clamp(H-y,.4,1)+.052;
 let offset=min(.247,(y-py)*.48);
 let ox=.42*(run+.054)*(1-.85*T),ix=(.38*run+.053)*(1-.67*T);
 let a=c+r,b=c-r;
 if(t<=1){
  const fit=q.fit;
  l=bez(-.903*fit,-.762*fit,X-.59*fit,X,t); h=bez(.018+q.lift,H*.43+q.lift*.42,H+.028,H,t);
  g=bez(.903*fit,.884*fit,J+.17*fit,J,t); k=bez(.018+q.lift,K*.41+q.lift*.5,K-.068,K,t);
  d=bez(.826*fit,.692*fit,.405*fit,r+.14,t);f=.12*t*t;
  if(q.body){
   const puff=q.body.full*fit*sin(PI*t)**2;
   l-=puff;g+=puff*.26;d+=puff*.5;
  }
 }else if(t<1.5){
  let v=2*(t-1);
  l=bez(X,mix(X,a,.565),a-ox,a,v);
  h=bez(H,H-.025,y+up,y,v);
  g=bez(J,mix(J,b,.295),b-ix,b,v);
  k=bez(K,K+.028,y-offset+.025+.121*T,y-offset,v);
  d=bez(r+.14,r+.093,r+.04,r,v);
  f=bez(.12,.160,midZ-.075,midZ,v);
 }else{
  let v=2*t-3,shift=clamp((D-.87)/2.32),S=.73+1.2*E;
  let drift=shift*(.232*sin(v*TAU-.53)*sin(PI*v)+.092*sin(v*TAU*1.62)*sin(PI*v));
  drift*=1-.77*q.drape;
  if(q.body)drift=.62*drift+sin(PI*v)**2*q.body.bow*clamp(D*.82);
  l=bez(a,a+S*ox,px+.039+.091*E,px+.046,v)+drift;
  g=bez(b,b+S*ix,px-.156-.079*E,px-.046,v)+drift;
  l+=q.drape*.069*sin(v*PI);
  g-=q.drape*.041*sin(v*PI);
  h=bez(y,y-up*S,py+.32*D,py,v);
  k=bez(y-offset,y-offset-(.054+.121*T)*S,py+.22*D,py,v);
  d=bez(r,r-.040,.109+.04*E,.046,v);
  f=bez(midZ,midZ+.075*S,z+.067,z,v)+shift*.10*sin(v*TAU);

 }
 if(q.stand){
  const u=t*.5,p=q.stand,tip=q.tip;
  const radius=.043+(.903*q.fit-.043)*pow(1-u,1.13)+(.035+.22*(q.body?.full??0))*sin(PI*u);
  // Interpolate section angles, so a ring never collapses as the tip turns.
  const width=mix(hypot(g-l,k-h)*.5,radius,p);
  const angle=mix(Math.atan2(-abs(k-h),g-l),-.66*tip.x*u,p);
  return [mix((l+g)*.5,tip.x*u*u,p),mix((h+k)*.5,mix(.018+q.lift,tip.y,u),p),
   mix(f,tip.z*u,p),cos(angle)*width,sin(angle)*width,mix(d,radius*.915,p)]
 }
 return [(l+g)/2,(h+k)/2,f,(g-l)/2,(k-h)/2,d];
}

// The head can hide a trailing tip at any pitch. Only the underside
// view needs to wrap the ends of the visible rim into the head.
function useHead(s){return s.virtualHead!==false}
// Roll the cloth up beside each soft trough. The parametric coordinates
// follow the red panel through changes to circumference, length and pose.
function variedFolds(cut,u,v){
 let depth=0;
 for(const p of cut.strokes){
  const x=u-p.u,y=v-p.v,t=(x*p.tx+y*p.ty)/p.length;
  if(t<=0||t>=1)continue;
  const envelope=4*t*(1-t);
  const d=(y*p.tx-x*p.ty-p.bow*envelope)/p.width;
  if(d < -3||d > 5)continue;
  depth+=p.power*envelope*envelope*(.095*Math.exp(-.66*(d-1.34)**2)-.142*Math.exp(-d*d))
 }
 return depth
}
function longPile(s){
 const p=clamp((s.fur-75)/25);
 return p*p*(3-2*p);
}
// Keep the three original looks at 0, 1 and 2. Intermediate values
// shape a single mesh, so contours and folds share one depth buffer.
function styleMix(style=0,a,b,c){
 return style<=1?mix(a,b,style):mix(b,c,clamp(style-1))
}
let quickShape;
function mesh(s,quick){
 const angle=(s.lightAngle??-33)*rad,power=(s.lightPower??100)/100;
 const lx=.857*sin(angle),ly=.857*cos(angle);
 const illuminate=(x,y,z)=>power*(lx*x+ly*y+.514*z);
 const depth=(s.foldDepth??100)/100,widthFactor=(s.foldWidth??100)/100;
 let F=s.fur*.01,P=project(s),parts=[],q0=shape(s);
 const pile=longPile(s),drawn=clamp(s.style??0),napWeight=1-drawn,flat=clamp((s.style??0)-1);
 const {ball:pomCenter,rows,cloth}=hatGeometry(s,q0,quick,pile);
 // Cache unprojected samples only for the rigid model. The front cuff
 // changes with the camera below the brim, so sample it afresh in that pose.
 let samples;
 if(quick&&typeof longPanel==='function'){
  const {yaw,pitch,roll,x,y,mirror,size,ink,manual,auto,patina,lightAngle,lightPower,...shapeState}=s;
  const key=JSON.stringify(shapeState);
  if(quickShape?.key!==key)quickShape={key,points:[]};
  samples=quickShape.points
 }
 function surface(id,M,N,fn,open=false){
  let vs=[],a=[],raw=[];
  const place=P;
  const saved=!open&&samples?.[id];
  if(saved){
   for(const p of saved)raw.push(place(p[0],p[1],p[2]))
  }else{
   const points=samples&&!open?[]:null;
   for(let j=0;j<=N;j++){
    let point=fn(j/N);
    for(let i=0;i<M;i++){
     const p=point(TAU*i/(open?M-1:M));
     if(points)points.push(p);
     raw.push(place(p[0],p[1],p[2]))
    }
   }
   if(points)samples[id]=points
  }
  for(let j=0;j<=N;j++)for(let i=0;i<M;i++){
   let n=j*M+i,ip=j*M+(i+1)%M,im=j*M+(i+M-1)%M,jp=j<N?n+M:n,jm=j?n-M:n;
   if(open&&i===0)im=n;
   if(open&&i===M-1)ip=n;
   let [x,y,z]=raw[n],A=raw[ip],B=raw[im],C=raw[jp],D=raw[jm];
   let ax=A[0]-B[0],ay=A[1]-B[1],az=A[2]-B[2],bx=C[0]-D[0],by=C[1]-D[1],bz=C[2]-D[2];
   let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
   let mag=sqrt(nx*nx+ny*ny+nz*nz)||1,inv=-1/mag;
   nx*=inv;ny*=inv;nz*=inv;
   let light=illuminate(nx,ny,nz);
   let t=.5+.50*light;
   if(id===0&&napWeight){
    let edge=(j/N)*2;
    let cuff=clamp(1.15-(edge*q0.H-q0.t*1.25)/.28);
    t-=napWeight*(.02+.045*cuff);
    if(pile){
     // Velvet picks up the light on the edges of folds and at grazing angles.
     const glint=max(0,.692*(lx*nx+ly*ny)+.805*nz);
     const rim=(1-abs(nz))**3*(.25+.32*max(0,light));
     t+=napWeight*pile*(-.135+.285*power*glint**14+rim);
    }
   }
   if(id===0)t-=.20*clamp((q0.t+.24-j/N*2*q0.H)/.25);
   if(id===0)t-=.37*(1-q0.stand)*Math.exp(-100*(j/N-.52)**2)*max(0,cos(TAU*i/M)); if(id===1)t-=.11*max(0,-ny);
   if(id===2&&drawn&&pile){
    // Keep cel shadows broad even where the silhouette has individual tufts.
    const az=TAU*i/M,lat=(j/N-.5)*PI;
    const [px,py,pz]=place(cos(az)*cos(lat),sin(lat),sin(az)*cos(lat));
    t=mix(t,.53+.46*illuminate(px,py,pz),.88*pile*drawn);
   }
   if(id!==0&&napWeight){
    // Broad wrap lighting and a low frequency plush nap.
    let u=TAU*i/M,v=j/N;
    let nap=id===1?sin(19*u+1.6*sin(TAU*v))*.015+cos(31*u+3*cos(TAU*v))*.014:sin(15*x+9*y)*cos(17*y-10*z)*.022;
    t=mix(t,t*.89+.068+F*nap,napWeight);
   }
   vs.push({x,y,z,nx,ny,nz,t});
   if(j<N&&ip!==n)a.push(n,ip,n+M,ip,ip+M,n+M);
  }
  const seams=[];
  // The rigid panel already shades its bend. Only the physics preview
  // uses guide curves, which overlap when projected on a long static fold.
  if(id===0&&drawn&&q0.stand<.45&&typeof longPanel!=='function'){
   // Draw the inside crease where the crown folds over, on both sides of
   // the same surface. The depth buffer clips any part facing away.
   for(const side of [1,-1]){
    const curve=[];
    for(let i=0;i<=64;i++){
     let t=i/64;
     let ar=1.40*(1-t)**2.6+.09;
     curve.push(place(...fn((1.006+.59*t)*.5)(side*ar)));
    }
    seams.push(curve);
   }
  }
  if(id===0&&flat&&cut&&depth){
   // In the unshaded style trace the same valleys with a short ink line.
   for(const p of cut.strokes)for(const side of [-1,1]){
    const curve=[];
    curve.fold=depth*widthFactor;
    for(let i=0;i<=36;i++){
     const t=.245+.51*i/36,bow=4*t*(1-t)*p.bow;
     const u=p.u+p.tx*p.length*t-p.ty*bow,v=p.v+p.ty*p.length*t+p.tx*bow;
     const angle=side*Math.acos(clamp(u,-.995,.995));
     curve.push(place(...fn(clamp(v*clothSpan*.5))(angle)));
    }
    seams.push(curve);
   }
  }
  parts.push({id,vs,a,seams});
 }
 let U=quick?40:104;
 const cut=s.cut&&widthFactor!==1
  ?{...s.cut,strokes:s.cut.strokes.map(p=>({...p,width:p.width*widthFactor}))}:s.cut;
 const phase=cut?.phase??0,clothSpan=1+.79*q0.stand;
 surface(0,U,rows,v=>{
  const t=v*2,{ring,deform}=cloth(v);
  const [x,y,z,rx,ry,rz]=ring;
  return a=>{
   let c=cos(a),b=sin(a),X=x+rx*c,Y=y+ry*c;
   // Creases follow the hanging fabric in local space, even when the hat is rotated.
   let V=(Y-q0.lift)/(q0.H-q0.lift),u=X+.23-.41*V*V+.137*sin(V*4+.45);
   let bell=a=>Math.exp(-a*a);
   let pinch=clamp((1.36-t)/.59)*clamp(1.8*V+.4);
   let folds;
   if(cut){
    const pleats=variedFolds(cut,c,t/clothSpan);
    folds=pleats*min(.76,rz*1.08)*(1-.19*pile);
    pinch=clamp(t*6)*clamp((2-t)*5);
   }else{
    folds=.044*bell((u+.15)/.195)-.084*bell(u/.116)*bell((V-.42)/.42);
    let line=V-.42-.44*X+.28*X*X+.08*(1.24-q0.H+q0.lift);
    folds+=(.053*bell((line-.13)/.098)-.066*bell(line/.054))*bell((X-.38)/.455);
    folds-=.070*bell((X-.47-.16*V)/.065)*bell((V-.31)/.28);
    folds+=.042*sin(4*a-6*t)*sin(PI*v);
    folds*=(1-.76*q0.stand)*(1-.28*pile);
   }
   let flow=(sin(5*a+3*t)*.042+sin(4*a-9*t)*.057)*clamp((t-1)*3);
   if(cut){
    const trail=clamp((t-1.02)/.98);
    flow+=cut.depth*sin(cut.gather*a+phase+cut.twist*trail*3)*sin(PI*trail)*(1-.7*q0.stand);
   }
   if(pile){
    const u=clamp(2*t-3)*clamp((t-1.5)/.08),seam=a+.36*sin(6.4*u+phase)+.15*sin(13*u+3*a);
    const gather=.057*sin(5*seam+phase-1.6*u)+.063*cos(3*seam+.81)+.023*sin(9*seam+1.4);
    const wrinkle=sin(2*a+24*u+2.2*sin(3*a+u)+phase)*.079+cos(4*a-39*u)*.037;
    flow+=pile*(1-q0.stand)*clamp((t-.83)*1.75)*(gather+q0.drape*wrinkle*sin(PI*u));
   }
   folds*=depth;
   let k=styleMix(s.style,1,.53,.08);
   let q=1+k*depth*(.020*sin(5*a-3*t+phase)+.019*sin(8*a+1.4*t-phase)+flow);
   if(cut)q+=folds*pinch*k*.37;
   return deform([x+rx*c*q,y+ry*c*q,z+rz*b*q+pinch*folds*b*k]);
  };
 });
 const {w:A,t:B,R}=q0,[x,y,z]=pomCenter;
 // Both preview meshes and the final fibres use the same per-hat phases.
 // A missing seed preserves the original pattern in older drafts.
 const furSeed=s.furSeed??0,tuftPhase=TAU*furSeed/4294967296,twist=TAU*(furSeed&65535)/65536;
 const worn=useHead(s)&&s.pitch<0,az=s.yaw*rad;
 const tangent=Math.atan2(.80*sin(az),.922*cos(az));
 const cap=(.114+A*.56)/q0.fit;
 const reach=cap+.23*clamp(1+s.pitch/18);
 // Continuous, broad tufts on the same trim mesh at both preview resolutions.
 const cuff=t=>{
  let v=TAU*t,cs=cos(v),sn=sin(v),power=mix(.54+.41*F,1,pile);
  let r=A*Math.sign(cs)*pow(abs(cs),power),h=B*Math.sign(sn)*pow(abs(sn),power);
  return a=>{
   // Wrap the two ends into the sides of the head. Keep the full front
   // cross-section so a low viewing angle cannot shave the fleece to a point.
   let edge=1;
   if(worn){
    let phi=mix(-reach,PI+reach,a/TAU);
    let d=clamp((max(-phi,phi-PI)-reach+cap)/cap);
    edge=sqrt(max(0,1-d*d));a=tangent+phi;
   }
   let u=a+.018*sin(5*a)-.015*sn;
   let big=sin(12*u+.63*sn+.94*cos(3*u)+tuftPhase)*.51+cos(17*u-1.9*sn+1.4*cos(9*u)+twist)*.28+sin(7*u+.46-tuftPhase)*.21;
   let puff=1-F*(.59-.41*big)**2*styleMix(s.style,.293,.285,.31);
   let small=(cos(24*u+.5*sn+cos(9*u)+twist)+sin(18*u+2*sn+1.4-tuftPhase))*F;
   let f=puff+napWeight*(.021*small+.016*F*sin(33*u+1.71*sin(v*2)+sin(5*u)));
   let pinch=F*mix(.016,.003,drawn)*(cos(21*u+1.3*sn)+.53*sin(28*u-sn));
   let dr=r*f+pinch*.4,dy=h*f+pinch;
   if(pile){
    const depth=min(1,.56+1.53*B);
    const nap=1+mix(.024,.085,drawn)*big;
    dy=mix(dy,(h+.027*sn*depth)*nap,pile);
    dr=mix(dr,(r+.028*cs*depth)*nap,pile);
   }
   dr*=edge;
   return [(.922*q0.fit+dr)*cos(a),q0.lift+dy*edge+.066*sin(a)**2+(.009+F*.019)*sin(a*3+.8)+F*.011*cos(7*a),(.80*q0.fit+dr)*sin(a)];
  };
 };
 surface(1,worn?Math.ceil(1.6*U):U*2,quick?24:56,cuff,worn);
 const ball=t=>{
  let u=(t-.5)*(PI-.0002),b=cos(u),h=sin(u);
  return a=>{
   let i=b*cos(a),k=b*sin(a);
   let tuft=.48*sin(6*i+2*k+tuftPhase)*cos(5*h-2*i)+.37*cos(7*k+3*h+twist)*sin(5*i-3*k)+.15*cos(11*h+4*k-tuftPhase)*cos(9*i);
   tuft+=napWeight*(.118*sin(14*i+9*k-5*h)*cos(10*k+8*h)+.071*cos(17*h+11*k+6*i));
   let r=R*(1+tuft*F*styleMix(s.style,.120,.16,.19));
   if(pile)r=mix(r,R*(1.035+tuft*mix(.029,.09,drawn)),pile);
   return [x+r*i,y+r*h,z+r*k];
  }
 };
 surface(2,quick?40:96,quick?20:56,ball);
 // Only the fine outer hairs need a second pass. Keep the continuous
 // undercoat in the mesh so the silhouette also works while dragging.
 if(F>0&&napWeight){
  const coat={illuminate,place:P,furSeed,tuftPhase,twist};
  parts[1].coat={...coat,sample:cuff,span:worn?PI+2*reach:TAU,start:worn?tangent-reach:0,cap,worn,radius:B};
  parts[2].coat={...coat,sample:ball,span:TAU,start:0,radius:R};
 }
 return parts;
}
// Fibres have independent roots spread over the whole surface. A smooth
// comb direction is shared by neighbours. Only a few tips leave the core.
function brushPile(part,W,H,x0,y0,scale,zbuf,mask,rgba,pile,quick=false){
 const {sample,place,start,span,worn,cap,radius}=part.coat,pom=part.id===2;
 const {furSeed,tuftPhase,twist}=part.coat;
 let seed=(88333+part.id)^furSeed;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // The interactive raster samples a prefix of the same seeded fibres.
 const density=quick?clamp(scale*24,1000,3400):clamp(scale*187,10500,99000);
 const count=Math.round(density*(pom?.21*(radius/.31)**1.35:1));
 const height=pile*(pom?min(.126,radius*.38):min(.155,.094+.21*radius));
 const opacity=(quick?.52:clamp(.27+scale*.00028,.29,.48))*sqrt(pile);
 for(let i=0;i<count;i++){
  const a=TAU*rand(),b=pom?Math.asin(2*rand()-1):TAU*rand();
  const u=((a-start+TAU)%TAU)/span,v=pom?b/PI+.5:b/TAU;
  const variation=rand(),swing=rand()-.5,bend=rand()-.5,light=rand()-.5,tilt=rand()-.5;
  if(u>1)continue;
  const edge=worn?clamp(min(u,1-u)*span/cap):1;
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  const normal=place(cb*ca,sb,cb*sa);
  if(normal[2]<-.56)continue;
  const [x,y,z]=place(...sample(v)(u*TAU));
  const sx=x0+x*scale,sy=y0-y*scale;
  const root=Math.round(sy)*W+Math.round(sx);
  const frontTrim=!pom&&mask[root]===2;
  if(zbuf[root]>z+.075||pom&&mask[root]!==3)continue;
  const side=place(-sa,0,ca),up=place(-ca*sb,cb,-sa*sb);
  // Neighbouring fibres curl together. Anchor the swirls to the surface
  // so turning the hat carries each lock with it, including at the poles.
  const phase=(pom?12*ca*cb+6*sb:24*a+2*sb)+tuftPhase;
  const wave=(pom?11*sa*cb-8*sb:11*a-4*sb)+twist;
  const group=sin(phase+1.6*cos(wave))+.42*cos(2*wave+sb);
  const lock=cos(2*phase+1.8*sin(wave)+cb);
  // The underside is pressed against the forehead.
  const free=pom?1:1-.32*max(0,-sb)**2;
  const length=height*edge*free*(.57+.42*variation+.22*variation**6+.19*lock+.07*group);
  const comb=(pom?.06:.18)+.46*group+.29*swing;
  const slope=(pom?-.35:-.52)*cb+.24*lock+.22*tilt;
  const rise=.83-.055*sb;
  const dx=length*(normal[0]*rise+side[0]*comb+up[0]*slope);
  const dy=length*(normal[1]*rise+side[1]*comb+up[1]*slope);
  const dz=length*(normal[2]*rise+side[2]*comb+up[2]*slope);
  const curl=.5*bend-.76*group,lift=.54*cb-.35*lock;
  const cx=length*(side[0]*curl+up[0]*lift),cy=length*(side[1]*curl+up[1]*lift);
  const shade=clamp(.56+.35*part.coat.illuminate(...normal)+.16*light+.065*group+.074*lock);
  const steps=max(1,Math.ceil(scale*(hypot(dx,dy)+.55*hypot(cx,cy))));
  for(let j=1;j<=steps;j++){
   const t=j/steps,m=t*(1-t),px=sx+scale*(t*dx+m*cx),py=sy-scale*(t*dy+m*cy),pz=z+dz*t;
   const X=floor(px),Y=floor(py);
   if(X<0||X>=W-1||Y<0||Y>=H-1)continue;
   const fx=px-X,fy=py-Y,alpha=opacity*(1-t*t)*(1-t*t);
   const c=min(255,158+98*shade+25*t);
   const base=Y*W+X,left=alpha*(1-fx),right=alpha*fx;
   blend(base,left*(1-fy),pz,c,frontTrim,root);
   blend(base+1,right*(1-fy),pz,c,frontTrim,root);
   blend(base+W,left*fy,pz,c,frontTrim,root);
   blend(base+W+1,right*fy,pz,c,frontTrim,root);
  }
 }
 function blend(k,weight,pz,c,frontTrim,root){
  if(weight<.005)return;
  // The depth-only head must not shave the tips of the visible cuff.
  if(pz<zbuf[k]-.002&&!(frontTrim&&!mask[k]))return;
  const off=k*4,old=rgba[off+3]/255,out=weight+old*(1-weight),f=weight/out;
  if(mask.depthMask&&!mask[k])mask.depthMask[k]=mask.depthMask[root]; // @beta
  rgba[off]+=f*(c-rgba[off]);rgba[off+1]+=f*(c-rgba[off+1]);rgba[off+2]+=f*(min(255,c+2)-rgba[off+2]);
  rgba[off+3]=255*out;
 }
}

// Local sphere below the opening. Beta's editable guide uses screen coordinates.
function roundHead(q){
 const r=.922*q.fit;
 return {x:0,y:-.72*r,rx:r,ry:r,rz:r}
}
function coverHead(head,mask,zbuf,W,scale,x0,y0){
 const {x,y,z=0,rx,ry,rz}=head;
 const cx=x0+x*scale,cy=y0-y*scale;
 const left=max(0,Math.ceil(cx-rx*scale)),right=min(W-1,floor(cx+rx*scale));
 const top=max(0,Math.ceil(cy-ry*scale)),bottom=min(mask.length/W-1,floor(cy+ry*scale));
 for(let j=top;j<=bottom;j++){
  const span=1-((j-cy)/(ry*scale))**2;
  for(let i=left,k=j*W+i;i<=right;i++,k++){
   if(!mask[k]||mask[k]===2)continue;
   if(mask[k]>3)continue; // @beta
   const d=span-((i-cx)/(rx*scale))**2;
   if(d>0&&zbuf[k]<z+rz*sqrt(d))mask[k]=0;
  }
 }
}
// Visible fabric on either side of an occluder is still one 3D surface.
// No component can veto the visibility of another component.
function tailBounds(mask,W,H){
 let left=W,right=0,top=H,bottom=0;
 for(let k=0;k<mask.length;k++){
  if(!mask[k])continue;
  const x=k%W,y=floor(k/W);
  left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);
 }
 return top>bottom?null:{left,right,top,bottom}
}

// Keep geometry, lighting and pixels independent of the DOM. The editor can
// transfer these buffers without copying, even on browsers without OffscreenCanvas.
let woolTable;
// Resolve the depth-tested model on a grid aligned with the brim. One cell
// is about 1/12 of the classic cuff. Keep model-space dimensions on zoom.
function pixelTiles(s,mask,W,H,scale,x0,y0,pixel){
 const step=scale*mix(1/26,1/5.4,pixel),a=s.roll*rad*pixel,c=cos(a)/step,d=sin(a)/step;
 const span=Math.ceil(hypot(W,H)/step)+4;
 const dx=W/2-x0,dy=H/2-y0;
 const ox=floor(span/2)-floor(dx*c+dy*d),oy=floor(span/2)-floor(dy*c-dx*d);
 const cells=new Int32Array(mask.length),counts=new Uint32Array(span*span*4);
 let px=0,py=0,n=0;
 const q=shape(s),place=project({...s,roll:0});
 const [fx,fy]=place(q.J,q.K,.35);
 const foldX=fx*scale/step,foldY=-fy*scale/step;

 for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
  const x=i-x0,y=j-y0;
  const u=floor(x*c+y*d),v=floor(y*c-x*d+.5);
  const cell=(oy+v)*span+ox+u;
  cells[k]=cell;
  counts[cell*4+mask[k]]++;
  if(mask[k]===3){px+=i;py+=j;n++}
 }
 const ids=new Uint8Array(span*span),shade=new Uint8Array(ids.length);
 for(let i=0;i<ids.length;i++){
  const k=i*4,r=counts[k+1],w=counts[k+2],p=counts[k+3];
  if(!r&&!w&&!p)continue;
  const area=step*step;
  // Preserve narrow tips between the wider crown and the pom.
  if(w>=.31*area||w>.06*area&&w+p>.55*area)ids[i]=2;
  else if(r>=.34*area||r>.06*area&&r+p>.55*area)ids[i]=1;
  const x=(i%span-ox+.5-foldX)*step/scale,y=(floor(i/span)-oy-foldY)*step/scale;
  if(y>-.30&&y<.21&&x>-.17-.55*y&&x<.28+.36*y)shade[i]=1;
 }
 // Consolidate single-cell notches in the fleece and isolated points on
 // the crown. Preserve thin tails by requiring a broad row underneath.
 for(let i=span;i<ids.length-span;i++){
  if(ids[i-1]===2&&ids[i+1]===2&&counts[i*4+2])ids[i]=2;
  if(ids[i]===2&&!ids[i-1]&&!ids[i+1]&&!ids[i+span]&&
     ids[i-span-1]===2&&ids[i-span+1]===2)ids[i]=0;
  if(ids[i]===1&&!ids[i-1]&&!ids[i+1]&&!ids[i-span]&&
     ids[i+span-1]===1&&ids[i+span+1]===1)ids[i]=0
 }
 // A separate square about the visible pom centroid keeps coarse rounding
 // from shifting the end of a long tail. Occlusion reduces its visible area.
 if(n){px/=n;py/=n}
 // Round the radius out to quarter tiles to avoid hairline gaps at the cuff.
 const half=Math.ceil(4*sqrt(n/PI)/step)/4;
 for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
  const x=i-px,y=j-py;
  mask[k]=abs(x*c+y*d)<half&&abs(y*c-x*d)<half?3:ids[cells[k]]
 }
 return {cells,shade}
}
function rasterHat(s,W,H,scale,x0,y0,quick=false,geometry){
 const rgba=new Uint8ClampedArray(W*H*4);
 const F=s.fur*.01,drawn=clamp(s.style??0),flat=clamp((s.style??0)-1),napWeight=1-drawn;
 let zbuf=new Float32Array(W*H).fill(-100),mask=new Uint8Array(W*H),tone=new Float32Array(W*H);
 let parts=geometry?.slice()||mesh(s,quick);
 const autoTail=typeof markRear==='function'&&useHead(s)&&s.avatarMask&&s.headMode!=='manual'; // @beta
 const split=autoTail?3*Math.ceil(parts[0].a.length*2/9):Infinity; // @beta
 for(let {vs,a,id} of parts){
  for(let v of vs){v.X=x0+v.x*scale;v.Y=y0-v.y*scale}
  for(let n=0;n<a.length;n+=3){
   let material=id+1;
   if(autoTail&&(id===0&&n>=split||id===2))material+=4; // @beta
   let p=vs[a[n]],q=vs[a[n+1]],r=vs[a[n+2]];
   let x=p.X,y=p.Y,X=q.X-x,Y=q.Y-y,u=r.X-x,v=r.Y-y,det=X*v-Y*u;
   if(abs(det)<1e-6)continue;
   let x1=max(0,Math.ceil(min(x,q.X,r.X))),x2=min(W-1,floor(max(x,q.X,r.X))),y1=max(0,Math.ceil(min(y,q.Y,r.Y))),y2=min(H-1,floor(max(y,q.Y,r.Y)));
   let m=v/det,l=-Y/det,b=-u/det,d=X/det;
   for(let j=y1;j<=y2;j++){
    let I=(x1-x)*m+(j-y)*b,J=(x1-x)*l+(j-y)*d;
    for(let i=x1,k=j*W+i;i<=x2;i++,k++,I+=m,J+=l){
     if(I<-.00001||J<-.00001||I+J>1.00001)continue;
     let z=p.z+I*(q.z-p.z)+J*(r.z-p.z);
     if(z<=zbuf[k])continue;
     zbuf[k]=z;mask[k]=material;
     let t=p.t+I*(q.t-p.t)+J*(r.t-p.t);
     let nz=abs(p.nz+I*(q.nz-p.nz)+J*(r.nz-p.nz));
     tone[k]=t+napWeight*.16*(1-nz)*(1-nz);
    }
   }
  }
 }
 const pile=longPile(s);
 if(useHead(s)){
  let head=typeof wornHead==='function'?wornHead(s,shape(s)):roundHead(shape(s));
  if(typeof adjustableHead==='function'&&s.headMode==='manual')head=adjustableHead(s,head); // @beta
  coverHead(head,mask,zbuf,W,scale,x0,y0);
  if(autoTail)mask.depthMask=markRear(s,mask,zbuf,W,scale,x0,y0); // @beta
 }
 const pixel=clamp((s.style??0)-2);
 const coarse=clamp((s.style??0)-3);
 const tiles=coarse&&pixelTiles(s,mask,W,H,scale,x0,y0,coarse);
 const visible=useHead(s)?tailBounds(mask,W,H):undefined;
 // A filtered continuous nap, bounded in contrast and anchored to the surface.
 if(!woolTable&&!quick&&napWeight){
  woolTable=new Float32Array(256*256);
  let seed=11613;
  for(let n=0;n<woolTable.length;n++)woolTable[n]=((seed=Math.imul(seed,16807)>>>0)/4294967296)-.5;
 }
 const table=woolTable;
 const woolX=(s.furSeed>>>24),woolY=(s.furSeed>>>8)&255;
 function wool(x,y){
  let a=floor(x),b=floor(y),fx=x-a,fy=y-b;
  fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);
  let l=a&255,r=(a+1)&255,u=(b&255)*256,v=((b+1)&255)*256;
  return mix(mix(table[l+u],table[r+u],fx),mix(table[l+v],table[r+v],fx),fy);
 }
 // A soft contact shadow on cloth beneath the visible white trim.
 function falloff(part,r){
   const col=new Float32Array(W*H),row=new Float32Array(W*H);
   for(let j=0;j<H;j++){
    let a=0,base=j*W;
    for(let i=-r;i<W;i++){
     if(i+r<W&&mask[base+i+r]>=part)a++;
     if(i>r&&mask[base+i-r-1]>=part)a--;
     if(i>=0)row[base+i]=a/(2*r+1);
    }
   }
   // Keep the vertical running sums in doubles, in the same add/subtract
   // order as a column walk, but visit contiguous rows of the image.
   const sums=new Float64Array(W);
   for(let j=-r;j<H;j++){
    const add=(j+r)*W,drop=(j-r-1)*W,out=j*W;
    if(j+r<H)for(let i=0;i<W;i++)sums[i]+=row[add+i];
    if(j>r)for(let i=0;i<W;i++)sums[i]-=row[drop+i];
    if(j>=0)for(let i=0;i<W;i++)col[out+i]=sums[i]/(2*r+1);
   }
   return col;
 }
 // Soften the lighting into broad painted shapes before introducing ink.
 // Past the cel preset, shrink the lit and shaded regions towards flat fills.
 const feather=.26*napWeight*napWeight;
 function band(t,threshold){
  if(!feather)return t<threshold?0:1;
  const v=clamp(.5+(t-threshold)/(2*feather));
  return v*v*(3-2*v)
 }
 const line=clamp((drawn-1/3)*1.5)*(1-pixel);
 const plush=napWeight>0&&!quick;
 const lightMask=plush&&falloff(2,Math.ceil(scale*.080));
 const ballMask=plush&&falloff(3,Math.ceil(scale*.096));
 const fleece=F*(.72+.28*pile);
 const edgeMask=plush&&fleece&&falloff(1,Math.ceil(scale*.065*fleece));
 if(plush&&F>.02){
  // Bend the edge of the white fleece in broad overlapping locks.
  const ids=mask.slice(),values=tone.slice();
  for(let k=0;k<mask.length;k++){
   let ix=k%W,iy=floor(k/W),x=(ix-x0)/scale,y=(iy-y0)/scale;
   if(ids[k]<2&&lightMask[k]<.01)continue;
   let u=15*(x+.3*y)+woolX,v=15*(y-.3*x)+woolY;
   let a=wool(u,v),b=wool(v,u);
   let dx=scale*F*napWeight*(1-.55*pile)*(.024*a+.017*wool(u*3+b,v*2.5)+.008*wool(u*10,v*7));
   let dy=scale*F*napWeight*(1-.55*pile)*(.024*b+.026*wool(v*2.3,u*3+a)+.010*wool(v*7,u*10));
   let target=clamp(iy+Math.round(dy),0,H-1)*W+clamp(ix+Math.round(dx),0,W-1);
   if(ids[k]>=2||ids[target]>=2){
    mask[k]=ids[target];tone[k]=values[target];
    if(mask.depthMask&&ids[target]===2)mask.depthMask[k]=0; // @beta
   }
  }
 }
 const contrast=napWeight*(1-(1-F)**1.24)*(1-.47*fleece);
 for(let k=0;k<mask.length;k++){
  let id=mask[k],i=k*4;if(!id)continue;
  let t=tone[k];
  if(pixel){
   // Mark the outermost tile and the front edge of the white trim.
   const edge=mask[k-1]<id||mask[k+1]<id||mask[k-W]<id||mask[k+W]<id;
   const color=edge?[55,24,44]:id===1?
    t<.38?[143,22,53]:t<.57?[202,27,52]:t<.88?[245,47,54]:[255,115,88]:
    t<.4?[150,145,183]:t<.58?[208,209,232]:[255,251,241];
   const flatColor=id!==1?[255,252,249]:tiles&&tiles.shade[tiles.cells[k]]?[188,33,51]:[236,40,53];
   const base=id===1?[250,34,38]:[255,255,255];
   for(let c=0;c<3;c++)rgba[i+c]=mix(mix(base[c],color[c],pixel),flatColor[c],coarse);
   rgba[i+3]=255;
   continue
  }
  if(lightMask){
   if(id===1)t-=napWeight*.56*lightMask[k];
   if(id===2)t-=napWeight*.69*ballMask[k];
   if(id===3)t-=napWeight*.054;
  }
  t=clamp(t,0,id===1&&plush?1+.19*pile*napWeight:1);
  if(id===1){
   const shade=t;
   if(napWeight){
    if(!quick){
     let x=(k%W-x0)/scale,y=(floor(k/W)-y0)/scale;
     t+=F*(.063*wool(12*x-6*y,15*y)+.052*wool(47*x-29*y,41*y)+.042*wool(138*x,105*y));
    }
    const gleam=pile*max(0,t-.82)**2;
    rgba[i]=59+186*t+17*pile*(t-.7);
    rgba[i+1]=(5+7*t+18*t*t*t*t)*(1-.53*pile)+372*gleam;
    rgba[i+2]=(17+17*t+16*t*t*t*t)*(1-.65*pile)+338*gleam;
   }
   if(drawn){
    // Ordered rounding retains sub-byte shade changes on large, solid cel fills.
    // The three anchor palettes already contain integral values.
    const dither=(((k%W)*37+floor(k/W)*23)&63)/64-.4921875;
    const mid=band(shade,.56-.155*flat),light=band(shade,.925+.065*flat);
    const fade=flat*(.55+.45*flat);
    rgba[i]=mix(rgba[i],mix(188+58*mid+9*light,250,fade),drawn)+dither;
    rgba[i+1]=mix(rgba[i+1],mix(22+18*mid+62*light,34,fade),drawn)+dither;
    rgba[i+2]=mix(rgba[i+2],mix(42+7*mid+44*light,38,fade),drawn)+dither;
   }
   // Soft underfur between the guard hairs only where white meets cloth.
   if(edgeMask&&lightMask[k]>.05){
    const coverage=clamp((lightMask[k]-.05)*2.25);
    const opacity=napWeight*fleece*.66*coverage**3;
    for(let j=i;j<i+3;j++)rgba[j]=mix(rgba[j],238,opacity);
   }
  }else{
   const cel=.57+.22*band(t,.42-.18*flat)+.21*band(t,.56-.16*flat);
   if(plush){
    let x=(k%W-x0)/scale,y=(floor(k/W)-y0)/scale;
    let u=9*(x+.26*y)+woolX,v=9*(y-.26*x)+woolY;
    let warp=wool(u*.93,v*.82),bend=wool(v*.84,u*.7);
    let p=u+warp*.68,q=v+bend*.58;
    // Overlapping, soft groups of wool. No spots or free floating hairs.
    let broad=wool(p*2.04,q*1.54),tuft=wool(p*4.3+broad,q*2.35+warp);
    let short=wool(p*9.9+tuft*2,q*5.6+broad),end=wool(p*18+short,q*11+bend);
    t+=contrast*(.12*warp+.16*broad+.112*tuft+.062*short+.028*end);
   }
   if(flat===1){rgba[i]=rgba[i+1]=rgba[i+2]=255;}
   else{
    t=mix(t,cel,drawn);
    const f=napWeight*fleece,white=165+95*t;
    rgba[i]=mix(145+118*t,white-1,f);rgba[i+1]=mix(141+118*t,white,f);rgba[i+2]=mix(158+98*t,white+2,f);
    if(flat)for(let j=i;j<i+3;j++)rgba[j]=mix(rgba[j],255,flat);
   }
  }
  rgba[i+3]=edgeMask&&id>1?255*(1-napWeight*sqrt(fleece)*clamp((.98-edgeMask[k])*1.4)):255;
 }

 if(line){
  const ink=new Uint8Array(mask.length);
  const radius=max(.88,scale*mix(.011*(s.ink??1),.019,flat))*line;
  // Grow from zero, including the raster padding. A hairline narrower than a
  // pixel covers only part of its centre pixel, with the same dark ink.
  const featherInk=min(.5,2*(1-line+flat),2*(1-flat)),rr=Math.ceil(radius+featherInk);
  for(let curve of parts[0].seams)for(let j=1;j<curve.length;j++){
   let [x,y,z]=curve[j-1],[X,Y,Z]=curve[j],n=Math.ceil(scale*hypot(X-x,Y-y));
   for(let i=0;i<n;i++){
    let u=i/n,b=Math.round(x0+mix(x,X,u)*scale),a=Math.round(y0-mix(y,Y,u)*scale);
    let k=a*W+b;
    if(mask[k]!==1||zbuf[k]>mix(z,Z,u)+.016+1.15/scale)continue;
    if(!curve.fold){mask[k]=4;continue}
    // Grow the creases by width, using the same solid ink as the outline.
    const width=flat*curve.fold*max(.58,radius*.74*sqrt(sin(PI*(j-1+u)/(curve.length-1))));
    const limit=Math.ceil(width);
    for(let dy=-limit;dy<=limit;dy++)for(let dx=-limit;dx<=limit;dx++){
     const p=k+dy*W+dx;
     if(mask[p]!==1||dx*dx+dy*dy>width*width)continue;
     ink[p]=255;
    }
   }
  }
  let ring=[];
  for(let a=-rr;a<=rr;a++)for(let b=-rr;b<=rr;b++){
   const reach=radius+.35*line,dist=reach-hypot(a,b);
   const coverage=featherInk?min(2*reach,clamp(.5+dist/(2*featherInk))):Number(dist>=0);
   if(coverage)ring.push({off:a*W+b,weight:Math.ceil(255*coverage)})
  }
  for(let i=0;i<mask.length;i++){
   let m=mask[i];
   if(mask[i-1]===m&&mask[i+1]===m&&mask[i+W]===m&&mask[i-W]===m)continue;
   if(!m)continue;
   for(const {off,weight} of ring){
    const j=i+off;
    if(abs(i%W-j%W)<=rr&&weight>ink[j]){
     ink[j]=weight;
     if(mask.depthMask&&!mask[j])mask.depthMask[j]=mask.depthMask[i]; // @beta
    }
   }
  }
  // Composite each ink pixel once, even where outline samples overlap.
  const color=[31,23,25];
  for(let j=0;j<ink.length;j++){
   if(!ink[j])continue;
   const k=j*4,opacity=ink[j]/255*(1-pixel);
   const alpha=opacity+(1-opacity)*rgba[k+3]/255;
   for(let c=0;c<3;c++)rgba[k+c]=mix(rgba[k+c],color[c],opacity/alpha);
   rgba[k+3]=255*alpha;
  }
 }
 if(fleece&&napWeight){
  for(const part of parts){
   if(!part.coat||part.id===2&&!mask.includes(3))continue;
   brushPile(part,W,H,x0,y0,scale,zbuf,mask,rgba,fleece*napWeight,quick);
  }
 }
 return {rgba,mask,visible,plush,F,pile,napWeight,scale,W,H};
}
function finishHat({rgba,mask,visible,plush,F,pile,napWeight,scale,W,H}){
 const canvas=bitmap(W,H),ctx=canvas.getContext('2d');
 canvas.pick=mask;canvas.visible=visible;
 ctx.putImageData(new ImageData(rgba,W,H),0,0);
 if(plush&&F>.01){
  // Two scales of soft diffusion rather than isolated subpixel hair strokes.
  let softLayer=document.createElement('canvas');softLayer.width=W;softLayer.height=H;
  let g=softLayer.getContext('2d');
  g.drawImage(canvas,0,0);ctx.clearRect(0,0,W,H);
  let b=napWeight*max(.36,scale*F*(.0032-.0012*pile));
  ctx.filter='blur('+b+'px)';ctx.drawImage(softLayer,0,0);
  ctx.globalAlpha=napWeight*(.47-.29*pile)*F;ctx.filter='blur('+(4.5*b)+'px)';ctx.drawImage(softLayer,0,0);
  ctx.filter='none';ctx.globalAlpha=1;
 }
 return canvas;
}
function renderHat(...args){return finishHat(rasterHat(...args))}
