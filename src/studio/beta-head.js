// Only the rear portion of the hanging fabric is masked by the photo.
function markRear(s,mask,zbuf,W,scale,x0,y0){
 const c=cos(s.roll*rad),d=sin(s.roll*rad),a=cos(s.pitch*rad),b=sin(s.pitch*rad);
 const rear=new Uint8Array(mask.length);
 for(let k=0;k<mask.length;k++){
  if(mask[k]<4)continue;
  mask[k]&=3;
  const down=((floor(k/W)-y0)*c-(k%W-x0)*d)/scale;
  if(zbuf[k]*a+down*b<0)rear[k]=1;
 }
 return rear
}

function installHeadPanel(){
 Object.assign(translations,{
  headTab:['头型','Head','頭型'],
  headTabHelp:['自动识别头像轮廓，或手动调整球形头模。','Detect the outline or adjust the head manually.','輪郭を検出するか、頭型を手動で調整します。'],
  autoHead:['自动轮廓','Auto outline','輪郭を検出'],manualHead:['可调球形','Adjustable head','手動調整'],
  headWidth:['宽度','Width','幅'],headHeight:['高度','Height','高さ'],
  headX:['左右','Horizontal','左右'],headY:['上下','Vertical','上下'],
  autoUsed:['已识别头像轮廓','Avatar outline detected','輪郭を検出しました'],
  autoFallback:['未识别到轮廓，使用圆形头模','No outline detected. Using a round head.','輪郭が見つからないため球形を使用します。'],
  headOff:['虚拟头型已关闭','Virtual head is off','仮想ヘッドはオフです']
 });
 $('#parameterTabs').insertAdjacentHTML('beforeend','<button id="headTab" role="tab" aria-controls="headSettings" aria-selected="false" tabindex="-1" data-text="headTab"></button>');
 $('#lighting').insertAdjacentHTML('afterend',`<div id="headSettings" role="tabpanel" aria-labelledby="headTab" hidden>
  <button id="autoHead" data-text="autoHead"></button><button id="manualHead" data-text="manualHead"></button>
  <p id="headStatus" role="status"></p></div>`);
 holder.insertAdjacentHTML('beforeend','<div id="headGuide" aria-hidden="true" hidden></div>');
 for(const mode of ['auto','manual'])$('#'+mode+'Head').onclick=()=>change(()=>{
  s.virtualHead=true;s.headMode=mode
 })
}
function syncHeadPanel(v){
 const manual=s.headMode==='manual',on=useHead(s),guide=$('#headGuide');
 guide.hidden=!v||!manual||!on||panel!=='parameters'||$('#headSettings').hidden;
 if(!guide.hidden){
  const h=adjustableHead(s,roundHead(shape(s)));
  Object.assign(guide.style,{left:v.x+v.u*h.x*s.mirror+'px',top:v.y-v.u*h.y+'px',
   width:2*v.u*h.rx+'px',height:2*v.u*h.ry+'px'})
 }
 if($('#headSettings').hidden)return;
 $('#autoHead').setAttribute('aria-pressed',on&&!manual);
 $('#manualHead').setAttribute('aria-pressed',on&&manual);
 for(const row of $$('#headSettings .line'))row.hidden=!on||!manual;
 const status=$('#headStatus');
 status.hidden=manual&&on;
 status.textContent=tr(!on?'headOff':v?.foreground?'autoUsed':'autoFallback')
}

// A flat or transparent surround gives us a reliable outline for a drawn
// avatar. Only the background connected to the frame counts as empty.
let lastSilhouette;
function rearForeground(s,photo){
 if(!useHead(s)||s.headMode==="manual"||s.len<=LOW_FOLD||!photo.naturalWidth)return null;
 if(lastSilhouette?.src!==photo.src){
  lastSilhouette={src:photo.src,mask:null};
  try{lastSilhouette.mask=avatarOutline(photo)}catch{return null}
 }
 return lastSilhouette.mask;
}
function avatarOutline(photo){
 const scale=min(1,1024/max(photo.naturalWidth,photo.naturalHeight));
 const w=Math.round(photo.naturalWidth*scale),h=Math.round(photo.naturalHeight*scale);
 if(min(w,h)<24)return null;
 const canvas=bitmap(w,h),ctx=canvas.getContext('2d');
 ctx.drawImage(photo,0,0,w,h);
 const pixels=ctx.getImageData(0,0,w,h),p=pixels.data;
 const n=w*h,data=new Uint8Array(n).fill(1),queue=new Uint32Array(n);
 let count=0;
 function visit(k){
  if(!data[k])return;
  const i=k*4;
  if(p[3]<24?p[i+3]>=24:p[i+3]<232||max(abs(p[i]-p[0]),abs(p[i+1]-p[1]),abs(p[i+2]-p[2]))>42)return;
  data[k]=0;queue[count++]=k;
 }
 for(let x=0;x<w;x++){visit(x);visit(n-w+x)}
 for(let y=1;y<h-1;y++){visit(y*w);visit(y*w+w-1)}
 // A portrait often meets the lower edge and both lower corners.
 if(count<1.24*(w+h-2))return null;
 for(let j=0;j<count;j++){
  const k=queue[j],x=k%w;
  if(x)visit(k-1);
  if(x<w-1)visit(k+1);
  if(k>=w)visit(k-w);
  if(k<n-w)visit(k+w);
 }
 if(count<n*.12||count>n*.94)return null;
 // Move the matte into the ink by roughly one source pixel. This keeps
 // pale JPEG fringe from outlining the face against the red cloth.
 for(let k=0;k<n;k++){
  const i=k*4;
  if(!data[k]){p[i+3]=0;continue}
  const edge=!data[k-1]||!data[k+1]||!data[k-w]||!data[k+w];
  if(edge&&k%w&&k%w<w-1&&k>=w&&k<n-w)p[i+3]=0;
  else p[i+3]=255;
 }
 for(let k=0;k<n;k++)data[k]=p[4*k+3]?1:0;
 ctx.putImageData(pixels,0,0);
 return {canvas,w,h,data}
}

// Keep the cached texture independent of placement. Only the hanging
// portion can pass behind the avatar. Protect the cuff including its ink.
function fitRearTail(texture,s,v,fast){
 if(!(texture.hasRear??=!!texture.depthMask?.includes(1)))return null;
 const {image,W,H,U}=texture,{b,foreground:f,u}=v;
 const x0=W/2-b.x*U,y0=H/2+b.y*U;
 if(!texture.rear){
  const stencil=bitmap(W,H),ctx=stencil.getContext('2d'),pixels=ctx.createImageData(W,H);
  const rear=texture.depthMask;
  for(let k=0;k<rear.length;k++)if(rear[k])pixels.data[k*4+3]=255;
  ctx.putImageData(pixels,0,0);
  texture.rear={stencil,rear};
 }
 const {stencil,rear}=texture.rear;
 const ratio=fast?min(1,840/max(W,H)):1;
 const out=bitmap(Math.ceil(W*ratio),Math.ceil(H*ratio)),g=out.getContext('2d');
 g.scale(out.width/W,out.height/H);
 g.save();
 g.translate(x0,y0);g.scale(s.mirror*U/u,U/u);
 g.drawImage(f.canvas,-v.x,-v.y,v.w,v.h);
 g.restore();
 g.globalCompositeOperation='destination-in';g.drawImage(stencil,0,0);
 g.globalCompositeOperation='source-out';g.drawImage(image,0,0,W,H);
 return {image:out,hidden(px,py,X,Y){
  if(px<0||py<0||px>=v.w||py>=v.h)return false;
  return rear[Y*W+X]&&f.data[floor(py*f.h/v.h)*f.w+floor(px*f.w/v.w)]
 }};
}
