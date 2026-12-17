# 谁点开，谁试戴

19 个社交平台的原生分享入口调查 · 2026 年 12 月 16 日

甲分享一个帽子样式，乙和丙打开同一条消息。乙要看到乙的头像，丙要看到丙的头像。以下只讨论在平台 App 内已经登录、首次使用工坊的访客。打开链接后再点一次允许即为上限。选账号、先点「使用头像」、加入频道、再点一次机器人回复都计入操作次数。普通网页另走登录授权的结果单独统计。

**调查结论**　最值得先验证的是 Telegram 和 LINE。Discord Activity 有原生入口，需验证启动步骤。微信服务号和抖音应用内网页可作为补充。所有原生入口均需实机验收。本站已有的 Discord 网页验证与 Activity 分开计算。

## 优先验证的五个平台

| 平台 | 用户实际打开什么 | 如何获得点击者头像 | 关键限制与验证点 |
|---|---|---|---|
| Telegram | 聊天中的完整 Mini App 链接，形如 `t.me/机器人名/应用名?startapp=样式码` | 验证启动数据后读取 user.photo_url。若有权访问，可再看同一张头像的最大尺寸。 | 首开可能确认一次。文字内嵌链接或按钮可能每次都确认。隐私设置可隐藏头像。不要把群头像当用户头像。[启动与头像](https://core.telegram.org/bots/webapps#webappuser) · [打开确认](https://core.telegram.org/api/bots/webapps) · [尺寸](https://core.telegram.org/bots/api#userprofilephotos) |
| LINE | 聊天里的 `liff.line.me/应用ID` | LIFF 在内置页面沿用账号，请求 profile，服务端校验令牌后获取 pictureUrl。 | 首次同意，授权仍有效时有机会直达。无需发消息权限。用无缩略图后缀的地址，实测像素。外部浏览器可能重新登录。[打开流程](https://developers.line.biz/en/docs/liff/opening-liff-app/) · [用户资料](https://developers.line.biz/en/docs/liff/using-user-profile/) · [头像地址](https://developers.line.biz/en/reference/line-login/#get-user-profile) |
| Discord | Activity 链接或活动邀请 | 在 Discord 内运行编辑器，经 Embedded App SDK 申请 identify 并认证当前用户。 | referrer_id 代表邀请人。要检查手机是否多出选择频道或加入活动这一步。现有网页授权的测试不能代替这项测试。[分享](https://github.com/discord/discord-api-docs/blob/main/developers/activities/development-guides/growth-and-referrals.mdx) · [授权](https://github.com/discord/discord-api-docs/blob/main/developers/activities/building-an-activity.mdx) |
| 微信 | 微信内服务号网页 | 具有相应权限的服务号配置域名，用户同意 snsapi_userinfo 后读取 headimgurl。官方列出的 0 档是 640×640。 | snsapi_base 只给标识。授权发起不规范可能进入快照页，虚拟账号不应进入编辑。小程序 chooseAvatar 需要用户选图。[网页授权](https://developers.weixin.qq.com/doc/service/guide/h5/auth.html) · [小程序选头像](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/userProfile.html) |
| 抖音 | 抖音内打开的已接入网站应用 | 网页通过 showOpenAuth 调起半屏授权，请求 user_info。 | 须有清晰的用途提示或用户主动操作。需确认分享入口能否直接承接半屏授权。如需再点按钮，按超出一步处理。小程序 getUserProfile 必须由点击触发且每次弹窗。[半屏授权](https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/sdk/web-app/js/js-bridge/call-user-permission-page) · [授权规范](https://developer.open-douyin.com/docs/resource/zh-CN/dop/ability/opensdk/user-authorization/solution) · [小程序](https://developer.open-douyin.com/docs/resource/zh-CN/mini-app/develop/api/open-interface/user-information/tt-get-user-profile) |

## 有相关能力，但操作、画质或适用人群受限

| 平台 | 入口与可取得的数据 | 未达到目标的原因 |
|---|---|---|
| Reddit | [Devvit 互动帖](https://developers.reddit.com/docs/api/public-api/classes/RedditClient)能识别登录的阅读者，可取 [Snoovatar](https://developers.reddit.com/docs/api/public-api/classes/User)。 | 有人只上传了普通照片。这个接口可能返回空。要先取得明确同意，在帖内处理，不能把可识别头像直接发往本站。[平台规则](https://developers.reddit.com/docs/devvit_rules) |
| 小红书 | 小程序通过 [原生按钮](https://miniapp.xiaohongshu.com/doc/DC938602)请求用户信息。 | [直接读取接口](https://miniapp.xiaohongshu.com/doc/DC004942)不支持。需测试点击按钮后是否还有资料授权弹窗，以及实际头像是否与当前账号一致。 |
| QQ | QQ 互联有[登录用户头像](https://wiki.connect.qq.com/get_user_info)。 | 文档中的 QQ 头像为 40 或 100 像素，100 也未必有。未核实能通过 QQ 小程序分享获得符合本站画质要求的照片。 |
| Instagram | [专业账号私信接口](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api/user-profile/)在用户主动发消息、点开场问题或常驻菜单后，可返回对话者的 profile_pic。 | 普通访客也可能由此取得头像。只点好友分享的链接不产生该权限。若机器人回复编辑链接，还需再点。照片可能为空，网址有时效。 |
| Facebook | [Messenger](https://developers.facebook.com/docs/messenger-platform/identity/user-profile/)有主页对话者头像，需相应高级访问权限。 | 公开帖子或好友转发网址未提供同等能力。需另行互动或走 Facebook Login。 |
| TikTok | [Mini Games 静默登录](https://developers.tiktok.com/docs/en/silent-login)可识别账号，头像需 [user.info.basic](https://developers.tiktok.com/docs/en/tiktok-api-v2-get-user-info/)。 | [短剧](https://developers.tiktok.com/docs/en/minis-overview)和小游戏的开放能力不能直接套用到头像工具。未核实本产品可进入适用类目。 |
| 微博 | [早期轻应用资料](https://global.php.cn/zh/php/php-Light-application-development-guide.html)曾描述自动传入授权信息。 | 未核实现在能否新建同类应用。现有[用户资料接口](https://open.weibo.com/wiki/2/users/show)需要授权凭据。 |

## 未找到把打开者身份交给本编辑器的原生分享入口

| 平台 | 核实结果 |
|---|---|
| Bluesky | [分享意图链接](https://docs.bsky.app/docs/advanced-guides/intent-links)没有提供阅读者身份。[授权流程](https://atproto.com/blog/oauth-improvements)仍可能要求选择账号。 |
| X | [本人资料](https://docs.x.com/x-api/users/get-my-user)依赖用户授权。普通帖子链接未发现可替代入口。 |
| Threads | [官方授权流程](https://developers.facebook.com/docs/threads/get-started/get-access-tokens-and-permissions/)要求 threads_basic。未发现从分享帖直接获得阅读者头像的入口。 |
| B 站 | [公开资料接口](https://open.bilibili.com/doc/4/feb66f99-7d87-c206-00e7-d84164cd701c)读取已授权用户。分享视频的 UP 主身份无法确定观看者。 |
| YouTube | [本人频道查询](https://developers.google.com/youtube/v3/docs/channels/list)需要本人授权。视频链接只能确定内容，无法确定观看者使用的频道。 |
| GitHub | [当前用户资料](https://docs.github.com/en/rest/users/users#get-the-authenticated-user)需要账号凭据。已登录浏览器可另试网页 OAuth。 |
| WhatsApp | [商业消息回调](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/)可提供发消息者名称和标识，未找到打开链接者的个人头像字段。 |

## 第一轮真机验收

1. 甲发送同一条原生入口给乙和丙。链接只带帽子样式，不能复用甲的授权码、用户标识或头像地址。两名接收者的头像应有明显区别。
2. 用未授权过工坊的账号，分别在 iOS 和 Android 点开。记录授权前后所有点击、是否切到浏览器、第一帧出现的是谁。首次超过一次就单独标记。
3. 同一账号再开一次，记录是否零操作。换账号后重开旧消息，检查是否错误显示上一个用户的头像。
4. 用已知尺寸的清晰测试头像，记录平台给出的最大图、实际解码宽高和最终导出宽高。与平台直接下载版本逐张对照。本站短边 200 像素只代表最低接收标准。
5. 覆盖隐藏头像、无头像、拒绝授权、撤回授权、低清缩略图和外部浏览器。不能确认身份或画质时立即显示选图入口，不能冒用之前记住的头像。
