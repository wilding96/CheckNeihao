# Codex 编辑验证规范

每次修改 Vue/TS 文件后，必须执行以下验证步骤，确保代码无语法错误：

## 通用检查
1. **花括号平衡**: `{` 和 `}` 数量必须相等
2. **圆括号平衡**: `(` 和 `)` 数量必须相等
3. **方括号平衡**: `[` 和 `]` 数量必须相等

## Vue 文件专项检查
1. 每对 `<template>` 必须有对应的 `</template>`
2. 每对 `<script>` 必须有对应的 `</script>`
3. 每对 `<style>` 必须有对应的 `</style>`
4. 检查是否有重复的 `} else {` 模式（常见 bug）
5. 检查 `onLoad` 中的 `if/else` 结构是否正确闭合

## 样式检查
1. 检查是否有遗留的 `border-left-color` 孤行
2. 检查是否有未闭合的 CSS 块
3. 检查 `::before`/`::after` 伪元素是否在预期位置

## 验证命令
```powershell
# 基本语法验证
node -e "
const files = [
  'src/pages/home/index.vue',
  'src/pages/quiz/index.vue',
  'src/pages/result/index.vue'
];
files.forEach(f => {
  const content = require('fs').readFileSync(f, 'utf8');
  const opens = (content.match(/\{/g) || []).length;
  const closes = (content.match(/\}/g) || []).length;
  const prensO = (content.match(/\(/g) || []).length;
  const prensC = (content.match(/\)/g) || []).length;

  // Check template/script/style tags
  const tmpl = (content.match(/<template>/g) || []).length === (content.match(/<\/template>/g) || []).length;
  const scrp = (content.match(/<script/g) || []).length === (content.match(/<\/script>/g) || []).length;

  console.log(f + ': ' +
    (opens === closes ? '✓ braces' : '✗ braces(' + opens + '/' + closes + ')') + ' ' +
    (prensO === prensC ? '✓ parens' : '✗ parens') + ' ' +
    (tmpl ? '✓ template' : '✗ template') + ' ' +
    (scrp ? '✓ script' : '✗ script'));
});
"

# Type check
npm run type-check
```

## 常见修复模式
- 重复 `} else {` → 删掉多余的
- CSS 多 `}` → 检查 CSS 块闭合
- 元素未定义 → 确认 import 和 computed 定义
- 模板语法错误 → 检查 `:class`、`v-if` 等绑定是否正确
