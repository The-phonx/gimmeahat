# 圣诞帽工坊 · 头像接入

这份维护包配合 SantaStudio-web.zip 使用。status.html 记录本次实测，展开平台名称下的说明即可查看所需权限、回调地址和文档。

## 正式站

- 网站位于 https://dazezhang.com/santa/ 。网站压缩包内的 10 个文件对应已上线版本，校验值在 release.sha256。
- 站点使用 PHP 8.3，依赖 cURL、OpenSSL 和 Sodium。生产环境已有私有目录 /var/lib/santa-studio/、Discord 客户端编号及 32 字节随机 flow.key。网站压缩包不包含这些私有文件，更新时保留原文件。
- Discord 使用已登记的公开客户端和 PKCE，独立于 providers.json。
- 维护包和配置文件均应留在站点目录外。复部署时检查 HTTPS、回调页、服务器时间和 www-data 对私有目录的访问权限。日志中应避免记录授权回调的完整查询串。
- 普通分享网址采用 https://dazezhang.com/santa/?from=discord 这样的来源标记。识别到其他 App 时优先采用当前来源。指定授权平台使用 ?connect=discord 。两种参数都不包含用户身份，来源标签也无法代替登录。

## 已有开发者应用时

1. 按 status.html 中对应行登记回调、启用资料接口并完成所需审核。部分平台限制应用类型、允许的账号、授权域名和 API 开通范围。
2. 在私有目录外的受保护位置准备候选配置。新环境可以复制 providers.example.json。已有配置先保留原文件，再合并新条目。无需列出未使用的平台。
3. id 和 secret 使用字符串，分别对应应用编号及密钥。不同平台也称 AppID、AppKey、Client Key、Channel ID 或 Client Secret。只对本次接入的应用设置 "active" 为 true。切勿将实际凭据放进源码、聊天、网页或命令行参数。
4. 在维护包目录运行下方第一条命令，传入候选配置文件路径。只读检查工具不会请求平台，也不会输出配置值。退出码 0 仅说明本地结构通过，1 表示缺项，2 表示目录或 JSON 有误。

    php check.php /var/www/dazezhang.com/santa /受保护的路径/providers.candidate.json
    php check.php /var/www/dazezhang.com/santa

5. 核对后以文件替换方式部署到 /var/lib/santa-studio/providers.json，权限限制给服务进程。新设置随请求读取。第二条命令使用服务器现有配置，宜用站点的 PHP 运行身份执行。首次启用建议逐一验证，失败可关闭该条目的 active 或恢复原配置。

## 应用内路径

- Telegram Mini App 使用入口 https://dazezhang.com/santa/ 。填 bot_id 数字字符串以校验签名。bot_name 填不带 @ 的机器人名称，mini_name 填已登记的小程序短名，主应用留空。提供名称后分享时优先生成 t.me 链接。无需 Bot Token。独立的网页授权需另填登录服务的客户端编号和密钥。
- 小红书使用 miniapp/ 中的原生小程序源文件。需要完成小程序注册、请求合法域名和 web-view 业务域名配置、隐私声明、真机测试与平台发布。xhs 条目的 id 和 secret 在服务端填写。授权返回的取图凭据有效 60 秒。仅选图的返回会单独标识，不能计作确认了当前账号。

## 真实验收

使用已登录平台的设备，从该平台打开分享链接。最多确认一次，核对编辑器显示的来源、头像和尺寸，再核对下载文件。用同浏览器复访、换号、取消授权、无自定义头像、空白浏览器各测一次。不能拿上次的头像代替当前用户。遇到额外登录、选账号、手动选图或只到授权页时，记录为未达到本次目标。

已开启的入口也会受平台会话、账号限制和风控验证影响。接入代码、配置通过、授权页可达、真实账号走通应分别记录。
