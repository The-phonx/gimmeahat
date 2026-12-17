async function usableAvatar(blob){
 if(!(blob instanceof Blob)||!blob.size||blob.size>16*1024*1024)return false;
 const img=new Image(),url=URL.createObjectURL(blob);
 try{
  img.src=url;await img.decode();
  return Math.min(img.naturalWidth,img.naturalHeight)>=200&&img.naturalWidth*img.naturalHeight<=32000000&&Math.max(img.naturalWidth,img.naturalHeight)<=16384
 }catch{return false}finally{URL.revokeObjectURL(url)}
}
