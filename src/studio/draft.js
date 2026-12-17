// One local project. Photo and state are replaced atomically on import.
// Later edits only write the state, never a second copy of the photo.
function createDraft(){
 let db=null,current=null,queued=false,last='',failed=false;
 const clear=$('#clearDraft');
 function unavailable(){
  if(failed)return;
  failed=true;toast(tr('draftError'))
 }
 function progress(){
  return {...snapshot(),history,future,avatar,panel,lighting:!$('#lighting').hidden,
   handles:grips.getAttribute('aria-pressed')==='true'}
 }
 function write(photo){
  if(!db||!current)return;
  const id=current,data=progress();
  const signature=JSON.stringify([data.state,data.selected,data.avatar,data.panel,data.lighting,data.handles,history.length,future.length,stack.length]);
  if(!photo&&signature===last)return;
  last=signature;
  try{
   const tx=db.transaction('draft','readwrite'),store=tx.objectStore('draft');
   tx.onabort=()=>{if(current===id){last='';unavailable()}};
   if(photo){
    store.clear();
    store.put(id,'id');store.put(photo.slice(0,photo.size,photo.type),'photo')
   }
   // Key edits by photo so another window cannot replace this photo's hats.
   // Queue all requests before navigation can interrupt a read callback.
   store.put(data,id);
   tx.commit?.()
  }catch{last='';unavailable()}
 }
 function save(){
  if(!current||queued)return;
  queued=true;queueMicrotask(()=>{queued=false;write()})
 }
 function start(file,source,resume){
  current=null;last='';failed=false;clear.hidden=true;
  if(!file||!['本地图片','截图','Discord 头像'].includes(source))return;
  const id=current=resume?.id||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  ready.then(ok=>{
   if(current!==id)return;
   if(!ok||!db){unavailable();return}
   clear.hidden=false;
   write(resume?null:file)
  })
 }
 clear.onclick=()=>{
  if(!db||!current||!confirm(tr('clearConfirm')))return;
  const id=current;
  try{
   const tx=db.transaction('draft','readwrite'),store=tx.objectStore('draft'),check=store.get('id');
   current=null;
   check.onsuccess=()=>{if(check.result===id)store.clear()};
   tx.oncomplete=()=>{if(!current)clear.hidden=true};
   tx.onabort=()=>{if(!current){current=id;unavailable()}}
  }catch{unavailable()}
 };
 const ready=new Promise(resolve=>{
  const request=indexedDB.open('gimmeahat-draft-'+(body.classList.contains('arriving')?'web':document.title),1);
  request.onupgradeneeded=()=>request.result.createObjectStore('draft');
  request.onerror=request.onblocked=()=>resolve(false);
  request.onsuccess=()=>{
   db=request.result;db.onversionchange=()=>{db.close();db=null};resolve(true)
  }
 }).catch(()=>false);
 async function restore(){
  const stamp=seq;
  try{
   if(!await ready||stamp!==seq)return;
   const saved=await new Promise((resolve,reject)=>{
    const tx=db.transaction('draft'),store=tx.objectStore('draft');
    const id=store.get('id'),file=store.get('photo');
    let data;
    id.onsuccess=()=>{if(id.result)data=store.get(id.result)};
    tx.oncomplete=()=>resolve({id:id.result,file:file.result,data:data?.result});
    tx.onabort=()=>reject(tx.error)
   });
   const p=saved.data;
   if(stamp!==seq||!saved.id||!(saved.file instanceof Blob)||!p?.state||!Array.isArray(p.stack)||
      p.stack[p.selected]!==null||!Array.isArray(p.history)||!Array.isArray(p.future))return;
   await useFile(saved.file,false,'本地图片',saved)
  }catch{ /* A missing or blocked database must not prevent import. */ }
 }
 // Commit pending wheel/drag edits before taking the last synchronous snapshot.
 function flush(){endGesture();write()}
 window.addEventListener('pagehide',flush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 return {start,save,restore}
}
