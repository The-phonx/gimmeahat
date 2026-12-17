# 圣诞帽工坊

双击 [正式版](dist/SantaStudio.html) 就能在本地试戴。需要测试布料和自碰撞时，打开 [物理测试版](dist/SantaStudio-beta.html)。

[正式版](https://dazezhang.com/santa/) · [常规测试](https://dazezhang.com/santa/test/) · [实验版](https://dazezhang.com/santa/test/beta.html) · [头像接入进度](docs/头像接入进度.html)

正式版采用常规测试版的固定头型和编辑器，直接选图及保存 PNG。正式站沿用原有草稿，保留[导入页](https://dazezhang.com/santa/?import)和 [Discord 授权入口](https://dazezhang.com/santa/?connect=discord)。实验功能与测试导航仅在测试目录提供。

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

[性能对照和复测方法](docs/editor-performance.md) 记录了首次反馈、精细画面完成和保存的耗时。正式版和网站支持后台精绘。浏览器禁用 Worker 时会回退到本地同步渲染。

## 发布与备份

网站运行需要 PHP 和服务器私有配置。用正式发布标签的源码运行 node build.cjs 生成 dist/web。release 下的网站包和校验文件保存旧版，用于回溯。维护工具及小程序在 [维护包](release/SantaStudio-platforms.zip)，详见 [维护说明](docs/maintenance/README.md)。维护包内的 status.html 对应 docs/头像接入进度.html。

[完整原目录](archive/original/) 保留了原 work 与 outputs 的相对路径，包含旧版本、浏览器测试配置、日志和临时文件。仅供本机回溯，不要整包上传。原文件校验记录见 [manifest.json](archive/manifest.json)。日常构建不依赖归档。

正式站没有示例头像。打开时自动恢复本机草稿，没有草稿时直接选图。独立 HTML 保留原始示例头像，网站测试页保留示例小熊。

## Git 与手机测试

[常规测试](https://dazezhang.com/santa/test/) · [实验测试](https://dazezhang.com/santa/test/beta.html)

手机打开即进入编辑器。顶部可切换版本。常规版保留固定头型，实验版有自动轮廓、手动头模与物理模拟。两个页面只使用本机照片和示例小熊，独立保存草稿。网址公开可访问，带有禁止索引标记。网站根目录没有 Git 仓库。

项目以 [The-phonx/gimmeahat](https://github.com/The-phonx/gimmeahat) 的 main 为协作基线。初始提交为 3f5311b。各对话共用工作目录，先核对状态，只提交本次修改。推送不会自动部署。正式发布使用 prod/ 开头的 Git 标签，测试发布使用 test/ 开头的标签。正式版回归运行 playwright-cli run-code --filename tests/production.js，比对常规测试页与本地网站构建，覆盖触屏选图、随机、保存、草稿和旧入口。

1. 运行 node build.cjs 并测试改动。提交后运行 node tools/test-site.cjs，可从 HEAD 重建两页到 output/test-site 下以提交号命名的目录。
2. 有测试发布任务时，总控在干净的 main 上运行 node tools/test-site.cjs --publish。命令使用本机已配置的 PuTTY 会话，只向服务器传送两份静态 HTML，校验后一次切换 test 链接，并比对 HTTPS 响应。不会上传仓库、临时输出或 PHP。
3. 在新的 Playwright CLI 会话中运行 playwright-cli run-code --filename tests/test-site.js。确认两个页面的 santa-test-commit 元数据与 git rev-parse HEAD 一致，检查切换、导入、随机、导出、实验头模和草稿恢复。验证通过后用 git tag test/加短提交号标记该次测试发布。
4. 服务器保留已部署的版本，位于 /var/www/santa-studio-test/提交号。需要回退时，先核对目标版本的两份 HTML 校验值，再将 /var/www/dazezhang.com/santa/test 符号链接原子切回该目录。复核两个公网地址和正式首页校验值。
