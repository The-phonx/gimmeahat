const fs=require('node:fs'),vm=require('node:vm');
process.chdir(__dirname);
const platforms=vm.runInNewContext(fs.readFileSync('../src/web/platforms.js','utf8')+'\nplatforms'),home='https://dazezhang.com/santa/';
const rows=[
 ['discord','已实测可用','在登录了 Discord 网页版的 Chrome 中，首次确认一次就进入编辑。再次打开分享链接直接显示 256 × 256 的本人头像。本次上线后在同一浏览器复测，零点击进入编辑，能看到「下载原头像」。未覆盖所有手机内置浏览器。','identify','https://docs.discord.com/developers/topics/oauth2','https://support.discord.com/hc/en-us/articles/21334461140375-Using-Apps-on-Discord'],
 ['telegram','待开通','这次打开 Telegram Web 时需要扫码登录，尚未配置机器人。需注册机器人。Mini App 可校验平台签名，普通网页需要另配 Telegram 登录。用户需有可见的头像。','Mini App 签名，或 openid profile','https://core.telegram.org/bots/webapps#validating-data-for-third-party-use','https://core.telegram.org/bots/telegram-login'],
 ['wechat','待开通','浏览器安全策略拦截了公众平台入口，尚未核实账号权限。需具有网页授权能力的公众号并配置授权域名。优先取 headimgurl 的大图。','snsapi_userinfo','https://developers.weixin.qq.com/doc/offiaccount/OA_Web_Apps/Wechat_webpage_authorization.html'],
 ['qq','待开通','QQ 互联显示登录入口，未进入应用配置页。需 QQ 互联网站应用。常见头像只有 100×100，大图不一定可用。过小会停止，避免放大后冒充高清图。','get_user_info','https://wiki.connect.qq.com/get_user_info'],
 ['facebook','待开通','这次访问应用列表时显示页面不存在，未核实账号权限。需开通 Facebook Login。只接受当前账号的头像，拒绝接口标记的默认剪影。','public_profile','https://developers.facebook.com/docs/graph-api/reference/profile-picture-source/'],
 ['tiktok','待开通','这次打开了开发者首页，未进入应用配置页。需 TikTok Login Kit、用户资料权限和登记的静态回调地址。优先取 avatar_large_url。','user.info.basic','https://developers.tiktok.com/doc/tiktok-api-v2-get-user-info/'],
 ['douyin','待开通','这次打开了开放平台首页，未进入应用配置页。需抖音开放平台应用和用户信息权限。核对授权账号与资料的 open_id。','user_info','https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/account-permission/get-account-open-info'],
 ['xhs','待小程序','小程序平台显示登录入口，未进入应用配置页。需小程序、合法域名及真机验证。普通分享网址不能读取头像。原生按钮返回的未签名选图会另行标注。','原生 getUserInfo','https://miniapp.xiaohongshu.com/doc/DC938602','https://miniapp.xiaohongshu.com/doc/DC004942'],
];
if(rows.length!==8||new Set(rows.map(row=>row[0])).size!==8||rows.some(row=>!platforms[row[0]]))throw Error('platform check');
const a=(url,name)=>'<a rel="noreferrer noopener" target="_blank" href="'+url+'">'+name+'</a>';
const choices={
 "telegram": "输入公开的 @用户名或 t.me 主页链接。",
 "wechat": "点「我」→ 头像 → 再点头像 → 右上角「···」保存图片，回到工坊选原图。",
 "qq": "输入 QQ 号试取公开头像。若图片模糊，选相册原图。",
 "facebook": "打开个人主页保存头像大图，再回工坊选图。",
 "tiktok": "输入 @用户名或粘贴个人主页链接。",
 "douyin": "从「我」打开头像大图，保存后选取。",
 "xhs": "从「我」打开头像，保存大图后选取。"
};
const order=['discord', 'telegram', 'wechat', 'douyin', 'xhs', 'tiktok', 'facebook', 'qq'];
if(new Set(order).size!==rows.length || rows.some(([p])=>!order.includes(p))) throw Error('ordering');
rows.sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]));
const cards=rows.map(([p,status,note,scope,ref,second],i)=>{
 let uri=home+'?via='+p;
 if(p==='discord')uri=home;
 if(p==='tiktok')uri=home+'index.html';
 let detail=p==='xhs'?'小程序请求地址 <code>'+home+'xhs.php</code>':'网页回调 <code>'+uri+'</code>';
 if(p==='telegram')detail+='<br>Mini App 入口 <code>'+home+'</code>';
 const available=p==='discord',lookup=Boolean(platforms[p].lookup);
 const state=available?status:lookup?'可试查公开头像':'手动选图';
 const intro=available?note:choices[p];
 if(!intro)throw Error(p+' description');
 const why=available?'':note+'<br>';
 const action=p==='discord'?'用 Discord 头像试戴':lookup?'打开查询页':'打开选图页';
 return '<article id="p-'+p+'"><div><h3>'+platforms[p].name+'</h3><span class="s'+i+'">'+state+'</span></div><div><p>'+intro+'</p>'+a(home+(available?'?connect=':'?from=')+p,action+' ↗')+'<details><summary>'+(available?'查看权限和文档':'为什么还不能自动获取')+'</summary><div>'+why+'接入所需权限或方式　'+scope+'<br>'+detail+(detail?'<br>':'')+'来源标记 <code>?from='+p+'</code>　'+a(ref,'平台文档')+(second?'　'+a(second,'补充文档'):'')+'</div></details></div></article>';
}).join('\n');
fs.writeFileSync('../docs/头像接入进度.html',fs.readFileSync('report-template.html','utf8').replace('<!--rows-->',cards));
