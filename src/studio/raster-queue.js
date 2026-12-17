// The standalone page contains its own worker source. Share one CPU worker
// across the editor, thumbnails and export, keeping interactive requests first.
const rasterSource=document.currentScript.textContent.split('/* HAT_WORKER */')[1];
function createRasterQueue(){
 let worker,url,active;
 const waiting=[];
 function stop(){
  worker?.terminate();worker=null;
  if(url)URL.revokeObjectURL(url);
  url=null;
  if(active){waiting.unshift(active);active=null}
  pump()
 }
 function pump(){
  if(active)return;
  while(waiting.length){
   waiting.sort((a,b)=>a.priority-b.priority);
   const job=waiting.shift();
   if(!job.current()){job.resolve(null);continue}
   if(!worker){
    if(job.priority===4){job.resolve(null);continue}
    try{job.resolve(rasterHat(...job.args))}
    catch(error){job.reject(error)}
    continue
   }
   active=job;
   try{worker.postMessage(job.args)}catch{stop()}
   return
  }
 }
 function open(){
  try{
   const source=rasterSource;
   if(!source||typeof Worker==='undefined')return;
   const handler=`
    self.onmessage=({data})=>{
     const pixels=rasterHat(...data);
     const transfer=[pixels.rgba.buffer,pixels.mask.buffer];
     self.postMessage(pixels,transfer)
    };`;
   url=URL.createObjectURL(new Blob([source,handler],{type:'text/javascript'}));
   worker=new Worker(url);
   worker.onerror=e=>{e.preventDefault();stop()};
   worker.onmessageerror=stop;
   worker.onmessage=({data})=>{
    const job=active;active=null;
    job.resolve(data);pump()
   }
  }catch{stop()}
 }
 open();
 return {
  get available(){return !!worker},
  run(job){
   return new Promise((resolve,reject)=>{
    waiting.push(Object.assign(job,{resolve,reject}));pump()
   })
  }
 }
}
const rasterQueue=createRasterQueue();
let spareQueue;
