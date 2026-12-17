# 圣诞帽工坊协作

六个专题对话和总控共用这个项目目录。开始前查看 git status -sb 和 git log -3 --oneline，保留其他对话未提交的工作。只暂存本次修改，文件有交叉改动时按块选择。完成后说明验证范围、提交号与是否已上线。

- 00 总控与发布负责跨模块整合、性能和网站测试页。01 负责帽型材质，02 负责交互导出，03 负责实验版物理。04 的头像接入保持暂停，等用户主动恢复。
- 方案 A 自动轮廓、方案 B 可调头模只在实验版验证。常规版保留固定头型。实验草稿与常规、生产草稿彼此独立。
- 编辑 src 下的源码，运行 node build.cjs 和相关回归。dist、output 与 archive/original 是本机文件。不要把服务器凭据、临时链接、浏览器数据或用户测试头像提交到 Git。
- 测试网址为 https://dazezhang.com/santa/test/ 和 https://dazezhang.com/santa/test/beta.html 。本地提交不会自动发布。发布流程见 README.md。正式站、站点私有配置和 OAuth 回调独立于测试页。
- GitHub 私有仓库为 The-phonx/gimmeahat，origin/main 为共享分支。正式站采用常规编辑器，保留 ?import 和 ?connect=discord 入口。推送与部署分开，正式版标签以 prod/ 开头。
