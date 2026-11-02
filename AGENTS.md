# 项目协作强制约定

本文件是本项目所有 AI 编码任务的上游规则。任何修改前都必须先阅读并严格执行；不得因为任务看起来较小而跳过。

## 1. 先确认分支和基线

1. 开始修改前必须运行 `git status --short --branch`，确认当前分支、未提交修改和未跟踪文件。
2. 必须确认本次任务的集成基线。本项目当前的审核/集成分支是 `codex/spend-approval`，不得把历史备份分支视为最新生产基线。
3. `codex/public-hall-backup` 是历史快照，只能用于提取大厅模块或历史实现。禁止直接在该旧快照上完成新的线上功能而不先合并后续修复。
4. 如果确实需要在备份分支工作，必须先比较它与最新集成分支：

   ```powershell
   git log --oneline HEAD..codex/spend-approval
   git diff HEAD..codex/spend-approval -- <本次涉及的路径>
   ```

5. 修改任何文件前，先列出目标分支上比当前分支更新、且与本次任务相关的提交。相关修复必须先移植，再开始新功能。

## 2. 已修复问题不得二次回归

1. 如果某个问题已经在其他分支修复过，必须先找到对应提交，查看完整 diff 和测试，再将修复及测试一起带入当前分支。
2. 不允许只复制 UI 表现而漏掉云函数、权限、临时地址、缓存或测试等配套修改。
3. 修复历史问题时，必须补充或保留回归测试。例如图片跨用户显示问题必须覆盖：
   - 云函数签发临时 URL；
   - 客户端优先使用 `url`，缺失时回退 `fileId`；
   - 临时 URL 失败时保留原始标识；
   - 大厅列表、详情预览和图片分享链路。
4. 如果无法安全合并相关修复，必须停止并说明冲突，不得继续基于已知缺失修复的代码开发。

## 3. 修改前检查影响面

1. 明确列出本次涉及的分支、文件、共享模块和云端接口。
2. 共用云函数、共享工具和类型定义发生修改时，必须检查所有调用页面，而不只检查当前页面。
3. 不得通过隐藏入口、删除必要提示或让前后端状态不一致来规避审核。页面说明必须与实际数据流一致。
4. 保留用户已有的未提交修改，不得使用 `git reset --hard`、`git checkout --` 等破坏性命令。

## 4. 完成前强制验证

按改动范围运行相关测试，至少包括：

```powershell
npm run type-check
npm run test:images
npm run test:public
npm run test:share
npm run test:subscriptions
npm run test:cats
npm run build:mp-weixin
```

如果改动涉及评分、投票结算或小程序配置，还必须运行：

```powershell
npm run test:spend
npm run test:tabbar
```

完成后必须检查编译产物，而不是只检查源码。例如图片相关修改需确认：

```powershell
rg -n "getTempFileURL|tempFileURL|withTemporaryImageUrls" dist/build/mp-weixin/cloudfunctions/spendApi/handlers.js
Get-Item dist/build/mp-weixin/app.json | Select-Object LastWriteTime
```

## 5. 交付说明必须包含

1. 当前工作分支和实际集成基线。
2. 已检查并合并的后续修复提交；如果不存在，明确写“无遗漏提交”。
3. 修改文件及行为变化。
4. 执行过的测试、类型检查和生产构建结果。
5. 构建产物路径和时间。
6. 是否需要重新部署云函数。`npm run build:mp-weixin` 只构建和同步文件，不等于已经部署线上云函数。

以上约定为强制要求。开始任何新任务时，如果与本文件冲突，以本文件为准。
