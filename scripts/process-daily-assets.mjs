/**
 * process-daily-assets — 每日一题三屏补充素材裁切 / 透明化脚本
 *
 * 数据源：设计稿三屏裁图 d2.png（今日诊断屏）/ d3.png（挑战完成屏）
 *   d2/d3 来自 E:\静态文件\1217\内耗实验室：每日轻松答题.png 的单屏裁图，
 *   默认读取 C:/Users/dylan/AppData/Local/Temp/nihao_cmp，可用环境变量
 *   DAILY_DESIGN_DIR 覆盖（只读，不修改源文件）。
 * 产物：src/static/home-art/mascot_cheer.png、src/static/home-art/icon_rainbow.png
 *
 * 处理步骤：
 *   1. 从裁块四边做洪水填充：奶油底 / 亮黄光晕 / 白底（高亮且 b<=g+8）视为背景清零
 *   2. 只保留主体所在的连通域（mascot 取中心点所在连通域，icon 取最大连通域），
 *      清掉周围彩纸 / 星星 / 气泡等独立块
 *   3. 边缘去黄边：贴近透明区的偏黄亮像素（g-b>10）视为背景残留清零
 *   4. 按 alpha>0 包围盒裁剪 + 预乘 alpha 盒式平均下采样到目标宽度
 *
 * 用法：node scripts/process-daily-assets.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE_DIR =
    process.env.DAILY_DESIGN_DIR ||
    "C:/Users/dylan/AppData/Local/Temp/nihao_cmp";
const OUT_DIR = resolve(__dirname, "../src/static/home-art");

/**
 * 素材清单（坐标为设计稿裁图内像素）
 *  - mascot_cheer：d3 屏大笑举双臂粉仓鼠，裁到白色气泡上沿（y=753）为止，
 *    下方由气泡在页面中盖住，与设计稿层级一致
 *  - icon_rainbow：d2 屏「内耗正常」卡里的彩虹 + 云朵
 */
const ASSETS = [
    {
        src: "d3.png",
        out: "mascot_cheer.png",
        crop: { x: 70, y: 440, w: 500, h: 313 },
        targetW: 440,
        keep: "largest",
        // 底部裁边处是仓鼠白肚皮（被气泡盖住的截面），不从底边播种洪水填充
        edges: ["top", "left", "right"],
    },
    {
        src: "d2.png",
        out: "icon_rainbow.png",
        crop: { x: 455, y: 895, w: 100, h: 90 },
        targetW: 132,
        keep: "largest",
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

/** 亮色且不偏粉（r-g<42）→ 背景（奶油/亮黄光晕/白；粉仓鼠 r-g 约 50+） */
function isBgLike(r, g, b) {
    const lum = (r + g + b) / 3;
    return lum > 160 && r - g < 42;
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
        if (!isBgLike(data[o], data[o + 1], data[o + 2])) return;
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
            if (!isBgLike(data[o], data[o + 1], data[o + 2])) continue;
            visited[n] = 1;
            queue[tail++] = n;
        }
    }

    for (let i = 0; i < total; i++) {
        if (visited[i]) {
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

/** 只保留指定连通域（at：包含坐标点；largest：最大面积） */
function keepComponent(png, mode, point) {
    const { width: w, data } = png;
    const comps = findComponents(png);
    if (comps.length === 0) return;
    let keep;
    if (mode === "at" && point) {
        const idx = point.y * w + point.x;
        keep = comps.find((c) => c.includes(idx)) || comps[0];
    } else {
        keep = comps.reduce((a, b) => (b.length > a.length ? b : a));
    }
    const mask = new Uint8Array(w * (data.length / 4 / w));
    for (const idx of keep) mask[idx] = 1;
    for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) {
            const o = i * 4;
            data[o] = 0;
            data[o + 1] = 0;
            data[o + 2] = 0;
            data[o + 3] = 0;
        }
    }
}

/** 去掉贴近透明区的偏黄亮边（背景残留） */
function stripYellowFringe(png) {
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
            const rg = r - g;
            if (!(lum > 150 && rg >= 10 && rg < 42 && g - b >= 8)) continue;
            const touchesClear =
                (x > 0 && data[o - 1] === 0) ||
                (x < w - 1 && data[o + 7] === 0) ||
                (y > 0 && data[o - w * 4 + 3] === 0) ||
                (y < h - 1 && data[o + w * 4 + 3] === 0);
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
    return cropPng(png, { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
}

/** 预乘 alpha 盒式平均下采样（防透明边缘渗色） */
function boxResize(src, dw, dh) {
    const sw = src.width;
    const sh = src.height;
    const out = new PNG({ width: dw, height: dh });
    const s = src.data;
    const d = out.data;
    for (let oy = 0; oy < dh; oy++) {
        const sy0 = (oy * sh) / dh;
        const sy1 = ((oy + 1) * sh) / dh;
        const iy0 = Math.floor(sy0);
        const iy1 = Math.max(iy0 + 1, Math.ceil(sy1));
        for (let ox = 0; ox < dw; ox++) {
            const sx0 = (ox * sw) / dw;
            const sx1 = ((ox + 1) * sw) / dw;
            const ix0 = Math.floor(sx0);
            const ix1 = Math.max(ix0 + 1, Math.ceil(sx1));
            let r = 0;
            let g = 0;
            let b = 0;
            let a = 0;
            let coverage = 0;
            for (let iy = iy0; iy < iy1; iy++) {
                const oy0 = Math.max(iy, sy0);
                const oy1 = Math.min(iy + 1, sy1);
                const wy = oy1 - oy0;
                for (let ix = ix0; ix < ix1; ix++) {
                    const ox0 = Math.max(ix, sx0);
                    const ox1 = Math.min(ix + 1, sx1);
                    const wx = ox1 - ox0;
                    const wgt = wx * wy;
                    const si = (iy * sw + ix) * 4;
                    const alpha = s[si + 3] / 255;
                    r += s[si] * alpha * wgt;
                    g += s[si + 1] * alpha * wgt;
                    b += s[si + 2] * alpha * wgt;
                    a += s[si + 3] * wgt;
                    coverage += wgt;
                }
            }
            const di = (oy * dw + ox) * 4;
            if (a > 0) {
                d[di] = Math.round((r / a) * 255);
                d[di + 1] = Math.round((g / a) * 255);
                d[di + 2] = Math.round((b / a) * 255);
                d[di + 3] = Math.round(a / coverage);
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
        throw new Error(`缺少设计稿裁图：${srcPath}（可用 DAILY_DESIGN_DIR 指定目录）`);
    }
    let png = PNG.sync.read(readFileSync(srcPath));
    png = cropPng(png, asset.crop);
    clearBackground(png, asset.edges);
    keepComponent(png, asset.keep, asset.keepPoint);
    stripYellowFringe(png);
    png = trim(png);

    const targetH = Math.max(1, Math.round((png.height / png.width) * asset.targetW));
    if (png.width > asset.targetW) {
        png = boxResize(png, asset.targetW, targetH);
    }

    mkdirSync(OUT_DIR, { recursive: true });
    const outPath = resolve(OUT_DIR, asset.out);
    writeFileSync(outPath, PNG.sync.write(png, { deflateLevel: 9 }));
    console.log(
        `${asset.out.padEnd(20)} ${png.width}x${png.height}  ` +
            `${(readFileSync(outPath).length / 1024).toFixed(1)}KB`,
    );
}

for (const asset of ASSETS) {
    processAsset(asset);
}
console.log(`done -> ${OUT_DIR}`);
