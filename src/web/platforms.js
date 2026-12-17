// The current in-app browser wins over an old share tag. These are hints only.
const platforms={
 discord:{name:'Discord',ua:/\bDiscord\b/i,domains:'discord.com discordapp.com discord.gg com.discord',alias:'dc',tip:'点右下角的「你」查看当前头像。可选本地原图或粘贴头像图片链接。',imageLink:true},
 telegram:{name:'Telegram',ua:/\bTelegram(?:Bot)?\b/i,domains:'telegram.me t.me telegram.org org.telegram.messenger',alias:'tg',tip:'输入公开用户名，或粘贴 t.me 主页链接。',lookup:'@用户名或主页链接'},
 wechat:{name:'微信',ua:/MicroMessenger|WeChat(?:\/|Desktop|DevTools)|wxwork\//i,domains:'weixin.qq.com wechat.com weixin.com com.tencent.mm',alias:'wx weixin singlemessage groupmessage timeline',tip:'微信「我」→ 点头像 → 再点头像 → 右上角「···」保存图片，回来选取。'},
 douyin:{name:'抖音',alias:'dy',ua:/aweme|douyin/i,domains:'douyin.com iesdouyin.com com.ss.android.ugc.aweme',tip:'进入抖音「我」查看头像，选取原图或已保存的大图。'},
 xhs:{name:'小红书',ua:/XiaoHongShu|REDnote/i,domains:'xiaohongshu.com xhslink.com com.xingin.xhs',alias:'xiaohongshu rednote',tip:'进入小红书「我」查看头像，选取原图或已保存的大图。'},
 tiktok:{name:'TikTok',ua:/\b(?:TikTok|musical_ly|trill|musically)\b/i,domains:'tiktok.com com.zhiliaoapp.musically',alias:'tt tk',lookup:'@用户名或主页链接',tip:'输入 @用户名，或粘贴 TikTok 个人主页链接。'},
 facebook:{name:'Facebook',ua:/\bFB(?:AN|AV|_IAB|4A|IOS|SS|MD|ID|Messenger)\b/i,domains:'facebook.com messenger.com fb.com fb.me m.me com.facebook.katana com.facebook.orca',alias:'fb messenger',tip:'在个人主页点开头像，保存大图后回来选取。',profile:'https://www.facebook.com/me/'},
 qq:{name:'QQ',ua:/\bQQ(?:\/|_HD\/)|\bQQZone|Qzone|\bTIM\/\d|\bQQClient\b/i,domains:'qq.com qzone.com tim.qq.com com.tencent.mobileqq com.tencent.tim',alias:'qzone tim',tip:'输入 QQ 号，直接试戴。',lookup:'QQ 号',remote:'本站向腾讯查询公开头像'}
};
function matchesHost(key,host){
 return platforms[key].domains.split(' ').some(d=>host===d||host.endsWith('.'+d))
}
function detectPlatform(ua,ref,query){
 const keys=Object.keys(platforms);
 for(const id of keys)if(platforms[id].ua.test(ua)&&!(id==='facebook'&&/Instagram|Threads|Barcelona\//i.test(ua)))return id;
 try{
  const url=new URL(ref);
  if(['http:','https:','android-app:'].includes(url.protocol)){
   const id=keys.find(k=>matchesHost(k,url.hostname.toLowerCase().replace(/\.$/,'')));
   if(id)return id
  }
 }catch{}
 const args=new URLSearchParams(query);
 for(const name of ['from','utm_source','source','src']){
  const value=(args.get(name)||'').toLowerCase().trim();
  if(!value)continue;
  const id=keys.find(k=>k===value||(platforms[k].alias||'').split(' ').includes(value));
  if(id)return id
 }
 return ''
}
function parseAccount(key,value){
 let id=value.trim();
 if(key==='qq')return /^[1-9]\d{4,11}$/.test(id)?id:'';
 const isUrl=/^https?:\/\//i.test(id);
 if(!isUrl&&/^[\w.-]+\.\w+\//.test(id))id='https://'+id;
 if(isUrl||id.startsWith('https://')){
  try{
   const url=new URL(id);
   if(!['http:','https:'].includes(url.protocol)||url.password||url.username||!matchesHost(key,url.hostname))return '';
   const parts=url.pathname.split('/').filter(Boolean);
   if(parts.length!==1||(key==='tiktok'&&!parts[0].startsWith('@')))return '';
   id=decodeURIComponent(parts[0])
  }catch{return ''}
 }
 id=id.replace(/^@/,'');
 if(key==='telegram')id=id.toLowerCase();
 const patterns={tiktok:/^[a-zA-Z0-9_][a-zA-Z0-9._]{0,23}$/,telegram:/^[a-z][a-z0-9_]{3,31}$/};
 return ['telegram','tiktok'].includes(key)&&patterns[key].test(id)?id:''
}
