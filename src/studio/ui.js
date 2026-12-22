const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const icons={
 pic:'M4 4h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V5a1 1 0 011-1ZM3 16l5-5 4 4 3-3 6 6M16 8a1 1 0 100 .1Z',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
 box:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 face:'M22 12a10 10 0 11-20 0 10 10 0 0120 0ZM8 14q4 6 8 0M9 9v1m6-1v1',
 duck:'M4 11C2 4 12 1 14 8c.3 1.7 0 3-1 4q5 1 8-2c2 12-16 15-16 5l1-2-4-1ZM8 8v.5M10 15q3 3 6 0',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',collapse:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
 rotate:'M9 5l3-3 3 3m-3-3v11m-5-4c-8 2-7 8 5 8 13 0 12-6 5-8m-3 5-3 3 3 3',
 move:'M2 12h20M12 2v20M9 5l3-3 3 3M5 9l-3 3 3 3m4 4 3 3 3-3m4-4 3-3-3-3',
 reset:'M3 4v6h6M3 10a9 9 0 119 11c-4 0-7-2-8-5',
 sliders:'M3 6h5m4 0h9m-18 6h10m4 0h4M3 18h3m4 0h11M12 6a2 2 0 11-4 0 2 2 0 114 0Zm5 6a2 2 0 11-4 0 2 2 0 114 0Zm-7 6a2 2 0 11-4 0 2 2 0 114 0Z',
 flip:'M12 2v4m0 4v4m0 4v4M8 5v14H2ZM16 5v14h6Z',
 lock:'M5 10h14v11H5Zm3 0V7a4 4 0 018 0v3m-4 4v3'
};
function icon(key){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
function snow(){
 let r=23894,rand=()=>((r=r*16807%2147483647)/2147483647),out='';
 for(let j=0;j<64;j++)out+='<circle cx="'+rand()*100+'%" cy="'+rand()*90+'%" r="'+(.8+rand()*2.1)+'" fill="white" opacity="'+(.25+.65*rand())+'"/>';
 for(let [x,y,w] of [[13,30,13],[82,18,8],[89,58,14],[25,77,7],[65,11,10],[6,62,7]]){
  out+='<svg x="'+x+'%" y="'+y+'%" overflow="visible"><g stroke="white" stroke-linecap="round" stroke-width="1.7" opacity=".7">';
  for(let i=0;i<6;i++)out+='<path transform="rotate('+60*i+') scale('+(w/12)+')" d="M0 0V12 M-3 10L0 7 3 10" fill="none"/>';
  out+='</g></svg>';
 }
 $('#snow').innerHTML=out;
}
snow();
const preview=$('#preview'),holder=$('#holder'),face=$('#face'),vp=$('#viewport'),sample=face.src;
let avatar=false,custom=false,s,timer,raf=0,notice,view,busy=false,paintId=0;
let autoPatina=true,manualPatina=0,matched={level:null,ink:1};
function applyMatch(){
 s.patina=avatar&&autoPatina&&matched.level!==null?matched.level:manualPatina;
 s.ink=avatar?matched.ink:1;
}
const fits=[
 ['扁短',{len:49,band:28,fur:15,pom:85}],
 ['经典',{len:100,band:47,fur:62,pom:104}],
 ['厚绒',{len:94,band:84,fur:96,pom:127}],
 ['长垂',{len:158,band:40,fur:43,pom:101}],
 ['超长',{len:263,band:54,fur:72,pom:116}]
];
const original={style:0,yaw:-5,pitch:9,roll:-4,virtualHead:true,...fits[1][1],mirror:1,size:27,x:.499,y:.184,patina:0};
const rows=[['form','size','大小',5,175],['form','len','帽身长度',40,300],['form','band','白边宽度',5,100],['form','fur','毛绒度',0,100],['form','pom','绒球大小',45,170],['form','patina','包浆程度',0,100],['angles','yaw','转向',-180,180],['angles','pitch','俯仰',-65,65],['angles','roll','倾斜',-180,180]];
for(let [panel,key,name,minVal,maxVal] of rows){
 let line=document.createElement(key==='patina'?'div':'label');line.className='line';
 line.innerHTML='<span>'+name+'</span><input aria-label="'+name+'" id="'+key+'" type="range" min="'+minVal+'" max="'+maxVal+'"><output for="'+key+'"></output>';
 $('#'+panel).append(line);
 let el=$('#'+key);
 if(key==='patina'){
  el.title='向右拖动，增加帽子的压缩色块和渗色';
  const fit=document.createElement('button');
  fit.id='match';fit.textContent='自动匹配';fit.className='avatarOnly estimate';
  fit.title='跟随当前头像的压缩痕迹和边缘清晰度，拖动滑块可切回手动';
  fit.setAttribute('aria-controls','patina');
  fit.onclick=()=>{
   if(matched.level===null){toast('无法识别压缩程度，可手动拖动滑块');return}
   autoPatina=!autoPatina;applyMatch();update();
   toast(autoPatina?'已匹配头像，包浆程度 '+s.patina+'%':'已恢复手动设置 '+s.patina+'%');
  };
  line.append(fit);
 }
 el.oninput=()=>{
  if(key==='patina'){autoPatina=false;manualPatina=+el.value}
  s[key]=+el.value;update(true)
 };
 el.onchange=()=>update(false);
}
const fitButtons=fits.map(([name,attrs])=>{
 let b=document.createElement('button');b.textContent=name;
 b.onclick=()=>{Object.assign(s,attrs);update()};$('.presets').append(b);return b;
});
function defaults(){s={...original};manualPatina=0;autoPatina=true;applyMatch();position()}
function position(){if(custom){s.x=.5;s.y=.29;s.size=41}else{s.x=original.x;s.y=original.y;s.size=original.size}}
defaults();
function controls(){
 $('#virtualHead').setAttribute('aria-checked',s.virtualHead);
 fitButtons.forEach((b,i)=>b.setAttribute('aria-pressed',Object.entries(fits[i][1]).every(([key,val])=>s[key]===val)));
 $('#size').parentNode.hidden=!avatar;
 $('#match').setAttribute('aria-pressed',autoPatina&&matched.level!==null);
 $('#patina').setAttribute('aria-valuetext',s.patina+'%'+(avatar&&autoPatina&&matched.level!==null?'，自动匹配':'，手动'));
 for(let [panel,key] of rows){
  let el=$('#'+key),v=Math.round(s[key]);el.value=v;
  el.style.setProperty('--v',((v-el.min)/(el.max-el.min)*100)+'%');
  el.nextElementSibling.value=v+(panel==='angles'?'°':'%')
 }
 $('.styles').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',s.style===i));
 $('#model').setAttribute('aria-pressed',!avatar);$('#try').setAttribute('aria-pressed',avatar);
 $('#restore').hidden=!custom;
 $('#format').textContent=avatar?'原图尺寸 · '+face.naturalWidth+' × '+face.naturalHeight+' PNG':'透明背景 · 1536 × 1536 PNG';
}
function toast(t){clearTimeout(notice);$('#toast').textContent=t;$('#toast').hidden=false;notice=setTimeout(()=>$('#toast').hidden=true,2600)}
const boundsCache=new Map();
let recentGeometry;
function appearance(state){
 const {x,y,mirror,size,auto,manual,patina,ink,...rest}=state;
 return JSON.stringify(rest)
}
function bounds(state){
 const key=appearance(state);
 const hit=boundsCache.get(key);
 if(hit)return hit;
 const parts=mesh(state,true);
 let x1=10,x2=-10,y1=10,y2=-10,r2=0;
 for(let {vs} of parts)for(let p of vs){
  x1=min(p.x,x1);x2=max(p.x,x2);y1=min(p.y,y1);y2=max(p.y,y2);
  r2=max(r2,p.x*p.x+p.y*p.y+p.z*p.z);
 }
 const b={x:(x1+x2)/2,y:(y1+y2)/2,w:x2-x1+.24,h:y2-y1+.24,radius:sqrt(r2),key};
 if(boundsCache.size>=48)boundsCache.delete(boundsCache.keys().next().value);
 boundsCache.set(key,b);
 recentGeometry={b,parts};
 return b
}
function framing(state,w,h,onPhoto,output=false){
 // The full model rotates around the centre of its opening. Neither the
 // orientation nor the head mask should move that point or change zoom.
 const b=bounds(state);
 if(onPhoto)return {w,h,b,x:state.x*w,y:state.y*h,u:min(w,h)*state.size/222,unit:min(w,h)*state.size/222};
 const unit=1536*.94/max(b.w,b.h);
 if(!output){
  const room=min(w*.472,h*.46);
  const u=room/max(1.77,b.radius+.045);
  return {w,h,b,x:w*.5,y:h*.5+6,u,unit,standalone:true,output};
 }
 const u=min(w*.94/b.w,h*.94/b.h);
 return {w,h,b,x:w*.5-b.x*u*state.mirror,y:h*.5+b.y*u,u,unit,standalone:true,output};
}
// Position, mirror and on-screen size only affect compositing. The actual
// raster scale and JPEG sampling unit determine whether pixels can be shared.
const textures=new Map(),pendingTextures=new Map();
let texturePixels=0;
function rememberTexture(id,texture){
 const {W,H}=texture,limit=5000000;
 if(W*H>limit)return;
 while(textures.size>=16||texturePixels+W*H>limit){
  const [key,old]=textures.entries().next().value;
  textures.delete(key);texturePixels-=old.W*old.H
 }
 textures.set(id,texture);texturePixels+=W*H
}
function planTexture(state,frame,fast,sampling){
 const {b,unit,u}=frame;
 const nativeScale=min(2150/max(b.w,b.h),max(48,state.patina&&!fast?unit*2.5:u*sampling));
 // Keep enough samples per rotated pixel for a crisp staircase at export size.
 const pixel=clamp(state.style-2);
 const U=state.style>3?mix(26,108,state.style-3):
  pixel?1/((1-pixel)/nativeScale+pixel/26):nativeScale;
 let key=JSON.stringify([b.key,state.style>1/3?state.ink:0,state.patina||0,state.patina?unit:0]);
 if(frame.foreground)key+=':photo'; // @beta
 return {key,U,id:key+'@'+U}
}
const always=()=>true;
async function textureFor(state,v,fast,plan,priority,current){
 const {b,unit}=v,{key,U,id}=plan;
 if(!fast){
  const hit=textures.get(id);
  if(hit){
   // Keep the other hats in the photo hot while priming a new one.
   textures.delete(id);textures.set(id,hit);
   return hit
  }
  const pending=pendingTextures.get(id);
  if(pending){
   if(priority<=pending.priority){pending.current=current;pending.priority=priority}
   return pending.result
  }
 }
 const W=Math.ceil((b.w+.13)*U),H=Math.ceil((b.h+.13)*U);
 if(v.foreground)state={...state,avatarMask:true}; // @beta
 // The rasterizer samples integer lattice points. Pixel tiles are drawn
 // from their top-left corner, so sample their centres and hit-test by cell.
 const center=state.style>2 ? .5 : 0;
 const args=[state,W,H,U,W/2-b.x*U-center,H/2+b.y*U-center];
 const job={args,priority,current};
 async function draw(){
  let image;
  if(fast||!rasterQueue)image=renderHat(...args,fast,fast&&recentGeometry?.b===b?recentGeometry.parts:null);
  else{
   // Speculative work must never queue in front of an unrelated export.
   const queue=priority===4?(spareQueue??=createRasterQueue()):rasterQueue;
   if(priority===4&&!queue.available)return null;
   const pixels=await queue.run(job);
   if(!pixels)return null;
   image=finishHat(pixels)
  }
  const {visible,pick}=image;
  if(state.patina)image=await patinaLayer(image,state.patina,unit,U,fast);
  const texture={key,image,W,H,U,visible,pick};
  texture.depthMask=pick.depthMask; // @beta
  if(!fast)rememberTexture(id,texture);
  return texture
 }
 if(fast)return draw();
 job.result=draw().finally(()=>pendingTextures.delete(id));
 pendingTextures.set(id,job);
 return job.result
}
async function layer(g,state,v,fast,sampling=1,cache=false,priority=0,current=always){
 let {b,x,y,u}=v,m=state.mirror;
 const plan=planTexture(state,v,fast,sampling),last=cache?.lastHat;
 let texture=last?.key===plan.key&&(fast||last.U===plan.U)?last:null;
 if(!texture){
  texture=await textureFor(state,v,fast,plan,priority,current);
  if(!texture||!current())return;
  if(cache&&!fast)cache.lastHat=texture
 }
 const {W,H,U,visible,pick}=texture;
 // The mesh bounds include empty padding. Only offer an expanded export
 // if a visible part of the hat crosses the original photo's edges.
 if(v.checkCrop){
  const rect=visible??(texture.visible=tailBounds(pick,W,H));
  if(rect){
   const at=i=>x+m*u*(b.x+(i-W/2)/U);
   const left=at(rect.left),right=at(rect.right+1);
   v.clipped=min(left,right)<0||max(left,right)>v.w||
    y+u*((rect.top-H/2)/U-b.y)<0||y+u*((rect.bottom+1-H/2)/U-b.y)>v.h
  }
 }
 if(cache){
  v.source=texture.image;
  v.occluded=!!v.foreground&&(texture.hasRear??=!!texture.depthMask?.includes(1)); // @beta
 }
 let image=texture.image;
 const fitted=v.foreground&&fitRearTail(texture,state,v,fast); // @beta
 if(fitted)image=fitted.image; // @beta
 // Only the standalone PNG is cropped to the visible silhouette. In the
 // interactive viewport the shadow follows the silhouette, never the camera.
 if(v.standalone&&visible){
  let {w,h}=v,{left,right,top,bottom}=visible;
  if(v.output){
   let width=(right-left+1)/U+.24,height=(bottom-top+1)/U+.24;
   u=min(w*.94/width,h*.94/height);
   x=w*.5-(b.x+(left+right+1-W)/(2*U))*u*m;
   y=h*.5+(b.y+(H-top-bottom-1)/(2*U))*u;
  }else v.shadow=y+((bottom+1-H*.5)/U-b.y+.12)*u+3;
 }
 if(cache)v.hit=(px,py)=>{
  const cell=state.style>2?floor:Math.round;
  const X=cell(((px-x)*m/u-b.x)*U+W*.5),Y=cell(((py-y)/u+b.y)*U+H*.5);
  if(X<0||Y<0||X>=W||Y>=H)return 0;
  if(fitted?.hidden(px,py,X,Y))return 0; // @beta
  return pick[Y*W+X];
 };
 g.save();g.translate(x,y);g.scale(m,1);
 g.imageSmoothingEnabled=!(state.style>2);g.imageSmoothingQuality=fast||state.patina?'low':'high';
 if(cache)v.sprite={image,left:x+u*(m*b.x-W/2/U),top:y+u*(-b.y-H/2/U),width:W*u/U,height:H*u/U,mirror:m};
 g.drawImage(image,u*(b.x-W/2/U),u*(-b.y-H/2/U),W*u/U,H*u/U);g.restore()
}
async function paint(fast,id){
 const w=holder.clientWidth,h=holder.clientHeight;if(!w||!h)return;
 let mult=fast?min(1,620/max(w,h)):min(2,1600/max(w,h)),W=Math.round(w*mult),H=Math.round(h*mult);
 view=framing(s,w,h,avatar);
 if(avatar)view.unit=min(face.naturalWidth,face.naturalHeight)*s.size/222;
 const frame=bitmap(W,H);
 let g=frame.getContext('2d');g.scale(W/w,H/h);
 try{await layer(g,{...s},view,fast,fast?mult:mult*1.25,true)}
 catch{if(id===paintId)toast('预览失败，请尝试重置');return}
 if(id!==paintId)return;
 preview.width=W;preview.height=H;
 preview.getContext('2d',{willReadFrequently:true}).drawImage(frame,0,0);
 $('#shadow').style.top=(view.shadow??(view.y-view.u*(view.b.y-view.b.h*.5)+3))+'px'
}
function update(fast=false){
 controls();clearTimeout(timer);cancelAnimationFrame(raf);
 let id=++paintId;
 raf=requestAnimationFrame(()=>paint(fast,id));
 if(fast)timer=setTimeout(()=>update(),160);
}
function layout(){
 let w=vp.clientWidth,h=vp.clientHeight;
 if(avatar){
  let ratio=face.naturalWidth/face.naturalHeight||1;
  w=min(w,h*ratio);h=w/ratio;
 }
 holder.style.width=w+'px';holder.style.height=h+'px';update()
}
function mode(on){
 avatar=on;applyMatch();document.body.classList.toggle('avatar',on);layout()
}
$('#model').onclick=()=>mode(false);$('#try').onclick=()=>mode(true);
$('#reset').onclick=()=>{defaults();update();toast('已恢复初始帽形和角度')};
$('#flip').onclick=()=>{s.mirror*=-1;update()};
$('#virtualHead').onclick=()=>{
 s.virtualHead=!s.virtualHead;update();
 if(s.pitch>=0)toast((s.virtualHead?'虚拟头型已开启':'虚拟头型已关闭')+'，俯仰调到负值可查看效果');
};
function expand(){
 let on=document.body.classList.toggle('focus');let b=$('#expand');b.innerHTML=icon(on?'collapse':'expand');b.title=on?'缩小预览':'放大预览';b.setAttribute('aria-label',b.title);layout()
}
$('#expand').onclick=expand;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('focus'))expand()});
$$('.styles button').forEach((button,i)=>{
 button.onclick=()=>{s.style=i;update()};
 let c=button.querySelector('canvas');c.width=184;c.height=136;
 let st={...original,style:i};layer(c.getContext('2d'),st,framing(st,184,136,false,true),false,1.1)
});
const pts=new Map();let drag,pinch;
function xy(e){let r=preview.getBoundingClientRect();return [e.clientX-r.x,e.clientY-r.y]}
function distance(){let [a,b]=[...pts.values()];return hypot(a[0]-b[0],a[1]-b[1])}
function wrap(a){return ((a+180)%360+360)%360-180}
preview.onpointerdown=e=>{
 if(e.button!==0||!view)return;
 let [x,y]=xy(e);preview.setPointerCapture(e.pointerId);pts.set(e.pointerId,[x,y]);
 if(pts.size>1){pinch={d:max(1,distance()),size:s.size};drag=null;return}
 drag={x,y,start:{...s},mode:avatar}
};
preview.onpointermove=e=>{
 let [x,y]=xy(e);
 if(!pts.has(e.pointerId))return;
 pts.set(e.pointerId,[x,y]);
 if(pts.size>1&&avatar){s.size=clamp(pinch.size*distance()/pinch.d,5,175);update(true);return}
 if(!drag)return;
 let {start:o}=drag,dx=x-drag.x,dy=y-drag.y,dir=o.mirror;
 if(drag.mode){
  s.x=clamp(o.x+dx/view.w);s.y=clamp(o.y+dy/view.h)
 }else{
  s.yaw=wrap(o.yaw+dx*dir*.56);s.pitch=clamp(o.pitch+dy*.38,-65,65)
 }
 update(true)
};
function release(e){if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);drag=null;update()}
preview.onpointerup=preview.onpointercancel=preview.onlostpointercapture=release;
preview.onwheel=e=>{if(!avatar)return;e.preventDefault();s.size=clamp(s.size*Math.exp(-e.deltaY*.0015),5,175);update(true)};
preview.onkeydown=e=>{
 let dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(!dir)return;
 e.preventDefault();let [dx,dy]=dir;
 if(avatar){s.x=clamp(s.x+dx/face.naturalWidth);s.y=clamp(s.y+dy/face.naturalHeight)}
 else{s.yaw=wrap(s.yaw+dx*s.mirror);s.pitch=clamp(s.pitch+dy,-65,65)}
 update(true)
};
$('#load').onclick=()=>$('#upload').click();
$('#upload').onchange=e=>{useFile(e.target.files[0]);e.target.value=''};
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();useFile(e.dataTransfer.files[0])};
window.addEventListener('paste',e=>{if(e.clipboardData.files.length)useFile(e.clipboardData.files[0])});
let objectURL=null,seq=0;
async function useFile(file,restore=false){
 if(!restore&&!file)return;
 if(file&&!/^image\/(jpeg|png|webp|avif|bmp)$/.test(file.type)){toast('请使用 JPG、PNG、WebP、AVIF 或 BMP 图片');return}
 let id=++seq,src=restore?sample:URL.createObjectURL(file),img=new Image();img.src=src;
 try{
  await img.decode();
  if(id!==seq){if(file)URL.revokeObjectURL(src);return}
  if(img.naturalWidth*img.naturalHeight>32000000||max(img.naturalWidth,img.naturalHeight)>16384)throw Error();
  let info=await matchImage(img,restore?null:file);
  if(id!==seq){if(file)URL.revokeObjectURL(src);return}
  face.src=src;
  if(objectURL)URL.revokeObjectURL(objectURL);objectURL=file?src:null;
  matched=info;custom=!restore;position();mode(true);
  if(autoPatina&&info.level===null)toast('无法识别压缩程度，已沿用手动设置');
  await face.decode();if(id===seq)layout()
 }catch{if(file)URL.revokeObjectURL(src);toast('图片无法读取或过大，请换一张图片')}
}
$('#restore').onclick=()=>useFile(null,true);
$('#save').onclick=async()=>{
 if(busy)return;
 let state={...s},onPhoto=avatar,photo=face.cloneNode(),save=$('#save');
 busy=save.disabled=true;save.querySelector('span').textContent='渲染中…';
 try{
  if(onPhoto)await photo.decode();await new Promise(r=>setTimeout(r,32));
  let c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=onPhoto?photo.naturalWidth:1536;c.height=onPhoto?photo.naturalHeight:1536;
  if(onPhoto)g.drawImage(photo,0,0);
  await layer(g,state,framing(state,c.width,c.height,onPhoto,true),false,2.5);
  let blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  if(!blob)throw Error();
  let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
  a.download=onPhoto?'圣诞头像.png':'红白圣诞帽.png';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);toast('已生成 '+c.width+' × '+c.height+' PNG')
 }catch{toast('导出失败，请稍后再试')}
 finally{save.disabled=busy=false;save.querySelector('span').textContent='导出 PNG'}
};
new ResizeObserver(layout).observe(vp);
face.decode().then(async()=>{
 if(seq)return;
 const info=await matchImage(face,null);
 if(seq)return;
 matched=info;applyMatch();layout();
});
layout();
