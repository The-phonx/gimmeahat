const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
// All web channels use this template. Only beta switches the studio engine.
function buildWeb(channel='production',revision='local'){
const beta=channel==='beta',test=channel!=='production';
if(!['production','preview','beta'].includes(channel)||!/^(local|[a-f0-9]{40})$/.test(revision))throw Error('Invalid target');
let page=read(beta?'../../dist/SantaStudio-beta.html':'../../dist/SantaStudio.html');
if(page.includes('clothContacts')!==beta||page.includes('id="headTab"')!==beta)throw Error('Unexpected baseline');
function replace(a,b){
 if(typeof a==='string'?(page.split(a).length!==2):!a.test(page))throw Error('Baseline not matched '+a);
 page=page.replace(a,()=>b);
}
// Only the offline standalone builds start with a sample photo.
replace(/ src="data:image\/jpeg;base64,[A-Za-z0-9+/=]+"/,'');
replace('<link rel="icon" href="data:,">',[
 '<meta name="description" content="给头像戴顶红白圣诞帽。选图、换帽子，在图上调整位置和方向，原尺寸保存。">',
 '<meta name="referrer" content="no-referrer">',
 '<link rel="canonical" href="https://dazezhang.com/santa/">',
 '<meta property="og:type" content="website">',
 '<meta property="og:title" content="gimmeahat">',
 '<meta property="og:description" content="给你的头像戴顶圣诞帽。挑样式、调方向，试试哪顶最适合你。">',
 '<meta property="og:url" content="https://dazezhang.com/santa/">',
 '<meta name="twitter:card" content="summary">',
 '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Cpath fill=%22%23ea3433%22 d=%22M3 24Q11-9 29 16Q22 11 20 24Z%22/%3E%3Cpath stroke=%22%23d7dbdd%22 fill=%22white%22 d=%22M4 21h17a4 4 0 0 1 0 8H4a4 4 0 0 1 0-8M28 13a3 3 0 1 0 .1 0%22/%3E%3C/svg%3E">'
].join('\n'));
replace('</style>','\n'+read('web.css')+'\n</style>');
replace('<body>','<body class="arriving">');
replace('<div class="actions">','<div class="actions">\n  <button id="link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3M7 8l5-5 5 5M4 13v6q0 2 2 2h12q2 0 2-2v-6"/></svg>分享链接</button>');
replace('accept="image/png,image/jpeg,image/avif,image/webp,image/bmp"','accept="image/png,image/jpeg,image/avif,image/webp,image/bmp,image/gif"');
replace('</main>',read('arrival.html')+'\n</main>\n'+read('dialogs.html'));
replace('<section class="dock" aria-label="帽子选项">','<section class="dock" aria-label="帽子选项">\n   <div id="direct" hidden><span id="directTip"></span><button id="moreSources">更多</button></div>');
replace('<body class="arriving">','<body class="arriving looking"><div id="resolving" role="status">正在准备头像…</div>');
replace('function toast(message){','function toast(message){\n if(body.classList.contains("arriving")){arrival.say(message,false,"invalid");return}');
replace("document.addEventListener('keydown',e=>{", "document.addEventListener('keydown',e=>{\n if($('dialog[open]')||arrival.visible()||e.target===document.querySelector('#handleInput'))return;");
replace("$('#load').onclick=()=>$('#upload').click();",'');
replace('useFile(e.dataTransfer.files[0])',"if(!$('dialog[open]'))useFile(e.dataTransfer.files[0])");
replace('useFile(e.clipboardData.files[0])','arrival.fromClipboard(e.clipboardData.files[0])');
replace('if(!file&&!restore)return;', 'if(!file&&!restore)return;\n arrival.stop();arrival.say();');
replace('// Web avatar metadata', 'arrival.quick();');
replace("if(file&&!/^image\\/(jpeg|png|webp|avif|bmp)$/.test(file.type)){toast('请选择 JPG、PNG、WebP、AVIF 或 BMP 图片');return}","if(file&&!/^image\\/(jpeg|png|webp|avif|bmp|gif)$/.test(file.type)){toast('请选择常见的图片格式，如 JPG 或 PNG');return}");
replace('custom=!restore;matched=info;', 'custom=!restore;matched=info;$("#handleInput").value="";\n  if(arrival.visible())arrival.leave();');
replace("if(s.auto&&info.level===null)toast('无法估算压缩程度，已沿用手动设置')","if(file&&min(face.naturalWidth,face.naturalHeight)<320)toast('分辨率较低，可换原图');\n  else if(source==='备用头像')toast('未取得大图，已用备用尺寸');\n  else if(s.auto&&info.level===null)toast('无法估算压缩程度，已沿用手动设置')");
replace('const url=URL.createObjectURL(blob),a=document.createElement(\'a\');',[
 'if(typeof $("#result").showModal==="function"){',
 '   arrival.showResult(blob,full?"完整试戴.png":withFace?"圣诞头像.png":"红白圣诞帽.png",full?$("#full"):save,frames.some(f=>f.clipped)?renderOutput:null);return',
 '  }',
 "  const url=URL.createObjectURL(blob),a=document.createElement('a');"
].join('\n'));
replace('function renderThumbs(){','function renderThumbs(){\n if(body.classList.contains("arriving"))return;');
replace('</script>', ['platforms.js','sources.js','direct.js','discord.js','connect.js','crop.js','arrival.js'].map(read).join('\n')+'\n</script>');
if(test){
 const tab=(experiment,label)=>experiment===beta?`<span aria-current="page">${label}</span>`:
  `<a href="${experiment?'./beta.html':'./'}">${label}</a>`;
 replace('<title>gimmeahat'+(beta?' · Beta':'')+'</title>',`<title>gimmeahat · ${channel}</title>
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="santa-test-commit" content="${revision}">`);
 replace('<div class="actions">',`<nav id="testNav" aria-label="测试版本" title="${revision.slice(0,10)}">${tab(false,'常规')}${tab(true,'实验')}</nav>
 <div class="actions">`);
 replace('</style>',read('test-nav.css')+'\n</style>');
 replace("'gimmeahat-draft-'+(body.classList.contains('arriving')?'web':document.title)", "'santa-test-draft-"+channel+"'");
 page=page.replaceAll("'hat-language'","'santa-test-language'");
}
if(channel==='preview'){
 const [button,dialog]=read('wechat.html').split('<!-- dialog -->');
 replace('<!-- sandbox import -->',button);
 replace('</main>','</main>'+dialog);
 for(const name of ['follow','entry']){
  const bytes=fs.readFileSync(path.join(__dirname,'wechat-'+name+'.png'));
  replace('WECHAT_'+name,'data:image/png;base64,'+bytes.toString('base64'));
 }
 replace('</style>',read('wechat.css')+'</style>');
 replace('</script>',read('wechat.js')+'\n</script>');
}
if(/data:image\/jpeg;base64|phonx|Weixin Image|[A-Za-z]:\\Users/i.test(page))throw Error('Private path or original file');
for(const feature of ['createRasterQueue()','orbit?.draw(','prepareNext(revision','arrival.showResult(','id="discordImport"','authChannel.remember(']){
 if(!page.includes(feature))throw Error('Missing shared feature in '+channel+': '+feature);
}
const script=page.split('<script>')[1].split('</script>')[0];
new Function(script);
if(channel==='preview'){
 // HTML parsing normalizes Windows line endings before CSP hashing.
 const hash=require('node:crypto').createHash('sha256').update(script.replace(/\r\n?/g,'\n')).digest('base64');
 const policy=[
  "default-src 'none'", "base-uri 'none'", "form-action 'none'",
  `script-src 'sha256-${hash}'`, "worker-src blob:", "style-src 'unsafe-inline'",
  "img-src data: blob: 'self'", "connect-src 'self' blob: https://cdn.discordapp.com https://unavatar.io"
 ].join('; ');
 replace('<meta charset="utf-8">',`<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">`);
}
return page
}
module.exports=buildWeb;
if(require.main===module){
const output=path.resolve(__dirname,'../../dist/web')+'/';
fs.mkdirSync(output,{recursive:true});
const page=buildWeb();
fs.writeFileSync(output+'index.html',page);
for(const file of ['qq.php','discord.php','social.php','providers.php','network.php','telegram.php','rednote.php','xhs.php','preview.png'])fs.copyFileSync(path.join(__dirname,file),output+file);
console.log('Built',Buffer.byteLength(page),'bytes');
}
