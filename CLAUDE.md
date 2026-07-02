# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ 最高优先级规则

**每次回复必须以「[冷老师]」开头。** 这是用户识别 AI 是否脱离控制的标志，不可省略。

## Project Overview

**NEI HAO** — 内耗检测器 / 赛博解压工具。一个基于 uni-app (Vue 3 + TypeScript) 的趣味问答小程序，通过职场、学校、家庭、生活四个场景的选择题，评估用户的精神内耗程度，并通过长按"释放器"交互展示治愈海报。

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
├── pages.json                 # 路由配置 (3 pages)
├── manifest.json              # uni-app 配置 (appid, 平台设置)
├── env.d.ts                   # 类型声明 (图片模块声明)
├── uni.scss                   # 全局样式变量
├── pages/
│   ├── home/index.vue         # 首页 — 场景选择卡片 (work/school/family/life)
│   ├── quiz/index.vue         # 答题页 — 逐题作答 + 整蛊动效 + 反馈
│   └── result/index.vue       # 结果页 — 计分 + 长按释放器 + 治愈海报
├── components/
│   ├── release-poster.vue     # 释放器海报组件 (带猫咪SVG/五彩纸屑/二维码)
│   └── release-machine.vue    # 3种随机释放机制 (篝火/泡泡纸/水槽)
├── data/
│   ├── questions.json         # 全部题库数据 (4个场景, 每题3个选项含评分)
│   └── release-themes.ts      # 释放器主题配置 (6种主题风格/猫咪/文案/脚注)
├── composables/
│   └── use-release.ts         # 随机组合生成器 (主题/猫/文案/脚注随机选取)
└── static/
    ├── erweima.jpg            # 海报二维码
    └── cats/                  # 4款猫咪SVG
```

## Architecture Notes

- **3 页路由**：home → quiz → result，通过 `uni.navigateTo` 跳转，结果页使用 `uni.setStorageSync` 传递数据
- **题库与逻辑分离**：questions.json 纯数据，release-themes.ts 纯配置，quiz/result 页面各自读取
- **评分规则**：每题选项 A/B/C 对应 25-30 / 12-15 / 8 分，最终百分比 = 累积分 / (题目数 × 30) × 100
- **释放器机制**：结果页分数 > 0 时显示长按组件，>= 1 次选择过选项A才可触发，长按 2s 经过 3 阶段后分数归零，展示治愈海报
- **整蛊动效**：答题页选项 A 首次点击有 8 种随机整蛊动画（晃动/飞走/加载条卡住等），第二次点击才确认选择
- **设计风格**：极简黑白色系，粗边框 + 阴影"赛博印刷风"，无 UI 框架，纯手写 CSS
- **纯前端项目**，无后端 API，无测试框架
