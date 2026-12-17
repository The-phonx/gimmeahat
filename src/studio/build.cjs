const fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
// Stable and experimental builds are written to separate standalone files.
const beta=process.argv.includes('--beta');
const channel=beta?'beta':'stable';
const channelSource=file=>read(file).split(/\r?\n/).filter(line=>{
 const tag=line.match(/\/\/ @(beta|stable)$/);
 return !tag||tag[1]===channel;
}).join('\n').replace(/ \/\/ @(beta|stable)$/gm,'');
const editor=channelSource('editor.js');
const app=[read('random.js'),read('locale.js'),read('draft.js'),beta?read('beta-motion.js'):'',channelSource('orbit.js'),editor].join('\n');
const ui=channelSource('ui.js'),model=channelSource('model.js'),patina=read('patina.js');
const sample=fs.readFileSync(path.join(__dirname,'../../assets/sample.jpg')).toString('base64');
function edit(source,changes){
 for(const [s,r] of changes){
  if(!source.includes(s))throw Error('missing: '+s);
  source=source.replace(s,()=>r)
 }
 return source
}
const geometry=read(beta?'physics.js':'static.js');
if(!beta)require('./check-style.cjs')(geometry+'\n'+model);
const engine=[
 '/* HAT_WORKER */',
 geometry,
 beta?read('beta-head.js'):'',
 model,
 '/* HAT_WORKER */\n'+channelSource('raster-queue.js'),
 patina,
 ui.slice(ui.indexOf('const fits='),ui.indexOf('const rows=')),
 edit(ui.slice(ui.indexOf('const boundsCache'),ui.indexOf('async function paint')),[
 // A fixed mesh has a rotation-invariant radius. Remove roundoff from its projected coordinates.
 ['const u=room/max(1.77,b.radius+.045);',beta?'const u=room/orbitRadius(state);':'const u=room/max(1.77,Math.round(b.radius*1e9)/1e9+.045);']
 ])
].join('\n');
const page=beta?edit(read('page.html'),[
 ['<title>gimmeahat</title>','<title>gimmeahat · Beta</title>']
]):read('page.html');
const content=edit(page,[
 ['[[CSS]]',beta?read('studio.css').replaceAll('#details,#lighting','#details,#lighting,#headSettings')+read('beta-head.css'):read('studio.css')],
 ['[[DATA]]',sample],
 ['[[ENGINE]]',engine],['[[APP]]',app]
]);
// WebGL depth writes are shared. The per-pixel rear mask remains beta-only.
const checked=content.replaceAll('gl.depthMask(', '');
for(const key of ['solveDrape','clothContacts','clothSurface','animatePreview','tug(','swingX','swingZ','gimmeahat · Beta','avatarOutline','fitRearTail','rearForeground','avatarMask','depthMask','adjustableHead','headMode']){
 if(checked.includes(key)!==beta)throw Error('Incorrect '+channel+' bundle: '+key);
}
new Function(content.split('<script>')[1].split('</script>')[0]);
const out=path.join(__dirname,'../../dist');
fs.mkdirSync(out,{recursive:true});
const file=beta?'SantaStudio-beta.html':'SantaStudio.html';
fs.writeFileSync(path.join(out,file),content);
console.log('Built',file);

