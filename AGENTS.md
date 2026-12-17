# 圣诞帽工坊协作

六个专题对话和总控共用这个项目目录。开始前查看 git status -sb 和 git log -3 --oneline，保留其他对话未提交的工作。只暂存本次修改，文件有交叉改动时按块选择。完成后说明验证范围、提交号与是否已上线。

- 00 总控与发布负责跨模块整合、性能和网站测试页。01 负责帽型材质，02 负责交互导出，03 负责实验版物理。04 的头像接入保持暂停，等用户主动恢复。
- 方案 A 自动轮廓、方案 B 可调头模只在实验版验证。常规版保留固定头型。实验草稿与常规、生产草稿彼此独立。
- 编辑 src 下的源码，运行 node build.cjs 和相关回归。dist、output 与 archive/original 是本机文件。不要把服务器凭据、临时链接、浏览器数据或用户测试头像提交到 Git。
- 所有后续开发默认只进入[常规测试](https://dazezhang.com/santa/test/)。各专题对话都遵循这个发布顺序。只有用户明确指定发布目标时才更新正式站或[实验版](https://dazezhang.com/santa/test/beta.html)。实验功能保持隔离，不得借常规自动发布带入正式版。
- 三个网页共用 src/web/build.cjs 与 src/studio，头像入口、交互、后台精绘、旋转预览、换帽预计算和导出只维护一套。授权共用正式回调，按发起页面返回。发布前用 tests/channel-auth.js 模拟授权往返，用 tests/channel-perf.js 验证各页实际启用加速。
- 本机 main 提交或合并会自动公开常规测试页。先本地构建、检查，再按任务提交，勿提交私密信息。核对提交输出中的 Verified 和提交号，或查看 output/test-site/publish.log。失败时重试 node tools/test-site.cjs --preview。不要为更新常规页运行 --publish，它会同时更新实验页。正式版和实验版仅在用户要求时单独发布。详见 README.md。
- 三个网页及旧链接 ?import 共用同一流程，电脑和手机保存先预览，换头像回到开幕选图页，返回时保留编辑状态。发布前验证 tests/production.js、tests/desktop-preview.js 和 tests/test-site.js 覆盖的交互。
- GitHub 私有仓库为 The-phonx/gimmeahat，origin/main 为共享分支。正式站采用常规编辑器，保留 ?connect=discord 入口。推送与部署分开，正式版标签以 prod/ 开头。
