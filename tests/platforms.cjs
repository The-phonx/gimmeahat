const assert=require('node:assert/strict');
const {detectPlatform,parseAccount,platforms}=Function(require('fs').readFileSync(__dirname+'/../src/web/platforms.js','utf8')+'\nreturn {detectPlatform,parseAccount,platforms}')();

const kept=['discord', 'telegram', 'wechat', 'douyin', 'xhs', 'tiktok', 'facebook', 'qq'], retired=['line', 'bluesky', 'github', 'youtube', 'reddit', 'x', 'instagram', 'threads', 'weibo', 'bilibili', 'whatsapp'];
assert.deepEqual(Object.keys(platforms),kept);
for(const key of kept){
 const p=platforms[key];
 for(const alias of [key,...(p.alias||'').split(' ').filter(Boolean)])assert.equal(detectPlatform('','','?from='+alias),key);
 for(const host of p.domains.split(' '))assert.equal(detectPlatform('','https://'+host+'/',''),key)
}
for(const key of retired)assert.equal(detectPlatform('','','?from='+key),'');
for(const [ua,name] of [['MicroMessenger/8.0 QQ/8.1','wechat'],['Discord/1.0.9','discord'],['QQ/8.0','qq'],['Telegram/10','telegram'],['aweme','douyin'],['TikTok','tiktok'],['REDnote','xhs'],['FBAN','facebook'],['Instagram FBAV',''],['MQQBrowser','']])assert.equal(detectPlatform(ua,'',''),name);
for(const [p,input,id] of [['qq','12345','12345'],['qq','00123',''],['telegram','https://t.me/SomeUser','someuser'],['tiktok','tiktok.com/@demo','demo'],['telegram','https://t.me.invalid/test',''],['x','@test','']])assert.equal(parseAccount(p,input),id);
console.log('8 sources, aliases, host names, account parsing and 11 retired sources passed');
