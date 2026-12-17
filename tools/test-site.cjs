/* Publish exactly one committed test page. No arguments builds both locally. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync:run}=require('node:child_process');
process.chdir(path.resolve(__dirname,'..'));
const git=(...args)=>run('git',args,{encoding:'utf8'}).trim();
const [mode='',flag]=process.argv.slice(2);
if(!['','--preview','--beta'].includes(mode)||(flag!==undefined&&(!mode||flag!=='--local'))||process.argv.length>4)
 throw Error('Usage: node tools/test-site.cjs [--preview | --beta] [--local]');
const publish=!!mode&&!flag,channels=mode?[mode.slice(2)]:['preview','beta'];
const commit=git('rev-parse','HEAD');
if(!/^[a-f0-9]{40}$/.test(commit))throw Error('Expected a Git commit');
const out=path.resolve('output/test-site',commit);
fs.mkdirSync(out,{recursive:true});
const assertCurrent=()=>{
 if(git('branch','--show-current')!=='main'||git('rev-parse','HEAD')!==commit)throw Error('Only the current main commit may be published');
};
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
function build(){
 const snapshot=fs.mkdtempSync(path.join(out,'build-'));
 const tar=path.join(snapshot,'source.tar');
 run('git',['archive','--format=tar','-o',tar,commit,'src/studio','assets/sample.jpg','src/web']);
 // Git for Windows ships GNU tar, which interprets C: as a remote host.
 run('tar',['-xf','source.tar'],{cwd:snapshot});
 const buildWeb=require(path.join(snapshot,'src/web/build.cjs'));
 const files=[];
 for(const channel of channels){
  const beta=channel==='beta';
  run(process.execPath,['src/studio/build.cjs',...(beta?['--beta']:[])],{cwd:snapshot,stdio:'inherit'});
  const html=buildWeb(channel,commit);
  for(const key of ['importImage','random','save','adjust','upload'])
   if(!html.includes('id="'+key+'"'))throw Error('Missing control '+key);
  if(!html.includes('santa-test-draft-'+channel)||!html.includes('content="'+commit+'"')||
     /id="testNav"|id="face"[^>]*src=|id="trySample"|data:image\/jpeg;base64/.test(html))throw Error('Invalid test entry');
  const name=beta?'beta.html':'index.html',data=Buffer.from(html);
  fs.writeFileSync(path.join(out,name),data);
  console.log(sha(data),name);files.push({channel,name,data,sha:sha(data)});
 }
 return files;
}
function deploy(file){
 assertCurrent();
 const root='/var/www/santa-studio-test',site='/var/www/dazezhang.com/santa';
 if(file.channel!==mode.slice(2))throw Error('Wrong release channel');
 const remote=[
  'base='+root,'site='+site,'channel='+file.channel,'revision='+commit,
  'digest='+file.sha,'payload='+file.data.toString('base64'),
  git('show',commit+':tools/test-page.sh')
 ].join('\n')+'\n';
 run('plink',['-batch','-load','hetzner','-l','root','sh -s'],{input:remote,timeout:45000,stdio:['pipe','inherit','inherit']});
 const url='https://dazezhang.com/santa/test/'+(file.channel==='preview'?'':file.name);
 const body=run('curl.exe',['-fsS','--retry','2','--max-time','12',url],{timeout:40000});
 if(!body.equals(file.data))throw Error('Public HTML differs: '+url);
 if(file.channel==='preview'){
  const compressed=run('curl.exe',['-fsS','--retry','2','--max-time','12','-H','Accept-Encoding: gzip',url],{timeout:40000});
  if(!require('node:zlib').gunzipSync(compressed).equals(file.data))throw Error('Public gzip differs: '+url);
  console.log('Preview gzip bytes:',compressed.length);
 }
 console.log('Verified '+url+' '+commit);
}
// Serialize simultaneous commits from the shared checkout and discard superseded builds.
function publishCurrent(){
 const lock=path.resolve(out,'../publish.lock');
 const until=Date.now()+60000;
 for(;;){
  assertCurrent();
  try{fs.mkdirSync(lock);break}
  catch(e){
   if(e.code!=='EEXIST'||Date.now()>=until)throw e;
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,250)
  }
 }
 try{
  const files=build();
  if(files.length!==1)throw Error('Expected one test page');
  deploy(files[0])
 }finally{fs.rmdirSync(lock)}
}
if(!publish)build();
else{
 const log=path.resolve(out,'../publish.log');
 const record=status=>fs.appendFileSync(log,[new Date().toISOString(),commit,mode,status].join(' ')+'\n');
 try{publishCurrent();record('verified')}
 catch(e){record('FAILED');throw e}
}
