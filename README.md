# Gimme a Hat · 圣诞帽工坊

给头像戴一顶能转向、能换画风的 3D 圣诞帽。在浏览器里选张图就能开始，不用注册。

**[在线试戴](https://hat.dazezhang.com/)**　·　[在 B 站看演示](https://www.bilibili.com/video/BV1PGSKzAE8G/)　·　[在 X 看演示](https://x.com/DazezzzEX/status/2135236792949567937)

<a href="https://hat.dazezhang.com/"><img src="src/web/preview.png" width="220" alt="戴着红白圣诞帽的小熊，点击在线试戴"></a>

## 给头像戴帽子

1. **选图。** 从相册或电脑选一张图片。需要裁剪时，拖动选框和四角，留下想要的部分。
2. **试戴。** 拖动帽子，让白边贴着额头。手机上用双指缩放、旋转，电脑上拖动画布里的手柄。头像微微抬头时，试试「转向与俯仰」。
3. **换画风。** 照片可以试试毛绒，插画可以试试卡通或平面。点随机，看看不同的帽身、褶皱和打光。
4. **保存。** 电脑上先预览再下载 PNG。手机上可以从系统分享面板存图，取消分享后也可以长按预览图保存。

**帽子太清晰，和老表情包不搭？** 试试「包浆」里的「自动匹配」，让帽子的压缩质感更接近原图。

## 关于这个项目

我想解决的是一件小事。每年给头像加圣诞帽，最费劲的往往是找到一顶角度刚好、画风也合适的帽子。所以我把帽子做成了可以转动的 3D 模型。调好位置后，还能在同一个角度下比较几种画风。

**AI 使用声明**　我是 [The-phonx](https://github.com/The-phonx)，负责产品构思、交互设计取舍和效果验收。开发过程中大量使用了 OpenAI Codex，工作包括方案讨论、代码编写、调试、自动化测试和文档整理。试戴时，帽子由浏览器根据模型和参数绘制，编辑器不会把你的照片交给生成式 AI 重绘。

### 图片与隐私

- **本地选图**时，裁剪、试戴和 PNG 导出都在浏览器里完成。浏览器会尝试在本机保存最近一张图片和编辑进度。在共用设备上，用完请点「清除本机草稿」。
- 草稿跟随当前浏览器和站点。[原网址](https://dazezhang.com/santa/)仍然可用，但它和新域名的草稿互不相通。换设备或清理浏览器数据前，请先导出图片。
- **从社交平台导入**时，网站服务器和相应平台会处理授权或头像请求。部分流程会跳转到原网址。只想在本机编辑，可以直接选图。

### 作品与素材

请使用自己拥有或获准使用的图片。示例、参考图、角色和平台标识的权利归各自权利人所有。这个项目由个人独立维护，与所列平台及角色权利方没有官方合作关系。

仓库目前没有附带开源许可证。公开源码供查阅，未对代码和素材作统一的再发布或商用授权。如需复用，请先确认相应授权。

[反馈问题或提出建议](https://github.com/The-phonx/gimmeahat/issues)时，请附上设备、浏览器和复现步骤。Issue 是公开的，请勿贴出私人头像、授权回调链接、验证码或密钥。

## 在本地运行

从仓库根目录执行以下命令。已用 Node.js 24 验证，无需安装 npm 依赖。

```sh
node build.cjs
```

构建完成后，双击 `dist/SantaStudio.html` 即可离线试戴。想试布料和自碰撞，打开 `dist/SantaStudio-beta.html`。这两个文件由本地构建生成，独立版自带示例头像。社交平台授权需要网站后端。

| 在线入口 | 用途 |
| --- | --- |
| [正式版](https://hat.dazezhang.com/) | 日常试戴和保存头像 |
| [常规测试](https://dazezhang.com/santa/test/) | 体验开发中的改动 |
| [实验版](https://dazezhang.com/santa/test/beta.html) | 测试自动轮廓、可调头模和布料物理 |

## 开发资料

| 路径 | 内容 |
| --- | --- |
| [src/studio](src/studio/) | 3D 模型、材质、光照、手势、渲染和导出 |
| [src/web](src/web/) | 网页入口、裁剪、头像授权与 PHP 接口 |
| [src/miniapp](src/miniapp/) | 小红书小程序原型，尚未发布 |
| [tests](tests/) | 编辑器、布料、平台识别和授权回归检查 |
| [docs](docs/) | [性能对照](docs/editor-performance.md)、[后端配置](docs/maintenance/README.md)和[历史接入记录](docs/头像接入进度.html) |
| [assets](assets/) · [archive](archive/) · [release](release/) | 示例与参考图、早期原型、历史版本及校验文件 |

<details>
<summary>展开构建、测试和发布说明（维护者）</summary>

### 本地检查

```sh
node tests/platforms.cjs
node tests/qaCloth.cjs 0
```

这两条命令分别检查平台识别和一个布料场景。`node tests/verify-release.cjs` 用来比对历史归档，当前开发版本的输出可能与归档不同。PHP 接口模拟检查可在具备所需扩展的 PHP 8.3 环境运行 `php tests/verify.php` 和 `php tests/verify-providers.php`。更新接入记录时，编辑 [生成脚本和模板](tools/)，再运行 `node tools/report.cjs`。

三个网页共用 `src/web/build.cjs` 和 `src/studio`，包括后台精绘、WebGL 旋转和换帽预计算。浏览器禁用 Worker 时会回退到同步渲染。常规版使用 `static.js`，实验版另用 `physics.js` 和 `beta-motion.js`。

### 网站与版本

用正式发布标签的源码运行 `node build.cjs` 可生成 `dist/web`、`dist/test/index.html` 和 `dist/test/beta.html`。此命令不会上传文件或改写历史归档。[维护包](release/SantaStudio-platforms.zip)和网站压缩包是历史快照。完整原目录和校验清单只在维护者本机保存，构建不依赖它们。

日常开发只发布到常规测试。正式站和实验版保持上次发布，等用户指定再更新。两个测试页通过各自的网址直接打开，页面内不显示版本切换，三个页面的草稿互相隔离。头像入口和接口共用，Discord 和 Telegram 授权使用已注册的正式回调。测试页通过同一标签页内的 state 匹配返回发起版本，无法匹配时由正式页处理。常规版保留固定头型，实验版有自动轮廓、手动头模与物理模拟。测试网址公开可访问，带有禁止索引标记。

项目以 [The-phonx/gimmeahat](https://github.com/The-phonx/gimmeahat) 的 main 为协作基线。各对话共用工作目录，先核对状态，只提交本次修改。GitHub 推送与部署分开。

### 正式发布的完成条件

发布前固定已验证的提交，用该提交的 Git 归档构建正式版。备份旧版，部署并复测公网后，给该提交打本地标签 `git tag prod/<短提交号> <完整提交号>`。即使期间有其他对话提交，也始终使用已部署的提交号。

运行 `node tools/finish-production.cjs prod/<短提交号> --sync`。它从标签重新构建并比对公网首页，按需将该提交和标签一起推送至 GitHub，随后再次核验公网和远端。若远端 main 已领先且包含发布提交，则保留较新的 main。省略 `--sync` 可单独核验。工具不会部署网页或推送其他开发中的提交。

只有公网复测、GitHub main 包含发布提交、远端标签匹配三项都通过，才报告发布完成。任一步失败时，分别说明网站和 GitHub 的实际状态，保留发布提交号继续处理。

### 构建与测试页

1. 先运行 node build.cjs 和相关回归。用 playwright-cli run-code --filename tests/production.js 对比本地正式版和常规测试页的入口、控件、换帽、下载和草稿恢复。用同一命令运行 tests/desktop-preview.js 检查三类导出、tests/channel-auth.js 模拟授权回跳、tests/channel-perf.js 检查三页的加速与预览耗时。
2. 本机仓库已配置 git config --local core.hooksPath .githooks。main 的 post-commit 和 post-merge 会执行 node tools/test-site.cjs --preview，只从 HEAD 构建常规页并公开部署。保存文件、暂存、其他分支和单独推送都不会触发。新克隆需要单独启用钩子并配置本机 PuTTY 会话、Node.js、tar 和 curl.exe。
3. 自动发布只上传常规页 HTML，沿用线上实验页。构建和校验后原子切换目录，再比对 HTTPS 返回的字节。提交成功不代表部署成功。查看终端 Verified 和 output/test-site/publish.log，失败可在网络恢复后重试 node tools/test-site.cjs --preview。单独运行 node tools/test-site.cjs 只在本地从提交重建两页。
4. 用户要求更新实验版时才运行 node tools/test-site.cjs --publish，让两个测试页对齐到同一次提交。用 playwright-cli run-code --filename tests/test-site.js 检查两个独立网址、导入、随机、导出、实验头模和草稿。每页的 santa-test-commit 标记实际提交，日常可不同。双页发布使用 test/ 标签，正式版另行手动发布并使用 prod/ 标签。
5. 服务器版本保存在 /var/www/santa-studio-test/ 下，目录名为常规提交号加连字符和实验页 SHA-256，早期目录只含提交号。回退前先核对两份文件，原子切回 /var/www/dazezhang.com/santa/test 链接后复核两个公网地址和正式首页校验值。
6. 发布脚本在切换前生成并校验常规页 index.html.gz。主站 HTTPS 的 Nginx 配置仅在 `location = /santa/test/index.html` 内启用 `gzip_static on;` 和 `gzip_vary on;`，直接访问对应 .gz 路径返回 404。旧版本缺少压缩文件时仍可动态压缩。核验预压缩是否生效时，用 `curl.exe -fsS -H "Accept-Encoding: gzip" https://dazezhang.com/santa/test/ -o output/preview.gz` 保存原始响应，比较其 SHA-256 与服务器 index.html.gz。

</details>
