const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const glyphs={
 linkIcon:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20',
 add:'M3 14Q5 5 11 4l3 2M3 14h12q2 0 2 2v2q0 2-2 2H4q-2 0-2-2v-2q0-2 1-2M19 3v8m-4-4h8',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M12 8v8m-4-4h8',
 share:'M12 15V2m-5 5 5-5 5 5M4 12v9h16v-9',
 crop:'M6 2v16h16M2 6h16v16',
 band:'M2 9q10-4 20 0v8q-10-4-20 0z',
 pom:'M13 6l3-4M20 14a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
 fur:'M2 18l4-12 2 12 5-12 1 12 5-12 2 12',
 grain:'M4 4h6v6H4zM14 14h6v6h-6zM4 16h4v4H4zM16 4h3v3h-3z',
 auto:'M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z',
 warning:'M12 3L2 21h20zM12 10v4m0 3v.2',
 grips:'M4 4h4v4H4zM16 4h4v4h-4zM4 16h4v4H4zM16 16h4v4h-4zM8 6h8M6 8v8M18 8v8M8 18h8',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 tilt:'M20 9V3m0 6h-6m6 0A9 9 0 1 0 20 16',
 scale:'M15 4h5v5m0-5L4 20m0-5v5h5M3 10a9 9 0 0 1 7-7m4 18a9 9 0 0 0 7-7',
 orbit:'M21 14c-1 2-5 3-9 3s-10-1.8-10-5 4-5 10-5 9 2 10 4m-4-2 4 2 .2-4M13 22c-3 0-6-4-6-10s2-10 5-10 5 4 5 10-2 10-5 10',

 dice:'M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4ZM8 7.5v1m8-1v1m-4 3v1m-4 3v1m8-1v1',
 image:'M20 12v6q0 3-3 3H6q-3 0-3-3V6q0-3 3-3h7M3.5 17l4-4q1-1 2 0l2 2 2-2q1-1 2 0l4 4M10 8a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 1 1 10 8M19 2v7m-3.5-3.5h7',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v3q0 3 3 3h12q3 0 3-3v-3',
 box:'M12 2 3 7v10l9 5 9-5V7L12 2M3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 face:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 14q4 6 8 0M9 9v1m6-1v1',
 undo:'M4 10h10a6 6 0 010 12h-3M4 10L9 5M4 10l5 5',
 redo:'M20 10H10a6 6 0 000 12h3M20 10l-5-5m5 5-5 5',
 compare:'M12 2v20M9 5H5a2 2 0 00-2 2v10a2 2 0 002 2h4m6-14h4a2 2 0 012 2v10a2 2 0 01-2 2h-4M6 16h3M6 13h3M6 10h3M6 7h3',
 move:'M2 12h20M12 2v20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3',
 rotate:'M10 6l3-3 3 3M13 3v13M8 10Q2 11 2 14q0 5 11 5 M18 10q4 1 4 4 0 5-9 5m-3-3 3 3-3 3',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
 sliders:'M2 7h4m4 0h12M2 17h12m4 0h4M10 7a2.3 2.3 0 11-4.6 0 2.3 2.3 0 114.6 0ZM18.6 17a2.3 2.3 0 11-4.6 0 2.3 2.3 0 114.6 0Z',
 lock:'M5 11q0-2 2-2h10q2 0 2 2v8q0 2-2 2H7q-2 0-2-2ZM8 9V7a4 4 0 0 1 8 0v2m-4 5v2',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',check:'M5 12l5 5L20 6',
 hat:'M3 14Q5 5 12 4q6 0 8 7M14 9l2 5M5 14h10q2 0 2 2v2q0 2-2 2H4q-2 0-2-2v-2q0-2 3-2ZM22 13.5a2.4 2.4 0 11-4.8 0 2.4 2.4 0 114.8 0Z'
};
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[id]+'"/></svg>'}
$$('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const body=document.body,card=$('#card'),holder=$('#holder'),preview=$('#preview');
let face=$('#face');
const sample=face.src;
let s,avatar=true,custom=false,matched={level:null,ink:1},panel='library',busy=false;
let history=[],future=[],before=null,notice=0,raf=0,settle=0,revision=0,view=null,thumbId=0,thumbnailTimer;
function toast(message){
 const status=$('#toast'),ok=/^已/.test(message);
 const key=ok?'success':/分辨率/.test(message)?'small':/图片无法|请选择/.test(message)?'invalid':'error';
 status.innerHTML=icon(ok?'check':'warning');status.title=language==='zh'?message:tr(key);
 status.setAttribute('aria-label',status.title);clearTimeout(notice);status.hidden=false;
 notice=setTimeout(()=>$('#toast').hidden=true,2100)
}
original.circumference=100;
Object.assign(original,{headMode:'auto',headWidth:100,headHeight:100,headX:0,headY:0}); // @beta
function initial(){
 return {...original,auto:false,manual:0,body:null,furSeed:0,
  lightAngle:-33,lightPower:100,foldDepth:100,foldWidth:100,cut:drawPattern(0,()=>.5)}
}
s={...initial(),...randomHat({})};
// Only the selected slot is mutable. Other slots retain their stacking order.
let stack=[null],selected=0;
function snapshot(){return {stack,selected,state:{...s}}}
function selectHat(index){
 if(index===selected)return;
 endGesture();
 stack=stack.slice();stack[selected]={...s};s={...stack[index]};selected=index;stack[index]=null;
 grips.setAttribute('aria-pressed','true');draft.save();update()
}
function effective(item=s){
 let ink=avatar?matched.ink:1;
 // strokeScale measures the photo, while rasterHat uses the hat's scale.
 if(avatar&&ink>1)ink=max(1,ink*min(1,42/item.size));
 return {...item,ink,patina:avatar&&item.auto&&matched.level!=null?matched.level:item.manual}
}
function track(){
 $('#undo').disabled=!history.length;$('#redo').disabled=!future.length
}
function start(){if(!before)before=snapshot()}
function finish(){
 if(before&&(stack!==before.stack||Object.keys(s).length!==Object.keys(before.state).length||Object.keys(before.state).some(k=>before.state[k]!==s[k]))){
  history.push(before);if(history.length>55)history.shift();future=[];draft.save()
 }
 before=null;track()
}
function change(fn,prompt=false){endGesture();start();fn();finish();update(false,prompt)}
function travel(redo){
 endGesture();const src=redo?future:history;
 if(!src.length)return;
 (redo?history:future).push(snapshot());({state:s,selected,stack}=src.pop());track();update();draft.save()
}
$('#undo').onclick=()=>travel(false);$('#redo').onclick=()=>travel(true);
$('#addHat').onclick=()=>change(()=>{
 const prev={...s};
 stack=stack.slice();stack[selected]=prev;selected=stack.push(null)-1;
 s={...prev,...randomHat(prev),x:clamp(prev.x+(prev.x>.55?-.25:.25),.08,.92),y:clamp(prev.y+(prev.y>.6?-.18:.18),.1,.9)};
 grips.setAttribute('aria-pressed','true')
});
$('#removeHat').onclick=()=>{if(stack.length>1)change(()=>{
 stack=stack.slice();stack.splice(selected,1);selected=min(selected,stack.length-1);
 s={...stack[selected]};stack[selected]=null
})};
function nextLayer(indices){
 const current=indices.indexOf(selected);
 return indices[current<0?indices.length-1:(current+indices.length-1)%indices.length]
}
$('#random').onclick=()=>change(()=>Object.assign(s,rollHat(s)),true);
$('#reset').onclick=()=>{
 const group=$('#parameterTabs [aria-selected=true]').getAttribute('aria-controls');
 const keys={
  details:['len','circumference','band','pom','fur','body','furSeed','auto','manual'],
  lighting:['lightAngle','lightPower','foldDepth','foldWidth','cut'],
  headSettings:['headMode','headWidth','headHeight','headX','headY'] // @beta
 }[group];
 const defaults=initial();
 // A fresh but identical fold pattern must not clear the redo branch.
 if(keys.some(k=>JSON.stringify(s[k])!==JSON.stringify(defaults[k]))){
  change(()=>{for(const k of keys)s[k]=defaults[k]})
 }
 toast('已重置')
};
$('#virtualHead').onclick=()=>change(()=>s.virtualHead=!s.virtualHead);
$('#rerollLight').onclick=()=>change(()=>Object.assign(s,randomLight(s)));
$('#rerollFolds').onclick=()=>change(()=>s.cut=randomFolds(s.cut));
installHeadPanel(); // @beta
const parameterTabs=$$('#parameterTabs button');
for(const tab of parameterTabs){
 tab.onclick=()=>{
  releaseSlider();
  for(const item of parameterTabs){
   const active=item===tab;
   item.setAttribute('aria-selected',active);
   item.tabIndex=active?0:-1;
   $('#'+item.getAttribute('aria-controls')).hidden=!active
  }
  syncHeadPanel(view); // @beta
  describeParameter({target:tab});draft.save()
 };
 tab.onkeydown=e=>{
  const last=parameterTabs.length-1;
  const i=parameterTabs.indexOf(tab);
  const index={ArrowLeft:(i+last)%(last+1),ArrowRight:(i+1)%(last+1),Home:0,End:last}[e.key];
  if(index==null)return;
  e.preventDefault();parameterTabs[index].focus();parameterTabs[index].click()
 }
}
const rangeDefs=[
 ['headWidth',55,155,'headSettings'],['headHeight',55,175,'headSettings'], // @beta
 ['headX',-100,100,'headSettings'],['headY',-100,150,'headSettings'], // @beta
 ['len',POINT_LENGTH,300],['circumference',70,130],
 ['band',5,100],['pom',45,170],
 ['fur',0,100],['patina',0,100],
 ['lightAngle',-180,180,'lighting'],['lightPower',35,125,'lighting'],
 ['foldDepth',0,135,'lighting'],['foldWidth',60,150,'lighting']
];
const ranges=[];
for(const [key,lo,hi,group='details'] of rangeDefs){
 const line=document.createElement('div');line.className='line';
 line.innerHTML='<label for="'+key+'" data-text="'+key+'"></label><input id="'+key+'" type="range" min="'+lo+'" max="'+hi+'"><output for="'+key+'"></output>';
 const el=line.querySelector('input'),out=line.querySelector('output');
 const grid=$('#'+group);
 grid.insertBefore(line,grid.querySelector(':scope > button'));
 ranges.push({el,out,key});
 el.addEventListener('input',()=>{
  start();
  if(key==='patina'){s.auto=false;s.manual=+el.value}else{s[key]=+el.value}
  update(true)
 });
 el.onchange=el.onblur=()=>{finish();update()};
 if(key==='fur'){
  const dice=document.createElement('button');
  dice.id='rerollFur';dice.innerHTML=icon('dice');
  dice.onclick=()=>change(()=>s.furSeed=randomFur(s.furSeed),true);
  line.insertBefore(dice,out)
 }
 if(key==='patina'){
  const match=document.createElement('button');match.id='match';match.dataset.text='autoLabel';match.className='switch';match.setAttribute('role','switch');match.setAttribute('aria-label','自动匹配包浆');match.title='自动匹配包浆';
  match.onclick=()=>{if(matched.level==null){toast('无法估算压缩程度，请手动调整');return}change(()=>s.auto=!s.auto)};
  line.insertBefore(match,out)
 }
}
function choice(parent,label,fn){
 const btn=document.createElement('button');
 btn.className='choice';btn.innerHTML='<canvas aria-hidden="true" width="232" height="162"></canvas>';btn.setAttribute('aria-label',label);
 btn.onclick=fn;$(parent).append(btn);return btn
}
async function thumbnail(canvas,state,current=always){
 const key=JSON.stringify([appearance(state),state.mirror,state.style>1/3?state.ink:0]);
 if(canvas.drawnKey===key)return;
 const {width:w,height:h}=canvas,buffer=bitmap(w,h);
 await layer(buffer.getContext('2d'),state,framing(state,w,h,false,true),false,1.25,false,2,current);
 if(!current())return;
 const g=canvas.getContext('2d');
 g.clearRect(0,0,w,h);g.drawImage(buffer,0,0);canvas.drawnKey=key
}
fits[0][1].len=LOW_FOLD;
Object.assign(fits[4][1],{len:300,band:48,fur:100,pom:100});
fits.push(['尖短',{len:POINT_LENGTH,band:34,fur:48,pom:89}]);
function matchesShape(values){return !s.body&&Object.keys(values).every(k=>values[k]===s[k])}
const hats=[1,5,0,2,3,4].map(n=>{
 const [name,shapeValues]=fits[n];
 const btn=choice('#presets',name,()=>{
  if(!matchesShape(shapeValues))change(()=>Object.assign(s,shapeValues,randomHat(s),{body:null}),true)
 });
 const warm=()=>prepareNext(revision,shapeValues);
 btn.addEventListener('pointerenter',warm);
 btn.addEventListener('focus',warm);
 return {btn,shapeValues}
});
// Keep stored finishes 0..4 compatible. Fine pixels live halfway through
// the last interval, without adding a fifth preset.
const finishAt=value=>value<=2?value:2+(value-2)*2;
const looks=['毛绒','卡通','平面','像素风'].map((name,i)=>choice('#looks',name,()=>change(()=>s.style=finishAt(i))));
const styleRange=$('#style');
styleRange.oninput=()=>{start();s.style=finishAt(styleRange.valueAsNumber);update(true)};
styleRange.onchange=styleRange.onblur=()=>{finish();update()};
// Touch the rail to seek, or drag the caption for fine control. Keep native
// keyboard, mouse and assistive input on the same range and undo path.
let sliding=null;
function releaseSlider(){
 if(!sliding)return;
 const {el,moved}=sliding;
 sliding=null;
 el.parentElement.classList.remove('sliding');
 parameterHelp.removeAttribute('data-reading');
 if(moved)el.dispatchEvent(new Event('change',{bubbles:true}))
}
function touchRange(el){
 const row=el.parentElement,style=el===styleRange;
 function move(touch){
  const g=sliding,x=touch.clientX,dx=x-g.x;
  if(!g.moved&&Math.abs(dx)<3)return;
  g.moved=true;
  const value=g.value+dx*g.scale;
  const old=el.value;
  el.value=clamp(value,+el.min,+el.max);
  if(el.value!==old)el.dispatchEvent(new Event('input',{bubbles:true}));
  if(!style)parameterHelp.dataset.reading=row.querySelector('label').textContent+'  '+row.querySelector('output').value
 }
 row.addEventListener('touchstart',e=>{
  if(e.target.closest('button')||style&&e.target!==el||el.disabled)return;
  if(!e.cancelable)return;
  e.preventDefault();
  if(sliding||e.touches.length!==1||pointers.size)return;
  endGesture();
  const t=e.changedTouches[0],r=el.getBoundingClientRect(),fine=e.target!==el;
  const radius=style?looks[0].getBoundingClientRect().width/2:11,scale=(el.max-el.min)/max(1,r.width-2*radius);
  const value=el.valueAsNumber,seek=+el.min+(t.clientX-r.left-radius)*scale;
  const jump=!fine&&Math.abs(seek-value)>scale*(radius+4);
  sliding={el,id:t.identifier,x:t.clientX,value:jump?seek:value,scale:fine?min(1/3,scale/2):scale,moved:jump};
  row.classList.add('sliding');
  move(t)
 },{passive:false});
 function track(e){
  if(sliding?.el!==el)return;
  const t=Array.from(e.changedTouches).find(t=>t.identifier===sliding.id);
  if(!t)return;
  if(e.type==='touchmove')move(t);
  else releaseSlider()
 }
 for(const type of ['touchmove','touchend','touchcancel'])row.addEventListener(type,track,{passive:true})
}
touchRange(styleRange);
for(const {el} of ranges)touchRange(el);
let lastThumbKey='';
function renderThumbs(){
 if(panel!=='library')return;
 const finishParams={body:s.body,furSeed:s.furSeed,lightAngle:s.lightAngle,lightPower:s.lightPower,foldDepth:s.foldDepth,foldWidth:s.foldWidth};
 const key=JSON.stringify([finishParams,s.style,s.len,s.band,s.fur,s.pom,s.mirror,s.cut,s.circumference,matched.ink]);
 if(key===lastThumbKey)return;
 lastThumbKey=key;
 const base={...original,circumference:s.circumference,ink:matched.ink};
 const items=hats.map(({btn,shapeValues})=>({btn,state:{...base,...shapeValues,style:s.style}}));
 looks.forEach((btn,style)=>items.unshift({btn,state:{...base,...finishParams,style:finishAt(style),len:s.len,band:s.band,pom:s.pom,fur:s.fur,mirror:s.mirror,cut:s.cut}}));
 const t=++thumbId;
 const current=()=>t===thumbId&&panel==='library';
 async function draw(){
  if(!current()||!items.length)return;
  if(!drag&&!pinch&&!wheelTimer){
   const {btn,state}=items.shift();
   try{await thumbnail(btn.querySelector('canvas'),state,current)}
   catch{lastThumbKey=''}
  }
  if(current()&&items.length)requestAnimationFrame(draw)
 }
 // Give the active preview the first frame and the first worker slot.
 requestAnimationFrame(()=>requestAnimationFrame(draw))
}
const handle=$('#handle'),turn=$('#turn');
const parameterHelp=$('#parameterHelp');
function describeParameter(event){
 const target=event.target.closest('input,button,label');
 if(!target&&event.type==='pointerover')return;
 const key=target?.htmlFor||target?.id;
 const fallback=key==='lightTab'||(key!=='shapeTab'&&!$('#lighting').hidden)?'lightingHelp':'settingsHelp';
 const text=translations[key+'Help']?key+'Help':fallback;
 parameterHelp.dataset.text=text;
 parameterHelp.textContent=tr(text)
}
for(const type of ['focusin','pointerover','pointerdown','input']){
 $('#parameters').addEventListener(type,describeParameter)
}
function explain(){
 parameterHelp.hidden=panel!=='parameters';
 $('#random').hidden=panel!=='library';
 $('#hatActions').hidden=!avatar||panel!=='library';
 localize();
 turn.hidden=!avatar;
 handle.firstElementChild.innerHTML=icon(avatar?"scale":"tilt");
 $('#adjust').setAttribute('aria-expanded',panel==='parameters');
 positionHandle();
}
function show(next){
 releaseSlider();
 finish();panel=next;
 syncHeadPanel(view); // @beta
 if(panel!=='library'){thumbId++;lastThumbKey=''}
 for(const page of $$('.page'))page.hidden=page.id!==next;
 clearTimeout(notice);$('#toast').hidden=true;
 const node=$('#'+next);
 node.classList.remove('arrive');void node.offsetWidth;node.classList.add('arrive');
 if(next==='parameters')describeParameter({target:$('#parameterTabs [aria-selected=true]')});
 explain();renderThumbs();draft.save()
}
$('#adjust').onclick=()=>show(panel==='parameters'?'library':'parameters');
const grips=$('#grips');
grips.onclick=()=>{
 const visible=grips.getAttribute('aria-pressed')!=='true';
 grips.setAttribute('aria-pressed',visible);
 $('#handles').hidden=!visible;draft.save()
};
function positionHandle(){
 if(!view||(!avatar&&(drag||pinch)))return;
 const {x,y,u}=view,edge=23;
 $('#handles').hidden=grips.getAttribute('aria-pressed')!=='true';
 if(avatar){
  // The virtual head circle stays independent of roll and hanging fabric.
  const radius=.922*shape(s).fit*min(view.w,view.h)*s.size/222;
  // A 56px chord centered at 7:30 keeps both grips on the same circle.
  const halfChord=28,reach=max(42,radius+17+19);
  const offset=Math.sqrt(reach*reach-halfChord*halfChord)*Math.SQRT1_2;
  const step=halfChord*Math.SQRT1_2;
  const cx=clamp(holder.offsetLeft+s.x*view.w-offset,edge+step,card.clientWidth-edge-step);
  const cy=clamp(holder.offsetTop+s.y*view.h+offset,edge+step,card.clientHeight-edge-step);
  handle.style.left=cx-step+'px';handle.style.top=cy-step+'px';
  turn.style.left=cx+step+'px';turn.style.top=cy+step+'px';
  return
 }
 const X=x+holder.offsetLeft,Y=y+holder.offsetTop;
 const radius=.922*shape(s).fit*u;
 const a=s.roll*rad,c=cos(a),sn=sin(a);
 const dx=46*cos(a+.83)*s.mirror,dy=46*sin(a+.83);
 const left=max(44,radius+21),down=radius*(.16+.12*abs(sin(s.pitch*rad)));
 const ox=X-(left*c+down*sn)*s.mirror,oy=Y-left*sn+down*c;
 const anchor=(pos,delta,limit)=>clamp(pos,edge-min(0,delta),limit-edge-max(0,delta));
 const width=card.clientWidth,height=card.clientHeight;
 let tx=anchor(ox,dx,width),ty=anchor(oy,dy,height);
 // Test both button discs against the rendered hat, including the hanging tip.
 const offsetX=holder.offsetLeft,offsetY=holder.offsetTop;
 function overlaps(px,py){
  for(let i=-24;i<=24;i+=4)for(let j=-24;j<=24;j+=4){
   if(i*i+j*j<=24*24&&view.hit(px-offsetX+i,py-offsetY+j))return true
  }
  return false
 }
 const blocked=(px,py)=>overlaps(px,py)||overlaps(px+dx,py+dy);
 if(view.hit&&blocked(tx,ty)){
  const startX=tx,startY=ty;
  // Search outward from the brim, keeping the pair together at canvas edges.
  search:for(let r=5;r<hypot(width,height);r+=5){
   for(let i=0;i<24;i++){
    const t=a+Math.PI*2*i/24;
    const px=anchor(startX-r*cos(t)*s.mirror,dx,width);
    const py=anchor(startY-r*sin(t),dy,height);
    if(!blocked(px,py)){tx=px;ty=py;break search}
   }
  }
 }
 const hx=tx+dx,hy=ty+dy;
 handle.style.left=hx+'px';handle.style.top=hy+'px';
 turn.style.left=tx+'px';turn.style.top=ty+'px';
}

function controls(){
 $('#removeHat').hidden=stack.length<2;
 $('#exportOptions').hidden=!avatar;
 const st=effective();
 hats.forEach(({btn,shapeValues})=>btn.setAttribute('aria-pressed',matchesShape(shapeValues)));
 const position=s.style<=2?s.style:2+(s.style-2)/2;
 styleRange.value=position;
 const lo=floor(position),label=i=>looks[i].getAttribute('aria-label');
 styleRange.setAttribute('aria-valuetext',position===lo?label(lo):label(lo)+' → '+label(lo+1)+' '+Math.round((position-lo)*100)+'%');
 looks.forEach((button,i)=>button.setAttribute('aria-pressed',i===position));
 $('#virtualHead').setAttribute('aria-checked',s.virtualHead);
 $('#rerollFur').disabled=s.fur===0;
 syncHeadPanel(view); // @beta
 $('#match').hidden=!avatar;
 $('#match').disabled=matched.level==null;
 $('#match').setAttribute('aria-checked',avatar&&s.auto&&matched.level!==null);
 for(let {el,out,key} of ranges){
  const v=Math.round(st[key]??original[key]),unit=key==='lightAngle'?'°':'%';
  el.value=v;out.value=v+unit;el.setAttribute('aria-valuetext',v+unit);
  el.style.setProperty('--v',100*(v-el.min)/(el.max-el.min)+'%');
 }
}
function mode(on){
 endGesture();avatar=on;body.classList.toggle('model',!avatar);body.classList.toggle('custom',custom);
 clearTimeout(notice);$('#toast').hidden=true;$('#compare').disabled=!avatar;
 $('#model').setAttribute('aria-pressed',!avatar);
 $('#model i').innerHTML=icon(avatar?'box':'face');
 localize();
 // Web avatar metadata
 explain();layout();draft.save()
}
$('#model').onclick=()=>mode(!avatar);
let layoutWidth;
function layout(){
 const box=card.clientWidth;
 if(box<=0)return;
 layoutWidth=box;
 const ratio=avatar?face.naturalWidth/face.naturalHeight||1:1;
 // clientWidth and clientHeight round to integers, including for thin panoramas.
 holder.style.width=max(1,min(box,box*ratio))+'px';
 holder.style.height=max(1,min(box,box/ratio))+'px';update()
}
// Keep all editing coordinates relative to the original photo.
function margins({w,h,x,y,b,u},mirror){
 const cx=x+b.x*u*mirror,cy=y-b.y*u;
 const extra=n=>max(0,Math.ceil(n));
 return {l:extra(b.w*u/2-cx),r:extra(cx+b.w*u/2-w),t:extra(b.h*u/2-cy),d:extra(cy+b.h*u/2-h)}
}
function composition(state,photo){
 return photo?stack.map(item=>item?effective(item):state):[state]
}
function frameScene(items,w,h,photo,output=false,source=face){
 const frames=items.map(item=>framing(item,w,h,photo,output));
 const pad={l:0,r:0,t:0,d:0};
 if(photo)frames.forEach((frame,i)=>{
  frame.foreground=rearForeground(items[i],source); // @beta
  const sides=margins(frame,items[i].mirror);
  for(const key in pad)pad[key]=max(pad[key],sides[key])
 });
 return {frames,pad}
}
// Keep a separate render cache per layer, outside undo snapshots.
const layerCaches=[];
const highlight=$('#highlight'),feedback=$('#feedback');
let shownHat=-1,shownCount=0,feedbackTimer,highlightSource;
function showFeedback(frame,rotating=false){
 const changed=shownHat!==selected||shownCount!==stack.length;
 const active=pinch||drag?.moved;
 const gesture=pinch?'transform':drag?.moved?drag.action:wheelTimer?'zoom':'';
 const multi=avatar&&stack.length>1;
 const flash=changed&&avatar&&(multi||shownCount>1);
 shownHat=selected;shownCount=stack.length;
 if(!active&&!flash&&!gesture&&!card.classList.contains('responding'))return;
 if(!avatar&&!active){card.classList.remove('responding');return}
 if(multi&&!rotating){
  const {image,left,top,width,height,mirror}=frame.sprite;
  if(highlightSource!==image){
   highlight.width=min(image.width,Math.ceil(width*1.5));
   highlight.height=min(image.height,Math.ceil(height*1.5));
   highlight.getContext('2d').drawImage(image,0,0,highlight.width,highlight.height);
   highlightSource=image
  }
  Object.assign(highlight.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',transform:'scaleX('+mirror+')'})
 }
 card.classList.toggle('multiple',multi);
 if(!flash&&!active&&!gesture)return;
 const deg=n=>Math.round(n)+'°',size=Math.round(s.size)+'%';
 const value=gesture==='turn'?'↔ '+deg(s.yaw)+'   ↕ '+deg(s.pitch):
  gesture==='transform'?(avatar?size+'   ':'')+'↻ '+deg(s.roll):
  gesture==='zoom'?size:multi?(selected+1)+' / '+stack.length:'';
 if(feedback.textContent!==value)feedback.textContent=value;
 card.classList.add('responding');
 clearTimeout(feedbackTimer);
 feedbackTimer=setTimeout(()=>card.classList.remove('responding'),flash?850:420)
}
function previewScale(w,h){return min(max(2,devicePixelRatio),1540/max(w,h))}
async function paint(fast,id,state=effective(),interactive=fast){
 const w=holder.clientWidth,h=holder.clientHeight;if(w<1||h<1)return;
 if(interactive&&orbit?.draw(state,w,h))return;
 if(fast)orbit?.end();
 const mult=fast?min(styleRange.matches(":active")?2:1,740/max(w,h)):previewScale(w,h);
 const items=composition(state,avatar),index=avatar?selected:0;
 const {frames,pad:{l,r,t,d}}=frameScene(items,w,h,avatar);
 const v=frames[index];v.frames=frames;
 syncHeadPanel(v); // @beta
 layerCaches.length=items.length;
 if(avatar)frames.forEach((frame,i)=>frame.unit=min(face.naturalWidth,face.naturalHeight)*items[i].size/222);
 // A single finished layer can follow the pointer on the compositor.
 // Always offset from the original frame, including the hit mask, to avoid drift.
 const panKey=avatar&&items.length===1?planTexture(state,v,true,1).key:null;
 const origin=view?.origin;
 if(fast&&panKey&&origin?.key===panKey&&origin.mirror===state.mirror&&
    origin.w===w&&origin.h===h&&origin.u===v.u){
  const dx=v.x-origin.x,dy=v.y-origin.y;
  preview.style.transform='translate('+dx+'px,'+dy+'px)';
  v.origin=origin;v.hit=(x,y)=>origin.hit(x-dx,y-dy);
  v.sprite={...origin.sprite,left:origin.sprite.left+dx,top:origin.sprite.top+dy};
  view=v;positionHandle();showFeedback(v);return
 }
 const fw=w+l+r,fh=h+t+d,scale=min(mult,2048/max(fw,fh));
 const W=Math.round(fw*scale),H=Math.round(fh*scale);
 // Fast layers run synchronously (including the downsampled patina pass).
 // Only the asynchronous high quality path needs a separate staging canvas.
 const frame=fast?preview:bitmap(W,H);
 if(frame.width!==W)frame.width=W;
 if(frame.height!==H)frame.height=H;
 const g=frame.getContext("2d");
 if(fast){g.resetTransform();g.clearRect(0,0,W,H)}
 g.scale(W/fw,H/fh);g.translate(l,t);
 try{
  for(let i=0;i<items.length;i++){
   await layer(g,items[i],frames[i],fast,fast?mult:mult*1.25,layerCaches[i]??={},0,()=>id===revision);
   if(id!==revision)return
  }
 }
 catch{if(id===revision)toast('预览失败，请重试');return}
 if(id!==revision)return;
 Object.assign(preview.style,{transform:'',left:-l+"px",top:-t+"px",width:fw+"px",height:fh+"px"});
 if(panKey&&!v.occluded)v.origin={key:panKey,mirror:state.mirror,w,h,u:v.u,x:v.x,y:v.y,hit:v.hit,sprite:v.sprite};

 if(!fast){
  orbit?.end();
  if(preview.width!==W)preview.width=W;
  if(preview.height!==H)preview.height=H;
  const ctx=preview.getContext('2d');
  ctx.resetTransform();ctx.clearRect(0,0,W,H);ctx.drawImage(frame,0,0)
 }
 view=v;
 if(!fast)stageOrbit(state,v,id);
 positionHandle();showFeedback(v)
}
// A cheap interactive pass gives immediate feedback while the full mesh
// finishes. For a translation or a cache hit there is no need for two passes.
let prepareTimer,nextTimer,saving;
async function refresh(fast,id){
 if(!fast&&rasterQueue?.available){
  const state=effective(),w=holder.clientWidth,h=holder.clientHeight;
  const v=framing(state,w,h,avatar);
  if(avatar)v.foreground=rearForeground(state,face); // @beta
  if(avatar)v.unit=min(face.naturalWidth,face.naturalHeight)*state.size/222;
  const plan=planTexture(state,v,false,previewScale(w,h)*1.25);
  const last=layerCaches[avatar?selected:0]?.lastHat;
  if(!(last?.key===plan.key&&last.U===plan.U)&&!textures.has(plan.id)){
   // Start the final pose on the spare worker at release. A save while
   // it runs joins that exact texture instead of waiting behind the view.
   if(avatar&&custom&&holder.classList.contains('orbiting')&&!navigator.connection?.saveData&&navigator.hardwareConcurrency>=4)prepareSave(id,4);
   // Keep the moving fibres visible until the finished canvas is ready.
   if(!holder.classList.contains('orbiting')||!orbit?.draw(state,w,h,true))await paint(true,id,state,false);
   // An immediate export gets the worker before the second editor pass.
   if(saving)await saving;
   if(id!==revision)return
  }
 }
 const turning=holder.classList.contains('orbiting');
 if(!fast&&id===revision&&!turning)nextTimer=setTimeout(()=>prepareNext(id),custom?(effective().patina||s.len>158?160:320):850);
 await paint(fast,id);
 if(!fast&&id===revision&&turning)nextTimer=setTimeout(()=>prepareNext(id),320);
 if(!fast&&id===revision&&custom&&avatar&&rasterQueue?.available&&!navigator.connection?.saveData){
  prepareTimer=setTimeout(()=>prepareSave(id),350);
 }
}
async function prepareSave(id,priority=3){
 // Only preheat small exports during a pause. No photo leaves the main thread.
 const current=()=>id===revision&&!busy&&!document.hidden;
 if(!current())return;
 const items=composition(effective(),true),w=face.naturalWidth,h=face.naturalHeight;
 let budget=1000000;
 for(const item of items){
  if(!current())return;
  const v=framing(item,w,h,true,true);
  v.foreground=rearForeground(item,face); // @beta
  const plan=planTexture(item,v,false,2.5);
  if(textures.has(plan.id))continue;
  budget-=(v.b.w+.13)*(v.b.h+.13)*plan.U**2;
  if(budget<0)return;
  try{await textureFor(item,v,false,plan,priority,current)}catch{return}
 }
}
function update(fast=false,prompt=false){
 if(!fast||!drag&&!pinch&&!wheelTimer)controls();
 clearTimeout(settle);cancelAnimationFrame(raf);clearTimeout(thumbnailTimer);clearTimeout(prepareTimer);clearTimeout(nextTimer);
 const id=++revision;
 // Discrete choices can start immediately. Coalesce input bursts and
 // keep pointer events limited to one render per animation frame.
 if(prompt)queueMicrotask(()=>{if(id===revision)refresh(false,id)});
 else if(motion.time)animatePreview(fast,id); // @beta
 else raf=requestAnimationFrame(()=>refresh(fast,id));
 if(fast)settle=setTimeout(()=>update(),135);
 else thumbnailTimer=setTimeout(renderThumbs,80)
}
function resize(v){s.size=clamp(v,5,175)}
const pointers=new Map();
let drag=null,pinch=null,wheelTimer;
// A gesture belongs to one photo, layer and undo transaction. Detach its
// pointers before a keyboard command, lost focus or new photo changes state.
function endGesture(){
 releaseSlider();
 const active=pointers.size||wheelTimer;
 clearTimeout(wheelTimer);wheelTimer=0;
 if(pointers.size){
  const ids=[...pointers.keys()];
  drag?.grip?.classList.remove('tracking');
  pointers.clear();drag=pinch=null;
  body.classList.remove('dragging');card.classList.remove('responding');
  for(const id of ids)if(card.hasPointerCapture(id))card.releasePointerCapture(id)
 }
 finish();
 if(active)update()
}
window.addEventListener('blur',endGesture);
function xy(e){
 const r=holder.getBoundingClientRect();return [(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height]
}
function spread(){
 const [a,b]=Array.from(pointers.values());
 const dx=(b[0]-a[0])*view.w,dy=(b[1]-a[1])*view.h;
 return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,dist:max(1,hypot(dx,dy)),angle:Math.atan2(dy,dx)/rad}
}
function wrap(v){return ((v+180)%360+360)%360-180}
function relative(x,y){return [x*view.w-view.x,y*view.h-view.y]}
function begin(e){
 if(sliding||!view||e.button!==0||pointers.size>1||pointers.has(e.pointerId))return;
 const [x,y]=xy(e);e.currentTarget.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[x,y]);
 if(pointers.size===2){
  drag?.grip?.classList.remove('tracking');
  pinch={...spread(),left:s.x,top:s.y,size:s.size,roll:s.roll};
  body.classList.add('dragging');drag=null;return
 }
 clearTimeout(wheelTimer);wheelTimer=0;finish();
 // Keep the selected layer locked until the gesture resolves as a tap.
 start();
 const [dx,dy]=relative(x,y);
 // Keep the grip stable even when the photo edge puts it near the pivot.
 const angle=Math.atan2(dy,dx),radius=max(48,hypot(dx,dy));
 drag={x,y,st:{...s},moved:false,angle:angle/rad,radius,
  grip:avatar?e.target.closest('#handles button'):null,
  vx:radius*Math.cos(angle),vy:radius*Math.sin(angle),
  action:e.target.closest('[data-action]')?.dataset.action||(avatar?'move':'turn')};
}
function move(e){
 if(!view||!pointers.has(e.pointerId))return;
 const [x,y]=xy(e);
 const old=pointers.get(e.pointerId); // @beta
 pointers.set(e.pointerId,[x,y]);
 if(pinch&&pointers.size===2){
  const p=spread();
  s.roll=wrap(pinch.roll+s.mirror*wrap(p.angle-pinch.angle));
  if(avatar){
   resize(pinch.size*p.dist/pinch.dist);
   const a=(p.angle-pinch.angle)*rad,k=s.size/pinch.size;
   const dx=(pinch.left-pinch.x)*view.w,dy=(pinch.top-pinch.y)*view.h;
   s.x=clamp(p.x+k*(dx*Math.cos(a)-dy*Math.sin(a))/view.w);
   s.y=clamp(p.y+k*(dx*Math.sin(a)+dy*Math.cos(a))/view.h)
  }
  if(avatar)positionHandle();
  update(true);return
 }
 if(!drag)return;
 const dx=x-drag.x,dy=y-drag.y,o=drag.st;
 if(!drag.moved&&hypot(dx*view.w,dy*view.h)<3)return;
 drag.moved=true;body.classList.add('dragging');

 if(drag.action==='transform'){
  const X=drag.vx+dx*view.w,Y=drag.vy+dy*view.h;
  const roll=s.roll; // @beta
  s.roll=wrap(o.roll+o.mirror*wrap(Math.atan2(Y,X)/rad-drag.angle));
  tug(wrap(s.roll-roll)*.004,0) // @beta
  if(avatar)resize(o.size*hypot(X,Y)/drag.radius)
 }else if(drag.action==='turn'){
  s.yaw=wrap(o.yaw+dx*o.mirror*290);
  s.pitch=clamp(o.pitch+dy*164,-65,65);
  tug(.7*(x-old[0])*s.mirror,(y-old[1])*1.7); // @beta
 }else{
  s.x=clamp(o.x+dx);s.y=clamp(o.y+dy);
  tug((x-old[0])*view.w*s.mirror/max(25,view.u),0) // @beta
 }
 if(drag.grip)drag.grip.classList.add('tracking');
 if(avatar)positionHandle();
 update(true)
}
function release(e){
 if(!pointers.delete(e.pointerId))return;
 if(pointers.size){
  const [x,y]=pointers.values().next().value;
  pinch=null;drag={x,y,st:{...s},moved:true,action:avatar?"move":"turn"};return
 }
 const tap=drag&&!drag.moved&&drag.action==='move'&&e.type==='pointerup';
 const origin=drag;
 origin?.grip?.classList.remove('tracking');
 drag=pinch=null;body.classList.remove('dragging');finish();
 if(origin?.grip)positionHandle();
 if(!tap)card.classList.remove('responding');
 if(tap){
  if(view.frames.length!==stack.length)return;
  const hits=[];
  view.frames.forEach((frame,i)=>{
   if(frame.hit?.(origin.x*view.w,origin.y*view.h))hits.push(i)
  });
  if(!hits.length)return;
  const index=nextLayer(hits);
  if(index===selected)grips.click();
  else selectHat(index);
  return
 }
 update()
}
card.onpointerdown=begin;card.onpointermove=move;
card.onpointerup=card.onpointercancel=card.onlostpointercapture=release;
card.oncontextmenu=e=>e.preventDefault();
card.onwheel=e=>{
 if(!avatar||pointers.size||e.ctrlKey)return;
 const unit=e.deltaMode===1?16:e.deltaMode===2?card.clientHeight:1;
 e.preventDefault();clearTimeout(wheelTimer);start();resize(s.size*Math.exp(-e.deltaY*unit*.0015));
 update(true);wheelTimer=setTimeout(()=>{wheelTimer=0;finish()},255)
};
turn.onkeydown=handle.onkeydown=preview.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(avatar&&stack.length>1&&['PageUp','PageDown'].includes(e.key)){
  e.preventDefault();selectHat((selected+(e.key==='PageUp'?1:-1)+stack.length)%stack.length);return
 }
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 const factor={'+':1.05,'=':1.05,'-':1/1.05}[e.key];
 if(!d&&!factor)return;
 e.preventDefault();
 change(()=>{
  if(factor){if(avatar)resize(s.size*factor)}
  else if(e.shiftKey||(e.currentTarget===handle&&(!avatar||d[0])))s.roll=wrap(s.roll+(d[0]-d[1])*s.mirror);
  else if(e.currentTarget===turn||!avatar){s.yaw=wrap(s.yaw+d[0]*s.mirror);s.pitch=clamp(s.pitch+d[1],-65,65)}
  else if(e.currentTarget===handle)resize(s.size*1.04**(d[0]-d[1]));
  else{s.x=clamp(s.x+d[0]/face.naturalWidth);s.y=clamp(s.y+d[1]/face.naturalHeight)}
 })
};

const compare=$('#compare');
function peek(v){
 if(v)card.classList.remove('responding');
 body.classList.toggle('peeking',v);preview.style.opacity=v?'0':'';$('#peek').hidden=!v;compare.classList.toggle('active',v)
}
compare.onpointerdown=e=>{if(e.button===0){compare.setPointerCapture(e.pointerId);peek(true)}};
compare.onpointerup=compare.onpointercancel=compare.onlostpointercapture=compare.onblur=window.onblur=()=>peek(false);
compare.oncontextmenu=e=>e.preventDefault();
compare.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();peek(true)}};
compare.onkeyup=e=>{if(e.key===' '||e.key==='Enter')peek(false)};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(panel==='parameters'){show('library');$('#adjust').focus({preventScroll:true})}
  else if(!avatar)mode(true)
 }
 if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();travel(e.key.toLowerCase()==='y'||e.shiftKey)}
});
let objectURL=null,seq=0;
const draft=createDraft();
if(!body.classList.contains('arriving'))draft.restore();
$('#load').onclick=()=>$('#upload').click();
$('#upload').onchange=e=>{useFile(e.target.files[0]);e.target.value=''};
window.ondragover=e=>{e.preventDefault();if(e.dataTransfer.types.includes('Files'))$('#drop').hidden=false};
window.ondragleave=e=>{if(!e.relatedTarget)$('#drop').hidden=true};
window.ondrop=e=>{e.preventDefault();$('#drop').hidden=true;useFile(e.dataTransfer.files[0])};
window.addEventListener('paste',e=>{if(e.clipboardData.files.length)useFile(e.clipboardData.files[0])});
// Estimate the first broad part of a single silhouette, ignoring tufts and
// small stray marks. Only the hat moves. Never refit a restored draft.
function startingFit(photo){
 const w=photo.naturalWidth,h=photo.naturalHeight,unit=min(w,h);
 const fallback={x:.5,y:min(.19,.23*unit/h),size:33};
 if(unit<24||max(w,h)>unit*3)return fallback;
 try{
  const n=128,g=bitmap(n,n).getContext('2d');
  g.drawImage(photo,0,0,n,n);
  const pixels=g.getImageData(0,0,n,n).data;
  const color=(x,y)=>{
   const i=4*(n*y+x),a=pixels[i+3]/255;
   return [pixels[i]*a,pixels[i+1]*a,pixels[i+2]*a,pixels[i+3]]
  };
  const edges=[];
  for(let y=0;y<32;y+=4)for(const x of [1,n-2])edges.push(color(x,y));
  const bg=edges[0].map((_,i)=>edges.map(c=>c[i]).sort((a,b)=>a-b)[8]);
  const difference=c=>max(...c.map((v,i)=>abs(v-bg[i])));
  if(edges.filter(c=>difference(c)<28).length<13)return fallback;
  const span=n*unit/w;
  let start=-1,centres=[];
  for(let y=0;y<n*.57;y++){
   let left=n,right=-1,count=0;
   for(let x=1;x<n-1;x++)if(difference(color(x,y))>48){
    left=min(x,left);right=x;count++
   }
   const breadth=right-left+1;
   if(count<span*.21||count<breadth*.65||breadth>span*.94){
    start=-1;centres=[];continue
   }
   if(start<0)start=y;
   centres.push((left+right+1)/(2*n));
   if(centres.length<6)continue;
   const x=centres.sort((a,b)=>a-b)[3];
   if(x<.18||x>.82||centres[5]-centres[0]>.12)return fallback;
   const top=start/n,space=top*h/unit+.035;
   const size=clamp(Math.round(space*169),27,41);
   return {x:abs(x-.5)<.035?.5:x,y:max(.16*unit/h,top+.035*unit/h),size}
  }
 }catch{ /* A blocked canvas read should not block editing. */ }
 return fallback
}
function photoStem(name){
 const base=(name||'').split(/[\\/]/).pop().trim();
 const dot=base.lastIndexOf('.');
 return (dot>0?base.slice(0,dot):base).replace(/[<>:"|?*\x00-\x1f]/g,'_').trim()||'avatar'
}
async function useFile(file,restore=false,source='本地图片',resume=null){
 if(!file&&!restore)return;
 const id=++seq;
 if(file&&!/^image\/(jpeg|png|webp|avif|bmp)$/.test(file.type)){toast('请选择 JPG、PNG、WebP、AVIF 或 BMP 图片');return}
 let src=restore?sample:URL.createObjectURL(file);
 const img=face.cloneNode();img.src=src;
 try{
  await img.decode();
  if(id!==seq){if(file)URL.revokeObjectURL(src);return}
  if(img.naturalWidth*img.naturalHeight>32000000||max(img.naturalWidth,img.naturalHeight)>16384)throw Error();
  const info=await matchImage(img,restore?null:file);
  if(id!==seq){if(file)URL.revokeObjectURL(src);return}
  // drawImage exports a still. Keep the editor on that same frame.
  if(file&&info.animated){
   const still=bitmap(img.naturalWidth,img.naturalHeight);
   still.getContext('2d').drawImage(img,0,0);
   const blob=await new Promise(resolve=>still.toBlob(resolve,'image/png'));
   if(!blob)throw Error();
   URL.revokeObjectURL(src);src=URL.createObjectURL(blob);img.src=src;
   await img.decode();
   if(id!==seq){URL.revokeObjectURL(src);return}
  }
  const old=objectURL;
  endGesture();
  // Commit the decoded element and its editing state in the same task.
  // A later rejected import must not leave a new photo over an old draft.
  img.sourceName=file?.name||resume?.data?.sourceName||'';
  img.alt=face.alt;face.replaceWith(img);face=img;objectURL=file?src:null;
  if(old)URL.revokeObjectURL(old);
  custom=!restore;matched=info;
  const {x,y,size}=file&&!resume?.data?startingFit(img):initial();Object.assign(s,{x,y,size});
  stack=[null];selected=0;history=[];future=[];before=null;const p=resume?.data;
  if(p)({state:s,stack,selected,history,future}=p);
  track();grips.setAttribute('aria-pressed',p?.handles===false?'false':'true');
  mode(p?.avatar??true);show(p?.panel==='parameters'?'parameters':'library');
  parameterTabs[p?.lighting?1:0].click();
  draft.start(file,source,resume);
  if(s.auto&&info.level===null)toast('无法估算压缩程度，已沿用手动设置')
 }catch{if(file&&src!==objectURL)URL.revokeObjectURL(src);if(id===seq)toast('图片无法读取或过大，请换一张')}
}
$('#full').onclick=$('#save').onclick=async e=>{
 const full=e.currentTarget.id==='full'&&avatar;
 if(busy)return;
 endGesture();const items=composition(effective(),avatar),photo=face,withFace=avatar,save=$('#save');
 rest();update(); // @beta
 let done;
 saving=new Promise(resolve=>done=resolve);
 busy=save.disabled=true;
 try{
  if(withFace)await photo.decode();
  const {frames,pad}=frameScene(items,withFace?photo.naturalWidth:1536,withFace?photo.naturalHeight:1536,withFace,true,photo);
  const {w,h}=frames[0],wide=w+pad.l+pad.r,tall=h+pad.t+pad.d;
  const canExpand=wide*tall<=64000000&&max(wide,tall)<=16384;
  if(full&&!canExpand){toast("完整图过大，请缩小帽子");return}
  if(withFace&&canExpand&&(wide>w||tall>h))for(const frame of frames)frame.checkCrop=true;
  // Both sizes use the same frozen composition. Render the alternative
  // only on demand, so a normal save still encodes a single PNG.
  async function renderOutput(expand){
   const c=bitmap(expand?wide:w,expand?tall:h),g=c.getContext("2d");
   if(expand)g.translate(pad.l,pad.t);
   if(withFace)g.drawImage(photo,0,0);
   for(let i=0;i<items.length;i++)await layer(g,items[i],frames[i],false,2.5,false,-1);
   const png=await new Promise(r=>c.toBlob(r,'image/png'));
   if(!png)throw Error();
   return png
  }
  const blob=await renderOutput(full);
  if(face!==photo)return;
  const outputName=withFace?photoStem(photo.sourceName)+'_hat.png':'红白圣诞帽.png';
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=outputName;body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);toast(full?'已生成完整图':withFace?'已生成原尺寸头像':'已生成透明帽子')
 }catch{if(face===photo)toast('生成失败，请稍后重试')}
 finally{save.disabled=busy=false;saving=null;done()}
};
installLanguage();
new ResizeObserver(()=>{
 if(card.clientWidth!==layoutWidth)layout()
}).observe(card);
if(sample)face.decode().then(()=>{
 if(seq)return;
 mode(true);
 // The initial plush hat has no outline or compression to match.
 requestAnimationFrame(()=>setTimeout(async()=>{
  if(seq)return;
  const info=await matchImage(face,null);
  if(seq)return;
  matched=info;
  if(s.style>1/3||s.auto)update();
  renderThumbs()
 },0))
});

