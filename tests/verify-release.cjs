const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
let count=0;
for(const [dir,manifest] of [['dist','standalone.sha256'],['dist/web','release.sha256']]){
  const hashes=fs.readFileSync(path.join(root,'release',manifest),'utf8').trim().split(/\r?\n/);
  const names=[];
  for(const line of hashes){
    const [,hash,name]=/^([a-f0-9]{64})  ([\w.-]+)$/.exec(line);
    const data=fs.readFileSync(path.join(root,dir,name));
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'),hash,name+' differs from release');
    names.push(name);
    count++;
  }
  if(dir==='dist/web')assert.deepEqual(fs.readdirSync(path.join(root,dir)).sort(),names.sort());
}
console.log(count+' files match the saved release.');
