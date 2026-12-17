// The JPEG codec receives RGB only. Keep the reduced alpha separately so PNG
// stickers can still be placed on a background of any colour.
function bitmap(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
async function jpegPass(rgb,quality){
 const blob=await new Promise(resolve=>rgb.toBlob(resolve,'image/jpeg',quality));
 if(!blob)throw Error('JPEG encoding');
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(blob)}catch{ /* Try the image element decoder below. */ }
 }
 let im=new Image(),url=URL.createObjectURL(blob);
 try{im.src=url;await im.decode();return im}finally{URL.revokeObjectURL(url)}
}
function patinaLayer(src,amount,unit,U,fast){
 const a=amount/100;
 const scale=min(U,max(min(21,unit),min(unit/(1+4.7*a*a),1550/(1+18*a*a))));
 const k=scale/U,w=max(1,Math.round(src.width*k)),h=max(1,Math.round(src.height*k));
 const mask=bitmap(w,h),m=mask.getContext('2d');
 m.imageSmoothingQuality='high';m.drawImage(src,0,0,w,h);
 if(fast)return mask;
 return (async()=>{
  // Extend edge colours under transparent pixels before chroma subsampling.
  const rgb=bitmap(w,h),g=rgb.getContext('2d',{willReadFrequently:true});
  if('filter' in g)g.filter='blur(2px)';
  g.drawImage(mask,0,0);g.filter='none';g.drawImage(mask,0,0);
  const data=g.getImageData(0,0,w,h),d=data.data;
  for(let n=0;n<d.length;n+=4){
   if(d[n+3]===0)d[n]=d[n+1]=d[n+2]=246;
   d[n+3]=255;
  }
  g.putImageData(data,0,0);
  const quality=.09+.90*(1-a)**1.7;
  const im=await jpegPass(rgb,quality);
  g.drawImage(im,0,0);if(im.close)im.close();
  g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);
  return rgb;
 })();
}
// Estimate IJG-like quantization strength when a luminance table is available.
// PNG screenshots and other containers still get a pixel-based estimate.
function jpegStrength(bytes){
 if(!bytes||bytes[0]!==255||bytes[1]!==216)return 0;
 for(let i=2;i+5<bytes.length;){
  if(bytes[i]!==255)break;
  if(bytes[i+1]===255){i++;continue}
  let tag=bytes[i+1],len=bytes[i+2]*256+bytes[i+3];
  if(len<2||tag===218||tag===217)break;
  if(tag===219&&bytes[i+4]===0&&len>=67&&i+69<=bytes.length){
   const base=[16,11,12,14,12,10,16,14,13,14,18,17,16,19,24,40];
   let factors=base.map((x,j)=>bytes[i+5+j]/x).sort((a,b)=>a-b);
   let rate=(factors[7]+factors[8])/2;
   let quality=rate>1?.5/rate:1-.5*rate;
   return 1-clamp((quality-.09)/.90)**(1/1.7);
  }
  i+=2+len;
 }
 return 0;
}
function edgeStrength(photo){
 // Sample native pixels, including the middle of large photos, without rescaling.
 let w=min(photo.naturalWidth,1000),h=min(photo.naturalHeight,1000);
 const g=bitmap(w,h).getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,w,h);
 g.drawImage(photo,-floor((photo.naturalWidth-w)*.5),-floor((photo.naturalHeight-h)*.5));
 let d=g.getImageData(0,0,w,h).data,y=new Uint8Array(w*h);
 for(let i=0;i<y.length;i++)y[i]=(54*d[i*4]+183*d[i*4+1]+19*d[i*4+2])>>8;
 let peaks=[];
 for(let step of [1,w])for(let j=3;j<h-3;j+=2)for(let i=j*w+3;i<j*w+w-3;i++){
  let e=abs(y[i+step]-y[i]);if(e<31)continue;
  let left=abs(y[i]-y[i-step]),right=abs(y[i+2*step]-y[i+step]);
  if(left>=e||right>e)continue;
  let spread=abs(y[i+2*step]-y[i-step])/e;
  if(spread>=1)peaks.push(spread);
 }
 if(peaks.length<25)return 0;
 peaks.sort((a,b)=>a-b);
 return clamp((peaks[floor(peaks.length*.34)]-1.14)*.47,0,.72);
}
function estimate(photo,bytes){
 let j=jpegStrength(bytes),edge=edgeStrength(photo);
 return Math.round(100*min(.86,max(j*.80,edge*.92)+.14*min(j,edge)));
}
// Sample dark runs bounded by lighter pixels on both sides. Only cartoon
// outlines use this hint. Photographs without clear strokes get normal ink.
function strokeScale(photo){
 const k=min(1,640/max(photo.naturalHeight,photo.naturalWidth));
 const w=max(1,Math.round(photo.naturalWidth*k)),h=max(1,Math.round(photo.naturalHeight*k));
 const g=bitmap(w,h).getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(photo,0,0,w,h);
 const rgba=g.getImageData(0,0,w,h).data,l=new Uint8Array(w*h);
 for(let i=0;i<l.length;i++)l[i]=(54*rgba[4*i]+183*rgba[4*i+1]+19*rgba[4*i+2])>>8;
 const spans=[],unit=min(w,h);
 for(const [step,stride,lines,len] of [[1,w,h,w],[w,1,w,h]]){
  for(let j=0;j<lines;j+=2){
   let pos=j*stride;
   for(let i=2;i<len-2;i++){
    if(l[pos+i*step]>=88||l[pos+(i-2)*step]<155)continue;
    let start=i;
    while(i<len-2&&l[pos+i*step]<88)i++;
    if(i-start<=unit*.037&&l[pos+(i+1)*step]>155)spans.push(i-start);
   }
  }
 }
 if(spans.length<max(25,unit*.30))return 1;
 spans.sort((a,b)=>a-b);
 return clamp(spans[floor(spans.length*.40)]/(unit*.0046),.78,1.65);
}
function animatedPhoto(bytes){
 const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(header.byteLength<8)return false;
 const signature=header.getUint32(0);
 if(signature===0x47494638)return true; // GIF8
 if(signature===0x52494646)return header.byteLength>=21&&header.getUint32(12)===0x56503858&&!!(header.getUint8(20)&2);
 if(signature!==0x89504e47)return false;
 // APNG animation control precedes the first IDAT chunk.
 for(let i=8;i+8<=header.byteLength;i+=12+header.getUint32(i)){
  const type=header.getUint32(i+4);
  if(type===0x6163544c)return true;
  if(type===0x49444154)break
 }
 return false
}
async function matchImage(photo,file){
 try{
  const bytes=file?new Uint8Array(await file.slice(0,196608).arrayBuffer()):Uint8Array.from(atob(photo.src.split(',')[1]),v=>v.charCodeAt(0));
  return {level:estimate(photo,bytes),ink:strokeScale(photo),animated:animatedPhoto(bytes)}
 }
 catch{return {level:null,ink:1}}
}
