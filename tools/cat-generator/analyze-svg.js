/**
 * SVG 猫咪分割 v6 — 基于坐标直方图 + 密度峰检测
 * 原理：沿 X/Y 轴做质心投影直方图，找自然裂缝
 */
const fs = require('fs');
const path = require('path');

const svgContent = fs.readFileSync(path.join(__dirname, 'file.svg'), 'utf-8');

// Parse
const rawPaths = [];
const regex = /<path\s+([^>]*?)\/?>/gs;
let match;
while ((match = regex.exec(svgContent)) !== null) {
  const attrsStr = match[1];
  const fillMatch = attrsStr.match(/fill="([^"]*)"/);
  const dMatch = attrsStr.match(/d\s*=\s*"([^"]*)"/s);
  if (dMatch) rawPaths.push({ fill: fillMatch ? fillMatch[1] : 'none', d: dMatch[1].trim() });
}

// Compute bbox + centroid
const pathData = rawPaths.map((p, i) => {
  const nums = p.d.match(/[-]?\d+\.?\d*/g) || [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let sumX = 0, sumY = 0;
  const n = nums.length / 2;
  for (let i = 0; i < n; i++) {
    const x = parseFloat(nums[i * 2]), y = parseFloat(nums[i * 2 + 1]);
    if (x < minX) minX = x; if (y < minY) minY = y;
    if (x > maxX) maxX = x; if (y > maxY) maxY = y;
    sumX += x; sumY += y;
  }
  return { index: i, ...p, bbox: { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, area: (maxX - minX) * (maxY - minY) }, cx: sumX / n, cy: sumY / n, n };
});

const validPaths = pathData.filter(p =>
  p.bbox.area < 1665 * 1655 * 0.06 && p.bbox.w > 2 && p.bbox.h > 2 && p.bbox.area > 4
);
console.log(`有效路径: ${validPaths.length}`);

// ===== Histogram / Density Peak Detection =====
// 用高斯核密度估计找峰值
function kdeEstimate(values, bandwidth, xMin, xMax, steps) {
  const step = (xMax - xMin) / steps;
  const result = [];
  for (let i = 0; i <= steps; i++) {
    const pos = xMin + i * step;
    let density = 0;
    for (const v of values) {
      const diff = (pos - v) / bandwidth;
      density += Math.exp(-0.5 * diff * diff);
    }
    result.push({ pos, density });
  }
  return result;
}

function findPeaks(kde, minHeight = 0) {
  const peaks = [];
  for (let i = 1; i < kde.length - 1; i++) {
    if (kde[i].density > kde[i - 1].density && kde[i].density > kde[i + 1].density) {
      if (kde[i].density > minHeight) {
        peaks.push(kde[i]);
      }
    }
  }
  peaks.sort((a, b) => b.density - a.density);
  return peaks;
}

// X-axis KDE — 更小带宽获取更多细节
const cxValues = validPaths.map(p => p.cx);
const xkde = kdeEstimate(cxValues, 50, 0, 1665, 200);
const xpeaks = findPeaks(xkde, validPaths.length * 0.0005);

console.log(`\nX 轴峰值 (${xpeaks.length}):`);
xpeaks.sort((a, b) => a.pos - b.pos).forEach((p, i) => {
  console.log(`  #${String(i+1).padStart(2)}: x=${p.pos.toFixed(1)} density=${p.density.toFixed(1)}`);
});

// Y-axis KDE — 更小带宽
const cyValues = validPaths.map(p => p.cy);
const ykde = kdeEstimate(cyValues, 50, 0, 1655, 200);
const ypeaks = findPeaks(ykde, validPaths.length * 0.0005);

console.log(`\nY 轴峰值 (${ypeaks.length}):`);
ypeaks.sort((a, b) => a.pos - b.pos).forEach((p, i) => {
  console.log(`  #${String(i+1).padStart(2)}: y=${p.pos.toFixed(1)} density=${p.density.toFixed(1)}`);
});

// ===== K-means 手动初始化 =====
// 从密度峰获取初始中心
const sortedXPeaks = xpeaks.sort((a, b) => a.pos - b.pos);
const sortedYPeaks = ypeaks.sort((a, b) => a.pos - b.pos);

// 只保留显著的峰值
const sigXPeaks = sortedXPeaks.filter(p => p.density > validPaths.length * 0.001);
const sigYPeaks = sortedYPeaks.filter(p => p.density > validPaths.length * 0.001);

console.log(`\n显著 X 峰: ${sigXPeaks.length}, 显著 Y 峰: ${sigYPeaks.length}`);
console.log(`X:`, sigXPeaks.map(p => p.pos.toFixed(0)).join(', '));
console.log(`Y:`, sigYPeaks.map(p => p.pos.toFixed(0)).join(', '));

// 生成所有可能的网格交点作为中心
const centers = [];
for (const yp of sigYPeaks) {
  for (const xp of sigXPeaks) {
    centers.push({ cx: xp.pos, cy: yp.pos });
  }
}
console.log(`候选中心: ${centers.length}`);

// Assign each path to nearest center (max 150px to be considered part of the cat)
const assignments = validPaths.map(p => {
  let bestDist = Infinity, bestIdx = -1;
  for (let i = 0; i < centers.length; i++) {
    const dx = p.cx - centers[i].cx;
    const dy = p.cy - centers[i].cy;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < bestDist && dist < 130) { bestDist = dist; bestIdx = i; }
  }
  return bestIdx;
});

// 统计每个中心分配到的路径
const centerCounts = {};
assignments.forEach((c, i) => {
  if (c < 0) return;
  centerCounts[c] = (centerCounts[c] || 0) + 1;
});

// 过滤非空中心
const activeCenters = centers
  .map((c, i) => ({ ...c, count: centerCounts[i] || 0 }))
  .filter(c => c.count >= 3)
  .sort((a, b) => a.cy - b.cy || a.cx - b.cx);

console.log(`\n活动中心 (>=3 paths): ${activeCenters.length}`);
activeCenters.forEach((c, i) => {
  console.log(`  #${String(i+1).padStart(2)}: (${c.cx.toFixed(0)}, ${c.cy.toFixed(0)}) ${c.count} paths`);
});

// ===== 整理最终聚类 =====
const clusterMap = new Map();
for (let i = 0; i < assignments.length; i++) {
  const ci = assignments[i];
  if (ci < 0) continue;
  const idx = activeCenters.findIndex(c => Math.abs(c.cx - centers[ci].cx) < 1 && Math.abs(c.cy - centers[ci].cy) < 1);
  if (idx < 0) continue;
  if (!clusterMap.has(idx)) clusterMap.set(idx, []);
  clusterMap.get(idx).push(validPaths[i]);
}

const finalClusters = [...clusterMap.entries()]
  .map(([id, items]) => {
    const mergedBBox = items.reduce((acc, p) => ({
      minX: Math.min(acc.minX, p.bbox.minX),
      minY: Math.min(acc.minY, p.bbox.minY),
      maxX: Math.max(acc.maxX, p.bbox.maxX),
      maxY: Math.max(acc.maxY, p.bbox.maxY)
    }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
    return { id, count: items.length, paths: items, mergedBBox };
  })
  .sort((a, b) => a.mergedBBox.minY - b.mergedBBox.minY || a.mergedBBox.minX - b.mergedBBox.minX);

console.log(`\n最终: ${finalClusters.length} 只猫`);
finalClusters.forEach((c, i) => {
  const b = c.mergedBBox;
  console.log(`  #${String(i+1).padStart(2)}: ${String(c.count).padStart(3)}p (${b.minX.toFixed(0)},${b.minY.toFixed(0)})~(${b.maxX.toFixed(0)},${b.maxY.toFixed(0)}) ${(b.maxX-b.minX).toFixed(0)}x${(b.maxY-b.minY).toFixed(0)}`);
});

// ===== 导出拆分 SVG =====
const outDir = path.join(__dirname, 'split');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const PAD = 20;
finalClusters.forEach((cluster, i) => {
  const b = cluster.mergedBBox;
  const vx = Math.max(0, b.minX - PAD);
  const vy = Math.max(0, b.minY - PAD);
  const vw = Math.min(b.maxX - b.minX + PAD * 2, 1665 - vx);
  const vh = Math.min(b.maxY - b.minY + PAD * 2, 1655 - vy);

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}">\n`;
  cluster.paths.forEach(p => { svg += `  <path fill="${p.fill}" d="${p.d}"/>\n`; });
  svg += `</svg>`;

  fs.writeFileSync(path.join(outDir, `cat-${String(i+1).padStart(2, '0')}.svg`), svg, 'utf-8');
});
console.log(`\n✅ ${finalClusters.length} 只猫已导出到 ${outDir}`);

// ===== 可视化 =====
const colors = [
  '#FF6B6B','#4ECDC4','#45B7D1','#F7DC6F','#96CEB4','#DDA0DD','#F0B27A','#82E0AA',
  '#F1948A','#85C1E9','#BB8FCE','#E59866','#A3E4D7','#FAD7A0','#A9CCE3','#D2B4DE',
  '#5DADE2','#48C9B0','#F5B041','#EC7063','#52BE80','#5499C7','#AF7AC5','#F4D03F',
  '#E67E22','#1ABC9C','#3498DB','#9B59B6','#E74C3C','#E91E63','#00BCD4','#FF9800',
  '#607D8B','#9C27B0','#FF5722','#009688','#795548','#03A9F4','#673AB7','#FFC107'
];

let html = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<title>猫咪分割 (KDE峰值法)</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#1a1a2e;color:#eee;font-family:monospace;padding:20px}
h1{color:#fff;font-size:18px;margin-bottom:12px}
.container{display:flex;gap:20px}
svg{border:1px solid #444;background:#fff;width:1000px;height:994px;flex-shrink:0}
.stats{max-height:900px;overflow-y:auto;width:380px}
.cat-entry{padding:3px 8px;margin:1px 0;font-size:12px;display:flex;gap:8px;align-items:center;cursor:pointer}
.cat-entry:hover{background:#333}
.color-box{width:14px;height:14px;display:inline-block;border-radius:3px;flex-shrink:0}
.spacer{height:8px}
.peak-info{font-size:11px;color:#888}
</style></head>
<body>
<h1>猫咪分割 (KDE密度峰法) — ${finalClusters.length} 只</h1>
<div class="container">
<svg viewBox="0 0 1665 1655">
<rect x="0" y="0" width="1665" height="1655" fill="white"/>

<g fill="none" stroke="#e8e8e8" stroke-width="0.3" opacity="0.6">`;
validPaths.forEach(p => { html += `<path d="${p.d}" />`; });
html += `</g>`;

finalClusters.forEach((cluster, ci) => {
  const color = colors[ci % colors.length];
  html += `<g class="cat" id="cat${ci}">`;
  cluster.paths.forEach(p => {
    html += `<path d="${p.d}" fill="${p.fill}" stroke="none" opacity="0.88" />`;
  });
  const b = cluster.mergedBBox;
  html += `<rect x="${b.minX}" y="${b.minY}" width="${b.maxX-b.minX}" height="${b.maxY-b.minY}"
    fill="none" stroke="${color}" stroke-width="2" rx="2"/>`;
  html += `<text x="${b.minX+3}" y="${b.minY+14}" fill="${color}" font-size="14" font-weight="bold">#${ci+1}</text>`;
  html += `</g>`;
});

// 画密度峰中心
html += `<g>`;
sortedXPeaks.forEach(p => {
  html += `<line x1="${p.pos}" y1="0" x2="${p.pos}" y2="1655" stroke="rgba(255,100,100,0.3)" stroke-width="1" stroke-dasharray="4,4"/>`;
});
sortedYPeaks.forEach(p => {
  html += `<line x1="0" y1="${p.pos}" x2="1665" y2="${p.pos}" stroke="rgba(100,255,100,0.3)" stroke-width="1" stroke-dasharray="4,4"/>`;
});
html += `</g>`;

html += `</svg>
<div class="stats"><h2>分组</h2>`;

finalClusters.forEach((cluster, ci) => {
  const color = colors[ci % colors.length];
  const b = cluster.mergedBBox;
  html += `<div class="cat-entry" style="border-left:3px solid ${color}"
    onmouseenter="document.querySelectorAll('.cat').forEach(g=>g.style.opacity='0.12');document.getElementById('cat${ci}').style.opacity='1'"
    onmouseleave="document.querySelectorAll('.cat').forEach(g=>g.style.opacity='1')">
    <span class="color-box" style="background:${color}"></span><strong>#${ci+1}</strong>
    <span>${cluster.count}p</span>
    <span style="color:#888">${(b.maxX-b.minX).toFixed(0)}x${(b.maxY-b.minY).toFixed(0)}</span>
  </div>`;
});

html += `</div></div></body></html>`;
fs.writeFileSync(path.join(__dirname, 'visualize.html'), html, 'utf-8');
console.log(`✅ visualize.html 已生成`);
