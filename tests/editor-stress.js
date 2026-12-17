// playwright-cli run-code --filename tests/editor-stress.js
// Isolated contexts, local fixtures and simulated backgrounding. No social account required.
async page=>{
 const local=true,url='https://dazezhang.com/santa/test/';
 const ctx=await page.context().browser().newContext({viewport:{width:1280,height:800},locale:'en-US'});
 const t=await ctx.newPage(),errors=[],results=[];
 t.setDefaultTimeout(12000);
 t.on('pageerror',e=>errors.push(e.message));
 const check=(name,ok,data)=>results.push([name,!!ok,data]);
 const ev=fn=>t.evaluate(fn);
 const photo=async(path='assets/sample.jpg',w=495)=>{
  await t.locator('#upload').setInputFiles(path);
  await t.waitForFunction(w=>custom&&face.naturalWidth===w&&view?.hit&&!arrival.visible()&&!history.length,w)
 };
 const key=async k=>t.keyboard.press(k);
 const down=async()=>{
  const b=await t.locator('#holder').boundingBox();
  const x=b.x+b.width*.51,y=b.y+b.height*.72;
  await t.mouse.move(x,y);await t.mouse.down();
  await t.mouse.move(x+32,y);
  return {x,y}
 };
 try{
  if(local)await t.route(url,r=>r.fulfill({path:'dist/test/index.html',contentType:'text/html'}));
  await t.goto(url);
  await t.locator('#importImage').waitFor();
  await ev(()=>{const dt=new DataTransfer();dt.items.add(new File(['x'],'note.txt',{type:'text/plain'}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt}))});
  const msg=await ev(()=>[$('#arrivalStatus').textContent,tr('invalid')]);
  check('invalid image reported accurately',msg[0]===msg[1],msg[0]);
  await photo();
  const [baseX,baseSize]=await ev(()=>[s.x,s.size]);
  await ev(()=>card.dispatchEvent(new WheelEvent('wheel',{deltaY:-140,cancelable:true})));
  await t.reload();
  await t.waitForFunction(()=>custom&&view?.hit);
  const zoom=await ev(()=>[s.size,history.length,$('#undo').disabled]);
  check('reload within wheel debounce keeps undo',zoom[0]>baseSize&&zoom[1]===1&&!zoom[2],zoom);
  await ev(()=>$('#undo').click());
  await t.locator('#preview').focus();
  await key('Control+=');
  const size=await ev(()=>s.size);
  check('browser zoom does not resize hat',size===baseSize,size);
  await t.locator('#compare').focus();
  await t.keyboard.down('Space');await key('Shift');
  const held=await ev(()=>body.classList.contains('peeking'));
  await t.keyboard.up('Space');
  check('hold compare survives unrelated keyup',held&&!await ev(()=>body.classList.contains('peeking')),held);
  await t.locator('#preview').focus();
  const point=await down();
  await key('Control+z');
  await t.mouse.move(point.x+83,point.y);await t.mouse.up();
  const undo=await ev(()=>[s.x,!!before,pointers.size]);
  check('undo mid drag stays undone',undo[0]===baseX&&!undo[1]&&!undo[2],undo);
  await ev(()=>$('#addHat').click());
  await t.waitForFunction(()=>view.frames.length===2);
  await t.locator('#preview').focus();
  const prev=await ev(()=>stack[0].x);
  const p=await down();await key('PageUp');
  await t.mouse.move(p.x+96,p.y);await t.mouse.up();
  const layerX=await ev(()=>selected===0?s.x:stack[0].x);
  check('switch layer mid drag protects other hat',layerX===prev,[prev,layerX]);
  await down();
  await ev(()=>window.dispatchEvent(new Event('blur')));
  const focus=await ev(()=>[pointers.size,body.classList.contains('dragging'),!!before]);
  await t.mouse.up();
  check('window blur releases all grips',!focus.some(Boolean),focus);
  const end=await down();
  await photo('src/web/preview.png',1024);
  const fresh=await ev(()=>startingFit(face));
  await t.mouse.move(end.x+130,end.y);await t.mouse.up();
  const replaced=await ev(()=>[s.x,s.y,history.length]);
  check('new photo does not inherit active pointer',replaced[0]===fresh.x&&replaced[1]===fresh.y&&replaced[2]===0,replaced);
  await ev(()=>{$('#adjust').click();$('#lightTab').click();$('#adjust').click()});
  await photo();
  await t.locator('#adjust').click();
  const tab=await ev(()=>$('#shapeTab').getAttribute('aria-selected'));
  check('fresh import resets parameter tab',tab==='true',tab);
  await t.locator('#adjust').click();
  const latest=await ev(async()=>{
   const canvas=bitmap(380,380),blob=await new Promise(r=>canvas.toBlob(r));
   const older=useFile(blob);
   await useFile(new File(['x'],'note.txt',{type:'text/plain'}));
   await older;
   return face.naturalWidth
  });
  check('rejected second import cancels pending first',latest===495,latest);
  await photo('src/web/preview.png',1024);
  const late=await ev(async()=>{
   const canvas=bitmap(356,356),blob=await new Promise(r=>canvas.toBlob(r));
   const save=$('#save').onclick({currentTarget:$('#save')});
   await useFile(blob);await save;
   const img=$('#resultImg');
   if($('#result').open)await img.decode();
   return [face.naturalWidth,$('#result').open,img.naturalWidth]
  });
  check('replacement cannot receive previous photo export',late[0]===356&&!late[1],late);
  if(late[1])await t.locator('#closeResult').click();
  const tiny=await ev(async()=>{
   const canvas=bitmap(1,2400),blob=await new Promise(r=>canvas.toBlob(r));
   await useFile(blob);
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   return [face.naturalWidth,holder.clientWidth,holder.clientHeight,view?.w,view?.h]
  });
  check('extreme aspect ratio never leaves empty canvas',tiny[1]>0&&tiny[2]>0&&tiny[3]===tiny[1]&&tiny[4]===tiny[2],tiny);
  await photo();
  const lang=await ev(()=>{
   const select=$('#language');select.value='ja';select.dispatchEvent(new Event('change'));
   return [$('#style').getAttribute('aria-valuetext'),$('#looks button').getAttribute('aria-label'),$('#adjust').title]
  });
  check('language change updates controls',lang[0]===lang[1],lang);
  const bursts=await ev(async()=>{
   const before=JSON.stringify(snapshot());
   for(let i=0;i<60;i++){
    $('#random').click();$('#addHat').click();$('#removeHat').click();
    $('#undo').click();$('#undo').click();$('#undo').click();
    if(i%10===0)await new Promise(r=>requestAnimationFrame(r));
   }
   return [before===JSON.stringify(snapshot()),stack.length,history.length]
  });
  check('360 shuffle/layer/undo actions',bursts[0]&&bursts[1]===1,bursts);
  check('uncaught browser errors',errors.length===0,errors);
  if(results.some(r=>!r[1]))throw Error(JSON.stringify(results));
  return results
 }finally{await ctx.close()}
}
