/* Build from a Git snapshot. Only --publish can update dazezhang.com/santa/test/. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync:run}=require('node:child_process');
process.chdir(path.resolve(__dirname,'..'));
const git=(...args)=>run('git',args,{encoding:'utf8'}).trim();
const commit=git('rev-parse','HEAD'), short=commit.slice(0,10);
if(!/^[a-f0-9]{40}$/.test(commit))throw Error('Expected a Git commit');
const publish=process.argv[2]==='--publish';
if(process.argv.length!==(publish?3:2))throw Error('Usage: node tools/test-site.cjs [--publish]');
if(publish && (git('branch','--show-current')!=='main'||git('status','--porcelain')))
 throw Error('Publish from a clean main branch only');
const out=path.resolve('output/test-site',commit);
fs.mkdirSync(out,{recursive:true});
const snapshot=fs.mkdtempSync(path.join(out,'build-'));
const tar=path.join(snapshot,'source.tar');
run('git',['archive','--format=tar','-o',tar,commit,'src/studio','assets/sample.jpg','src/web/bear.svg']);
run('tar',['-xf',tar,'-C',snapshot]);
const bear='data:image/svg+xml;base64,'+fs.readFileSync(path.join(snapshot,'src/web/bear.svg')).toString('base64');
const files=[];
for(const beta of [false,true]){
 run(process.execPath,['src/studio/build.cjs',...(beta?['--beta']:[])],{cwd:snapshot,stdio:'inherit'});
 let html=fs.readFileSync(path.join(snapshot,'dist',beta?'SantaStudio-beta.html':'SantaStudio.html'),'utf8');
 function replace(key,value){
  if(html.split(key).length!==2)throw Error('Missing or ambiguous template: '+key);
  html=html.replace(key,()=>value);
 }
 const channel=beta?'beta':'preview';
 replace('<title>gimmeahat'+(beta?' · Beta':'')+'</title>',`<title>gimmeahat · ${channel}</title>
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<meta name="santa-test-commit" content="${commit}">`);
 replace(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/,bear);
 replace('original.circumference=100;', 'Object.assign(original,{circumference:100,x:.47,y:.345,size:51});');
 replace("'gimmeahat-draft-'+(body.classList.contains('arriving')?'web':document.title)", "'santa-test-draft-"+channel+"'");
 html=html.replaceAll("'hat-language'","'santa-test-language'");
 const tab=(experiment,label)=>experiment===beta?`<span aria-current="page">${label}</span>`:
  `<a href="${experiment?'./beta.html':'./'}">${label}</a>`;
 replace('<div class="actions">',`<nav id="testNav" aria-label="测试版本" title="${short}">${tab(false,'常规')}${tab(true,'实验')}</nav>
 <div class="actions">`);
 replace('</style>',`
#testNav{display:flex;align-items:center;font-size:13px;line-height:1.4}
#testNav :is(a,span){display:grid;place-items:center;min-height:40px;padding:0 10px;white-space:nowrap;color:var(--muted);text-decoration:none}
#testNav span{font-weight:650;color:var(--ink);text-decoration:underline;text-underline-offset:6px}
#testNav a:active{opacity:.55}
#testNav a:focus-visible{outline:2px solid currentColor}
</style>`);
 replace("language=lang;document.documentElement.lang=",`document.querySelectorAll('#testNav>*').forEach((node,i)=>node.textContent=({zh:['常规','实验'],en:['Preview','Beta'],ja:['通常','実験']})[lang][i]);
 language=lang;document.documentElement.lang=`);
 if(html.includes('clothContacts')!==beta||html.includes('id="headTab"')!==beta)throw Error('Channel mismatch');
 new Function(html.split('<script>')[1].split('</script>')[0]);
 const name=beta?'beta.html':'index.html',data=Buffer.from(html);
 fs.writeFileSync(path.join(out,name),data);
 const sha=crypto.createHash('sha256').update(data).digest('hex');
 console.log(sha,name);files.push({name,data,sha});
}
console.log(out);
if(!publish)process.exit(0);
if(git('rev-parse','HEAD')!==commit)throw Error('Revision changed while building');
// A version holds exactly two HTML files outside the public root. Change only the test link.
const root='/var/www/santa-studio-test',site='/var/www/dazezhang.com/santa';
const remote=`set -eu
umask 022
cd ${site}
test "$(pwd -P)" = "${site}"
test -f index.html
before=$(sha256sum index.html)
base=${root}
test ! -L "$base"
mkdir -p "$base"
test "$(stat -c %u "$base")" = 0
exec 9>"$base/.lock"
flock -n 9
if [ -e test ] || [ -L test ]; then
 test -L test
 readlink test | grep -Eq '^${root}/[a-f0-9]{40}$'
fi
stage=$(mktemp -d "$base/stage.XXXXXXXX")
chmod 755 "$stage"
trap 'rm -f "$stage/index.html" "$stage/beta.html" "$stage/link"; rmdir "$stage" 2>/dev/null || true' EXIT
${files.map(f=>`printf %s '${f.data.toString('base64')}' | base64 -d > "$stage/${f.name}"`).join('\n')}
dest="$base/${commit}"
if [ ! -e "$dest" ]; then
 mkdir "$dest"
 mv "$stage/index.html" "$stage/beta.html" "$dest/"
fi
test ! -L "$dest"
${files.map(f=>`echo "${f.sha}  $dest/${f.name}" | sha256sum -c -`).join('\n')}
ln -s "$dest" "$stage/link"
mv -Tf "$stage/link" test
echo "$before" | sha256sum -c -
readlink test
`;
run('plink',['-batch','-load','hetzner','-l','root','sh -s'],{input:remote,stdio:['pipe','inherit','inherit']});
for(const f of files){
 const url='https://dazezhang.com/santa/test/'+(f.name==='index.html'?'':f.name);
 const body=run('curl.exe',['-fsS','--retry','2','--max-time','15',url]);
 if(!body.equals(f.data))throw Error('Public HTML differs: '+url);
 console.log('Verified '+url);
}
