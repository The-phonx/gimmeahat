// Peek one roll ahead without changing the sequence consumed by folds,
// light, preset selection, adding a layer or the random button.
const rollSamples=[];
let peeking=-1;
function hatRandom(){
 if(peeking<0)return rollSamples.length?rollSamples.shift():Math.random();
 if(peeking===rollSamples.length)rollSamples.push(Math.random());
 return rollSamples[peeking++]
}
function upcoming(fn){
 peeking=0;
 try{return fn()}finally{peeking=-1}
}
function rollHat(item){return {...randomHat(item),body:randomShape(item.body)}}

// Each stroke describes a crease on the fabric, from the brim (v=0) up
// to the bend (v=1). Store the sampled curves once for undo and export.
// Across/start, height/start, across/end, height/end, bow, width, strength.
const patterns=[
 // Single swept fold and a small tuck at the shoulder.
 [[-.95,.28,.69,.86,.095,.089,1],[.15,.24,.74,.62,.056,.076,.55]],
 // Two near-vertical gathers above the trim.
 [[-.68,.10,-.28,.91,.08,.135,1],[-.06,.14,.24,.83,-.055,.115,.74]],
 // Wide, shallow arc across the crown.
 [[-.97,.59,.87,.68,-.16,.108,1.12]],
 // A fan pulled towards the outer corner.
 [[-.92,.77,.86,.49,.07,.087,.93],[-.73,.29,.86,.50,-.07,.079,.7]],
 // One long slant crossing the grain.
 [[-.84,.92,.62,.15,-.08,.115,1.06],[-.90,.65,-.28,.12,-.035,.085,.48]],
 // Offset ripples.
 [[-.83,.19,.63,.62,-.06,.082,.81],[-.80,.54,.48,.93,-.08,.093,.97]],
 // A deep central pinch with two short wings.
 [[-.23,.12,.02,1.03,.04,.135,1],[-.93,.34,-.21,.68,.075,.09,.56],[.07,.68,.89,.35,-.065,.078,.57]],
 // A loose broad fold following the bend.
 [[-.85,.22,.49,.94,.19,.15,.92],[.36,.32,.86,.92,-.068,.11,.62]]
];
function drawPattern(family,random=hatRandom){
 const jitter=n=>(random()*2-1)*n;
 const rise=jitter(.065),tilt=jitter(.085),shift=jitter(.095),tension=1+jitter(.18);
 const strokes=patterns[family].map(([x,y,X,Y,bow,width,strength])=>{
  const u=clamp(x+shift,-.98,.98),v=y+rise-tilt*.5+jitter(.028);
  const dx=clamp(X+shift+jitter(.08),-.98,.98)-u,dy=Y+rise+tilt*.5+jitter(.045)-v;
  const length=hypot(dx,dy);
  return Object.freeze({u,v,tx:dx/length,ty:dy/length,length,bow:bow+jitter(.04),
    width:width*(1+jitter(.15)),power:strength*tension*(1+jitter(.075))})
 });
 return Object.freeze({family,strokes:Object.freeze(strokes),phase:random()*TAU,
  twist:jitter(1.7),gather:3+floor(random()*4),depth:.07+jitter(.026)})
}
function randomFolds(previous){
 // Avoid consecutive rolls with the same arrangement.
 const skip=previous?.family;
 let index=floor(hatRandom()*(patterns.length-(previous?1:0)));
 if(previous&&index>=skip)index++;
 return drawPattern(index)
}
// Independent of the crease pattern. Each row gives a compatible range of
// lean, height, shoulder reach, tail width, fullness and tip swing.
const silhouettes=[
 [ .075,.94, .02,.92,-.06,-.05],
 [-.12, .98, .00,1.12,.165,.04],
 [  -.25,1.105,-.09,.88,-.07,-.05],
 [.20, .88, .18,1,  -.10, .10],
 [-.06,1.02,.02,1.13,.10, .06],
 [.10, .95, .105,.88,-.045,.10]
];
function drawBody(kind){
 const [lean,rise,reach,girth,full,swing]=silhouettes[kind];
 const jitter=n=>(hatRandom()*2-1)*n;
 return Object.freeze({kind,lean:lean+jitter(.06),rise:rise+jitter(.04),
  reach:reach+jitter(.05),girth:girth+jitter(.07),full:full+jitter(.045),
  swing:swing+jitter(.12),bow:jitter(.22),drop:jitter(.09)})
}
function randomShape(previous){
 const choices=silhouettes.map((_,i)=>i).filter(i=>i!==previous?.kind);
 return drawBody(choices[floor(hatRandom()*choices.length)])
}
function randomLight(state){
 // Leave at least 18 degrees between consecutive directions.
 const angles=[];
 for(let a=-68;a<=68;a++)if(Math.abs(a-(state.lightAngle??-33))>=18)angles.push(a);
 return {lightAngle:angles[floor(hatRandom()*angles.length)],lightPower:85+floor(hatRandom()*24)}
}
// Advance the coarse tuft pattern by at least a quarter turn on each roll.
function randomFur(previous=0){
 return (previous+0x40000000+floor(hatRandom()*0x80000000))>>>0
}
function randomHat(state){
 return {...randomLight(state),cut:randomFolds(state.cut),furSeed:randomFur(state.furSeed)}
}
