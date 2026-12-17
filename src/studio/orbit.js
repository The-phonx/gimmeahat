// Only warm exact texture IDs. Generate predictions in sequence so each
// roll sees the previous silhouette, lighting, folds and fur seed.
let presetTarget;
async function prepareNext(id,preset){
 if(!avatar||!rasterQueue.available||navigator.connection?.saveData||panel!=='library')return;
 if(preset){
  if(matchesShape(preset))return;
  presetTarget=preset
 }
 const current=()=>id===revision&&!document.hidden&&(!preset||presetTarget===preset);
 if(!current())return;
 const count=!preset&&custom&&navigator.hardwareConcurrency>=4?3:1;
 const rolls=upcoming(()=>{
  let item=s;
  return Array.from({length:count},()=>item={...item,...(preset?{...preset,...randomHat(item),body:null}:rollHat(item))})
 });
 // Cap the entire batch below the LRU limit, leaving room for active hats.
 const active=composition(effective(),true);
 const {frames}=frameScene(active,face.naturalWidth,face.naturalHeight,true,true);
 const exportKeys=active.map((item,i)=>planTexture(item,frames[i],false,2.5).id);
 let budget=3500000;
 for(const roll of rolls){
  if(!current())return;
  // Promote every current export before speculative inserts. A second
  // layer may have been idle for many rolls but is needed on every save.
  for(const key of exportKeys){
   const texture=textures.get(key);
   if(texture){textures.delete(key);textures.set(key,texture)}
  }
  const item=effective(roll);
  const v=framing(item,face.naturalWidth,face.naturalHeight,true,true);
  v.foreground=rearForeground(item,face); // @beta
  const plan=planTexture(item,v,false,2.5);
  const pixels=p=>Math.ceil((v.b.w+.13)*p.U)*Math.ceil((v.b.h+.13)*p.U);
  const area=pixels(plan);
  try{
   // Large photos can still have a small on-screen hat. Skip only the
   // oversized export, and leave the original resolution for real saves.
   if(area<=1800000&&area<=budget){
    budget-=area;
    if(!await textureFor(item,v,false,plan,4,current))return;
   }
   if(!current()||!custom||!rasterQueue.available)return;
   // A full-resolution PNG and the settled editor view use different
   // sampling scales. Warm the latter only on small, distinct frames.
   const w=holder.clientWidth,h=holder.clientHeight;
   const frame={...v,u:min(w,h)*item.size/222};
   const screen=planTexture(item,frame,false,previewScale(w,h)*1.25);
   if(screen.id===plan.id){
    if(!textures.has(plan.id))return;
    continue
   }
   const screenArea=pixels(screen);
   if(screenArea<=500000&&screenArea<=budget){
    budget-=screenArea;
    if(!await textureFor(item,frame,false,screen,4,current))return
   }else if(!textures.has(plan.id))return
  }catch{return}
 }
}

// Rotate the same low-resolution mesh in object space. Only the camera
// matrix and the placement change per frame. The full software renderer
// remains authoritative for hit testing after release and for every PNG.
async function orbitRenderer(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!gl)return null;
 let program=gl.createProgram();
 function shader(type,source){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
  gl.compileShader(sh);gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in float base;
 uniform mat3 camera;
 uniform vec3 light;
 uniform float zoom,part;
 uniform vec4 cuff;
 out float backArc;
 out vec2 shade;
 out vec3 world;
 void main(){
  vec3 p=pos;backArc=0.;
  if(part==1. && cuff.w>0.){
   // Round the ends of the front arc into the head when seen from below.
   vec2 ring=normalize(pos.xz/vec2(.922,.80));
   float back=-dot(ring,cuff.xy);
   float cap=smoothstep(0.,.32,back);
   p.xz=mix(pos.xz,ring*vec2(.922,.80)*cuff.z,cap);
   p.y=mix(pos.y,cuff.w-1.,cap);
   backArc=back;
  }
  vec3 v=camera*p,n=camera*normal;
  world=v;
  gl_Position=vec4(v.xy*zoom,-v.z*.1,1.);
  shade=vec2(base+dot(light,n),n.z);
 }`);
 shader(gl.FRAGMENT_SHADER,`
 uniform float part,pile,style,flatness;
 uniform vec4 head;
 uniform vec2 headScale; // @beta
 uniform sampler2D outline; // @beta
 uniform vec4 placement; // @beta
 uniform vec3 depthAxis; // @beta
 uniform bool tail; // @beta
 in vec3 world;
 in float backArc;
 in vec2 shade;
 out vec4 color;
 void main(){
  if(backArc>.32)discard;
  if(tail){ // @beta
   vec2 uv=placement.xy+placement.zw*world.xy; // @beta
   if(dot(depthAxis,world)<0.&&all(greaterThanEqual(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))&&texture(outline,uv).a>.5)discard; // @beta
  }else // @beta
  if(part!=1.&&head.w>0.){
   vec2 delta=world.xy-head.xy;
   delta*=headScale; // @beta
   float d=head.w*head.w-dot(delta,delta);
   if(d>0.&&world.z<head.z+sqrt(d))discard;
  }
  float rim=1.-abs(shade.y);
  float t=clamp(shade.x+(1.-style)*.16*rim*rim,0.,1.);
  vec3 rgb,cel;
  if(part==0.){
   float t4=t*t*t*t,h=max(0.,t-.82),g=pile*h*h;
   rgb=vec3(59.+186.*t+17.*pile*(t-.7),
    (5.+7.*t+18.*t4)*(1.-.53*pile)+372.*g,
    (17.+17.*t+16.*t4)*(1.-.65*pile)+338.*g);
   cel=vec3(188,22,42)+step(.56,t)*vec3(58,18,7)+step(.925,t)*vec3(9,62,44);
   cel=mix(cel,vec3(250,34,38),flatness);
  }else{
   rgb=mix(vec3(145,141,158)+vec3(118,118,98)*t,vec3(160,161,163)+100.*t,pile);
   cel=vec3(145,141,158)+vec3(118,118,98)*(.57+.22*step(.42,t)+.21*step(.56,t));
   cel=mix(cel,vec3(255),flatness);
  }
  color=vec4(mix(rgb,cel,style)/255.,1.);
 }`);
 gl.linkProgram(program);
 // A small second pass traces the visible silhouette and red/white borders.
 const modelProgram=program;
 program=gl.createProgram();
 shader(gl.VERTEX_SHADER,`
 out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(uv*2.-1.,0.,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`
 in vec2 uv;
 uniform sampler2D source;
 uniform vec2 stroke;
 out vec4 color;
 float material(vec4 c){return c.a<.5?0.:c.g<.44?1.:2.;}
 void main(){
  color=texture(source,uv);
  float m=material(color);
  for(int i=0;i<8;i++){
   float a=float(i)*.785398;
   if(material(texture(source,uv+stroke.x*vec2(cos(a),sin(a))))!=m){
    color=mix(color,vec4(.122,.09,.098,1.),stroke.y);break;
   }
  }
 }`);
 gl.linkProgram(program);
 const inkProgram=program;
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 if(parallel){
  const ready=p=>gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR);
  while(!gl.isContextLost()&&(!ready(modelProgram)||!ready(inkProgram)))
   await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 if(![modelProgram,inkProgram].every(p=>gl.getProgramParameter(p,gl.LINK_STATUS)))return null;
 const inkWidth=gl.getUniformLocation(inkProgram,'stroke');
 program=modelProgram;
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const camera=loc('camera'),part=loc('part'),zoom=loc('zoom'),cuff=loc('cuff'),head=loc('head');
 function sampler(){
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return texture
 }
 const edges=sampler();
 const matte=sampler();gl.uniform1i(loc('outline'),1); // @beta
 const tail=loc('tail'),headScale=loc('headScale'),placement=loc('placement'),depthAxis=loc('depthAxis'); // @beta
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 for(let i=0;i<3;i++){
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,12*i)
 }
 const root=document.createElement('div');
 root.className='orbit';root.hidden=true;preview.after(root);
 const key=item=>appearance({...item,yaw:0,pitch:0,roll:0}); // @stable
 const key=({swingX,swingZ,...item})=>appearance({...item,yaw:0,pitch:0,roll:0}); // @beta
 let loaded,base,radius,q,groups;
 function upload(item,k){
  const state={...item,yaw:0,pitch:0,roll:0}; // @stable
  const state=item; // @beta
  const parts=mesh(state,true);
  q=shape(state);
  let vertices=[],indices=[],r2=0;
  const a=state.lightAngle*rad,power=state.lightPower/200;
  const x=power*.857*sin(a),y=power*.857*cos(a),z=power*.514;
  groups=parts.map(({id,vs,a})=>{
   const offset=indices.length*2,start=vertices.length/7;
   for(const p of vs){
    if(id>=0)r2=max(r2,p.x*p.x+p.y*p.y+p.z*p.z);
    const nx=p.nx||0,ny=p.ny||0,nz=p.nz||0;
    vertices.push(p.x,p.y,p.z,nx,ny,nz,(p.t||0)-x*nx-y*ny-z*nz)
   }
   for(const i of a)indices.push(i+start);
   return {id,offset,count:a.length}
  });
  radius=sqrt(r2)+.04; // @stable
  radius=orbitRadius(item); // @beta
  gl.uniform3f(loc('light'),x,y,z);
  gl.uniform1f(loc('pile'),longPile(state));gl.uniform1f(loc('style'),clamp(state.style));
  gl.uniform1f(loc('flatness'),clamp(state.style-1));
  gl.uniform1f(zoom,1/radius);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  loaded=k
 }
 function end(){
  if(root.hidden)return;
  root.hidden=true;holder.classList.remove('orbiting');
 }
 function prepare(item,frame){
  if(gl.isContextLost())return;
  const k=key(item);
  if(k!==loaded)upload(item,k); // @stable
  upload(item,k); // @beta
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,matte); // @beta
  if(frame.foreground)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame.foreground.canvas); // @beta
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null); // @beta
  gl.activeTexture(gl.TEXTURE0); // @beta
  root.replaceChildren();
  // Prepare stationary layers once, preserving the stack order.
  for(const f of frame.frames){
   if(f===frame){root.append(canvas);continue}
   const {image,left,top,width,height,mirror}=f.sprite;
   const ratio=min(1,1024/max(width,height));
   const layer=bitmap(Math.ceil(width*ratio),Math.ceil(height*ratio));
   layer.getContext('2d').drawImage(image,0,0,layer.width,layer.height);
   Object.assign(layer.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',transform:'scaleX('+mirror+')'});
   layer.className='stationary';root.append(layer)
  }
  const density=item.patina?min(frame.u*1.15,frame.unit/(1+4.7*(item.patina/100)**2)):frame.u*1.15;
  const side=clamp(Math.ceil(2*radius*density),48,840);
  if(canvas.width!==side||canvas.height!==side){
   canvas.width=canvas.height=side;gl.viewport(0,0,side,side)
  }
  render(item,frame);
  base={item,frame,stack,selected,avatar,photo:seq,ink:matched.ink,level:matched.level};
 }
 function draw(item,w,h){
  if(!base||base.stack!==stack||base.selected!==selected||base.avatar!==avatar||
    base.frame.w!==w||base.frame.h!==h||base.ink!==matched.ink||base.level!==matched.level||
    item.patina!==base.item.patina||base.photo!==seq||key(item)!==loaded||gl.isContextLost())return false;
  if(root.hidden&&['yaw','pitch','roll'].every(k=>item[k]===base.item[k]))return false;
  // Cloth vertices already contain the camera transform and the current swing.
  upload(item,loaded); // @beta
  const index=avatar?selected:0;
  const v={...base.frame,frames:base.frame.frames.slice(),origin:null};
  if(avatar){v.x=w*item.x;v.y=h*item.y;v.u=min(w,h)*item.size/222}
  v.frames[index]=v;
  const size=2*radius*v.u;
  if(root.hidden){
   holder.classList.add('orbiting');root.hidden=false
  }
  Object.assign(canvas.style,{left:v.x-size/2+'px',top:v.y-size/2+'px',width:size+'px',height:size+'px',transform:'scaleX('+item.mirror+')'});
  render(item,v);
  view=v;showFeedback(v,true);return true
 }
 function render(item,v){
  const P=project(item),a=item.yaw*rad;
  const h=wornHead(item,q); // @stable
  const h=item.headMode==='manual'?adjustableHead(item,roundHead(q)):roundHead(q); // @beta
  gl.uniform4f(head,h.x,h.y,h.z||0,useHead(item)?h.rz:0);
  gl.enable(gl.DEPTH_TEST);
  const tangent=Math.atan2(.8*sin(a),.922*cos(a)); // @stable
  gl.uniform4f(cuff,-sin(tangent),cos(tangent),q.fit,useHead(item)&&item.pitch<0?1+q.lift:0); // @stable
  gl.uniformMatrix3fv(camera,false,[...P(1,0,0),...P(0,1,0),...P(0,0,1)]); // @stable
  gl.uniformMatrix3fv(camera,false,[1,0,0,0,1,0,0,0,1]); // @beta
  gl.uniform2f(headScale,h.rz/h.rx,h.rz/h.ry); // @beta
  gl.uniform4f(placement,v.x/v.w,v.y/v.h,item.mirror*v.u/v.w,-v.u/v.h); // @beta
  const pitch=item.pitch*rad,roll=item.roll*rad; // @beta
  gl.uniform3f(depthAxis,-sin(roll)*sin(pitch),-cos(roll)*sin(pitch),cos(pitch)); // @beta
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const {id,count,offset} of groups){
   gl.uniform1f(part,id);
   gl.uniform1i(tail,0); // @beta
   if(v.foreground&&id!==1){ // @beta
    const split=id===0?3*Math.ceil(count*2/9):0; // @beta
    if(split)gl.drawElements(gl.TRIANGLES,split,gl.UNSIGNED_SHORT,offset); // @beta
    gl.uniform1i(tail,1); // @beta
    gl.drawElements(gl.TRIANGLES,count-split,gl.UNSIGNED_SHORT,offset+split*2);continue // @beta
   } // @beta
   gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,offset)
  }
  if(item.style>1/3){
   gl.disable(gl.DEPTH_TEST);
   gl.bindTexture(gl.TEXTURE_2D,edges);
   gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,canvas.width,canvas.height,0);
   gl.useProgram(inkProgram);
   const width=mix(.011*item.ink,.019,clamp(item.style-1))*clamp((item.style-1/3)*1.5);
   gl.uniform2f(inkWidth,max(.75/canvas.width,width/(2*radius)),clamp((item.style-1/3)*1.5));
   gl.drawArrays(gl.TRIANGLES,0,3);gl.useProgram(modelProgram)
  }
 }
 canvas.addEventListener('webglcontextlost',()=>{end();base=null;update()});
 return {prepare,draw,end}
}
let orbit,orbitTimer,orbitReady;
function stageOrbit(item,frame,id){
 clearTimeout(orbitTimer);
 orbitTimer=setTimeout(async()=>{
  if(id!==revision||document.hidden||drag||pinch)return;
  try{
   if(orbit===undefined)orbit=await (orbitReady??=orbitRenderer());
   if(id!==revision||document.hidden||drag||pinch)return;
   orbit?.prepare(item,frame)
  }catch{orbit=null}
 },155)
}

