const fs=require('fs'),dir=__dirname+'/../src/studio/';
const base='';
const code=[base+'model',base+'physics','random'].map(f=>fs.readFileSync(dir+f+'.js','utf8')).join('\n');
const {mesh,shape,solveDrape,project,drawBody,drawPattern}=new Function(code+';return {mesh,shape,solveDrape,project,drawBody,drawPattern}')();
function sub(a,b){return {x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}}
function dot(a,b){return a.x*b.x+a.y*b.y+a.z*b.z}
function cross(a,b){return {x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x}}
function edge(a,b,t){
 const d=sub(b,a),h=cross(d,t.q),det=dot(t.p,h);
 if(Math.abs(det)<1e-12)return false;
 const r=sub(a,t.v[0]),u=dot(r,h)/det;
 if(u<0||u>1)return false;
 const k=cross(r,t.p),v=dot(d,k)/det;
 if(v<0||v+u>1)return false;
 const f=dot(t.q,k)/det;
 return f>1e-8&&f<1-1e-8;
}
function tri(a,b,c,M){
 const v=[a,b,c];
 return {v,p:sub(b,a),q:sub(c,a),xl:Math.min(a.x,b.x,c.x),xh:Math.max(a.x,b.x,c.x),
 yl:Math.min(a.y,b.y,c.y),yh:Math.max(a.y,b.y,c.y),zl:Math.min(a.z,b.z,c.z),zh:Math.max(a.z,b.z,c.z),
 ring:Math.floor(a.i/M),arc:a.i%M}
}
function audit(s,quick){
 const q=shape(s),{vs,a}=mesh(s,quick)[0],M=quick?40:104,N=vs.length/M-1;
 const state=solveDrape(s,q),pom=project(s)(...state.ball);
 let gap=20,stretch=0;
 for(let j=1;j<state.points.length;j++)stretch=Math.max(stretch,Math.abs(Math.hypot(...state.points[j].map((x,i)=>x-state.points[j-1][i]))/state.step[j]-1));
 for(const [i,v] of vs.entries()){
  v.i=i;
  if(i<M*(N+1)*.64)gap=Math.min(gap,Math.hypot(v.x-pom[0],v.y-pom[1],v.z-pom[2])-q.R)
 }
 const tris=[];
 for(let i=0;i<a.length;i+=3)tris.push(tri(vs[a[i]],vs[a[i+1]],vs[a[i+2]],M));
 tris.sort((a,b)=>a.xl-b.xl);
 let cnt=0,far=0,bd=[2,0],worst=[0,0],dist=0;
 for(let i=0;i<tris.length;i++){
  const a=tris[i];
  for(let j=i+1;j<tris.length;j++){
   const b=tris[j];
   if(b.xl>a.xh)break;
   if(b.yl>a.yh||a.yl>b.yh||b.zl>a.zh||a.zl>b.zh)continue;
   if(a.v.some(v=>b.v.includes(v)))continue;
   let hit=false;
   for(let k=0;k<3;k++)if(edge(a.v[k],a.v[(k+1)%3],b)||edge(b.v[k],b.v[(k+1)%3],a)){hit=true;break}
   if(hit){
    cnt++;
    const lo=Math.min(a.ring,b.ring)*2/N,hi=Math.max(a.ring,b.ring)*2/N;
    bd=[Math.min(lo,bd[0]),Math.max(hi,bd[1])];
    if(hi-lo>dist){worst=[lo,hi];dist=hi-lo}
    if(hi-lo>.18)far++;
   }
  }
 }
 return {cnt,far,bd,dist,worst,gap,stretch,contacts:state.contacts}
}
let seed=48756; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const states=[];
for(const len of [40,60,100,158,300])for(const roll of [0,-30,-60,-90,-120,-150,180,150,90,45])for(const [pitch,yaw] of [[0,0],[-50,70],[45,-40],[25,160],[5,-10]]){
 const s={len,yaw,pitch,roll,fur:len===300?100:62,band:47,pom:100,circumference:100,virtualHead:true,style:0};
 states.push(s)
}
const pick=a=>a[Math.floor(Math.random()*a.length)];
for(let i=0;i<200;i++){
 const l=pick([40,50,60,90,105,141,158,208,274,300]);
 const cut={...drawPattern(i%8),body:drawBody(Math.floor(Math.random()*6),l)};
 states.push({len:l,yaw:pick([-90,-45,15,60,124]),pitch:pick([-60,-12,0,23,55]),roll:pick([-175,-120,-90,-45,-14,0,29,90,155]),fur:pick([32,72,100]),band:pick([15,55,90]),pom:pick([50,95,145]),circumference:pick([70,100,130]),virtualHead:i%3!==0,style:0,cut})
}
module.exports={states,audit,mesh,shape,solveDrape,project};
if(require.main===module){
 const ids=process.argv.slice(2).filter(x=>/^\d+$/.test(x)).map(Number),quick=!process.argv.includes('full');
 const rows=(ids.length?ids:states.map((_,i)=>i)).map(i=>{
  const s=states[i],r=audit(s,quick);
  return {i,...r}
 });
 for(let n=0;n<6;n++){
  const g=rows.filter(r=>Math.min(Math.floor(r.i/50),5)===n);if(!g.length)continue;
  console.log(['40','60','100','158','300','rnd'][n],g.length,'intersect',g.filter(r=>r.cnt).length,'far',g.filter(r=>r.far).length,'ball',g.filter(r=>r.gap<0).length,'maxStr',Math.max(...g.map(r=>r.stretch)).toExponential(2));
 }
 if(!ids.length)fs.writeFileSync(__dirname+'/report-'+(base?'before':'now')+(quick?'':'Full')+'.json',JSON.stringify(rows));
 rows.sort((a,b)=>b.dist-a.dist);
 for(const r of rows.slice(0,ids.length||10)){
  const {len,yaw,pitch,roll}=states[r.i];
  console.log(r.i,[len,yaw,pitch,roll].join('/'),r.cnt,r.far,r.bd.map(x=>+x.toFixed(2)),r.worst.map(x=>+x.toFixed(2)),r.gap.toFixed(3),r.contacts??'')
 }
}
