/**
 * process-moodcard-assets — 心情卡重设计 IP 插画裁切 / 透明化脚本
 *
 * 数据源：设计稿三屏裁图（只读，不修改源文件）
 *   - c1.png    屏 1 抽卡前：橘猫 wink 举爪 + 右上动感线 → cat-idle.png
 *   - c2.png    屏 2 卡片正面：橘猫趴地 + 爱心 + 星光   → cat-lie.png
 *   - c3.png    屏 3 卡片背面：橘猫圆角头像             → cat-avatar.png
 *   - cstrip.png 底部署性总览：棕熊正面                 → bear-front.png
 * 默认读取 C:/Users/dylan/AppData/Local/Temp/nihao_card_cmp，可用环境变量
 * MOODCARD_DESIGN_DIR 覆盖。
 * 产物：src/static/mood-cards/art/*.png（透明底、边缘干净）
 *
 * 处理步骤：
 *   1. 按坐标裁块
 *   2. 从指定边做洪水填充：奶油纸底 / 暖白底 / 透明区视为背景清零
 *      （猫肚皮是奶油色，所以裁切边不包含猫身被裁断的底边时，底边不播种）
 *   3. 只保留面积达标的连通域（丢掉孤立噪点 / 邻图碎片）
 *   4. 去掉贴近透明区的浅色残留边（背景晕边）
 *   5. 按 alpha>0 包围盒裁剪 + 预乘 alpha 的 Catmull-Rom 放大到 2x（按目标宽度封顶）
 *
 * 用法：node scripts/process-moodcard-assets.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE_DIR =
    process.env.MOODCARD_DESIGN_DIR ||
    "C:/Users/dylan/AppData/Local/Temp/nihao_card_cmp";
const OUT_DIR = resolve(__dirname, "../src/static/mood-cards/art");

/**
 * 素材清单（坐标为设计稿裁图内像素）
 *  - cat-idle：屏 1 卡片底部的 wink 举爪橘猫 + 右上两条黄色动感线；
 *    底边是卡片内框裁切线，猫肚皮延伸到底边，因此底边不参与背景播种
 *  - cat-lie：屏 2 卡片上的趴地橘猫 + 左侧爱心 + 右上星光
 *  - cat-avatar：屏 3 卡片左上圆角方形头像贴纸（橘猫头 + 奶油方框）
 *    奶油方框的浅金描边本身是背景色屏障，只透明化圆角方框以外的卡片底
 *  - bear-front：素材总览里的棕熊正面（素材表只提供了正面一只）
 */
const ASSETS = [
    {
        src: "c1.png",
        out: "cat-idle.png",
        crop: { x: 178, y: 368, w: 254, h: 160 },
        edges: ["top", "left", "right"],
        minArea: 60,
        targetW: 520,
    },
    {
        src: "c2.png",
        out: "cat-lie.png",
        crop: { x: 100, y: 366, w: 262, h: 156 },
        edges: ["top", "left", "right"],
        minArea: 30,
        targetW: 520,
    },
    {
        src: "c3.png",
        out: "cat-avatar.png",
        crop: { x: 78, y: 156, w: 64, h: 64 },
        edges: ["top", "left", "right", "bottom"],
        minArea: 200,
        targetW: 180,
    },
    {
        src: "cstrip.png",
        out: "bear-front.png",
        crop: { x: 158, y: 40, w: 124, h: 126 },
        edges: ["top", "left", "right", "bottom"],
        minArea: 80,
        targetW: 260,
    },
];

function cropPng(png, { x, y, w, h }) {
    const out = new PNG({ width: w, height: h });
    for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
            const si = ((y + yy) * png.width + (x + xx)) * 4;
            const di = (yy * w + xx) * 4;
            out.data[di] = png.data[si];
            out.data[di + 1] = png.data[si + 1];
            out.data[di + 2] = png.data[si + 2];
            out.data[di + 3] = png.data[si + 3];
        }
    }
    return out;
}

/** 透明像素或奶油纸底 / 暖白底 / 纸纹浅灰底 → 背景 */
function isBgLike(r, g, b, a) {
    if (a < 12) return true;
    const lum = (r + g + b) / 3;
    if (lum < 198) return false;
    // 暖白 / 奶油：高亮、低彩度（r-b 不超过 ~50）
    if (r - b <= 50 && g - b <= 38 && Math.max(r, g, b) - Math.min(r, g, b) <= 58) {
        return true;
    }
    return false;
}

/** 从指定边洪水填充清掉背景（只走 bg-like 像素） */
function clearBackground(png, edges = ["top", "left", "right", "bottom"]) {
    const { width: w, height: h, data } = png;
    const total = w * h;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const trySeed = (idx) => {
        if (visited[idx]) return;
        const o = idx * 4;
        if (!isBgLike(data[o], data[o + 1], data[o + 2], data[o + 3])) {
            return;
        }
        visited[idx] = 1;
        queue[tail++] = idx;
    };
    for (let x = 0; x < w; x++) {
        if (edges.includes("top")) trySeed(x);
        if (edges.includes("bottom")) trySeed((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
        if (edges.includes("left")) trySeed(y * w);
        if (edges.includes("right")) trySeed(y * w + w - 1);
    }

    while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = (idx / w) | 0;
        const neighbors = [];
        if (x > 0) neighbors.push(idx - 1);
        if (x < w - 1) neighbors.push(idx + 1);
        if (y > 0) neighbors.push(idx - w);
        if (y < h - 1) neighbors.push(idx + w);
        for (const n of neighbors) {
            if (visited[n]) continue;
            const o = n * 4;
            if (!isBgLike(data[o], data[o + 1], data[o + 2], data[o + 3])) {
                continue;
            }
            visited[n] = 1;
            queue[tail++] = n;
        }
    }

    for (let i = 0; i < total; i++) {
        if (visited[i] || data[i * 4 + 3] === 0) {
            const o = i * 4;
            data[o] = 0;
            data[o + 1] = 0;
            data[o + 2] = 0;
            data[o + 3] = 0;
        }
    }
}

/** 收集所有 alpha>0 的连通域 */
function findComponents(png) {
    const { width: w, height: h, data } = png;
    const total = w * h;
    const seen = new Uint8Array(total);
    const queue = new Int32Array(total);
    const comps = [];
    for (let start = 0; start < total; start++) {
        if (seen[start] || data[start * 4 + 3] === 0) continue;
        let head = 0;
        let tail = 0;
        queue[tail++] = start;
        seen[start] = 1;
        const comp = [];
        while (head < tail) {
            const idx = queue[head++];
            comp.push(idx);
            const x = idx % w;
            const y = (idx / w) | 0;
            if (x > 0) {
                const n = idx - 1;
                if (!seen[n] && data[n * 4 + 3] > 0) {
                    seen[n] = 1;
                    queue[tail++] = n;
                }
            }
            if (x < w - 1) {
                const n = idx + 1;
                if (!seen[n] && data[n * 4 + 3] > 0) {
                    seen[n] = 1;
                    queue[tail++] = n;
                }
            }
            if (y > 0) {
                const n = idx - w;
                if (!seen[n] && data[n * 4 + 3] > 0) {
                    seen[n] = 1;
                    queue[tail++] = n;
                }
            }
            if (y < h - 1) {
                const n = idx + w;
                if (!seen[n] && data[n * 4 + 3] > 0) {
                    seen[n] = 1;
                    queue[tail++] = n;
                }
            }
        }
        comps.push(comp);
    }
    return comps;
}

/** 只保留面积 >= minArea 的连通域 */
function keepComponents(png, minArea) {
    const { data } = png;
    const comps = findComponents(png);
    const keep = new Uint8Array(data.length / 4);
    for (const comp of comps) {
        if (comp.length >= minArea) {
            for (const idx of comp) keep[idx] = 1;
        }
    }
    for (let i = 0; i < keep.length; i++) {
        if (!keep[i]) {
            const o = i * 4;
            data[o] = 0;
            data[o + 1] = 0;
            data[o + 2] = 0;
            data[o + 3] = 0;
        }
    }
}

/** 去掉贴近透明区的浅色背景晕边 */
function cleanEdgeHalo(png) {
    const { width: w, height: h, data } = png;
    const toClear = [];
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const o = (y * w + x) * 4;
            if (data[o + 3] === 0) continue;
            const r = data[o];
            const g = data[o + 1];
            const b = data[o + 2];
            const lum = (r + g + b) / 3;
            const warmLow = r - b <= 56 && g - b <= 42;
            if (!(lum > 205 && warmLow)) continue;
            const touchesClear =
                (x > 0 && data[o - 1] === 0) ||
                (x < w - 1 && data[o + 7] === 0) ||
                (y > 0 && data[o - w * 4 + 3] === 0) ||
                (y < h - 1 && data[o + w * 4 + 3] === 0) ||
                (x > 0 && y > 0 && data[o - w * 4 - 1] === 0) ||
                (x < w - 1 && y > 0 && data[o - w * 4 + 7] === 0) ||
                (x > 0 && y < h - 1 && data[o + w * 4 - 1] === 0) ||
                (x < w - 1 && y < h - 1 && data[o + w * 4 + 7] === 0);
            if (touchesClear) toClear.push(o);
        }
    }
    for (const o of toClear) {
        data[o] = 0;
        data[o + 1] = 0;
        data[o + 2] = 0;
        data[o + 3] = 0;
    }
}

function trim(png, pad = 1) {
    const { width: w, height: h, data } = png;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 0) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    if (maxX < 0) return png;
    const x0 = Math.max(0, minX - pad);
    const y0 = Math.max(0, minY - pad);
    const x1 = Math.min(w - 1, maxX + pad);
    const y1 = Math.min(h - 1, maxY + pad);
    // 底边贴住源裁切边时不留 pad，保持裁切断面与原图一致
    const bottomPadding =
        maxY >= h - 1 - pad ? Math.min(pad, h - 1 - maxY) : pad;
    const crop = {
        x: x0,
        y: y0,
        w: x1 - x0 + 1,
        h: Math.min(h - 1, maxY + bottomPadding) - y0 + 1,
    };
    return cropPng(png, crop);
}

function cubicWeight(t) {
    const a = -0.5;
    const at = Math.abs(t);
    if (at <= 1) return (a + 2) * at ** 3 - (a + 3) * at ** 2 + 1;
    if (at < 2) return a * at ** 3 - 5 * a * at ** 2 + 8 * a * at - 4 * a;
    return 0;
}

/** 预乘 alpha 的 Catmull-Rom 缩放（透明边缘不渗色） */
function resample(src, dw, dh) {
    const sw = src.width;
    const sh = src.height;
    const out = new PNG({ width: dw, height: dh });
    const s = src.data;
    const d = out.data;
    const sample = (x, y, ch) => {
        const cx = Math.min(sw - 1, Math.max(0, x));
        const cy = Math.min(sh - 1, Math.max(0, y));
        return s[(cy * sw + cx) * 4 + ch];
    };
    for (let oy = 0; oy < dh; oy++) {
        const sy = ((oy + 0.5) * sh) / dh - 0.5;
        const y0 = Math.floor(sy);
        for (let ox = 0; ox < dw; ox++) {
            const sx = ((ox + 0.5) * sw) / dw - 0.5;
            const x0 = Math.floor(sx);
            let r = 0;
            let g = 0;
            let b = 0;
            let a = 0;
            let wsum = 0;
            for (let j = -1; j <= 2; j++) {
                const wy = cubicWeight(sy - (y0 + j));
                for (let i = -1; i <= 2; i++) {
                    const wx = cubicWeight(sx - (x0 + i));
                    const wgt = wx * wy;
                    if (wgt === 0) continue;
                    const px = x0 + i;
                    const py = y0 + j;
                    const alpha = sample(px, py, 3) / 255;
                    r += sample(px, py, 0) * alpha * wgt;
                    g += sample(px, py, 1) * alpha * wgt;
                    b += sample(px, py, 2) * alpha * wgt;
                    a += sample(px, py, 3) * wgt;
                    wsum += wgt;
                }
            }
            const di = (oy * dw + ox) * 4;
            if (wsum > 0 && a > 0.5) {
                // 颜色按预乘 alpha 加权平均后，再除以平均 alpha 还原直通色
                const alphaAvg = a / wsum;
                const un = 255 / a;
                const clamp = (v) =>
                    Math.min(255, Math.max(0, Math.round(v * un)));
                d[di] = clamp(r);
                d[di + 1] = clamp(g);
                d[di + 2] = clamp(b);
                d[di + 3] = Math.min(255, Math.max(0, Math.round(alphaAvg)));
            } else {
                d[di] = 0;
                d[di + 1] = 0;
                d[di + 2] = 0;
                d[di + 3] = 0;
            }
        }
    }
    return out;
}

function processAsset(asset) {
    const srcPath = resolve(SOURCE_DIR, asset.src);
    if (!existsSync(srcPath)) {
        throw new Error(
            `缺少设计稿裁图：${srcPath}（可用 MOODCARD_DESIGN_DIR 指定目录）`,
        );
    }
    let png = PNG.sync.read(readFileSync(srcPath));
    png = cropPng(png, asset.crop);
    clearBackground(png, asset.edges);
    keepComponents(png, asset.minArea);
    cleanEdgeHalo(png);
    png = trim(png);

    const targetW = Math.min(asset.targetW, png.width * 2);
    if (targetW > png.width) {
        const targetH = Math.max(1, Math.round((png.height / png.width) * targetW));
        png = resample(png, targetW, targetH);
    } else if (png.width > asset.targetW) {
        const targetH = Math.max(1, Math.round((png.height / png.width) * targetW));
        png = resample(png, targetW, targetH);
    }

    mkdirSync(OUT_DIR, { recursive: true });
    const outPath = resolve(OUT_DIR, asset.out);
    writeFileSync(outPath, PNG.sync.write(png, { deflateLevel: 9 }));
    console.log(
        `${asset.out.padEnd(16)} ${png.width}x${png.height}  ` +
            `${(readFileSync(outPath).length / 1024).toFixed(1)}KB`,
    );
}

for (const asset of ASSETS) {
    processAsset(asset);
}
console.log(`done -> ${OUT_DIR}`);
