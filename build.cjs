// Local builds only. Preserve the release archives and checksums.
const {execFileSync}=require('node:child_process');
for(const args of [['src/studio/build.cjs'],['src/studio/build.cjs','--beta'],['src/web/build.cjs']]){
  execFileSync(process.execPath,args,{cwd:__dirname,stdio:'inherit'});
}
