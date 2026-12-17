# 圣诞帽工坊

双击 [正式版](dist/SantaStudio.html) 就能在本地试戴。需要测试布料和自碰撞时，打开 [物理测试版](dist/SantaStudio-beta.html)。

[正式版](https://dazezhang.com/santa/) · [常规测试](https://dazezhang.com/santa/test/) · [实验版](https://dazezhang.com/santa/test/beta.html) · [头像接入进度](docs/头像接入进度.html)

三个网页共用同一套操作流程。换头像会回到选图页，可以返回继续编辑。手机点保存优先打开系统分享面板，可选择系统提供的存图操作。取消或无法调用时显示预览，可长按图片或下载 PNG。电脑先预览再下载。旧链接 ?import 与默认入口行为一致，已有草稿会自动恢复。正式站保留 [Discord 授权入口](https://dazezhang.com/santa/?connect=discord)。实验功能仅在实验版提供。

头像接入已暂停。保留 8 个平台的现状和测试记录。整理时实际验证过本人头像自动导入的平台只有 Discord。

## 目录

| 目录 | 内容 |
| --- | --- |
| [src/studio](src/studio/) | 编辑器、帽型、材质、手势和渲染。正式版使用 static.js，测试版使用 physics.js 和 beta-motion.js |
| [src/web](src/web/) | 网站入口、选图、头像授权和 PHP 接口 |
| [src/miniapp](src/miniapp/) | 小红书小程序源文件，尚未发布 |
| [dist](dist/) | 两个可直接打开的单文件版本和网站构建目录 web |
| [release](release/) | 整理时保留的网站包、维护包和 SHA-256 校验清单 |
| [assets](assets/) | 可达鸭示例原图、帽子素材、参考图及图集 |
| [docs](docs/) | 预览图、接入状态、维护说明和空白配置模板 |
| [tests](tests/) | 物理、平台识别、授权流程及发布文件检查 |
| [tools](tools/) | 接入进度页生成脚本和模板 |
| [archive](archive/) | 早期 2D 和 3D 版本、历史研究记录、完整原目录备份 |

## 本地构建

在本文件所在目录运行以下命令。已用 Node.js 24 验证，无需安装 npm 依赖。

~~~powershell
node build.cjs
node tests/verify-release.cjs
node tests/platforms.cjs
node tests/qaCloth.cjs 0
~~~

第一条命令重新生成 dist，依次构建正式版、测试版和网站。它不会上传文件或重写 release。第二条将生成结果和整理时保存的版本逐文件比对。修改功能后，有意产生的差异也会被报告。后两条分别检查平台识别和单个布料测试场景。

如需更新接入进度，编辑 tools/report.cjs 和对应模板，再运行 `node tools/report.cjs`。PHP 模拟检查可在具备相应扩展的 PHP 8.3 环境运行 `php tests/verify.php` 和 `php tests/verify-providers.php`。tests 下 qa8 开头的文件供 Playwright CLI 使用，qa8-live.js 会连接正式站。

## 编辑器性能

[性能对照和复测方法](docs/editor-performance.md) 记录了首次反馈、精细画面完成和保存的耗时。三个网页共用后台精绘、WebGL 旋转和下一顶帽子的预计算。实验版额外按当前姿势计算布料网格和遮挡。浏览器禁用 Worker 时会回退到本地同步渲染。

## 发布与备份

网站运行需要 PHP 和服务器私有配置。用正式发布标签的源码运行 node build.cjs 生成 dist/web。release 下的网站包和校验文件保存旧版，用于回溯。维护工具及小程序在 [维护包](release/SantaStudio-platforms.zip)，详见 [维护说明](docs/maintenance/README.md)。维护包内的 status.html 对应 docs/头像接入进度.html。

[完整原目录](archive/original/) 保留了原 work 与 outputs 的相对路径，包含旧版本、浏览器测试配置、日志和临时文件。仅供本机回溯，不要整包上传。原文件校验记录见 [manifest.json](archive/manifest.json)。日常构建不依赖归档。

三个网页共用 src/web/build.cjs 和 src/studio。没有草稿时直接选图，有草稿时恢复编辑。离线独立 HTML 保留原始示例头像。node build.cjs 还会生成 dist/test/index.html 和 dist/test/beta.html，和正式站目录 dist/web 分开。

## Git 与手机测试

[常规测试](https://dazezhang.com/santa/test/) · [实验测试](https://dazezhang.com/santa/test/beta.html)

日常开发只发布到常规测试。正式站和实验版保持上次发布，等用户指定再更新。两个测试页通过各自的网址直接打开，页面内不显示版本切换，三个页面的草稿互相隔离。头像入口和接口共用，Discord 和 Telegram 授权使用已注册的正式回调。测试页通过同一标签页内的 state 匹配返回发起版本，无法匹配时由正式页处理。常规版保留固定头型，实验版有自动轮廓、手动头模与物理模拟。测试网址公开可访问，带有禁止索引标记。

项目以 [The-phonx/gimmeahat](https://github.com/The-phonx/gimmeahat) 的 main 为协作基线。各对话共用工作目录，先核对状态，只提交本次修改。GitHub 推送与部署分开。

### 正式发布的完成条件

发布前固定已验证的提交，用该提交的 Git 归档构建正式版。备份旧版，部署并复测公网后，给该提交打本地标签 `git tag prod/<短提交号> <完整提交号>`。即使期间有其他对话提交，也始终使用已部署的提交号。

运行 `node tools/finish-production.cjs prod/<短提交号> --sync`。它从标签重新构建并比对公网首页，按需将该提交和标签一起推送至 GitHub，随后再次核验公网和远端。若远端 main 已领先且包含发布提交，则保留较新的 main。省略 `--sync` 可单独核验。工具不会部署网页或推送其他开发中的提交。

只有公网复测、GitHub main 包含发布提交、远端标签匹配三项都通过，才报告发布完成。任一步失败时，分别说明网站和 GitHub 的实际状态，保留发布提交号继续处理。

### 构建与测试页

1. 先运行 node build.cjs 和相关回归。用 playwright-cli run-code --filename tests/production.js 对比本地正式版和常规测试页的入口、控件、换帽、下载和草稿恢复。用同一命令运行 tests/desktop-preview.js 检查三类导出、tests/channel-auth.js 模拟授权回跳、tests/channel-perf.js 检查三页的加速与预览耗时。
2. 本机仓库已配置 git config --local core.hooksPath .githooks。main 的 post-commit 和 post-merge 会执行 node tools/test-site.cjs --preview，只从 HEAD 构建常规页并公开部署。保存文件、暂存、其他分支和单独推送都不会触发。新克隆需要单独启用钩子并配置本机 PuTTY 会话、Node.js、tar 和 curl.exe。
3. `node tools/test-site.cjs --preview` 只构建和发布 Preview，保留线上 Beta。用户明确要求更新 Beta 时才运行 `node tools/test-site.cjs --beta`，保留线上 Preview 和已有的预压缩文件。旧双页命令 `--publish` 已停用。两种命令都可追加 `--local` 仅在本地构建目标页，不带参数时仅在本地构建两页。
4. 两个目标分别记录提交号。发布脚本只上传目标页，在服务器校验另一页和正式首页未变，再比对目标页 HTTPS 返回的字节。查看终端 Verified 和 output/test-site/publish.log，失败时只重试原目标。用 `sh tests/test-page.sh`（Windows 使用 `wsl.exe --exec sh tests/test-page.sh`）在临时目录验证独立更新、重试和失败保护。用 `playwright-cli run-code --filename tests/test-site.js` 检查两个独立网址、导入、随机、导出、实验头模和草稿。每页的 santa-test-commit 标记实际提交，日常可不同。正式版另行手动发布并使用 prod/ 标签。
5. 服务器版本保存在 /var/www/santa-studio-test/ 下，目录名为常规提交号加连字符和实验页 SHA-256，早期目录只含提交号。回退前先核对两份文件，原子切回 /var/www/dazezhang.com/santa/test 链接后复核两个公网地址和正式首页校验值。
6. 每次发布 Preview 生成并校验 index.html.gz。主站 HTTPS 的 Nginx 配置仅在 `location = /santa/test/index.html` 内启用 `gzip_static on;` 和 `gzip_vary on;`，直接访问对应 .gz 路径返回 404。旧版本缺少压缩文件时仍可动态压缩。核验预压缩是否生效时，用 `curl.exe -fsS -H "Accept-Encoding: gzip" https://dazezhang.com/santa/test/ -o output/preview.gz` 保存原始响应，比较其 SHA-256 与服务器 index.html.gz。
