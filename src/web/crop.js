// Work at phone-preview resolution. Return source pixel coordinates, never a resized avatar.
function locateAvatar(photo){
 const W=photo.naturalWidth,H=photo.naturalHeight;
 const scale=Math.min(1,340/W,840/H);
 const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale)),side=Math.min(w,h);
 const source=(x,y,d)=>({x:x*W/w,y:y*H/h,d:d*W/w});
 if(side<40||Math.abs(H-W)<=.015*W)return source(w/2,h/2,side);
 const buffer=document.createElement('canvas');buffer.width=w;buffer.height=h;
 const g=buffer.getContext('2d',{willReadFrequently:true});
 g.drawImage(photo,0,0,w,h);
 const rgb=g.getImageData(0,0,w,h).data;
 const at=(x,y)=>4*(Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x))));
 const dist=(a,b)=>Math.max(Math.abs(rgb[a]-rgb[b]),Math.abs(rgb[a+1]-rgb[b+1]),Math.abs(rgb[a+2]-rgb[b+2]));
 // A full size profile viewer usually puts the image between two flat bars.
 if(h>w*1.12){
  const edge=new Float32Array(h);
  for(let y=1;y<h;y++)for(let x=3;x<w-3;x+=3)edge[y]+=Math.min(60,dist(at(x,y),at(x,y-1)))*3/w;
  let best=0,top=0;
  for(let y=2;y+w<h-2;y++){
   const score=Math.min(edge[y],Math.max(edge[y+w-1],edge[y+w],edge[y+w+1]))-.09*(edge[y-1]+edge[y+w+2])-Math.abs((y+w/2)/h-.5)*25;
   if(score>best){best=score;top=y}
  }
  if(best>26){
   let uniform=0;
   for(let x=0;x<w;x+=4)if(dist(at(x,top-2),at(2,top-2))<12&&dist(at(x,top+w+2),at(2,top+w+2))<12)uniform++;
   if(uniform>w*.18)return source(w/2,top+w/2,w)
  }
 }
 // Connect edge pixels in a 2px neighbourhood. Text forms lines, avatar outlines enclose squares.
 const n=w*h,mask=new Uint8Array(n),queue=new Int32Array(n),votes=new Uint16Array(n);
 const first=Math.max(7,Math.round(side*.055)),last=Math.ceil(side*.43);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const p=y*w+x,i=p*4;
  const contrast=Math.max(dist(i-4,i+4),dist(i-w*4,i+w*4));
  if(contrast>30)mask[p]=1;
  if(contrast<16||y>h*.72||x%2!==y%2)continue;
  // Vote along the strongest RGB gradient. Interrupted circles are common on
  // profile pages with banners, online indicators and change-avatar badges.
  let vx=0,vy=0,power=0;
  const stride=w*4;
  for(let j=i;j<i+3;j++){
   const a=rgb[j-stride+4]-rgb[j+stride-4],b=rgb[j-stride-4]-rgb[j+stride+4];
   const dx=a-b+2*(rgb[j+4]-rgb[j-4]),dy=-a-b+2*(rgb[j+stride]-rgb[j-stride]);
   const magnitude=dx*dx+dy*dy;
   if(magnitude>power){power=magnitude;vx=dx;vy=dy}
  }
  if(power<1600)continue;
  const length=Math.sqrt(power);vx/=length;vy/=length;
  for(let r=first;r<=last;r+=2){
   const dx=Math.round(vx*r),dy=Math.round(vy*r);
   if(x+dx>=r-2&&x+dx<=w-r+2&&y+dy>=r-2&&y+dy<=h-r+2)votes[p+dx+dy*w]++;
   if(x-dx>=r-2&&x-dx<=w-r+2&&y-dy>=r-2&&y-dy<=h-r+2)votes[p-dx-dy*w]++
  }
 }
 const circle=[],square=[];
 for(let i=0;i<64;i++){
  const a=(i+.5)*Math.PI/32;circle.push([Math.cos(a),Math.sin(a)]);
  const t=((i%16)+.5)/10-.8;
  square.push(i<16?[-1,t]:i<32?[1,t]:i<48?[t,-1]:[t,1])
 }
 let best=0,candidate=null,round=false,center=null;
 function test(x,y,d,onlyCircle=false){
  if(d<side*.101||d>side*1.01||d<12||x<d/2-2||y<d/2-2||x+d/2>w+2||y+d/2>h+2)return;
  for(const rim of onlyCircle?[circle]:[circle,square]){
   let hits=0,quality=0,flat=0;
   for(const [u,v] of rim){
    const r=d/2-.5;
    const inside=at(x+u*(r-1.6),y+v*(r-1.6));
    const outside=at(x+u*(r+1.5),y+v*(r+1.5));
    const far=at(x+u*(r+3.5),y+v*(r+3.5));
    const contrast=dist(inside,outside);
    if(contrast>19)hits++;
    quality+=Math.min(1,contrast/78);
    flat+=dist(outside,far)<16?1:0
   }
   const score=(hits*.57+quality*.28+flat*.15)/rim.length;
   const weight=1+Math.min(.20,d/side*.56)-(d<side*.145?.20:0)-Math.max(0,y/h-.16)*.38
      -Math.max(0,x/w-.70)*.26;
   if(score*weight>best&&hits>=18){
    best=score*weight;candidate=source(x+.5,y+.5,d);round=rim===circle;center={x,y,d}
   }
  }
 }
 for(let p=0;p<n;p++){
  if(!mask[p])continue;
  let tail=1,left=w,right=0,top=h,bottom=0;queue[0]=p;mask[p]=0;
  for(let i=0;i<tail;i++){
   const a=queue[i],x=a%w,y=(a/w)|0;
   if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;
   for(let yy=Math.max(1,y-2);yy<=Math.min(h-2,y+2);yy++){
    for(let j=yy*w+Math.max(1,x-2),end=yy*w+Math.min(w-2,x+2);j<=end;j++){
     if(mask[j]){mask[j]=0;queue[tail++]=j}
    }
   }
  }
  const dx=right-left,dy=bottom-top,diameter=(dx+dy)/2;
  if(diameter<.095*side||Math.abs(dx-dy)>diameter*.25||tail<diameter*1.8)continue;
  const cx=(left+right)/2,cy=(top+bottom)/2;
  for(const gap of [1,0,2,4,6,8,10])test(cx,cy,diameter-gap)
 }
 if(best<.85||round){
  const centers=[];
  for(let y=first;y<h-first;y+=3)for(let x=first;x<w-first;x+=3){
   const p=y*w+x;
   let count=0;
   for(let k=-2;k<=2;k++){
    const a=p+k*w;count+=votes[a-2]+votes[a-1]+votes[a]+votes[a+1]+votes[a+2]
   }
   if(count>=16)centers.push({x,y,count})
  }
  const active=[];
  for(const v of centers.sort((a,b)=>b.count-a.count)){
   if(active.some(o=>Math.abs(v.x-o.x)<12&&Math.abs(v.y-o.y)<12))continue;
   active.push(v);
   const {x,y}=v;
   const end=Math.min(last,x+2,y+2,w-x+2,h-y+2);
   let peak=0,radius=0;
   for(let r=first;r<end;r++){
    let contrast=0;
    for(let i=0;i<circle.length;i+=2){
     const [u,z]=circle[i];
     contrast+=Math.min(55,dist(at(x+u*(r-1.7),y+z*(r-1.7)),at(x+u*(r+1.7),y+z*(r+1.7))))
    }
    if(contrast>peak){peak=contrast;radius=r}
   }
   if(peak>500)for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)for(let dr=-2;dr<=2;dr++)test(x+j,y+k,(radius+dr)*2,true);
   if(active.length>=9)break
  }
 }
 // Ignore a thin decorative ring if another strong circular edge lies just inside it.
 if(round&&best>.50){
  const {x,y,d}=center;
  let strength=0,diameter=d;
  for(let r=Math.round(d/2-3);r>=d*.402;r--){
   let rim=0,flat=0;
   for(const [u,v] of circle){
    const a=at(x+u*(r-1.35),y+v*(r-1.35)),b=at(x+u*(r+1.15),y+v*(r+1.15));
    const c=at(x+u*(r-3.7),y+v*(r-3.7));
    if(dist(a,b)>22)rim++;
    if(dist(a,c)<20)flat++
   }
   if(rim>=37&&rim+.35*flat>strength){strength=rim+.35*flat;diameter=2*r}
  }
  candidate=source(x+.5,y+.5,diameter)
 }
 if(best>.48)return candidate;
 // Low contrast images and unusual layouts still get a movable initial frame.
 return h>=w*1.18?source(w/2,h/2,w):source(w/2,h/2,side*.72)
}
const openCrop=(()=>{
 const dialog=$('#crop'),canvas=$('#cropScreen'),thumb=$('#cutPreview'),cut=$('#cut');
 const ctx=canvas.getContext('2d'),small=thumb.getContext('2d');
 let photo=null,src='',selection,W,H,gesture=null;
 function fit(x,y,d){
  d=Math.round(clamp(d,min(24,W,H),min(W,H)));
  const left=clamp(Math.round(x-d/2),0,W-d),top=clamp(Math.round(y-d/2),0,H-d);
  // Keep the intended centre between resizes. Rounding both coordinates
  // back into the next edit walks the selection a pixel per odd/even pair.
  selection={x:clamp(x,d/2,W-d/2),y:clamp(y,d/2,H-d/2),d,left,top};draw()
 }
 function draw(){
  const {left,top,d}=selection;
  const factor=canvas.width/W;
  ctx.setTransform(factor,0,0,canvas.height/H,0,0);
  ctx.clearRect(0,0,W,H);
  ctx.drawImage(photo,0,0);
  ctx.fillStyle='rgba(8,12,20,.58)';
  ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(left,top,d,d);ctx.fill('evenodd');
  const px=W/Math.max(1,canvas.getBoundingClientRect().width);
  ctx.lineJoin='round';ctx.lineWidth=2*px;ctx.strokeStyle='white';
  ctx.shadowColor='#191b20';ctx.shadowBlur=3*factor*px;ctx.strokeRect(left,top,d,d);
  for(const x of [left,left+d])for(const y of [top,top+d]){
   ctx.beginPath();ctx.arc(x,y,min(d*.14,5*px),0,Math.PI*2);ctx.fillStyle='white';ctx.fill()
  }
  ctx.shadowBlur=0;small.clearRect(0,0,thumb.width,thumb.height);
  small.drawImage(photo,left,top,d,d,0,0,thumb.width,thumb.height);
  canvas.setAttribute('aria-valuetext',d+' × '+d)
 }
 function point(e){
  const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]
 }
 canvas.onpointerdown=e=>{
  if(gesture||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  const [a,b]=point(e),{x,y,d}=selection;
  const range=min(d*.34,19*W/canvas.getBoundingClientRect().width);
  const corner=abs(abs(a-x)-d/2)<range&&abs(abs(b-y)-d/2)<range;
  if(!corner&&(abs(a-x)>d/2||abs(b-y)>d/2))fit(a,b,d);
  gesture={id:e.pointerId,a,b,corner,sx:a>x?1:-1,sy:b>y?1:-1,...selection}
 };
 canvas.onpointermove=e=>{
  if(!gesture||e.pointerId!==gesture.id)return;
  const {x,y,d,a,b,corner,sx,sy}=gesture,[u,v]=point(e);
  if(corner){
   const nx=x-sx*d/2,ny=y-sy*d/2;
   const size=clamp(d+((u-a)*sx+(v-b)*sy)*.5,min(24,W,H),min(sx>0?W-nx:nx,sy>0?H-ny:ny));
   fit(nx+sx*size/2,ny+sy*size/2,size)
  }else fit(x+u-a,y+v-b,d)
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===gesture?.id)gesture=null};
 function scale(f){const {x,y,d}=selection;fit(x,y,d*f)}
 $('#shrink').onclick=()=>scale(.89);$('#enlarge').onclick=()=>scale(1/.89);
 canvas.onkeydown=e=>{
  const {x,y,d}=selection;
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key],step=e.shiftKey?10:1;
  if(dir)fit(x+dir[0]*step,y+dir[1]*step,d);
  else if(['+','=','-'].includes(e.key))fit(x,y,d+(e.key==='-'?-1:1)*step);
  else return;e.preventDefault()
 };
 $('#cancelCrop').onclick=()=>dialog.close();
 dialog.onclose=()=>{
  if(src)URL.revokeObjectURL(src);
  photo=null;src='';gesture=null;
  canvas.width=thumb.width=140;canvas.height=140;cut.disabled=false
 };
 cut.onclick=async()=>{
  const {left,top,d}=selection,img=photo;
  cut.disabled=true;
  try{
   const square=document.createElement('canvas');square.width=square.height=d;
   square.getContext('2d').drawImage(img,left,top,d,d,0,0,d,d);
   const blob=await new Promise(r=>square.toBlob(r,'image/png'));
   if(!dialog.open||img!==photo)return;
   if(!blob)throw Error();
   dialog.close();await useFile(img.sourceName?new File([blob],img.sourceName,{type:blob.type}):blob,false,'截图')
  }catch{if(dialog.open){dialog.close();arrival.say('无法裁剪这张图片，请换一张。')}}
 };
 return async file=>{
  if(!file||dialog.open)return;
  arrival.stop();arrival.say();
  if(!/^image\/(jpeg|png|webp|avif|bmp|gif)$/.test(file.type)){arrival.say('请选择图片格式的截图。');return}
  const token=++seq,url=URL.createObjectURL(file),img=new Image();img.src=url;
  try{
   await img.decode();if(token!==seq){URL.revokeObjectURL(url);return}
   if(img.naturalWidth*img.naturalHeight>32000000||max(img.naturalWidth,img.naturalHeight)>16384)throw Error();
   const {x,y,d}=locateAvatar(img);
   W=img.naturalWidth;H=img.naturalHeight;src=url;photo=img;img.sourceName=file.name;
   const ratio=min(1,1050/W,1800/H);canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
   dialog.showModal();fit(x,y,d)
  }catch{URL.revokeObjectURL(url);if(token===seq)arrival.say('截图无法读取或过大，请换一张。')}
 }
})();
