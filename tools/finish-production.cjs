// Verify the released snapshot, even when other work has moved main ahead.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
process.chdir(path.resolve(__dirname, '..'));
const [tag, mode] = process.argv.slice(2);
if (!/^prod\/[a-f0-9]{7,40}$/.test(tag) || (mode && mode !== '--sync') || process.argv.length > 4)
  throw Error('Usage: node tools/finish-production.cjs prod/<commit> [--sync]');
const git = (...args) => execFileSync('git', args, {encoding:'utf8', timeout:60000}).trim();
const ref = 'refs/tags/' + tag;
const commit = git('rev-parse', '--verify', ref + '^{commit}');
const object = git('rev-parse', '--verify', ref);
if (!commit.startsWith(tag.slice(5))) throw Error('Tag does not match the release commit');
git('merge-base', '--is-ancestor', commit, 'refs/heads/main');
for (const args of [['origin'], ['--push', 'origin']]) {
  const url = git('remote', 'get-url', '--all', ...args);
  if (!/^(https:\/\/github\.com\/|git@github\.com:)The-phonx\/gimmeahat(\.git)?$/i.test(url))
    throw Error('Unexpected origin. Check the repository before continuing.');
}

// Build in isolation. Never use shared dist or upload the working directory.
const out = path.resolve('output/production');
fs.mkdirSync(out, {recursive:true});
const temp = fs.mkdtempSync(path.join(out, 'check-'));
const url = 'https://dazezhang.com/santa/';
let expected;
try {
  git('archive', '--format=tar', '-o', path.join(temp,'source.tar'), commit,
    'src/studio', 'src/web', 'assets/sample.jpg', 'build.cjs');
  execFileSync('tar', ['-xf','source.tar'], {cwd:temp});
  execFileSync(process.execPath, ['build.cjs'], {cwd:temp});
  expected = fs.readFileSync(path.join(temp,'dist/web/index.html'));
} finally {
  fs.rmSync(temp, {recursive:true, force:true});
}
function checkSite() {
  const live = execFileSync('curl.exe', ['-fsS','--max-time','15','--retry','2',url]);
  if (!live.equals(expected)) throw Error('Production homepage does not match ' + tag);
}
function remoteRefs() {
  const lines = git('ls-remote','--refs','origin','refs/heads/main',ref);
  const refs = new Map(lines.split('\n').map(line => line.trim().split('\t').reverse()));
  const main = refs.get('refs/heads/main');
  if (!main) throw Error('Missing origin/main');
  if (refs.has(ref) && refs.get(ref) !== object) throw Error('Conflicting GitHub tag ' + tag);
  return {main, tagged:refs.has(ref)};
}

checkSite();
if (mode === '--sync') {
  const {main, tagged} = remoteRefs();
  const updates = [];
  const base = git('merge-base', main, commit);
  if (base !== main && base !== commit) throw Error('GitHub main has diverged from the release');
  if (base !== commit) updates.push(commit + ':refs/heads/main');
  if (!tagged) updates.push(object + ':' + ref);
  if (updates.length) git('push','--atomic','origin',...updates);
  checkSite();
}
const {main, tagged} = remoteRefs();
if (!tagged) throw Error('Missing GitHub release tag ' + tag);
if (git('merge-base', main, commit) !== commit) throw Error('GitHub main lacks ' + commit);
console.log('Verified', url, createHash('sha256').update(expected).digest('hex'));
console.log('Verified GitHub', tag, commit, 'main', main);
