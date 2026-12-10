# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ 最高优先级规则

**每次回复必须以「带冷老师」开头。** 这是用户识别 AI 是否脱离控制的标志，不可省略。

## Project Overview

**内耗实验室** — 赛博解压工具。一个基于 uni-app (Vue 3 + TypeScript) 的趣味问答小程序，通过职场、学习、家庭、生活、恋爱五个场景的选择题，评估用户的精神内耗程度，并通过长按"释放器"交互展示治愈海报。另有"每日一题"打卡与"心情卡"每日抽卡 / 展柜功能。

## Dev Commands

- `npm run dev:h5` — 启动 H5 开发服务器
- `npm run dev:mp-weixin` — 启动微信小程序开发（打开微信开发者工具导入 `dist/dev/mp-weixin`）
- `npm run build:h5` — H5 生产构建
- `npm run build:mp-weixin` — 微信小程序生产构建
- `npm run type-check` — TypeScript 类型检查（vue-tsc --noEmit）

## Key Config

- 路径别名 `@/` 指向 `src/`
- `@dcloudio/uni-app` 提供全局 API（`uni.xxx`）和生命周期 hooks（`onLoad`, `onShareAppMessage` 等），无需显式 import
- 图片文件通过 `env.d.ts` 声明为模块，可直接 import

## Project Structure

```
src/
├── main.ts                    # 应用入口 (SSR createApp)
├── App.vue                    # 根组件 (uni-app lifecycle hooks)
├── pages.json                 # 路由与 tabBar 配置
├── manifest.json              # uni-app 配置 (appid, 平台设置)
├── env.d.ts                   # 类型声明 (图片模块声明)
├── uni.scss                   # 全局样式变量
├── pages/
│   ├── home/index.vue         # 首页 — 场景选择卡片 + 每日打卡入口
│   ├── quiz/index.vue         # 答题页 — 逐题作答 + 整蛊动效 + 反馈
│   ├── result/index.vue       # 结果页 — 计分 + 长按释放器 + 治愈海报
│   ├── daily/index.vue        # 每日一题 — 打卡 + 日历 + 连续天数
│   └── mood-card/
│       ├── index.vue          # 心情卡 — 教程双抽 / 每日单抽
│       └── gallery.vue        # 我的展柜 — 2.5D coverflow 卡架
├── components/
│   ├── result-section.vue     # 共享结果区组件（结果页/每日页共用）
│   ├── release-poster.vue     # 释放器海报组件 (带猫咪SVG/五彩纸屑/二维码)
│   ├── release-machine.vue    # 3种随机释放机制 (篝火/泡泡纸/水槽)
│   └── mood-card.vue          # 心情卡正反面（模板图 + 宠物 + 文案 + 编号）
├── data/
│   ├── questions.ts           # ⭐ 统一题库（单一数据源，见下方说明）
│   ├── release-themes.ts      # 释放器主题配置 (6种主题风格/猫咪/文案/脚注)
│   └── mood-cards.ts          # 心情卡模板与文案配置
├── composables/
│   ├── use-question-generator.ts  # 每日一题生成器（按日期确定性选题+填充模板）
│   ├── use-release.ts         # 随机组合生成器 (主题/猫/文案/脚注随机选取)
│   ├── use-mood-cards.ts      # 心情卡本地收藏 / 教程阶段 / 每日一次判定
│   └── use-unlocks.ts / use-analytics.ts
└── static/
    ├── erweima.jpg            # 海报二维码
    ├── mood-cards/            # 心情卡正面模板与卡背
    └── cats/                  # 猫咪SVG资源
```

## Architecture Notes

- **3 页路由 + 每日页**：home → quiz → result 通过 `uni.navigateTo` 跳转，结果页使用 `uni.setStorageSync` 传递数据；每日一题走 daily 页
- **⭐ 统一题库（单一数据源）**：`src/data/questions.ts` 是全部题目的唯一出处。场景题池 `scenes`（首页/答题页/结果页）和每日一题池 `dailyPool`（每日页）共用同一批题目，重叠题目只定义一份——改一次两处生效。题目可带 `tpl`（每日模板，含 `{占位符}` 词位变体），每日一题生成器按日期确定性选题并填充；无 `tpl` 的题目每日直接复用正文。`feedback`/`score` 全局共享一份
- **题库与逻辑分离**：questions.ts 纯数据，release-themes.ts 纯配置，quiz/result/daily 页面各自读取
- **评分规则**：每题选项 A/B/C 对应 25-30 / 12-15 / 8 分，最终百分比 = 累积分 / (题目数 × 30) × 100
- **释放器机制**：结果页分数 > 0 时显示长按组件，>= 1 次选择过选项A才可触发，长按 2s 经过 3 阶段后分数归零，展示治愈海报
- **整蛊动效**：答题页选项 A 首次点击有 8 种随机整蛊动画（晃动/飞走/加载条卡住等），第二次点击才确认选择
- **心情卡流程**：首次进入走两张卡的教程（普通卡 → 彩蛋卡），教程完成后按日期每天只抽一次；抽卡与答题/打卡完全解耦。收藏存本地 `neihao_mood_cards_v1`，展柜使用 CSS 3D coverflow，点击当前卡可翻到卡背
- **设计风格**：极简黑白色系，粗边框 + 阴影"赛博印刷风"，无 UI 框架，纯手写 CSS；心情卡单独使用治愈系卡面模板
- **纯前端项目**，无后端 API；使用 Node 内置 test runner 做静态/逻辑回归测试
