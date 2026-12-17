/* Build only committed source. --preview keeps the live beta byte-for-byte. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync:run}=require('node:child_process');
process.chdir(path.resolve(__dirname,'..'));
const git=(...args)=>run('git',args,{encoding:'utf8'}).trim();
const mode=process.argv[2]||'',publish=!!mode,previewOnly=mode==='--preview';
if(!['','--preview','--publish'].includes(mode)||process.argv.length>3)
 throw Error('Usage: node tools/test-site.cjs [--preview | --publish]');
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
 for(const channel of previewOnly?['preview']:['preview','beta']){
  const beta=channel==='beta';
  run(process.execPath,['src/studio/build.cjs',...(beta?['--beta']:[])],{cwd:snapshot,stdio:'inherit'});
  const html=buildWeb(channel,commit);
  for(const key of ['importImage','random','save','adjust','upload'])
   if(!html.includes('id="'+key+'"'))throw Error('Missing control '+key);
  if(!html.includes('santa-test-draft-'+channel)||!html.includes('content="'+commit+'"')||
     /id="testNav"|id="face"[^>]*src=|id="trySample"|data:image\/jpeg;base64/.test(html))throw Error('Invalid test entry');
  const name=beta?'beta.html':'index.html',data=Buffer.from(html);
  fs.writeFileSync(path.join(out,name),data);
  console.log(sha(data),name);files.push({name,data,sha:sha(data)});
 }
 return files;
}
function deploy(files){
 assertCurrent();
 const root='/var/www/santa-studio-test',site='/var/www/dazezhang.com/santa';
 const remote=`set -eu
umask 022
cd ${site}
test "$(pwd -P)" = "${site}"
base=${root}
test ! -L "$base"
test "$(stat -c %u "$base")" = 0
exec 9>"$base/.lock"
flock -w 20 9
test -L test
readlink test | grep -Eq '^${root}/[a-f0-9]{40}(-[a-f0-9]{64})?$'
before=$(sha256sum index.html${previewOnly?' test/beta.html':''})
stage=$(mktemp -d "$base/stage.XXXXXXXX")
chmod 755 "$stage"
trap 'rm -f "$stage/index.html" "$stage/index.html.gz" "$stage/beta.html" "$stage/link"; rmdir "$stage" 2>/dev/null || true' EXIT
${files.map(f=>`printf %s '${f.data.toString('base64')}' | base64 -d > "$stage/${f.name}"
echo "${f.sha}  $stage/${f.name}" | sha256sum -c -`).join('\n')}
${previewOnly?`test -f test/beta.html
test ! -L test/beta.html
cp test/beta.html "$stage/beta.html"`:''}
beta=$(sha256sum "$stage/beta.html" | cut -d' ' -f1)
dest="$base/${commit}-$beta"
test ! -L "$dest"
if [ ! -e "$dest" ]; then
 mkdir "$dest"
 mv "$stage/index.html" "$stage/beta.html" "$dest/"
fi
echo "${files[0].sha}  $dest/index.html" | sha256sum -c -
echo "$beta  $dest/beta.html" | sha256sum -c -
# Precompress once per release, including retries of an existing release.
gzip -9nc "$dest/index.html" > "$stage/index.html.gz"
test "$(gzip -dc "$stage/index.html.gz" | sha256sum | cut -d' ' -f1)" = "${files[0].sha}"
touch -r "$dest/index.html" "$stage/index.html.gz"
mv -Tf "$stage/index.html.gz" "$dest/index.html.gz"
ln -s "$dest" "$stage/link"
mv -Tf "$stage/link" test
# Allow preview workers to revalidate cached file descriptors (valid 1s).
sleep 2
echo "$before" | sha256sum -c -
readlink test
`;
 run('plink',['-batch','-load','hetzner','-l','root','sh -s'],{input:remote,timeout:45000,stdio:['pipe','inherit','inherit']});
 for(const f of files){
  const url='https://dazezhang.com/santa/test/'+(f.name==='index.html'?'':f.name);
  const body=run('curl.exe',['-fsS','--retry','2','--max-time','12',url],{timeout:40000});
  if(!body.equals(f.data))throw Error('Public HTML differs: '+url);
  if(f.name==='index.html'){
   const compressed=run('curl.exe',['-fsS','--retry','2','--max-time','12','-H','Accept-Encoding: gzip',url],{timeout:40000});
   if(!require('node:zlib').gunzipSync(compressed).equals(f.data))throw Error('Public gzip differs: '+url);
   console.log('Preview gzip bytes:',compressed.length);
  }
  console.log('Verified '+url+' '+commit);
 }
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
 try{deploy(build())}finally{fs.rmdirSync(lock)}
}
if(!publish)build();
else{
 const log=path.resolve(out,'../publish.log');
 const record=status=>fs.appendFileSync(log,[new Date().toISOString(),commit,mode,status].join(' ')+'\n');
 try{publishCurrent();record('verified')}
 catch(e){record('FAILED');throw e}
}
