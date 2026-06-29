# Self-Test: 代码后验证技能

每次 Codex 修改 Vue/TS 文件后，自动运行此技能验证代码无语法错误。

## 触发条件
- 完成对 `src/pages/` 或 `src/data/` 下文件的编辑后
- 完成 `<script>` / `<style>` 代码块修改后
- 在「完成」或「提交」之前

## 验证步骤

### 1. 括号平衡检查
运行以下命令检查所有 Vue 文件的花括号和圆括号平衡：

```powershell
$node = "C:\nvm4w\nodejs\node.exe"
& $node F:\我的南京\check-neihao\verify.mjs
```

预期输出：全部显示 `OK`，无 `NG`。

### 2. 手动检查项
- [ ] 是否有重复的 `} else {` 模式？
- [ ] 是否有孤立的 `border-left-color:` CSS 属性？
- [ ] `<template>`、`<script>`、`</template>`、`</script>` 是否成对出现？
- [ ] `@touchstart` 是否同时有 `@mousedown` 配对（H5 兼容）？
- [ ] CSS `::before` / `::after` 伪元素是否在各浏览器兼容？

### 3. 编译验证
```powershell
# 触发 Vite 重新编译（修改文件时间戳）
$path = "F:\我的南京\check-neihao\src\pages\result\index.vue"
(Get-Content $path -Raw) | Set-Content $path -Encoding UTF8
Start-Sleep -Seconds 3

# 检查 dev server 是否有错误
Get-Content "F:\我的南京\check-neihao\dev-err.log" -Tail 5 -ErrorAction SilentlyContinue
```

### 4. 已知常见错误对照表

| 症状 | 原因 | 修复 |
|------|------|------|
| `Unexpected token` @ touchstart | `@touchmove.prevent` 无 handler 在 Vue 3 中不兼容 | 添加空 handler 或移除 `.prevent` |
| `Invalid end tag` | `<view>` 和 `</view>` 数量不匹配 | 使用 verify.mjs 检查括号平衡 |
| `ringDeg is not a function` | CSS 变量绑定 `--ring-deg` 与 Vue 模板编译冲突 | 改用 JS computed 直接返回 style 对象 |
| `Unclosed block` | CSS 规则多 `}` 或少 `}` | 检查 .fw-ring 等新增 CSS 块 |
| `(intermediate value).xxx` | template 引用了未定义的变量/函数 | 确认 import 和 `computed`/`ref` 定义 |

## 验证脚本
本 skill 依赖项目根目录的 `verify.mjs` 脚本。
