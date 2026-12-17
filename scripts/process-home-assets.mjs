/**
 * process-home-assets — 首页素材透明化 + 尺寸收敛脚本
 *
 * 数据源：E:\dylan日常\check\neihao_asset_pack\neihao_asset_pack\（只读，不修改）
 * 产物：src/static/home-art/*.png（透明底、边缘干净、按展示尺寸 2x~3x 收敛）
 *
 * 处理步骤：
 *   1. 低透明度噪声（alpha < 8）归零，去掉背景残留阴影
 *   2. 连通域去边角碎片：贴住原图边缘、面积 < 2% 的孤立块视为被裁切掉的多余装饰，清零
 *      （保留主体 + 有意保留的黄色强调符 / 音符等完全在图内的独立块）
 *   3. 按 alpha>0 的内容包围盒裁剪（留 1px 保护边）
 *      - 标记 mainOnly 的素材（mascot_main）在裁剪后再清掉与主体不相连的独立块：
 *        素材包把「!!」画在了仓鼠左上角，设计稿里这对感叹号是独立摆在黄卡右上角、
 *        仓鼠头顶上方的（由首页 .hero-marks 单独绘制），这里去掉避免出现两组「!!」；
 *        先裁剪再清除，保证仓鼠主体位置/大小与之前完全一致
 *   4. 预乘 alpha 的盒式平均下采样到目标宽度（避免透明边缘渗白/渗黑）
 *   5. 写出 PNG
 *
 * 用法：node scripts/process-home-assets.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE_DIR = "E:/dylan日常/check/neihao_asset_pack/neihao_asset_pack";
const OUT_DIR = resolve(__dirname, "../src/static/home-art");

/** 素材清单：源文件名 → 目标宽度（px，展示尺寸 2x~3x） */
const ASSETS = [
    { src: "mascot_main.png", targetW: 300, mainOnly: true },
    { src: "mascot_back.png", targetW: 300 },
    { src: "mascot_peek.png", targetW: 300 },
    { src: "mascot_star.png", targetW: 300 },
    { src: "brand_wordmark.png", targetW: 480 },
    { src: "start_button.png", targetW: 430 },
    { src: "pixel_robot.png", targetW: 160 },
    { src: "icon_sun.png", targetW: 132 },
    { src: "icon_bed.png", targetW: 132 },
    { src: "icon_planet.png", targetW: 132 },
    { src: "icon_chart.png", targetW: 132 },
    { src: "icon_trophy.png", targetW: 132 },
    { src: "icon_calendar.png", targetW: 96 },
    { src: "icon_flame.png", targetW: 96 },
];

function clampAlphaNoise(png, threshold = 8) {
    const { data } = png;
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] < threshold) {
            data[i] = 0;
            data[i - 1] = 0;
            data[i - 2] = 0;
            data[i - 3] = 0;
        }
    }
}

/** 连通域去边角碎片：贴住原图边缘且面积 < 2% 的孤立块清零 */
function removeBorderFragments(png, thresholdFrac = 0.02) {
    const { width: w, height: h, data } = png;
    const total = w * h;
    const limit = total * thresholdFrac;
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) mask[i] = data[i * 4 + 3] > 128 ? 1 : 0;

    const seen = new Uint8Array(total);
    const queue = new Int32Array(total);
    const comp = new Int32Array(total);

    for (let start = 0; start < total; start++) {
        if (!mask[start] || seen[start]) continue;
        let head = 0;
        let tail = 0;
        let area = 0;
        let touches = false;
        queue[tail++] = start;
        seen[start] = 1;
        while (head < tail) {
            const idx = queue[head++];
            comp[area++] = idx;
            const x = idx % w;
            const y = (idx / w) | 0;
            if (x === 0 || x === w - 1 || y === 0 || y === h - 1) touches = true;
            if (x > 0 && mask[idx - 1] && !seen[idx - 1]) {
                seen[idx - 1] = 1;
                queue[tail++] = idx - 1;
            }
            if (x < w - 1 && mask[idx + 1] && !seen[idx + 1]) {
                seen[idx + 1] = 1;
                queue[tail++] = idx + 1;
            }
            if (y > 0 && mask[idx - w] && !seen[idx - w]) {
                seen[idx - w] = 1;
                queue[tail++] = idx - w;
            }
            if (y < h - 1 && mask[idx + w] && !seen[idx + w]) {
                seen[idx + w] = 1;
                queue[tail++] = idx + w;
            }
        }
        if (touches && area < limit) {
            for (let k = 0; k < area; k++) {
                const o = comp[k] * 4;
                data[o] = 0;
                data[o + 1] = 0;
                data[o + 2] = 0;
                data[o + 3] = 0;
            }
        }
    }
}

/** 只保留面积最大的连通域（主体），其余独立块清零；不改变画布尺寸 */
function keepLargestComponent(png) {
    const { width: w, height: h, data } = png;
    const total = w * h;
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) mask[i] = data[i * 4 + 3] > 0 ? 1 : 0;

    const seen = new Uint8Array(total);
    const queue = new Int32Array(total);
    const comp = new Int32Array(total);
    let largest = null;

    for (let start = 0; start < total; start++) {
        if (!mask[start] || seen[start]) continue;
        let head = 0;
        let tail = 0;
        let area = 0;
        queue[tail++] = start;
        seen[start] = 1;
        while (head < tail) {
            const idx = queue[head++];
            comp[area++] = idx;
            const x = idx % w;
            const y = (idx / w) | 0;
            if (x > 0 && mask[idx - 1] && !seen[idx - 1]) {
                seen[idx - 1] = 1;
                queue[tail++] = idx - 1;
            }
            if (x < w - 1 && mask[idx + 1] && !seen[idx + 1]) {
                seen[idx + 1] = 1;
                queue[tail++] = idx + 1;
            }
            if (y > 0 && mask[idx - w] && !seen[idx - w]) {
                seen[idx - w] = 1;
                queue[tail++] = idx - w;
            }
            if (y < h - 1 && mask[idx + w] && !seen[idx + w]) {
                seen[idx + w] = 1;
                queue[tail++] = idx + w;
            }
        }
        if (!largest || area > largest.length) {
            largest = comp.slice(0, area);
        }
    }
    if (!largest) return;
    const keep = new Uint8Array(total);
    for (let k = 0; k < largest.length; k++) keep[largest[k]] = 1;
    for (let i = 0; i < total; i++) {
        if (!keep[i]) {
            const o = i * 4;
            data[o] = 0;
            data[o + 1] = 0;
            data[o + 2] = 0;
            data[o + 3] = 0;
        }
    }
}

/** 按 alpha>0 包围盒裁剪（pad 保护边） */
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
    const cw = x1 - x0 + 1;
    const ch = y1 - y0 + 1;
    const out = new PNG({ width: cw, height: ch });
    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const si = ((y + y0) * w + (x + x0)) * 4;
            const di = (y * cw + x) * 4;
            out.data[di] = data[si];
            out.data[di + 1] = data[si + 1];
            out.data[di + 2] = data[si + 2];
            out.data[di + 3] = data[si + 3];
        }
    }
    return out;
}

/** 预乘 alpha 的盒式平均下采样（防透明边缘渗色） */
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

function processAsset({ src, targetW, mainOnly = false }) {
    const srcPath = resolve(SOURCE_DIR, src);
    let png = PNG.sync.read(readFileSync(srcPath));

    clampAlphaNoise(png);
    removeBorderFragments(png);
    png = trim(png);
    if (mainOnly) {
        keepLargestComponent(png);
    }

    const targetH = Math.max(1, Math.round((png.height / png.width) * targetW));
    if (png.width > targetW) {
        png = boxResize(png, targetW, targetH);
    }

    mkdirSync(OUT_DIR, { recursive: true });
    const outPath = resolve(OUT_DIR, src);
    writeFileSync(outPath, PNG.sync.write(png, { deflateLevel: 9 }));

    const inBytes = readFileSync(srcPath).length;
    const outBytes = readFileSync(outPath).length;
    console.log(
        `${src.padEnd(22)} ${png.width}x${png.height}  ` +
            `${(inBytes / 1024).toFixed(0)}KB -> ${(outBytes / 1024).toFixed(1)}KB`,
    );
}

for (const asset of ASSETS) {
    processAsset(asset);
}
console.log(`done -> ${OUT_DIR}`);
