// Local builds only. Preserve the release archives and checksums.
const {execFileSync}=require('node:child_process');
for(const args of [['src/studio/build.cjs'],['src/studio/build.cjs','--beta'],['src/web/build.cjs']]){
  execFileSync(process.execPath,args,{cwd:__dirname,stdio:'inherit'});
}
// Keep local web previews separate from the production upload directory.
const fs=require('node:fs'),path=require('node:path'),buildWeb=require('./src/web/build.cjs');
const testDir=path.join(__dirname,'dist/test');
fs.mkdirSync(testDir,{recursive:true});
for(const channel of ['preview','beta']){
  fs.writeFileSync(path.join(testDir,channel==='beta'?'beta.html':'index.html'),buildWeb(channel));
}
