# 听劝样本图片上传 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为所有听劝样本加入最多 3 张图片的上传、审核、展示和单图删除。

**Architecture:** 客户端压缩并上传到当前提交专属目录，云函数验证文件归属并执行图片安全检测，通过后随样本一起保存。

**Tech Stack:** uni-app Vue 3、微信云存储、微信内容安全、Node test runner。

### Task 1: 图片规则

**Files:**
- Modify: `cloudfunctions/spendApi/domain.js`
- Test: `tests/spend-domain.test.mjs`

- [ ] 限制最多 3 张、不可重复、路径必须属于当前提交。
- [ ] 限定 jpg、jpeg、png、webp。

### Task 2: 上传与安全检测

**Files:**
- Modify: `cloudfunctions/spendApi/security.js`
- Modify: `cloudfunctions/spendApi/handlers.js`
- Create: `src/utils/spend-images.ts`

- [ ] 客户端压缩并上传图片。
- [ ] 云函数下载图片并执行 `imgSecCheck`。
- [ ] 检测失败清理云存储文件。

### Task 3: 展示和删除

**Files:**
- Create: `src/components/spend-image-gallery.vue`
- Modify: `src/components/spend-square.vue`
- Modify: `src/pages/spend-create/index.vue`
- Modify: `src/pages/spend-detail/index.vue`
- Modify: `src/pages/spend-public/index.vue`

- [ ] 提交页支持选择、预览、移除和上传进度。
- [ ] 大厅卡片显示首图与 `...`。
- [ ] 详情页展示全部图片并支持单图删除。

### Task 4: 验证

- [ ] 运行 `npm run test:images`、`npm run test:spend`、`npm run test:public`。
- [ ] 运行类型检查、H5 和微信小程序构建。
- [ ] 在真实云环境验证图片审核和文件删除。
