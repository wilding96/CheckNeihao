# 听劝大厅 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在“听人劝”中上线匿名听劝大厅、公开发布、公共投票和举报自动隐藏。

**Architecture:** 复用现有 `spend_requests` 与投票集合，通过可见性字段区分私人和公开样本。公共浏览和投票使用独立接口，公开详情使用独立页面，避免私人邀请 token 进入公开链路。

**Tech Stack:** uni-app Vue 3、TypeScript、微信云开发、Node test runner。

### Task 1: 公开数据规则

**Files:**
- Modify: `cloudfunctions/spendApi/domain.js`
- Test: `tests/spend-domain.test.mjs`

- [ ] 写匿名代号、发布选项、公开可见性与举报阈值的失败测试。
- [ ] 运行 `npm run test:spend`，确认失败原因是函数缺失。
- [ ] 实现纯函数并导出。
- [ ] 再次运行 `npm run test:spend`。

### Task 2: 公开云函数接口

**Files:**
- Modify: `cloudfunctions/spendApi/handlers.js`
- Modify: `cloudfunctions/spendApi/index.js`

- [ ] 创建时保存可见性、分类和审核状态。
- [ ] 创建时保存 3 / 10 / 不限票数目标，并按目标或到期时间结算。
- [ ] 实现 `listPublic`、`publicDetail`、`publicVote`、`reportPublic`。
- [ ] 报告拦截重复举报，达到 3 次后隐藏。
- [ ] 保持私人 `detail` 和 `vote` 行为不变。

### Task 3: 客户端 API 与常量

**Files:**
- Modify: `src/utils/spend-cloud.ts`
- Modify: `src/utils/spend-format.ts`

- [ ] 增加公开分类、匿名代号、发布范围类型。
- [ ] 增加公开列表、详情、投票、举报客户端方法。

### Task 4: 听劝大厅列表

**Files:**
- Create: `src/components/spend-square.vue`
- Modify: `src/pages/spend/index.vue`

- [ ] 在“听人劝”增加“听劝大厅 / 我的”分段。
- [ ] 听劝大厅展示匿名头像、代号、分类、投票状态和高频理由。
- [ ] 大厅卡片显示“你投了：可以 / 你投了：再想想 / 等你投票”。
- [ ] 空态提供“发布第一条”入口。

### Task 5: 公开发布与公开详情

**Files:**
- Modify: `src/pages/spend-create/index.vue`
- Create: `src/pages/spend-public/index.vue`
- Modify: `src/pages.json`

- [ ] 提交页增加“发到听劝大厅 / 只叫朋友”和公开分类。
- [ ] 新增公开详情页，支持投票、分享、举报和“我也放一条”。

### Task 6: 回归验证

**Files:**
- Modify: `tests/page-share.test.mjs`

- [ ] 确认所有页面仍有分享配置。
- [ ] 运行 `npm run test:spend`、`npm run test:share`、`npm run test:tabbar`、`npm run type-check`。
- [ ] 运行 `npm run build:h5` 和 `npm run build:mp-weixin`。
