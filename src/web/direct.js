// Device-only, opt-in. Never save account names, links, or incoming screenshots.
function avatarStore(task,key,value){
 return new Promise((resolve,reject)=>{
  let closed=false;
  const timer=setTimeout(()=>{closed=true;reject(Error('Unavailable'))},1500);
  const request=indexedDB.open('santa-avatar-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('photos');
  request.onerror=request.onblocked=()=>{closed=true;clearTimeout(timer);reject(Error('Unavailable'))};
  request.onsuccess=()=>{
   const db=request.result;
   if(closed){db.close();return}
   const transaction=db.transaction('photos','readwrite'),store=transaction.objectStore('photos');
   const row=task==='save'?store.put(value,key):task==='forget'?store.delete(key):store.get(key);
   const cursor=store.openCursor();
   cursor.onsuccess=()=>{
    const current=cursor.result;
    if(!current)return;
    if(current.value.expires<=Date.now())current.delete();
    current.continue()
   };
   transaction.oncomplete=()=>{clearTimeout(timer);resolve(task==='read'&&row.result?.expires>Date.now()?row.result:null)};
   transaction.onabort=()=>{clearTimeout(timer);reject(Error('Storage full'))};
   db.close()
  }
 })
}
async function usableAvatar(blob){
 if(!(blob instanceof Blob)||!blob.size||blob.size>16*1024*1024)return false;
 const img=new Image(),url=URL.createObjectURL(blob);
 try{
  img.src=url;await img.decode();
  return Math.min(img.naturalWidth,img.naturalHeight)>=200&&img.naturalWidth*img.naturalHeight<=32000000&&Math.max(img.naturalWidth,img.naturalHeight)<=16384
 }catch{return false}finally{URL.revokeObjectURL(url)}
}
