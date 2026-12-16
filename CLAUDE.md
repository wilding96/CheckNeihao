# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ 最高优先级规则

**每次回复必须以「带冷老师」开头。** 这是用户识别 AI 是否脱离控制的标志，不可省略。

协作强制约定（分支基线、回归测试、完成前验证与交付说明）见根目录 `AGENTS.md`，修改前必须先读并遵守。

## Project Overview

**内耗实验室** — 赛博解压工具。一个基于 uni-app (Vue 3 + TypeScript) 的趣味问答小程序，通过职场、学习、家庭、生活、恋爱五个场景的选择题，评估用户的精神内耗程度，并通过长按/互动"释放器"与治愈海报完成解压。另有"每日一题"打卡、每周内耗报告、好友 PK 战书、心情卡每日抽卡 / 展柜，以及贯穿全站的今日宠物伴侣小队（猫 / 猪 / 熊）。

## Dev Commands

- `npm run dev:h5` — 启动 H5 开发服务器
- `npm run dev:mp-weixin` — 启动微信小程序开发（打开微信开发者工具导入 `dist/dev/mp-weixin`）
- `npm run build:h5` — H5 生产构建
- `npm run build:mp-weixin` — 微信小程序生产构建（并同步云函数到产物目录）
- `npm run sync:cloud` — 仅同步 `cloudfunctions/` 到构建产物
- `npm run type-check` — TypeScript 类型检查（vue-tsc --noEmit）
- `npm run test:cats` — 宠物小队与宠物组件回归（`tests/desktop-pets.test.mjs`、`tests/pet-companion-ui.test.mjs`）
- `npm run test:share` — 所有页面微信转发能力回归
- `npm run test:tabbar` — tabBar 配置回归
- `npm run test:mood` — 心情卡逻辑回归

## Key Config

- 路径别名 `@/` 指向 `src/`
- `@dcloudio/uni-app` 提供全局 API（`uni.xxx`）和生命周期 hooks（`onLoad`, `onShareAppMessage` 等），无需显式 import
- 图片文件通过 `env.d.ts` 声明为模块，可直接 import
- 用户使用 `dist/build/mp-weixin` 产物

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
│   ├── home/index.vue         # 首页 — 报头 + 场景选择 + 每日一题入口 + 宠物小队 + 好友战书
│   ├── mood-card/
│   │   ├── index.vue          # 心情卡 — 教程双抽 / 每日单抽
│   │   └── gallery.vue        # 我的展柜 — 2.5D coverflow 卡架
│   ├── daily/index.vue        # 每日一题 — 打卡 + 判词 + 奖励弹窗
│   ├── calendar/index.vue     # 打卡日历 — 连续天数 + 里程碑 + 日历组件
│   ├── weekly/index.vue       # 内耗周报 — 累计 7 天解锁后的本周报告
│   ├── quiz/index.vue         # 答题页 — 逐题作答 + 整蛊动效 + 反馈
│   ├── result/index.vue       # 结果页 — 计分 + 长按释放器 + 治愈海报
│   └── release/index.vue      # 只想释放 — 不答题直接选释放机制
├── components/
│   ├── answer-card.vue        # 共享题卡（题目 + 选项 + 宠物陪答员）
│   ├── checkin-calendar.vue   # 月历打卡记录
│   ├── mood-card.vue          # 心情卡正反面（模板图 + 宠物 + 文案 + 编号 + 彩蛋卡效果）
│   ├── pet-mascot.vue         # 宠物伴侣渲染组件（hero/badge 等变体 + 动作）
│   ├── pk-compare-card.vue    # 好友战书 PK 分数对比卡
│   ├── release-machine.vue    # 4 种释放机制（篝火/泡泡纸/水槽/摸狗狗）
│   ├── release-poster.vue     # 释放器海报组件（宠物互动/五彩纸屑/二维码）
│   ├── result-section.vue     # 共享结果区组件（结果页/每日页共用）
│   ├── reward-modal.vue       # 连续打卡奖励/里程碑弹窗
│   ├── streak-milestone.vue   # 连续打卡下一个里程碑进度
│   └── weekly-report.vue      # 本周内耗报告卡片
├── data/
│   ├── desktop-pets.ts        # 宠物伴侣：猫/猪/熊 SVG 造型、配色、表情与动作定义
│   ├── mood-cards.ts          # 心情卡模板与文案配置
│   ├── questions.ts           # ⭐ 统一题库（单一数据源，见下方说明）
│   ├── release-themes.ts      # 释放器主题配置 (6 种主题风格/文案/彩屑)
│   └── scene-colors.ts        # 五个场景配色
├── composables/
│   ├── use-analytics.ts       # 本地埋点
│   ├── use-answer-interaction.ts  # 答题交互状态机（8 种整蛊动效 + 选项 A 二次确认）
│   ├── use-mood-cards.ts      # 心情卡本地收藏 / 教程阶段 / 每日一次判定
│   ├── use-pet-companion.ts   # 今日宠物小队（猫/猪/熊 + 每日轮换主角 + SVG 缓存）
│   ├── use-question-generator.ts  # 每日一题生成器（按日期确定性选题+填充模板+打卡记录/连续天数）
│   ├── use-release.ts         # 随机组合生成器 (主题/文案随机选取)
│   ├── use-unlocks.ts         # 连续签到里程碑解锁（7/14/30 天）
│   └── use-weekly-report.ts   # 本周内耗报告（纯本地打卡数据）
├── utils/
│   ├── dev-mock.ts            # H5 开发环境 __dev 打卡数据注入工具
│   ├── reminder-cloud.ts      # 微信云函数提醒桥接（非小程序端 no-op）
│   └── subscribe-message.ts   # 微信订阅消息授权封装
└── static/
    ├── erweima.jpg            # 海报二维码
    ├── mood-cards/            # 心情卡正面模板与卡背
    └── tabbar/                # tabBar 图标
cloudfunctions/
├── addReminder/               # 登记次日打卡提醒
└── sendDailyReminder/         # 定时推送每日打卡提醒
scripts/
├── generate-tab-icons.mjs
└── sync-cloudfunctions.mjs
tests/                         # Node 内置 test runner 回归测试
```

## Architecture Notes

- **多页路由 + 双 tab**：tabBar 为 `home`（不内耗）与 `mood-card/index`（心情卡）。home → quiz → result 通过 `uni.navigateTo` 跳转，结果页使用 `uni.setStorageSync("quizResult", ...)` 传递数据；每日一题走 daily，日历/周报/心情卡展柜/只想释放各自独立页面
- **⭐ 统一题库（单一数据源）**：`src/data/questions.ts` 是全部题目的唯一出处，当前共 66 道（以 `q()` 定义数为准）。场景题池 `scenes`（首页/答题页/结果页）和每日一题池 `dailyPool`（每日页）共用同一批题目，重叠题目只定义一份——改一次两处生效。题目可带 `tpl`（每日模板，含 `{占位符}` 词位变体），每日一题生成器按日期确定性选题（场景均衡 + 洗牌袋防重复）并填充；无 `tpl` 的题目每日直接复用正文。`feedback`/`score`/人格 `personas` 全局共享一份
- **题库与逻辑分离**：`questions.ts` 纯数据，`release-themes.ts` / `desktop-pets.ts` / `scene-colors.ts` / `mood-cards.ts` 纯配置与造型工具，页面和 composables 各自读取
- **评分规则**：每题选项 A/B/C 对应 25-30 / 12-15 / 8 分，D 逃逸口 0 分；结果百分比 = 累积分 / 各题最高分之和 × 100（约等于按每题 30 分封顶计算）；每日一题直接使用单题 0-30 分展示档位
- **释放器机制**：结果页分数 > 0 时显示释放组件，至少选择过一次选项 A 才可触发；释放机制在篝火 / 泡泡纸 / 水槽 / 摸狗狗中随机，长按交互后分数归零并展示治愈海报（6 套主题 × 随机文案 × 宠物互动）
- **整蛊动效**：答题页与每日一题共用 `use-answer-interaction`，选项 A 首次点击随机触发 8 种整蛊动画（垂落/灵魂飘走/换位/加载条卡住/弹飞/躲角落/震屏/颤抖，近期不重复），第二次点击才确认选择
- **宠物伴侣**：`desktop-pets.ts` 定义猫 / 猪 / 熊三种物种的配色、表情与动作，并生成 SVG；`use-pet-companion.ts` 按日期生成固定三人小队（`neihao_daily_pet_team_v1`，当天复用、跨天更新），每天轮换一名主角。首页、答题卡、结果区与海报都通过 `pet-mascot.vue` / 今日小队统一取用，无稀有度或抽卡机制
- **每日打卡**：`use-question-generator.ts` 用 `daily_records` 记录每日作答，连续天数按相邻自然日计算，历史最长连续同理；`use-unlocks.ts` 在 7 / 14 / 30 天解锁专属主题 / MIX 混题 / 内耗大师勋章；`use-weekly-report.ts` 累计打卡满 7 天后展示周一至周日的本地周报
- **心情卡流程**：首次进入走两张卡的教程（普通卡 → 彩蛋卡），教程完成后按日期每天只抽一次；抽卡与答题/打卡解耦。卡面宠物来自当日小队（普通卡用主角、彩蛋卡用下一只），收藏存本地 `neihao_mood_cards_v1`，展柜使用 CSS 3D coverflow，点击当前卡可翻到卡背
- **提醒能力**：只有微信小程序可选订阅提醒走云函数 `addReminder` / `sendDailyReminder`；核心业务纯前端、无后端 API，数据全部保存在本地 storage；使用 Node 内置 test runner 做静态/逻辑回归测试
- **设计风格**：极简黑白色系 + 砖红点缀，粗边框 + 硬阴影"赛博印刷风"，无 UI 框架，纯手写 CSS；心情卡单独使用治愈系卡面模板
